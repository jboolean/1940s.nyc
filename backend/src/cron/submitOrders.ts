import { In, IsNull, LessThan, Or } from 'typeorm';
import * as MerchOrderService from '../business/merch/MerchOrderService';
import getFulfillmentProvider, {
  getProvidersWithoutReview,
  getProvidersWithStatusSync,
} from '../business/merch/providers/getFulfillmentProvider';
import { AppDataSource } from '../createConnection';
import MerchOrder from '../entities/MerchOrder';
import MerchOrderFulfillmentState from '../enum/MerchOrderFulfillmentState';
import MerchOrderState from '../enum/MerchOrderState';

// The merch cron shares one 300s Lambda timeout across its steps, and rendering can take
// 2 items x 90s = 180s. One order at WHCC's 20s budget brings that to 200s, leaving about 100s for
// the status sync, startup and printers without a submit budget. The next order waits for the
// next run five minutes later.
const LIMIT = 1;
const MAX_SUBMIT_ATTEMPTS = 5;

// Sends reviewed orders, and those of any provider that needs no review, to the printer. A failed
// submission returns to waiting and is retried on later runs until MAX_SUBMIT_ATTEMPTS, after
// which it is left for a person; the admin exceptions page raises it from the first failure.
export async function submitPendingOrders(): Promise<void> {
  const underLimit = Or(IsNull(), LessThan(MAX_SUBMIT_ATTEMPTS));
  const orders = await AppDataSource.getRepository(MerchOrder).find({
    where: [
      { state: MerchOrderState.APPROVED, submitAttempts: underLimit },
      {
        provider: In(getProvidersWithoutReview()),
        state: MerchOrderState.PENDING_SUBMISSION,
        submitAttempts: underLimit,
      },
    ],
    order: { updatedAt: 'ASC' },
    take: LIMIT,
  });

  for (const order of orders) {
    try {
      console.log('[merch] Submitting order', order.id);
      await MerchOrderService.submitOrderForFulfillment(order.id);
    } catch (e) {
      console.error(`[merch-alert] failed to submit order ${order.id}`, e);
    }
  }
}

// Catches missed callbacks. Also the only status update when the printer cannot reach us (local dev).
export async function syncSubmittedOrders(): Promise<void> {
  const repository = AppDataSource.getRepository(MerchOrder);
  const orders = await repository
    .createQueryBuilder('order')
    .where({
      provider: In(getProvidersWithStatusSync()),
      state: In([MerchOrderState.SUBMITTED_FOR_FULFILLMENT]),
    })
    .andWhere('order.provider_order_id is not null')
    .andWhere(
      '(order.fulfillment_state is null or order.fulfillment_state not in (:...done))',
      {
        done: [
          MerchOrderFulfillmentState.FULFILLED,
          MerchOrderFulfillmentState.CANCELED,
        ],
      }
    )
    .orderBy('order.updatedAt', 'ASC')
    .limit(20)
    .getMany();

  for (const order of orders) {
    const providerOrderId = order.providerOrderId as string;
    try {
      await getFulfillmentProvider(order.provider).syncSubmittedOrder?.(
        providerOrderId
      );
      // Touch the row so orders are visited in turn.
      await repository.update(order.id, { updatedAt: new Date() });
    } catch (e) {
      console.error(`[merch] Failed to sync order ${order.id}`, e);
    }
  }
}
