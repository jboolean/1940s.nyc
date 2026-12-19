import { BadRequest } from 'http-errors';
import { Brackets } from 'typeorm';
import { AppDataSource } from '../../createConnection';
import MerchCustomizationOptions from '../../entities/MerchCustomizationOptions';
import MerchOrder from '../../entities/MerchOrder';
import MerchOrderItem from '../../entities/MerchOrderItem';
import ShippingAddress from '../../entities/ShippingAddress';
import MerchInternalVariant from '../../enum/MerchInternalVariant';
import MerchItemState from '../../enum/MerchItemState';
import MerchOrderFulfillmentState from '../../enum/MerchOrderFulfillmentState';
import MerchOrderState from '../../enum/MerchOrderState';
import MerchProvider from '../../enum/MerchProvider';
import stripe from '../../third-party/stripe';
import EmailService from '../email/EmailService';
import OrderConfirmationTemplate from '../email/templates/OrderConfirmationTemplate';
import OrderCustomizeTemplate from '../email/templates/OrderCustomizeTemplate';
import { OrderTemplateData } from '../email/templates/OrderEmailTemplateData';
import OrderShippedTemplate from '../email/templates/OrderShippedTemplate';
import * as UserService from '../users/UserService';
import isProduction from '../utils/isProduction';
import type TimeRemaining from '../utils/TimeRemaining';
import { summarizeItems } from './orderSummary';
import type {
  CreatedProviderOrder,
  FulfillmentCosts,
} from './providers/FulfillmentProvider';
import getFulfillmentProvider, {
  getProvidersNeedingReview,
  getProvidersWithoutReview,
} from './providers/getFulfillmentProvider';

const API_BASE = isProduction()
  ? 'http://api.1940s.nyc'
  : 'http://dev.1940s.nyc:3000';

function createOrderEmailTemplateData(order: MerchOrder): OrderTemplateData {
  return {
    orderId: order.id.toString(),
    ordersUrl: UserService.createMagicLinkUrl(
      API_BASE,
      order.userId,
      '/orders'
    ).toString(),
    trackingUrl: order.trackingUrl ?? undefined,
  };
}

export interface NewOrderItem {
  variant: MerchInternalVariant;
  customizationOptions?: MerchCustomizationOptions;
  state?: MerchItemState;
}

// An item that arrives still purchased is one the customer finishes themselves, so the order sends
// the customization email instead of the plain confirmation. Tote bags arrive that way; prints
// arrive fully specified and customized, so a print order gets the confirmation.
function needsCustomization(newItems: NewOrderItem[]): boolean {
  return newItems.some(
    (item) =>
      (item.state ?? MerchItemState.PURCHASED) === MerchItemState.PURCHASED
  );
}

// Stripe's defaults of 80 seconds and two retries would stall a webhook, a scheduled run or an
// admin request.
const STRIPE_REQUEST_OPTIONS = { timeout: 10_000, maxNetworkRetries: 0 };

const ORDER_ID_METADATA_KEY = 'order-id';

// Puts the order number on the payment, so a payment found in Stripe from the customer's receipt
// shows which order it paid for. Never throws: the order is already placed and paid.
async function recordOrderIdOnPayment(
  order: MerchOrder,
  stripePaymentIntentId: string
): Promise<void> {
  try {
    await stripe.paymentIntents.update(
      stripePaymentIntentId,
      { metadata: { [ORDER_ID_METADATA_KEY]: order.id.toString() } },
      STRIPE_REQUEST_OPTIONS
    );
  } catch (e) {
    console.warn(
      `[merch] Could not record order ${order.id} on its Stripe payment`,
      e
    );
  }
}

