import MerchInternalVariant from '../../enum/MerchInternalVariant';
import * as WhccApi from './whccApi';
import {
  quoteWhccShipping,
  WHCC_SHIPPING_METHOD_METADATA_KEY,
} from './whccShipping';

jest.mock('./whccApi');

const createConfiguredProducts = jest.mocked(WhccApi.createConfiguredProducts);
const calculate = jest.mocked(WhccApi.calculate);

beforeEach(() => {
  jest.resetAllMocks();
  // WHCC returns the products of a create call in any order, here reversed.
  createConfiguredProducts.mockImplementation((products) =>
    Promise.resolve({
      items: products
        .map((p) => ({
          configuredProductId: `CF_${p.images?.[0].url}`,
          status: 'ready' as const,
        }))
        .reverse(),
    })
  );
  calculate.mockResolvedValue({
    validation: { isValidForSubmit: true },
    options: {
      shipping: [
        {
          priority: 'dropship_lowest_cost',
          label: 'Economy',
          price: { value: '9.95', code: 'USD' },
        },
      ],
    },
  });
});

it('quotes each variant with its own total quantity', async () => {
  await quoteWhccShipping([
    {
      variant: MerchInternalVariant.PRINT_4X6,
      quantity: 2,
      print: { photoIdentifier: 'a' },
    },
    {
      variant: MerchInternalVariant.PRINT_8X12,
      quantity: 5,
      print: { photoIdentifier: 'b' },
    },
    {
      variant: MerchInternalVariant.PRINT_4X6,
      quantity: 1,
      print: { photoIdentifier: 'c' },
    },
  ]);

  expect(calculate.mock.calls[0][0].items).toEqual([
    {
      configuredProductId: 'CF_https://photos.1940s.nyc/jpg/a.jpg',
      quantity: 3,
    },
    {
      configuredProductId: 'CF_https://photos.1940s.nyc/jpg/b.jpg',
      quantity: 5,
    },
  ]);
});

describe('shipping prices', () => {
  const ITEM = {
    variant: MerchInternalVariant.PRINT_4X6,
    quantity: 1,
    print: { photoIdentifier: 'a' },
  };
  const usd = (value: string): { value: string; code: string } => ({
    value,
    code: 'USD',
  });

  beforeEach(() => {
    calculate.mockImplementation((request) => {
      switch (request.shipping.priority) {
        case undefined:
          return Promise.resolve({
            validation: { isValidForSubmit: true },
            options: {
              shipping: [
                {
                  priority: 'dropship_lowest_cost',
                  label: 'Economy',
                  price: usd('9.95'),
                },
                {
                  priority: 'dropship_expedited',
                  label: 'Expedited',
                  price: usd('14.50'),
                },
                {
                  priority: 'dropship_one_day_priority',
                  label: 'Priority One-Day',
                  price: usd('26.72'),
                },
              ],
            },
          });
        case 'dropship_expedited':
          return Promise.resolve({
            validation: { isValidForSubmit: true },
            totalPrice: {
              ...usd('35.38'),
              subtotals: { surcharges: { minimum: usd('16.75') } },
            },
          });
        default:
          return Promise.reject(new Error('WHCC timed out'));
      }
    });
  });

  it.each([
    ['dropship_lowest_cost', 995],
    ['dropship_expedited', 1450 + 1675],
    ['dropship_one_day_priority', undefined],
  ])(
    'offers %s at its price plus the minimum surcharge WHCC reports for it',
    async (priority, amount) => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      const options = await quoteWhccShipping([ITEM]);
      const option = options.find(
        (o) =>
          o.shipping_rate_data?.metadata?.[
            WHCC_SHIPPING_METHOD_METADATA_KEY
          ] === priority
      );
      expect(option?.shipping_rate_data?.fixed_amount?.amount).toBe(amount);
    }
  );
});
