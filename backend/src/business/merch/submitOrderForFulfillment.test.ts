import { AppDataSource } from '../../createConnection';
import MerchOrderState from '../../enum/MerchOrderState';
import MerchProvider from '../../enum/MerchProvider';
import TimeRemaining from '../utils/TimeRemaining';
import { submitOrderForFulfillment } from './MerchOrderService';

const time = TimeRemaining.unlimited();

jest.mock('../email/EmailService', () => ({
  __esModule: true,
  default: { sendTemplateEmail: jest.fn() },
}));

jest.mock('../users/UserService', () => ({
  getUser: jest.fn(() => Promise.resolve({ id: 1 })),
  createMagicLinkUrl: jest.fn(() => 'http://dev.1940s.nyc:3000/orders'),
}));

jest.mock('../utils/printfulApi', () => ({}));

const retrieveCheckoutSession = jest.fn();
const updatePaymentIntent = jest.fn();

jest.mock('../../third-party/stripe', () => ({
  __esModule: true,
  default: {
    checkout: {
      sessions: {
        retrieve: (...args: unknown[]): unknown =>
          retrieveCheckoutSession(...args),
      },
    },
    paymentIntents: {
      update: (...args: unknown[]): unknown => updatePaymentIntent(...args),
    },
  },
}));

const submitOrderForFulfillmentToProvider = jest.fn();
const cancelSubmittedOrderOnProvider = jest.fn();

jest.mock('./providers/getFulfillmentProvider', () => ({
  __esModule: true,
  default: () => ({
    requiresReview: true,
    submitOrderForFulfillment: submitOrderForFulfillmentToProvider,
    cancelSubmittedOrder: cancelSubmittedOrderOnProvider,
  }),
  selectProviderForItems: () => 'prodigi',
}));

interface FakeOrder {
  id: number;
  stripeCheckoutSessionId: string;
  provider: MerchProvider;
  state: MerchOrderState;
  providerOrderId: string | null;
}

// Models only what submitOrderForFulfillment uses: a conditional UPDATE is a match on the where
// criteria followed by a patch, and the affected count is how many rows matched.
jest.mock('../../createConnection', () => {
  const rows: FakeOrder[] = [];

  const repository = {
    findOneByOrFail: ({ id }: { id: number }): Promise<FakeOrder> => {
      const row = rows.find((r) => r.id === id);
      return row
        ? Promise.resolve(row)
        : Promise.reject(new Error(`no order ${id}`));
    },
    update: (
      id: number,
      patch: Partial<FakeOrder>
    ): Promise<{ affected: number }> => {
      const row = rows.find((r) => r.id === id);
      if (!row) {
        return Promise.resolve({ affected: 0 });
      }
      Object.assign(row, patch);
      return Promise.resolve({ affected: 1 });
    },
    createQueryBuilder: () => {
      let criteria: Partial<FakeOrder> = {};
      let patch: Partial<FakeOrder> = {};
      const builder = {
        update: () => builder,
        set: (values: Partial<FakeOrder>) => {
          patch = values;
          return builder;
        },
        where: (values: Partial<FakeOrder>) => {
          criteria = values;
          return builder;
        },
        execute: (): Promise<{ affected: number }> => {
          const matches = rows.filter((row) =>
            Object.entries(criteria).every(
              ([key, value]) => row[key as keyof FakeOrder] === value
            )
          );
          for (const row of matches) {
            Object.assign(row, patch);
          }
          return Promise.resolve({ affected: matches.length });
        },
      };
      return builder;
    },
  };

  return {
    AppDataSource: {
      getRepository: () => repository,
      __rows: rows,
    },
    default: () => Promise.resolve(),
  };
});

const rows = (AppDataSource as unknown as { __rows: FakeOrder[] }).__rows;

function addOrder(state: MerchOrderState): FakeOrder {
  const row: FakeOrder = {
    id: rows.length + 1,
    stripeCheckoutSessionId: 'cs_1',
    provider: MerchProvider.PRODIGI,
    state,
    providerOrderId: null,
  };
  rows.push(row);
  return row;
}