export async function createMerchOrder(
  userId: number,
  stripeCheckoutSessionId: string,
  // Subscription checkouts have no payment intent.
  stripePaymentIntentId: string | null,
  shippingAddress: ShippingAddress,
  newItems: NewOrderItem[],
  provider: MerchProvider,
  providerShippingMethod?: string
): Promise<MerchOrder> {
  // Stripe can deliver the same completed session more than once.
  const existing = await AppDataSource.getRepository(MerchOrder).findOneBy({
    stripeCheckoutSessionId,
  });
  if (existing) {
    console.warn('Order already exists for checkout session', {
      stripeCheckoutSessionId,
      orderId: existing.id,
    });
    return existing;
  }

  const fulfillmentProvider = getFulfillmentProvider(provider);
  const sendsCustomizationEmail = needsCustomization(newItems);

  const created = await AppDataSource.transaction(
    async (transactionalEntityManager) => {
      const orderRepository =
        transactionalEntityManager.getRepository(MerchOrder);
      let order = new MerchOrder();
      order.userId = userId;
      order.state = MerchOrderState.BUILDING;
      order.provider = provider;
      order.stripeCheckoutSessionId = stripeCheckoutSessionId;
      order.providerShippingMethod = providerShippingMethod ?? null;
      order = await orderRepository.save(order);

      const providerOrder = await fulfillmentProvider.createOrder(
        order.id,
        shippingAddress,
        providerShippingMethod
      );

      order.providerOrderId = providerOrder.providerOrderId;
      order.shippingAddress = shippingAddress;
      order.state = MerchOrderState.BUILDING;
      order.fulfillmentState = providerOrder.fulfillmentState;

      order = await orderRepository.save(order);

      const itemRepository =
        transactionalEntityManager.getRepository(MerchOrderItem);
      const items = newItems.map((newItem) => {
        const item = new MerchOrderItem();
        item.order = order;
        item.internalVariant = newItem.variant;
        if (newItem.customizationOptions) {
          item.customizationOptions = newItem.customizationOptions;
        }
        if (newItem.state) {
          item.state = newItem.state;
        }
        return item;
      });
      await itemRepository.save(items);

      order = await orderRepository.findOneByOrFail({ id: order.id });

      // The tote bag customization email is how the customer finishes their order, so it stays inside
      // the transaction. Other emails are informational and sent after the commit.
      if (sendsCustomizationEmail) {
        const user = await UserService.getUser(userId);
        if (user.email) {
          // There really should be an email at this point, set earlier in the Stripe webhook
          await EmailService.sendTemplateEmail(
            OrderCustomizeTemplate.createTemplatedEmail({
              to: user.email,
              templateContext: createOrderEmailTemplateData(order),
              metadata: {
                orderId: order.id.toString(),
                userId: user.id.toString(),
              },
            })
          );
        }
      }

      return order;
    }
  );

  if (!sendsCustomizationEmail) {
    try {
      const user = await UserService.getUser(userId);
      if (user.email) {
        await EmailService.sendTemplateEmail(
          OrderConfirmationTemplate.createTemplatedEmail({
            to: user.email,
            templateContext: {
              ...createOrderEmailTemplateData(created),
              itemsSummary: summarizeItems(newItems),
            },
            metadata: {
              orderId: created.id.toString(),
              userId: user.id.toString(),
            },
          })
        );
      }
    } catch (e) {
      // The order is already placed and paid; a missing confirmation must not fail it.
      console.error(
        `Failed to send confirmation email for order ${created.id}`,
        e
      );
    }
  }

  if (stripePaymentIntentId) {
    await recordOrderIdOnPayment(created, stripePaymentIntentId);
  }

  return created;
}

export async function createOrderItems(
  order: MerchOrder,
  itemTypes: MerchInternalVariant[]
): Promise<MerchOrderItem[]> {
  const itemRepository = AppDataSource.getRepository(MerchOrderItem);
  const items = itemTypes.map((type) => {
    const item = new MerchOrderItem();
    item.order = order;
    item.internalVariant = type;
    return item;
  });
  return await itemRepository.save(items);
}

const FULFILLMENT_COST_METADATA_KEYS: Record<keyof FulfillmentCosts, string> = {
  currency: 'fulfillment-currency',
  product: 'fulfillment-product-cost',
  shipping: 'fulfillment-shipping-cost',
  tax: 'fulfillment-tax',
};

// A session read and a payment intent update.
export const RECORD_COSTS_WORST_CASE_MS = 2 * STRIPE_REQUEST_OPTIONS.timeout;

