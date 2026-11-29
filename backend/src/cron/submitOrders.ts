import { In, IsNull, LessThan, Or } from 'typeorm';
import * as MerchOrderService from '../business/merch/MerchOrderService';
import getFulfillmentProvider, {
  getProvidersWithoutReview,
  getProvidersWithStatusSync,
} from '../business/merch/providers/getFulfillmentProvider';
import type TimeRemaining from '../business/utils/TimeRemaining';
import { AppDataSource } from '../createConnection';
import MerchOrder from '../entities/MerchOrder';
import MerchOrderFulfillmentState from '../enum/MerchOrderFulfillmentState';
import MerchOrderState from '../enum/MerchOrderState';

// An allowance for a submission and recording its costs on Stripe, not a measured maximum: WHCC
// stops itself when the time remaining runs out, but the Prodigi and Printful clients have no
// request timeout.
const SUBMIT_WORST_CASE_MS = 60_000;
// One status read from the printer.
const STATUS_READ_WORST_CASE_MS = 15_000;
// A status read and recording any costs it reports, so a started sync always has time to record them.
const SYNC_WORST_CASE_MS =
  STATUS_READ_WORST_CASE_MS + MerchOrderService.RECORD_COSTS_WORST_CASE_MS;
// Bounds how many printer status reads one run makes, rather than how long it takes.
const SYNC_BATCH_SIZE = 20;
const MAX_SUBMIT_ATTEMPTS = 5;

// Sends reviewed orders, and those of any provider that needs no review, to the printer. A failed
// submission returns to waiting and is retried on later runs until MAX_SUBMIT_ATTEMPTS, after
// which it is left for a person; the admin exceptions page raises it from the first failure.
export async function submitPendingOrders(time: TimeRemaining): Promise<void> {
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
  });

  for (const order of orders) {
    if (!time.hasTimeFor(SUBMIT_WORST_CASE_MS)) {
      break;
    }
    try {
      console.log('[merch] Submitting order', order.id);
      await MerchOrderService.submitOrderForFulfillment(order.id, time);
    } catch (e) {
      console.error(`[merch-alert] failed to submit order ${order.id}`, e);
    }
  }
}

// Catches missed callbacks. Also the only status update when the printer cannot reach us (local dev).
export async function syncSubmittedOrders(time: TimeRemaining): Promise<void> {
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
    .limit(SYNC_BATCH_SIZE)
    .getMany();

  for (const order of orders) {
    if (!time.hasTimeFor(SYNC_WORST_CASE_MS)) {
      break;
    }
    const providerOrderId = order.providerOrderId as string;
    try {
      await getFulfillmentProvider(order.provider).syncSubmittedOrder?.(
        providerOrderId,
        time
      );
      // Touch the row so orders are visited in turn.
      await repository.update(order.id, { updatedAt: new Date() });
    } catch (e) {
      console.error(`[merch] Failed to sync order ${order.id}`, e);
    }
  }
}
