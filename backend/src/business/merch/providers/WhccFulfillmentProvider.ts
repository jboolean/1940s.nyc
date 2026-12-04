import MerchOrder from '../../../entities/MerchOrder';
import { buildConfiguredProducts } from '../../whcc/buildConfiguredProducts';
import {
  buildWhccConfiguredProducts,
  buildWhccSubmission,
  getWhccReference,
} from '../../whcc/buildWhccSubmission';
import * as WhccClient from '../../whcc/whccApi';
import {
  quoteWhccShipping,
  WHCC_LOWEST_COST_PRIORITY,
  WHCC_SHIPPING_METHOD_METADATA_KEY,
} from '../../whcc/whccShipping';
import { syncSubmission } from '../../whcc/WhccCallbackService';
import whccSubmissionToCosts from '../../whcc/whccSubmissionToCosts';
import required from '../../utils/required';
import TimeRemaining from '../../utils/TimeRemaining';
import FulfillmentProvider, {
  CreatedProviderOrder,
} from './FulfillmentProvider';

// WHCC has no draft orders. Nothing is created until submit.
const WhccFulfillmentProvider: FulfillmentProvider = {
  requiresReview: true,

  quoteShippingOptions: quoteWhccShipping,
  shippingMethodMetadataKey: WHCC_SHIPPING_METHOD_METADATA_KEY,
  defaultShippingMethod: WHCC_LOWEST_COST_PRIORITY,

  createOrder() {
    return Promise.resolve({});
  },

  addItemToOrder() {
    return Promise.resolve();
  },

  async submitOrderForFulfillment(
    order: MerchOrder,
    time: TimeRemaining
  ): Promise<CreatedProviderOrder> {
    if (order.providerOrderId) {
      return {};
    }

    // A retry has a different body, so the idempotency key does not match. Look up the earlier
    // submission by reference instead.
    const { submissions } = await WhccClient.listSubmissions(
      { reference: getWhccReference(order.id) },
      time
    );
    if (submissions.length) {
      return { providerOrderId: submissions[0].id };
    }

    const built = await buildConfiguredProducts(
      buildWhccConfiguredProducts(order),
      time
    );
    const submission = buildWhccSubmission(
      order,
      built.map((b) => b.configuredProductId)
    );

    const calculation = await WhccClient.calculate(submission, time);
    if (!calculation.validation.isValidForSubmit) {
      throw new Error(`WHCC says order ${order.id} is not valid to submit`);
    }

    const submitted = await WhccClient.submit(
      submission,
      getWhccReference(order.id),
      time
    );
    return {
      providerOrderId: submitted.id,
      costs: whccSubmissionToCosts(submitted),
    };
  },

  syncSubmittedOrder: syncSubmission,

  async cancelSubmittedOrder(order: MerchOrder): Promise<void> {
    const submission = await WhccClient.getSubmission(
      required(order.providerOrderId, 'providerOrderId'),
      TimeRemaining.unlimited()
    );
    for (const whccOrder of submission.orders ?? []) {
      const url = whccOrder.actions?.fulfillment?.url;
      if (!url || whccOrder.status === 'order_canceled') {
        continue;
      }
      for (const { id } of (await WhccClient.listFulfillmentOrders(url))
        .items) {
        await WhccClient.cancelFulfillmentOrder(id);
      }
    }
  },
};

export default WhccFulfillmentProvider;
