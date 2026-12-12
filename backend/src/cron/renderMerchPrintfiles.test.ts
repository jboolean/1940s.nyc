import MerchInternalVariant from '../enum/MerchInternalVariant';
import MerchItemState from '../enum/MerchItemState';
import MerchOrderState from '../enum/MerchOrderState';
import { colorizePhotoAtFullResolution } from '../business/color/ColorService';
import renderToteBag from '../business/merch/renderToteBag';
import TimeRemaining from '../business/utils/TimeRemaining';
import renderMerchPrintfiles, {
  MAX_PRINTFILE_ATTEMPTS,
  withTimeout,
} from './renderMerchPrintfiles';

const getMany = jest.fn();
const update = jest.fn();
const qb: Record<string, unknown> = {};
for (const m of [
  'innerJoinAndSelect',
  'where',
  'andWhere',
  'orderBy',
  'limit',
]) {
  qb[m] = jest.fn(() => qb);
}
qb.getMany = getMany;

jest.mock('../createConnection', () => ({
  AppDataSource: {
    getRepository: () => ({ createQueryBuilder: () => qb, update }),
  },
}));
jest.mock('../business/color/ColorService', () => ({
  colorizePhotoAtFullResolution: jest.fn(() =>
    Promise.resolve(Buffer.from('jpg'))
  ),
}));
jest.mock('../business/merch/renderToteBag', () => ({
  __esModule: true,
  default: jest.fn(() => Promise.resolve(Buffer.from('png'))),
}));
jest.mock('../business/utils/printfileUtils', () => ({
  copyOriginalToPrintJpeg: jest.fn(() => Promise.resolve()),
  getOriginalJpeg: jest.fn(() => Promise.resolve(Buffer.from('original'))),
  uploadPrintfile: jest.fn(),
  upscalePrintfile: jest.fn(() => Promise.resolve(Buffer.from('upscaled'))),
}));

const { copyOriginalToPrintJpeg, uploadPrintfile, upscalePrintfile } =
  jest.requireMock<{
    copyOriginalToPrintJpeg: jest.Mock;
    uploadPrintfile: jest.Mock;
    upscalePrintfile: jest.Mock;
  }>('../business/utils/printfileUtils');

function toteItem(id: number, attempts?: number): object {
  return {
    id,
    order: { id: 77 },
    internalVariant: MerchInternalVariant.TOTE_BAG_SMALL,
    printfileAttempts: attempts,
    customizationOptions: {
      variant: MerchInternalVariant.TOTE_BAG_SMALL,
      lat: 40.7,
      lng: -74,
      style: 'outline',
    },
  };
}

function printItem(
  id: number,
  colorize: boolean,
  attempts?: number,
  variant: MerchInternalVariant = MerchInternalVariant.PRINT_8X12
): object {
  return {
    id,
    order: { id: 77 },
    internalVariant: variant,
    printfileAttempts: attempts,
    customizationOptions: {
      variant,
      photoIdentifier: `p${id}`,
      colorize,
    },
  };
}

// The metric arrives as a CloudWatch EMF line, so the assertion reads it back the way the agent does.
function expectGiveUpMetric(): void {
  const lines = jest
    .mocked(console.log)
    .mock.calls.map(([line]) => String(line))
    .filter((line) => line.startsWith('{'))
    .map((line) => JSON.parse(line) as Record<string, unknown>);

  expect(lines).toHaveLength(1);
  const { _aws, ...values } = lines[0];
  const aws = _aws as Record<string, unknown>;
  expect(typeof aws.Timestamp).toBe('number');
  delete aws.Timestamp;
  expect(aws).toEqual({
    CloudWatchMetrics: [
      {
        Namespace: 'fourtiesnyc/merch',
        Dimensions: [['Stage']],
        Metrics: [{ Name: 'PrintfileGiveUp', Unit: 'Count' }],
      },
    ],
  });
  expect(typeof values.Stage).toBe('string');
  expect(values.PrintfileGiveUp).toBe(1);
}

