import { AppDataSource } from '../createConnection';
import { colorizePhotoAtFullResolution } from '../business/color/ColorService';
import {
  getMerchLabel,
  getPrintfileExtensionForVariant,
  isPrintVariant,
} from '../business/merch/merchCatalog';
import renderToteBag from '../business/merch/renderToteBag';
import { getPrintProduct } from '../business/merch/printCatalog';
import {
  copyOriginalToPrintJpeg,
  getOriginalJpeg,
  PrintfileExtension,
  uploadPrintfile,
  upscalePrintfile,
  type UpscaleBox,
} from '../business/utils/printfileUtils';
import { logCountMetric } from '../business/utils/metrics';
import type TimeRemaining from '../business/utils/TimeRemaining';
import MerchOrderItem from '../entities/MerchOrderItem';
import MerchCustomizationOptions, {
  PrintCustomizationOptions,
  ToteBagCustomizationOptions,
} from '../entities/MerchCustomizationOptions';
import MerchInternalVariant from '../enum/MerchInternalVariant';
import MerchItemState from '../enum/MerchItemState';
import MerchOrderState from '../enum/MerchOrderState';

// A tote can take up to ~65s before puppeteer's own timeouts give up, and a cold Chromium start
// comes on top of that, so this leaves room for a slow render that is still working and only
// catches one that has hung.
const RENDER_TIMEOUT_MS = 90_000;
export const MAX_PRINTFILE_ATTEMPTS = 5;
export const METRICS_NAMESPACE = 'fourtiesnyc/merch';
// 16×24 inches at 300 DPI.
const PRINT_16X24_UPSCALE: UpscaleBox = { shortSidePx: 4800, longSidePx: 7200 };

interface RenderedPrintfile {
  extension: PrintfileExtension;
  // Absent when the file is already in place, as it is for a server-side copy.
  buffer?: Buffer;
}

// The work behind the timeout is not cancelled, so a render that is still running when its slot ends
// keeps running in the background. No item starts without time for its own timeout, and the
// invocation ends with it.
export async function withTimeout<T>(
  ms: number,
  what: string,
  work: Promise<T>
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  let timedOut = false;
  // The work is not cancelled and can still fail after its slot has ended, and the stored error
  // only says that it timed out, so the cause is logged here rather than lost. Before the timeout
  // the rejection is the caller's to handle, so it is left alone.
  void work.catch((e) => {
    if (timedOut) {
      console.error(`${what} failed after its timeout`, e);
    }
  });
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          reject(new Error(`${what} timed out`));
        }, ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function renderTote(
  item: MerchOrderItem,
  options: ToteBagCustomizationOptions
): Promise<RenderedPrintfile> {
  const { lat, lng, style, foregroundColor, backgroundColor } = options;
  // Throws on a tote whose coordinates are missing, which the attempt counter retries and then
  // gives up on.
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new Error(`Item ${item.id} has no coordinates to render`);
  }
  return {
    extension: getPrintfileExtensionForVariant(item.internalVariant),
    buffer: await withTimeout(
      RENDER_TIMEOUT_MS,
      'Tote bag render',
      renderToteBag({
        lat,
        lng,
        style,
        foregroundColor,
        backgroundColor,
      })
    ),
  };
}

async function renderPrint(
  item: MerchOrderItem,
  options: PrintCustomizationOptions,
  upscale?: UpscaleBox
): Promise<RenderedPrintfile> {
  if (!getPrintProduct(item.internalVariant)) {
    throw new Error(`No print product for ${item.internalVariant}`);
  }
  const extension = getPrintfileExtensionForVariant(item.internalVariant);
  if (!options.colorize && !upscale) {
    // A server-side copy of the full-resolution original, so the bytes never pass through here.
    await withTimeout(
      RENDER_TIMEOUT_MS,
      'Original copy',
      copyOriginalToPrintJpeg(item.id, options.photoIdentifier)
    );
    return { extension };
  }
  const renderBuffer = async (): Promise<Buffer> => {
    const image = options.colorize
      ? await colorizePhotoAtFullResolution(options.photoIdentifier)
      : await getOriginalJpeg(options.photoIdentifier);
    return upscale ? upscalePrintfile(image, upscale) : image;
  };
  return {
    extension,
    buffer: await withTimeout(
      RENDER_TIMEOUT_MS,
      options.colorize ? 'Colorization' : 'Original upscale',
      renderBuffer()
    ),
  };
}