beforeEach(() => {
  rows.length = 0;
  submitOrderForFulfillmentToProvider.mockReset();
  submitOrderForFulfillmentToProvider.mockResolvedValue({
    providerOrderId: 'prodigi_1',
  });
  cancelSubmittedOrderOnProvider.mockReset();
  retrieveCheckoutSession.mockReset();
  retrieveCheckoutSession.mockResolvedValue({
    payment_intent: { id: 'pi_1', metadata: { 'fulfillment-currency': 'USD' } },
  });
  updatePaymentIntent.mockReset();
  cancelSubmittedOrderOnProvider.mockResolvedValue(undefined);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

it('does not reach the printer for an order canceled before submission', async () => {
  const order = addOrder(MerchOrderState.CANCELED);

  await submitOrderForFulfillment(order.id, time);

  expect(submitOrderForFulfillmentToProvider).not.toHaveBeenCalled();
  expect(order.state).toBe(MerchOrderState.CANCELED);
  expect(order.providerOrderId).toBeNull();
});

it('does not reach the printer for an order that is already submitted', async () => {
  const order = addOrder(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);

  await submitOrderForFulfillment(order.id, time);

  expect(submitOrderForFulfillmentToProvider).not.toHaveBeenCalled();
  expect(order.state).toBe(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);
});

it('does not reach the printer for an order still awaiting review', async () => {
  const order = addOrder(MerchOrderState.PENDING_SUBMISSION);

  await submitOrderForFulfillment(order.id, time);

  expect(submitOrderForFulfillmentToProvider).not.toHaveBeenCalled();
  expect(order.state).toBe(MerchOrderState.PENDING_SUBMISSION);
});

it('submits an approved order and records the printer id', async () => {
  const order = addOrder(MerchOrderState.APPROVED);

  await submitOrderForFulfillment(order.id, time);

  expect(submitOrderForFulfillmentToProvider).toHaveBeenCalledWith(
    expect.anything(),
    time
  );
  expect(order.state).toBe(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);
  expect(order.providerOrderId).toBe('prodigi_1');
});

it('calls the printer once when two submitters race for the same order', async () => {
  const order = addOrder(MerchOrderState.APPROVED);
  let release: () => void = () => undefined;
  submitOrderForFulfillmentToProvider.mockImplementation(
    () =>
      new Promise((resolve) => {
        release = () => resolve({ providerOrderId: 'prodigi_1' });
      })
  );

  const first = submitOrderForFulfillment(order.id, time);
  await new Promise((resolve) => setTimeout(resolve, 0));
  await submitOrderForFulfillment(order.id, time);
  release();
  await first;

  expect(submitOrderForFulfillmentToProvider).toHaveBeenCalledTimes(1);
  expect(order.state).toBe(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);
});

it('releases the claim so a failed submission is retried', async () => {
  const order = addOrder(MerchOrderState.APPROVED);
  submitOrderForFulfillmentToProvider.mockRejectedValueOnce(
    new Error('prodigi is down')
  );

  await expect(submitOrderForFulfillment(order.id, time)).rejects.toThrow(
    'prodigi is down'
  );
  expect(order.state).toBe(MerchOrderState.APPROVED);

  await submitOrderForFulfillment(order.id, time);
  expect(submitOrderForFulfillmentToProvider).toHaveBeenCalledTimes(2);
  expect(order.state).toBe(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);
});

it('cancels at the printer when the order is canceled mid-submission', async () => {
  const order = addOrder(MerchOrderState.APPROVED);
  const error = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);
  submitOrderForFulfillmentToProvider.mockImplementation(() => {
    order.state = MerchOrderState.CANCELED;
    return Promise.resolve({ providerOrderId: 'prodigi_1' });
  });

  await submitOrderForFulfillment(order.id, time);

  expect(order.state).toBe(MerchOrderState.CANCELED);
  expect(order.providerOrderId).toBe('prodigi_1');
  expect(cancelSubmittedOrderOnProvider).toHaveBeenCalledTimes(1);
  expect(error).not.toHaveBeenCalled();
});

it('raises when the printer cannot cancel an order canceled mid-submission', async () => {
  const order = addOrder(MerchOrderState.APPROVED);
  const error = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);
  submitOrderForFulfillmentToProvider.mockImplementation(() => {
    order.state = MerchOrderState.CANCELED;
    return Promise.resolve({ providerOrderId: 'prodigi_1' });
  });
  cancelSubmittedOrderOnProvider.mockRejectedValue(new Error('too late'));

  await submitOrderForFulfillment(order.id, time);

  expect(order.state).toBe(MerchOrderState.CANCELED);
  expect(order.providerOrderId).toBe('prodigi_1');
  expect(error).toHaveBeenCalledWith(
    expect.stringContaining('order 1 was canceled')
  );
});

const costs = {
  currency: 'USD',
  product: '11.00',
  shipping: '6.85',
  tax: '0.00',
};

it.each([
  ['once the order is submitted', false],
  ['when a printer callback marked it submitted first', true],
])(
  "records the printer's costs on the payment intent %s",
  async (_name, callbackFirst) => {
    const order = addOrder(MerchOrderState.APPROVED);
    submitOrderForFulfillmentToProvider.mockImplementation(() => {
      if (callbackFirst) {
        order.state = MerchOrderState.SUBMITTED_FOR_FULFILLMENT;
      }
      return Promise.resolve({ providerOrderId: 'prodigi_1', costs });
    });

    await submitOrderForFulfillment(order.id, time);

    expect(updatePaymentIntent).toHaveBeenCalledWith(
      'pi_1',
      {
        metadata: {
          'fulfillment-product-cost': '11.00',
          'fulfillment-shipping-cost': '6.85',
          'fulfillment-tax': '0.00',
        },
      },
      expect.anything()
    );
  }
);

it('keeps the order submitted when Stripe fails', async () => {
  const order = addOrder(MerchOrderState.APPROVED);
  const error = jest
    .spyOn(console, 'error')
    .mockImplementation(() => undefined);
  submitOrderForFulfillmentToProvider.mockResolvedValue({
    providerOrderId: 'prodigi_1',
    costs,
  });
  retrieveCheckoutSession.mockRejectedValue(new Error('stripe is down'));

  await submitOrderForFulfillment(order.id, time);

  expect(order.state).toBe(MerchOrderState.SUBMITTED_FOR_FULFILLMENT);
  expect(error).toHaveBeenCalledWith(
    expect.stringContaining('[merch-alert]'),
    expect.any(Error)
  );
});
