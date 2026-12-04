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
  const usd = (value: string): { value: string; code: string } => ({
    value,
    code: 'USD',
  });
  const expeditedQuote = (surcharges: object): Promise<WhccApi.Calculation> =>
    Promise.resolve({
      validation: { isValidForSubmit: true },
      totalPrice: { ...usd('35.38'), subtotals: { surcharges } },
    });

  // Prices by priority, quoting Expedited's surcharge with the given response.
  async function quote(
    expedited: () => Promise<WhccApi.Calculation>
  ): Promise<Record<string, number | undefined>> {
    calculate.mockImplementation((request) =>
      request.shipping.priority === 'dropship_expedited'
        ? expedited()
        : Promise.resolve({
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
              ],
            },
          })
    );
    const options = await quoteWhccShipping([
      {
        variant: MerchInternalVariant.PRINT_4X6,
        quantity: 1,
        print: { photoIdentifier: 'a' },
      },
    ]);
    return Object.fromEntries(
      options.map((o): [string, number | undefined] => [
        String(
          o.shipping_rate_data?.metadata?.[WHCC_SHIPPING_METHOD_METADATA_KEY]
        ),
        o.shipping_rate_data?.fixed_amount?.amount,
      ])
    );
  }

  it.each([
    ['a surcharge', { minimum: usd('16.75') }, 1450 + 1675],
    ['a null surcharge', { minimum: null }, 1450],
  ])(
    'prices an upgraded option at its shipping plus %s',
    async (_, surcharges, amount) => {
      expect(await quote(() => expeditedQuote(surcharges))).toEqual({
        dropship_lowest_cost: 995,
        dropship_expedited: amount,
      });
    }
  );

  it.each([
    ['is missing', () => expeditedQuote({})],
    ['fails', () => Promise.reject(new Error('WHCC timed out'))],
  ])(
    'drops an option whose surcharge cannot be quoted: the surcharge %s',
    async (_, expedited) => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      expect(await quote(expedited)).toEqual({ dropship_lowest_cost: 995 });
    }
  );
});
