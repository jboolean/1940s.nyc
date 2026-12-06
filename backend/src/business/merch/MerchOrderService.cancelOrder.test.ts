import MerchOrderState from '../../enum/MerchOrderState';
import MerchProvider from '../../enum/MerchProvider';
import { cancelOrder } from './MerchOrderService';

jest.mock('../email/EmailService', () => ({}));
jest.mock('../users/UserService', () => ({}));
jest.mock('../utils/printfulApi', () => ({}));

const createRefund = jest.fn();

jest.mock('../../third-party/stripe', () => ({
  __esModule: true,
  default: {
    checkout: {
      sessions: {
        retrieve: (): Promise<unknown> =>
          Promise.resolve({ payment_intent: 'pi_1' }),
      },
    },
    refunds: {
      create: (...args: unknown[]): unknown => createRefund(...args),
    },
  },
}));

jest.mock('./providers/getFulfillmentProvider', () => ({
  __esModule: true,
  default: () => ({
    cancelSubmittedOrder: (): Promise<void> => Promise.resolve(),
  }),
}));

const order = {
  id: 7,
  stripeCheckoutSessionId: 'cs_1',
  provider: MerchProvider.PRODIGI,
  state: MerchOrderState.PENDING_SUBMISSION,
};
const save = jest.fn();

jest.mock('../../createConnection', () => ({
  AppDataSource: {
    getRepository: () => ({
      findOneByOrFail: () => Promise.resolve({ ...order }),
      save: (...args: unknown[]): unknown => save(...args),
    }),
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
});

it.each([
  MerchOrderState.PENDING_SUBMISSION,
  MerchOrderState.SUBMITTED_FOR_FULFILLMENT,
])('refunds a %s order in full before canceling it', async (state) => {
  order.state = state;

  await cancelOrder(order.id);

  expect(createRefund).toHaveBeenCalledWith(
    { payment_intent: 'pi_1' },
    expect.objectContaining({ idempotencyKey: 'merch-order-7-cancel-refund' })
  );
  expect(save).toHaveBeenCalledWith(
    expect.objectContaining({ state: MerchOrderState.CANCELED })
  );
  expect(createRefund.mock.invocationCallOrder[0]).toBeLessThan(
    Math.max(...save.mock.invocationCallOrder)
  );
});