// Records what the printer charges on the order's payment intent, writing only values that
// changed, since the status sync reports costs on every pass.
async function writeFulfillmentCosts(
  order: MerchOrder,
  costs: FulfillmentCosts
): Promise<void> {
  const session = await stripe.checkout.sessions.retrieve(
    order.stripeCheckoutSessionId,
    { expand: ['payment_intent'] },
    STRIPE_REQUEST_OPTIONS
  );
  const paymentIntent = session.payment_intent;
  if (!paymentIntent || typeof paymentIntent === 'string') {
    throw new Error('The checkout session has no payment intent');
  }
  const metadata: Record<string, string> = {};
  for (const [field, key] of Object.entries(FULFILLMENT_COST_METADATA_KEYS)) {
    const amount = costs[field as keyof FulfillmentCosts];
    const value = amount === undefined ? undefined : String(amount);
    if (value !== undefined && paymentIntent.metadata[key] !== value) {
      metadata[key] = value;
    }
  }
  if (Object.keys(metadata).length) {
    await stripe.paymentIntents.update(
      paymentIntent.id,
      { metadata },
      STRIPE_REQUEST_OPTIONS
    );
  }
}

// Called by the status sync and printer callbacks, which report costs again on later passes, so a
// failure is left for the next one. Never throws.
export async function onFulfillmentCostsReported(
  order: MerchOrder,
  costs: FulfillmentCosts
): Promise<void> {
  try {
    await writeFulfillmentCosts(order, costs);
  } catch (e) {
    console.warn(
      `[merch] Could not record the printer's costs for order ${order.id} on Stripe`,
      e
    );
  }
}

// The state an order waits in until the submit job sends it to the printer.
function getReadyToSubmitState(provider: MerchProvider): MerchOrderState {
  return getFulfillmentProvider(provider).requiresReview
    ? MerchOrderState.APPROVED
    : MerchOrderState.PENDING_SUBMISSION;
}

// Conditional, so an order canceled while the reviewer was looking at it stays canceled.
export async function approveOrder(orderId: number): Promise<void> {
  const { affected } = await AppDataSource.getRepository(MerchOrder)
    .createQueryBuilder()
    .update(MerchOrder)
    .set({ state: MerchOrderState.APPROVED })
    .where({ id: orderId, state: MerchOrderState.PENDING_SUBMISSION })
    .execute();
  if (!affected) {
    throw new BadRequest('Only an order awaiting review can be approved');
  }
}

export async function submitOrderForFulfillment(
  orderId: number,
  time: TimeRemaining
): Promise<void> {
  const orderRepository = AppDataSource.getRepository(MerchOrder);
  const readyState = getReadyToSubmitState(
    (await orderRepository.findOneByOrFail({ id: orderId })).provider
  );

  // Claim the order before the printer is called, so a cancel that lands first wins and no order
  // the customer was told is canceled gets printed. Only one submitter can hold the claim.
  // An order left in submitting by a submitter that died mid-call is not retried automatically —
  // the printer may already have it — so it is raised on the admin exceptions page instead.
  const { affected: claimed } = await orderRepository
    .createQueryBuilder()
    .update(MerchOrder)
    .set({
      state: MerchOrderState.SUBMITTING,
      submitAttempts: () => 'coalesce(submit_attempts, 0) + 1',
    })
    .where({ id: orderId, state: readyState })
    .execute();
  if (!claimed) {
    console.log('Order was claimed or canceled before submission', orderId);
    return;
  }

  const order = await orderRepository.findOneByOrFail({ id: orderId });

  let providerOrder: CreatedProviderOrder;
  try {
    providerOrder = await getFulfillmentProvider(
      order.provider
    ).submitOrderForFulfillment(
      order,
      time.reserving(RECORD_COSTS_WORST_CASE_MS)
    );
  } catch (e) {
    // Nothing was sent, so release the claim and leave the order to be retried.
    await orderRepository
      .createQueryBuilder()
      .update(MerchOrder)
      .set({ state: readyState })
      .where({ id: orderId, state: MerchOrderState.SUBMITTING })
      .execute();
    throw e;
  }

  // The printer's id is recorded even if the order has moved on, so its order can still be found.
  if (providerOrder.providerOrderId) {
    await orderRepository.update(orderId, {
      providerOrderId: providerOrder.providerOrderId,
    });
  }

  // Still conditional: a cancel or a callback may have won the race while the printer was being
  // called. A callback that already moved the order on means the submission is recorded anyway.
  const { affected: submitted } = await orderRepository
    .createQueryBuilder()
    .update(MerchOrder)
    .set({
      state: MerchOrderState.SUBMITTED_FOR_FULFILLMENT,
      submittedAt: new Date(),
    })
    .where({ id: orderId, state: MerchOrderState.SUBMITTING })
    .execute();
  if (!submitted) {
    const settled = await orderRepository.findOneByOrFail({ id: orderId });
    if (
      settled.state === MerchOrderState.CANCELED &&
      providerOrder.providerOrderId
    ) {
      // The cancel won the race, so the printer has an order nobody asked for. Try to take
      // it back; if the printer will not or cannot, it needs a human.
      const cancelSubmittedOrder = getFulfillmentProvider(
        settled.provider
      ).cancelSubmittedOrder;
      if (cancelSubmittedOrder) {
        try {
          await cancelSubmittedOrder(settled);
        } catch (e) {
          console.error(
            `[merch-alert] order ${orderId} was canceled while the printer was creating it; canceling printer order ${providerOrder.providerOrderId} failed: ${String(
              e
            )}`
          );
        }
      } else {
        console.error(
          `[merch-alert] order ${orderId} was canceled while the printer was creating it; order ${providerOrder.providerOrderId} was created at the printer and needs attention`
        );
      }
    } else if (settled.state !== MerchOrderState.SUBMITTED_FOR_FULFILLMENT) {
      console.error(
        `[merch-alert] order ${orderId} was ${settled.state} while the printer was creating it; order ${providerOrder.providerOrderId} was created at the printer and needs attention`
      );
    }
    if (settled.state !== MerchOrderState.SUBMITTED_FOR_FULFILLMENT) {
      return;
    }
  }

  // Never thrown from here: the order is already at the printer, and failing could get it
  // submitted again. Printful reports costs only now, so a failure needs a person.
  if (providerOrder.costs) {
    try {
      await writeFulfillmentCosts(order, providerOrder.costs);
    } catch (e) {
      console.error(
        `[merch-alert] could not record the printer's costs for order ${orderId} on Stripe`,
        e
      );
    }
  }
}

