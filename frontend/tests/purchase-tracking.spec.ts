import { expect, Page, test } from '@playwright/test';
import { url } from './helpers';

const HASH = '#17.5/40.729011/-74.005661';
const SESSION_ID = 'cs_test_purchase';

function recordPurchases(page: Page): unknown[] {
  const purchases: unknown[] = [];
  page.on('console', async (msg) => {
    const [tag, name, params] = await Promise.all(
      msg.args().map((arg) => arg.jsonValue())
    );
    if (tag === 'recordEvent' && name === 'purchase') purchases.push(params);
  });
  return purchases;
}

for (const { successParam, variant, label, category } of [
  {
    successParam: 'printSuccess=',
    variant: 'print-8x12',
    label: '8×12 print',
    category: 'print',
  },
  {
    successParam: 'printSuccess=cart',
    variant: 'print-4x6',
    label: '4×6 print',
    category: 'print',
  },
  {
    successParam: 'merchSuccess=',
    variant: 'tote-bag-small',
    label: undefined,
    category: 'tote',
  },
]) {
  test(`returning with ${successParam} records the purchase once`, async ({
    page,
  }) => {
    await page.addInitScript(
      (lines) => {
        if (sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        sessionStorage.setItem('pendingPurchase', JSON.stringify(lines));
      },
      [{ variant, label, priceAmount: 2550, quantity: 2 }]
    );
    const purchases = recordPurchases(page);

    await page.goto(
      url('/map', {
        noWelcome: true,
        noTipJar: true,
        extra: `${successParam}&checkoutSessionId=${SESSION_ID}`,
        hash: HASH,
      })
    );

    await expect(
      page.locator('[data-testid="print-order-placed"]')
    ).toBeVisible();
    await expect
      .poll(() => purchases)
      .toEqual([
        {
          currency: 'USD',
          value: 51,
          transaction_id: SESSION_ID,
          items: [
            {
              item_id: variant,
              item_name: label ?? variant,
              item_category: category,
              price: 25.5,
              quantity: 2,
            },
          ],
        },
      ]);
    expect(page.url()).not.toContain('checkoutSessionId');

    await page.reload();
    await expect(
      page.locator('[data-testid="print-order-placed"]')
    ).toHaveCount(0);
    expect(purchases).toHaveLength(1);
  });
}