describe('renderMerchPrintfiles', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('gives up an exhausted item and renders the rest of the batch', async () => {
    getMany.mockResolvedValue([
      printItem(1, true, MAX_PRINTFILE_ATTEMPTS),
      printItem(2, true),
      toteItem(3),
    ]);
    jest
      .mocked(colorizePhotoAtFullResolution)
      .mockResolvedValue(Buffer.from('jpg'));

    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(update).toHaveBeenCalledWith(1, {
      state: MerchItemState.PRINTFILE_FAILED,
    });
    expect(colorizePhotoAtFullResolution).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(2, {
      state: MerchItemState.READY_FOR_FULFILLMENT,
    });
    expect(renderToteBag).toHaveBeenCalledTimes(1);
  });

  it('names the variant it cannot render rather than asserting it is impossible', async () => {
    const unknown = {
      ...toteItem(5),
      internalVariant: 'tote-bag-large' as MerchInternalVariant,
    };
    getMany.mockResolvedValue([unknown]);

    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(renderToteBag).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(5, {
      printfileError: 'Error: No renderer for variant tote-bag-large',
    });
  });

  it('rejects with a timeout when the work outlasts its slot', async () => {
    await expect(
      withTimeout(0, 'Colorization', new Promise<void>(() => undefined))
    ).rejects.toThrow('Colorization timed out');
  });

  it('logs the cause when the work fails after its slot has ended', async () => {
    let failWork: (e: Error) => void = () => undefined;
    const work = new Promise<void>((_, reject) => {
      failWork = reject;
    });

    await expect(withTimeout(0, 'Colorization', work)).rejects.toThrow(
      'Colorization timed out'
    );
    failWork(new Error('palette down'));
    // Two ticks: one for the rejection to reach the handler, one for it to run.
    await Promise.resolve();
    await Promise.resolve();

    expect(console.error).toHaveBeenCalledWith(
      'Colorization failed after its timeout',
      expect.any(Error)
    );
  });

  it('renders a tote and a print, uploading each with its own extension', async () => {
    getMany.mockResolvedValue([toteItem(1), printItem(2, false)]);
    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(renderToteBag).toHaveBeenCalledTimes(1);
    expect(uploadPrintfile).toHaveBeenCalledWith(1, 'png', expect.any(Buffer));
    expect(copyOriginalToPrintJpeg).toHaveBeenCalledWith(2, 'p2');
    expect(uploadPrintfile).not.toHaveBeenCalledWith(2, expect.anything());
    expect(update).toHaveBeenCalledWith(1, {
      state: MerchItemState.READY_FOR_FULFILLMENT,
    });
    expect(update).toHaveBeenCalledWith(2, {
      state: MerchItemState.READY_FOR_FULFILLMENT,
    });
  });

  it('colorizes a colorized print and uploads the jpeg', async () => {
    getMany.mockResolvedValue([printItem(3, true)]);
    jest
      .mocked(colorizePhotoAtFullResolution)
      .mockResolvedValue(Buffer.from('jpg'));
    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(uploadPrintfile).toHaveBeenCalledWith(3, 'jpg', expect.any(Buffer));
  });

  it.each([
    { colorize: false, source: 'original' },
    { colorize: true, source: 'jpg' },
  ])(
    'upscales a 16×24 print from the $source when colorize is $colorize',
    async ({ colorize, source }) => {
      getMany.mockResolvedValue([
        printItem(
          4,
          colorize,
          undefined,
          MerchInternalVariant.FRAMED_PRINT_16X24_WALL
        ),
      ]);
      jest
        .mocked(colorizePhotoAtFullResolution)
        .mockResolvedValue(Buffer.from('jpg'));
      await renderMerchPrintfiles(TimeRemaining.unlimited());

      expect(upscalePrintfile).toHaveBeenCalledWith(Buffer.from(source), {
        shortSidePx: 4800,
        longSidePx: 7200,
      });
      expect(copyOriginalToPrintJpeg).not.toHaveBeenCalled();
      expect(uploadPrintfile).toHaveBeenCalledWith(
        4,
        'jpg',
        Buffer.from('upscaled')
      );
    }
  );

  it('counts the attempt before calling out, and a failure does not stop other items', async () => {
    getMany.mockResolvedValue([printItem(1, true), printItem(2, false)]);
    jest
      .mocked(colorizePhotoAtFullResolution)
      .mockRejectedValue(new Error('palette down'));
    await renderMerchPrintfiles(TimeRemaining.unlimited());

    const firstUpdate = update.mock.calls[0] as [number, object];
    expect(firstUpdate[0]).toBe(1);
    expect(firstUpdate[1]).toMatchObject({ printfileAttempts: 1 });
    expect(update).toHaveBeenCalledWith(1, {
      printfileError: 'Error: palette down',
    });
    expect(update).toHaveBeenCalledWith(2, {
      state: MerchItemState.READY_FOR_FULFILLMENT,
    });
  });

  it('moves an item to printfile_failed once its attempts are used up', async () => {
    getMany.mockResolvedValue([printItem(1, true, MAX_PRINTFILE_ATTEMPTS)]);
    await renderMerchPrintfiles(TimeRemaining.unlimited());
    expect(colorizePhotoAtFullResolution).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(1, {
      state: MerchItemState.PRINTFILE_FAILED,
    });
    expectGiveUpMetric();
  });

  it('counts an item with no customization as a give-up', async () => {
    const unprintable: { customizationOptions?: unknown } = {
      ...printItem(3, false),
    };
    delete unprintable.customizationOptions;
    getMany.mockResolvedValue([unprintable]);

    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(update).toHaveBeenCalledWith(3, {
      state: MerchItemState.PRINTFILE_FAILED,
    });
    expectGiveUpMetric();
  });

  it('fails a tote that carries print-shaped options instead of rendering NaN', async () => {
    const mismatched = {
      ...toteItem(4),
      customizationOptions: {
        variant: MerchInternalVariant.PRINT_8X12,
        photoIdentifier: 'p4',
        colorize: false,
      },
    };
    getMany.mockResolvedValue([mismatched]);

    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(renderToteBag).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledWith(4, {
      printfileError: 'Error: Tote bag item does not carry tote bag options',
    });
  });

  it('fails a print whose options name a variant that is not a print', async () => {
    const mismatched = {
      ...printItem(6, false),
      customizationOptions: {
        variant: 'mug-large',
        photoIdentifier: 'p6',
        colorize: false,
      },
    };
    getMany.mockResolvedValue([mismatched]);

    await renderMerchPrintfiles(TimeRemaining.unlimited());

    expect(update).toHaveBeenCalledWith(6, {
      printfileError: 'Error: Print item does not carry print options',
    });
  });

  it('leaves an item for the next run when the time remaining does not fit its render', async () => {
    getMany.mockResolvedValue([toteItem(1)]);

    await renderMerchPrintfiles(
      TimeRemaining.forLambda({ getRemainingTimeInMillis: () => 1_000 })
    );

    expect(renderToteBag).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  it('queries only customized items from orders that are not canceled', async () => {
    getMany.mockResolvedValue([]);
    await renderMerchPrintfiles(TimeRemaining.unlimited());
    expect(qb.where).toHaveBeenCalledWith({ state: MerchItemState.CUSTOMIZED });
    expect(qb.andWhere).toHaveBeenCalledWith('order.state != :canceled', {
      canceled: MerchOrderState.CANCELED,
    });
  });
});
