import MerchInternalVariant from '../../enum/MerchInternalVariant';
import required from '../utils/required';
import * as WhccApi from './whccApi';
import {
  BY_CHRISTMAS_SUFFIX,
  CHRISTMAS_SEASON_ENDS_AT,
  CHRISTMAS_SEASON_STARTS_AT,
  LAST_ORDER_AT,
  NOT_GUARANTEED_BY_CHRISTMAS_SUFFIX,
} from './whccChristmasShipping';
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

it.each([
  ['with a surcharge', () => Promise.resolve('16.75'), 1450 + 1675],
  ['without a surcharge', () => Promise.resolve(undefined), 1450],
  [
    'whose quote fails',
    () => Promise.reject(new Error('timed out')),
    undefined,
  ],
])('prices an option %s as WHCC reports it', async (_, minimum, amount) => {
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const usd = (value: string): { value: string; code: string } => ({
    value,
    code: 'USD',
  });
  calculate.mockImplementation(async ({ shipping }) => {
    const value =
      shipping.priority === 'dropship_expedited' ? await minimum() : undefined;
    return {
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
      totalPrice: {
        ...usd('0'),
        subtotals: { surcharges: { minimum: value ? usd(value) : null } },
      },
    };
  });

  const options = await quoteWhccShipping([
    {
      variant: MerchInternalVariant.PRINT_4X6,
      quantity: 1,
      print: { photoIdentifier: 'a' },
    },
  ]);

  const amountOf = (priority: string): number | undefined =>
    options.find(
      (o) =>
        o.shipping_rate_data?.metadata?.[WHCC_SHIPPING_METHOD_METADATA_KEY] ===
        priority
    )?.shipping_rate_data?.fixed_amount?.amount;
  expect(amountOf('dropship_lowest_cost')).toBe(995);
  expect(amountOf('dropship_expedited')).toBe(amount);
});

const photo = required(LAST_ORDER_AT['photo-print'], 'photo-print dates');
const framed = required(LAST_ORDER_AT['framed-print'], 'framed-print dates');
const justBefore = (d: Date): Date => new Date(d.getTime() - 1);
const justAfter = (d: Date): Date => new Date(d.getTime() + 1);
const PHOTO = [MerchInternalVariant.PRINT_4X6];
const FRAMED = [MerchInternalVariant.FRAMED_PRINT_8X12_WALL];
const BY = BY_CHRISTMAS_SUFFIX;
const LATE = NOT_GUARANTEED_BY_CHRISTMAS_SUFFIX;

// Suffixes for Economy, Expedited, Standard One-Day and Priority One-Day.
it.each([
  [
    'before the season',
    PHOTO,
    justBefore(CHRISTMAS_SEASON_STARTS_AT),
    ['', '', '', ''],
  ],
  ['on the last standard day', PHOTO, photo.standard, [BY, BY, BY, BY]],
  [
    'after the last standard day',
    PHOTO,
    justAfter(photo.standard),
    [LATE, LATE, BY, BY],
  ],
  [
    'after the last framed one-day day',
    FRAMED,
    justAfter(framed.oneDay),
    [LATE, LATE, LATE, LATE],
  ],
  [
    'for a mixed cart after the framed one-day day',
    [...PHOTO, ...FRAMED],
    justAfter(framed.oneDay),
    [LATE, LATE, LATE, LATE],
  ],
  [
    'after the last photo one-day day',
    PHOTO,
    justAfter(photo.oneDay),
    [LATE, LATE, LATE, LATE],
  ],
  [
    'after the season',
    PHOTO,
    justAfter(CHRISTMAS_SEASON_ENDS_AT),
    ['', '', '', ''],
  ],
])(
  'marks whether options arrive by Christmas %s',
  async (_, variants, now, suffixes) => {
    const labels = [
      ['dropship_lowest_cost', 'Economy'],
      ['dropship_expedited', 'Expedited'],
      ['dropship_one_day_standard', 'Standard One-Day'],
      ['dropship_one_day_priority', 'Priority One-Day'],
    ];
    calculate.mockResolvedValue({
      validation: { isValidForSubmit: true },
      options: {
        shipping: labels.map(([priority, label]) => ({
          priority,
          label,
          price: { value: '9.95', code: 'USD' },
        })),
      },
    });

    const options = await quoteWhccShipping(
      variants.map((variant, i) => ({
        variant,
        quantity: 1,
        print: { photoIdentifier: String(i) },
      })),
      now
    );

    expect(options.map((o) => o.shipping_rate_data?.display_name)).toEqual(
      labels.map(([, label], i) => label + suffixes[i])
    );
  }
);