function isPrintOptions(
  options: MerchCustomizationOptions
): options is PrintCustomizationOptions {
  return isPrintVariant(options.variant);
}

function toPrintOptions(
  options: MerchCustomizationOptions
): PrintCustomizationOptions {
  if (!isPrintOptions(options)) {
    throw new Error('Print item does not carry print options');
  }
  return options;
}

function render(
  item: MerchOrderItem,
  options: MerchCustomizationOptions
): Promise<RenderedPrintfile> {
  switch (item.internalVariant) {
    case MerchInternalVariant.TOTE_BAG_SMALL:
      if (options.variant !== MerchInternalVariant.TOTE_BAG_SMALL) {
        throw new Error('Tote bag item does not carry tote bag options');
      }
      return renderTote(item, options);
    case MerchInternalVariant.PRINT_4X6:
    case MerchInternalVariant.PRINT_8X12:
    case MerchInternalVariant.PRINT_10X15:
    case MerchInternalVariant.FRAMED_PRINT_8X12_WALL:
    case MerchInternalVariant.FRAMED_PRINT_12X18_WALL:
    case MerchInternalVariant.FRAMED_PRINT_5X7_EASEL:
      return renderPrint(item, toPrintOptions(options));
    case MerchInternalVariant.FRAMED_PRINT_16X24_WALL:
      return renderPrint(item, toPrintOptions(options), PRINT_16X24_UPSCALE);
    // The readers tolerate a variant this build no longer sells and degrade, so the renderer does
    // too: an unknown one is a variant nothing here can print, not a bug in the code. Annotating it
    // `never` keeps the compiler checking that every variant has a case, and the throw below is
    // what an old row naming a variant this build no longer sells reaches at run time.
    default: {
      const unhandled: never = item.internalVariant;
      throw new Error(`No renderer for variant ${String(unhandled)}`);
    }
  }
}

// Each item is handled on its own so one failure does not block others. Failures are retried; after
// MAX_PRINTFILE_ATTEMPTS the item moves to printfile_failed.
export default async function renderMerchPrintfiles(
  time: TimeRemaining
): Promise<void> {
  const repository = AppDataSource.getRepository(MerchOrderItem);
  const itemsToRender = await repository
    .createQueryBuilder('item')
    .innerJoinAndSelect('item.order', 'order')
    .where({ state: MerchItemState.CUSTOMIZED })
    .andWhere('order.state != :canceled', {
      canceled: MerchOrderState.CANCELED,
    })
    .orderBy('item.updatedAt', 'ASC')
    .getMany();

  for (const item of itemsToRender) {
    if (!time.hasTimeFor(RENDER_TIMEOUT_MS)) {
      break;
    }
    const label = getMerchLabel(item.internalVariant);
    const options = item.customizationOptions;
    const giveUp = async (reason: string): Promise<void> => {
      console.error(
        `[merch-alert] print file for ${label} item ${item.id} (order ${item.order.id}) gave up: ${reason}`
      );
      logCountMetric(METRICS_NAMESPACE, 'PrintfileGiveUp', {
        Stage: process.env.STAGE ?? 'unknown',
      });
      await repository.update(item.id, {
        state: MerchItemState.PRINTFILE_FAILED,
      });
    };

    if (!options) {
      await giveUp('no customization options');
      continue;
    }

    // Count the attempt first, so an item whose call hangs still runs out of attempts.
    const attempts = (item.printfileAttempts ?? 0) + 1;
    if (attempts > MAX_PRINTFILE_ATTEMPTS) {
      await giveUp(`still failing after ${MAX_PRINTFILE_ATTEMPTS} attempts`);
      continue;
    }

    await repository.update(item.id, {
      printfileAttempts: attempts,
    });

    console.log('[merch] Rendering printfile for item', item.id);
    try {
      const file = await render(item, options);
      if (file.buffer) {
        await uploadPrintfile(item.id, file.extension, file.buffer);
      }
      await repository.update(item.id, {
        state: MerchItemState.READY_FOR_FULFILLMENT,
      });
    } catch (e) {
      console.error(
        `[merch-alert] print file for ${label} item ${item.id} (order ${item.order.id}) failed, attempt ${attempts}`,
        e
      );
      await repository.update(item.id, {
        printfileError: String(e).slice(0, 500),
      });
    }
  }
}