export async function cancelOrder(orderId: number): Promise<void> {
  const orderRepository = AppDataSource.getRepository(MerchOrder);
  const order = await orderRepository.findOneByOrFail({ id: orderId });

  const provider = getFulfillmentProvider(order.provider);
  if (
    provider.cancelSubmittedOrder &&
    order.state === MerchOrderState.SUBMITTED_FOR_FULFILLMENT &&
    order.fulfillmentState !== MerchOrderFulfillmentState.CANCELED
  ) {
    try {
      await provider.cancelSubmittedOrder(order);
    } catch (e) {
      console.warn('Provider could not cancel order', orderId, e);
      throw new BadRequest('The printer can no longer cancel this order');
    }
    order.fulfillmentState = MerchOrderFulfillmentState.CANCELED;
    await orderRepository.save(order);
  } else if (
    ![
      MerchOrderFulfillmentState.DRAFT,
      MerchOrderFulfillmentState.CANCELED,
      undefined,
    ].includes(order.fulfillmentState ?? undefined)
  ) {
    // In the future we could support canceling in Printful here.
    // Printful has not built canceling into their v2 API yet.
    throw new BadRequest('Cannot cancel order that is already submitted');
  }
  // Gift orders come from tip checkouts, where the gift is a $0 line, so this refunds the whole tip
  // for a one-time gift and throws for a monthly one, whose subscription session has no payment
  // intent. Gifts are off while GIFT_REGISTRY is empty; revisit this if they come back.
  const session = await stripe.checkout.sessions.retrieve(
    order.stripeCheckoutSessionId,
    {},
    STRIPE_REQUEST_OPTIONS
  );
  const paymentIntent = session.payment_intent;
  if (typeof paymentIntent !== 'string') {
    throw new Error('The checkout session has no payment intent');
  }
  await stripe.refunds.create(
    { payment_intent: paymentIntent },
    {
      ...STRIPE_REQUEST_OPTIONS,
      idempotencyKey: `merch-order-${order.id}-cancel-refund`,
    }
  );
  order.state = MerchOrderState.CANCELED;
  await orderRepository.save(order);
}

