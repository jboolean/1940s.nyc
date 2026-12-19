import { expect, Page, test } from '@playwright/test';
import {
  CHRISTMAS_DEADLINE_PASSED_NOTE,
  CHRISTMAS_NOTE_END,
  CHRISTMAS_NOTE_START,
  CHRISTMAS_SHIPPING_DEADLINE,
  ORDER_FOR_CHRISTMAS_NOTE,
} from '../src/screens/App/screens/PrintModal/utils/christmasShipping';
import { expectStripeRedirect, url } from './helpers';

const PHOTO_1940 = 'nynyma_rec0040_1_00581_0063';
const PHOTO_1980 = 'nynyma_rec0040_1_00581_0064';
const PHOTO_HASH = '#17.5/40.729011/-74.005661';

const PRODUCTS = [
  { variant: 'print-4x6', label: '4×6 print', priceAmount: 900 },
  { variant: 'print-8x12', label: '8×12 print', priceAmount: 1900 },
  {
    variant: 'framed-print-8x12-wall',
    label: '8×12 framed wall print',
    priceAmount: 5900,
    description: 'Framed in gallery fine black moulding.',
    frame: {
      moulding: 'gallery_fine_black',
      printShortSideInches: 8,
      printLongSideInches: 12,
    },
  },
  {
    variant: 'framed-print-5x7-easel',
    label: '5×7 framed tabletop print',
    priceAmount: 3900,
    description: 'Stands on a desk or table.',
    frame: {
      moulding: 'gallery_fine_black',
      printShortSideInches: 5,
      printLongSideInches: 7,
    },
  },
];

const CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/cs_test_print';

async function stubPrintApi(page: Page, identifier: string): Promise<void> {
  await page.route(`**/photos/${identifier}`, (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        identifier,
        collection: identifier === PHOTO_1980 ? '1980' : '1940',
        address: '1 Main St',
        borough: 'Manhattan',
        effectiveGeocode: {
          method: 'lookup',
          lngLat: { lng: -74.005661, lat: 40.729011 },
        },
      }),
    })
  );
  await page.route('**/print-checkout/available-products', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(PRODUCTS),
    })
  );
  await page.route('**/stories*', (route) =>
    route.fulfill({ contentType: 'application/json', body: '{"items":[]}' })
  );
}

async function openPrintModal(page: Page, identifier: string): Promise<void> {
  await stubPrintApi(page, identifier);
  await page.goto(
    url(`/map/photo/${identifier}`, {
      noWelcome: true,
      noTipJar: true,
      hash: PHOTO_HASH,
    })
  );
  await page.locator('[data-testid="viewer-pane"]').hover();
  await page.locator('[data-testid="order-print-button"]').click();
  await expect(page.locator('[data-testid="print-modal"]')).toBeVisible();
}

async function stubCheckoutSession(page: Page, delayMs = 0): Promise<void> {
  await page.route('**/print-checkout/session', async (route) => {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ sessionId: 'cs_test_print', url: CHECKOUT_URL }),
    });
  });
}

test('print modal — the product select fits the longest label and shows keyboard focus', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);

  const select = page.locator('[data-testid="print-product-select"]');
  await select.selectOption('framed-print-8x12-wall');
  const widestLabelFits = await select.evaluate((element) => {
    const el = element as HTMLSelectElement;
    const style = getComputedStyle(el);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const widest = Math.max(
      ...[...el.options].map((option) => context.measureText(option.text).width)
    );
    const contentWidth =
      el.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    return widest <= contentWidth;
  });
  expect(widestLabelFits).toBe(true);

  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    const isFocused = await select.evaluate(
      (el) => el === document.activeElement
    );
    if (isFocused) break;
  }
  await expect(select).toBeFocused();
  const outlineWidth = await select.evaluate(
    (el) => getComputedStyle(el).outlineWidth
  );
  expect(outlineWidth).not.toBe('0px');
});

test('print modal — the framed print shows its description and the photo in a frame', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);

  const select = page.locator('[data-testid="print-product-select"]');
  const preview = page.locator('[data-testid="framed-photo-preview"]');
  const description = page.locator('[data-testid="print-product-description"]');
  await select.selectOption('print-8x12');
  await expect(preview).toHaveCount(0);
  await expect(description).toHaveCount(0);

  await select.selectOption('framed-print-8x12-wall');
  await expect(description).toHaveText(
    'Framed in gallery fine black moulding.'
  );
  await expect(preview).toBeVisible();

  // The photo is the whole 8-inch-wide print. The frame reaches 9/16 inch past it on each side,
  // and its 3/4-inch face covers the last 3/16 inch of the print.
  const thumbnail = page.locator('[data-testid="print-thumbnail"]');
  await expect(thumbnail).toBeVisible();
  const img = (await thumbnail.boundingBox())!;
  const framed = (await preview.boundingBox())!;
  const inch = Math.min(img.width, img.height) / 8;
  expect(framed.width - img.width).toBeCloseTo(2 * (9 / 16) * inch, 0);
  expect(framed.height - img.height).toBeCloseTo(2 * (9 / 16) * inch, 0);
  const topSide = (await page
    .locator('[data-testid="framed-photo-side-top"]')
    .boundingBox())!;
  expect(topSide.height).toBeCloseTo((3 / 4) * inch, 0);
});

