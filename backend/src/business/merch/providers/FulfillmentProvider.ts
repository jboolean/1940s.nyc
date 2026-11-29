import type Stripe from 'stripe';
import MerchOrder from '../../../entities/MerchOrder';
import MerchOrderItem from '../../../entities/MerchOrderItem';
import ShippingAddress from '../../../entities/ShippingAddress';
import MerchInternalVariant from '../../../enum/MerchInternalVariant';
import MerchOrderFulfillmentState from '../../../enum/MerchOrderFulfillmentState';
import type TimeRemaining from '../../utils/TimeRemaining';

// What the printer charges for an order, in the currency's smallest unit, as Stripe amounts are.
export interface FulfillmentCosts {
  currency: string;
  // Everything other than shipping and tax.
  product: number;
  shipping: number;
  // Undefined until the printer has settled it.
  tax?: number;
}

export interface CreatedProviderOrder {
  // Undefined when the provider has no order to reference until submission.
  providerOrderId?: string;
  fulfillmentState?: MerchOrderFulfillmentState;
  // Undefined when the printer has not priced the order yet.
  costs?: FulfillmentCosts;
}

export interface ShippingQuoteItem {
  variant: MerchInternalVariant;
  quantity: number;
  print?: { photoIdentifier: string };
}

interface FulfillmentProvider {
  // True when a person looks the order over before it is submitted. Everything else goes to the
  // printer as soon as the order is ready.
  readonly requiresReview: boolean;

  // Providers without this use the flat default rate.
  quoteShippingOptions?(
    items: ShippingQuoteItem[]
  ): Promise<Stripe.Checkout.SessionCreateParams.ShippingOption[]>;

  readonly shippingMethodMetadataKey?: string;
  readonly defaultShippingMethod?: string;

  createOrder(
    merchOrderId: number,
    shippingAddress: ShippingAddress,
    shippingMethod?: string
  ): Promise<CreatedProviderOrder>;

  addItemToOrder(item: MerchOrderItem): Promise<void>;

  submitOrderForFulfillment(
    order: MerchOrder,
    time: TimeRemaining
  ): Promise<CreatedProviderOrder>;

  // For providers that report status by callback. The sync cron covers missed callbacks.
  syncSubmittedOrder?(
    providerOrderId: string,
    time: TimeRemaining
  ): Promise<void>;

  // Cancels an order that was already submitted, for providers that support it. Throws if it cannot be canceled.
  cancelSubmittedOrder?(order: MerchOrder): Promise<void>;
}

export default FulfillmentProvider;