export async function onPrinterStatusChanged(
  provider: MerchProvider,
  providerOrderId: string,
  newFulfillmentState: MerchOrderFulfillmentState
): Promise<MerchOrder | undefined> {
  const orderRepository = AppDataSource.getRepository(MerchOrder);
  const order = await orderRepository.findOneBy({
    provider,
    providerOrderId,
  });

  if (!order) {
    console.warn(`Order with providerOrderId ${providerOrderId} not found`);
    return undefined;
  }

  if (newFulfillmentState !== order.fulfillmentState) {
    console.log(
      'Order fulfillment state transition',
      order.state,
      '->',
      newFulfillmentState
    );
    order.fulfillmentState = newFulfillmentState;

    // If needed, update the order state based on the fulfillment state
    // Generally the order state is updated directly by this app, but if actions are taken directly in the printer, we need to update the state here
    if (
      [
        MerchOrderState.BUILDING,
        MerchOrderState.PENDING_SUBMISSION,
        MerchOrderState.APPROVED,
        MerchOrderState.SUBMITTING,
      ].includes(order.state)
    ) {
      if (newFulfillmentState === MerchOrderFulfillmentState.CANCELED) {
        order.state = MerchOrderState.CANCELED;
      } else if (newFulfillmentState !== MerchOrderFulfillmentState.DRAFT) {
        // Any state besides draft means it was submitted for fulfillment
        order.state = MerchOrderState.SUBMITTED_FOR_FULFILLMENT;
        order.submittedAt = new Date();
      }
    }
    await orderRepository.save(order);
  }
  return order;
}

export async function onShipmentSent(
  provider: MerchProvider,
  providerOrderId: string,
  trackingUrl: string
): Promise<void> {
  const orderRepository = AppDataSource.getRepository(MerchOrder);
  const order = await orderRepository.findOneBy({
    provider,
    providerOrderId,
  });

  if (!order) {
    console.warn(`Order with providerOrderId ${providerOrderId} not found`);
    return;
  }

  await orderRepository
    .createQueryBuilder()
    .update(MerchOrder)
    .set({ trackingUrl })
    .where({ id: order.id })
    .execute();
  order.trackingUrl = trackingUrl;

  const user = await UserService.getUser(order.userId);
  if (!user.email) {
    return;
  }

  // Two callers can report the same shipment at once: the Prodigi callback and the submission poller.
  // The conditional write to emailed_tracking_url is the claim — whichever caller writes it owns the
  // send — and it doubles as the marker that this shipment has already been emailed about. A caller
  // whose send fails clears its own claim so a retry can have another go.
  // Delivery is at-least-once: a send the provider accepted but never acknowledged clears the claim,
  // and the next retry sends a second copy.
  // Two gaps are accepted here. A crash between the claim and the send skips this email for good,
  // since nothing clears a claim left behind. And retries only arrive from Prodigi's callbacks and
  // the submission poller, which stops revisiting an order once Prodigi calls it complete.
  const { affected } = await orderRepository
    .createQueryBuilder()
    .update(MerchOrder)
    .set({ emailedTrackingUrl: trackingUrl })
    .where({ id: order.id })
    .andWhere('emailedTrackingUrl IS DISTINCT FROM :trackingUrl', {
      trackingUrl,
    })
    .execute();
  if (!affected) {
    return;
  }

  const orderShippedEmail = OrderShippedTemplate.createTemplatedEmail({
    to: user.email,
    templateContext: createOrderEmailTemplateData(order),
    metadata: {
      orderId: order.id.toString(),
      userId: user.id.toString(),
    },
  });

  try {
    await EmailService.sendTemplateEmail(orderShippedEmail);
  } catch (e) {
    // Nothing went out, so release the claim and let the next retry send it.
    try {
      await orderRepository
        .createQueryBuilder()
        .update(MerchOrder)
        .set({ emailedTrackingUrl: null })
        .where({ id: order.id })
        .andWhere('emailedTrackingUrl = :trackingUrl', { trackingUrl })
        .execute();
    } catch (releaseError) {
      console.error(
        '[merch] Failed to clear the emailed tracking link',
        releaseError
      );
    }
    throw e;
  }
}

export async function getOrdersForReview(): Promise<MerchOrder[]> {
  return AppDataSource.getRepository(MerchOrder)
    .createQueryBuilder('order')
    .innerJoinAndSelect('order.items', 'items')
    .innerJoinAndSelect('order.user', 'user')
    .where({ state: MerchOrderState.PENDING_SUBMISSION })
    .andWhere('order.provider in (:...providers)', {
      providers: getProvidersNeedingReview(),
    })
    .orderBy('order.createdAt', 'DESC')
    .getMany();
}

// Orders that have waited since before these times are raised.
interface ExceptionCutoffs {
  stuckBefore: Date;
  pendingAtPrinterBefore: Date;
}