test('print modal — the tabletop print draws the same moulding to the scale of a 5×7 print', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);

  const select = page.locator('[data-testid="print-product-select"]');
  const preview = page.locator('[data-testid="framed-photo-preview"]');
  await select.selectOption('framed-print-5x7-easel');
  await expect(
    page.locator('[data-testid="print-product-description"]')
  ).toHaveText('Stands on a desk or table.');
  await expect(preview).toBeVisible();

  // The frame is the same width in inches as on the 8×12, so it takes up more of a 5-inch print.
  const thumbnail = page.locator('[data-testid="print-thumbnail"]');
  await expect(thumbnail).toBeVisible();
  const img = (await thumbnail.boundingBox())!;
  const framed = (await preview.boundingBox())!;
  const inch = Math.min(img.width, img.height) / 5;
  expect(Math.max(img.width, img.height) / inch).toBeCloseTo(7, 1);
  expect(framed.width - img.width).toBeCloseTo(2 * (9 / 16) * inch, 0);
  expect(framed.height - img.height).toBeCloseTo(2 * (9 / 16) * inch, 0);
  const topSide = (await page
    .locator('[data-testid="framed-photo-side-top"]')
    .boundingBox())!;
  expect(topSide.height).toBeCloseTo((3 / 4) * inch, 0);
});

test('print modal — a 1980s photo sizes the modal to its content', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1980);

  await expect(page.locator('[data-testid="archives-card"]')).toBeVisible();
  await expect(
    page.locator('[data-testid="print-product-select"]')
  ).toHaveCount(0);
  const modalBox = await page
    .locator('[data-testid="print-modal"]')
    .boundingBox();
  expect(modalBox?.height).toBeLessThan(400);
});

test('print modal — the 8×12 print is selected when the modal opens', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);

  await expect(
    page.locator('[data-testid="print-product-select"]')
  ).toHaveValue('print-8x12');
});

test('print modal — the product, quantity and colorize options set the order', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);

  const total = page.locator('[data-testid="print-total"]');
  await expect(total).toHaveText('$19');

  await page
    .locator('[data-testid="print-product-select"]')
    .selectOption('framed-print-8x12-wall');
  await expect(total).toHaveText('$59');

  await page.locator('[data-testid="print-quantity-input"]').fill('3');
  await expect(total).toHaveText('$177');

  const colorize = page.locator('[data-testid="print-colorize-checkbox"]');
  await expect(colorize).not.toBeChecked();
  await colorize.check();
  await expect(colorize).toBeChecked();
});

const JUST_BEFORE_CHRISTMAS_NOTE_START = new Date(
  CHRISTMAS_NOTE_START.getTime() - 1
);

for (const { name, now, note } of [
  {
    name: 'is hidden before its start date',
    now: JUST_BEFORE_CHRISTMAS_NOTE_START,
    note: null,
  },
  {
    name: 'asks for one day shipping from its start date',
    now: CHRISTMAS_NOTE_START,
    note: ORDER_FOR_CHRISTMAS_NOTE,
  },
  {
    name: 'says the deadline passed from the shipping deadline',
    now: CHRISTMAS_SHIPPING_DEADLINE,
    note: CHRISTMAS_DEADLINE_PASSED_NOTE,
  },
  { name: 'is hidden from its end date', now: CHRISTMAS_NOTE_END, note: null },
]) {
  test(`print modal — the Christmas shipping note ${name}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(now);
    await openPrintModal(page, PHOTO_1940);

    const shippingNote = page.locator(
      '[data-testid="print-christmas-shipping-note"]'
    );
    await expect(page.locator('[data-testid="print-total"]')).toBeVisible();
    if (note) {
      await expect(shippingNote).toHaveText(note);
    } else {
      await expect(shippingNote).toHaveCount(0);
    }
  });
}

test('print modal — checkout goes to Stripe', async ({ page }) => {
  await openPrintModal(page, PHOTO_1940);
  await stubCheckoutSession(page);

  await page.locator('[data-testid="print-checkout-button"]').click();
  await expectStripeRedirect(page);
});

test('print modal — closing while the session is created does not go to Stripe', async ({
  page,
}) => {
  await openPrintModal(page, PHOTO_1940);
  await stubCheckoutSession(page, 1000);

  const sessionCreated = page.waitForResponse('**/print-checkout/session');
  await page.locator('[data-testid="print-checkout-button"]').click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.locator('[data-testid="print-modal"]')).toBeHidden();

  await sessionCreated;
  await page.waitForTimeout(1000);
  expect(page.url()).not.toContain('stripe.com');
});

test('print modal — returning from Stripe shows the order placed screen', async ({
  page,
}) => {
  await stubPrintApi(page, PHOTO_1940);
  await page.goto(
    url(`/map/photo/${PHOTO_1940}`, {
      noWelcome: true,
      noTipJar: true,
      extra: `printSuccess=${encodeURIComponent(PHOTO_HASH)}`,
      hash: PHOTO_HASH,
    })
  );

  await expect(
    page.locator('[data-testid="print-order-placed"]')
  ).toBeVisible();
});

for (const section of ['map', 'stories']) {
  test(`print modal — opens via ?openOrderPrint on /${section}`, async ({
    page,
  }) => {
    await stubPrintApi(page, PHOTO_1940);
    await page.goto(
      url(`/${section}/photo/${PHOTO_1940}`, {
        extra: 'openOrderPrint',
        hash: PHOTO_HASH,
      })
    );

    await expect(page.locator('[data-testid="print-modal"]')).toBeVisible();
    await expect(page).toHaveURL(
      new URL(`/${section}/photo/${PHOTO_1940}${PHOTO_HASH}`, page.url()).href
    );
    await expect(page.locator('[data-testid="welcome-modal"]')).toBeHidden();
  });
}