// Exported so a test can build it against real metadata and read the SQL, which is the only way to
// catch the empty provider list: written as "in ()" it is a Postgres error, and the branches would
// otherwise look right.
export function exceptionClause(
  { stuckBefore, pendingAtPrinterBefore }: ExceptionCutoffs,
  noReview: MerchProvider[]
): Brackets {
  return new Brackets((qb) =>
    qb
      // Failed or held at the printer
      .where(
        new Brackets((q) =>
          q
            .where({ state: MerchOrderState.SUBMITTED_FOR_FULFILLMENT })
            .andWhere('order.fulfillmentState in (:...states)', {
              states: [
                MerchOrderFulfillmentState.FAILED,
                MerchOrderFulfillmentState.ON_HOLD,
              ],
            })
        )
      )
      // Taken by the printer but never placed into production
      .orWhere(
        new Brackets((q) =>
          q
            .where('order.state = :submitted', {
              submitted: MerchOrderState.SUBMITTED_FOR_FULFILLMENT,
            })
            .andWhere('order.fulfillmentState = :pending', {
              pending: MerchOrderFulfillmentState.PENDING,
            })
            .andWhere('order.submittedAt < :pendingAtPrinterBefore', {
              pendingAtPrinterBefore,
            })
        )
      )
      // A print file that could not be created
      .orWhere('items.state = :printfileFailed', {
        printfileFailed: MerchItemState.PRINTFILE_FAILED,
      })
      // A submitter that died after claiming an order leaves it in submitting, for any provider,
      // so that is raised whoever printed it. An order waiting for the submit job is raised once
      // an attempt has failed, or when nothing has picked it up. pending_submission is raised only
      // for providers that submit without review; for the rest it means awaiting review.
      // A provider list rendered empty would become "in ()", which Postgres rejects, so the
      // pending_submission half is left out entirely when no provider submits on its own.
      .orWhere(
        new Brackets((q) => {
          const failedOrUnclaimed = new Brackets((waiting) =>
            waiting
              .where('order.updatedAt < :stuckBefore', { stuckBefore })
              .orWhere('order.submitAttempts > 0')
          );
          q.where(
            new Brackets((submitting) =>
              submitting
                .where('order.state = :submitting', {
                  submitting: MerchOrderState.SUBMITTING,
                })
                .andWhere('order.updatedAt < :stuckBefore', { stuckBefore })
            )
          ).orWhere(
            new Brackets((approved) =>
              approved
                .where('order.state = :approved', {
                  approved: MerchOrderState.APPROVED,
                })
                .andWhere(failedOrUnclaimed)
            )
          );
          if (noReview.length) {
            q.orWhere(
              new Brackets((pending) =>
                pending
                  .where('order.provider in (:...noReview)', { noReview })
                  .andWhere('order.state = :pendingSubmission', {
                    pendingSubmission: MerchOrderState.PENDING_SUBMISSION,
                  })
                  .andWhere(failedOrUnclaimed)
              )
            );
          }
          return q;
        })
      )
  );
}

// How long an order may wait in one step of submission before it is raised as stuck.
const STUCK_AFTER_MS = 60 * 60 * 1000;
// Printers can legitimately hold an order in pending for a few hours before accepting it.
const PENDING_AT_PRINTER_AFTER_MS = 6 * 60 * 60 * 1000;

export async function getOrdersWithExceptions(): Promise<MerchOrder[]> {
  const repository = AppDataSource.getRepository(MerchOrder);
  const now = Date.now();
  const cutoffs: ExceptionCutoffs = {
    stuckBefore: new Date(now - STUCK_AFTER_MS),
    pendingAtPrinterBefore: new Date(now - PENDING_AT_PRINTER_AFTER_MS),
  };

  // Find the orders first, so the returned orders include all of their items.
  const matches = await repository
    .createQueryBuilder('order')
    .leftJoin('order.items', 'items')
    .select('order.id')
    .where('order.state != :canceled', { canceled: MerchOrderState.CANCELED })
    .andWhere(exceptionClause(cutoffs, getProvidersWithoutReview()))
    .getMany();
  if (matches.length === 0) {
    return [];
  }

  return await repository
    .createQueryBuilder('order')
    .leftJoinAndSelect('order.items', 'items')
    .leftJoinAndSelect('order.user', 'user')
    .where('order.id in (:...ids)', { ids: matches.map((o) => o.id) })
    .orderBy('order.createdAt', 'DESC')
    .getMany();
}
