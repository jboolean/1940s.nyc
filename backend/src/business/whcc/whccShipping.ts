import type Stripe from 'stripe';
import MerchInternalVariant from '../../enum/MerchInternalVariant';
import type { ShippingQuoteItem } from '../merch/providers/FulfillmentProvider';
import { getOriginalPublicUrl } from '../utils/printfileUtils';
import required from '../utils/required';
import toCents from '../utils/toCents';
import { buildConfiguredProductsInOrder } from './buildConfiguredProducts';
import { buildWhccConfiguredProduct } from './buildWhccSubmission';
import * as WhccClient from './whccApi';
import TimeRemaining from '../utils/TimeRemaining';

export const WHCC_SHIPPING_METHOD_METADATA_KEY = 'whcc-shipping-priority';

// No address exists yet when shipping is quoted, and WHCC needs one. State and country alone give
// the same methods and prices as a full New York address. A ZIP would add Alaska and Hawaii methods.
const WHCC_QUOTE_ADDRESS = { state: 'NY', country: 'US' };

// Stripe allows five shipping options per session.
const MAX_SHIPPING_OPTIONS = 5;

// Checkout creation runs in a request with a 20 second limit.
const WHCC_QUOTE_TIME_MS = 12_000;

// The only option without an order minimum. WHCC adds a minimum surcharge to the others, and reports
// it only for the priority a calculation names.
export const WHCC_LOWEST_COST_PRIORITY = 'dropship_lowest_cost';

type WhccShippingQuote = NonNullable<
  NonNullable<WhccClient.Calculation['options']>['shipping']
>[number];

function offeredShipping(
  calculation: WhccClient.Calculation
): WhccShippingQuote[] {
  // Without tracking the customer gets no link or shipped email.
  return (calculation.options?.shipping ?? [])
    .filter((o) => !o.priority.endsWith('_no_tracking'))
    .slice(0, MAX_SHIPPING_OPTIONS)
    .map((o) => {
      if (o.price.code !== 'USD') {
        throw new Error(`WHCC quoted shipping in ${o.price.code}, not USD`);
      }
      return o;
    });
}

async function quoteMinimumSurcharge(
  request: WhccClient.CalculateRequest,
  priority: string,
  time: TimeRemaining
): Promise<number> {
  const { totalPrice } = await WhccClient.calculate(
    { ...request, shipping: { ...request.shipping, priority } },
    time
  );
  // WHCC reports no minimum as null. A response without the field is not trusted to mean none.
  const minimum = totalPrice?.subtotals?.surcharges?.minimum;
  if (minimum === undefined) {
    throw new Error(`WHCC reported no minimum surcharge for ${priority}`);
  }
  if (minimum === null) {
    return 0;
  }
  if (minimum.code !== 'USD') {
    throw new Error(`WHCC quoted the minimum in ${minimum.code}, not USD`);
  }
  return toCents(minimum.value);
}

function toShippingOption(
  quote: WhccShippingQuote,
  surchargeCents: number
): Stripe.Checkout.SessionCreateParams.ShippingOption {
  return {
    shipping_rate_data: {
      type: 'fixed_amount',
      display_name: quote.label,
      fixed_amount: {
        amount: toCents(quote.price.value) + surchargeCents,
        currency: 'usd',
      },
      metadata: { [WHCC_SHIPPING_METHOD_METADATA_KEY]: quote.priority },
    },
  };
}

// The customer pays each option's minimum surcharge as part of its shipping, so an option whose
// surcharge could not be read is not offered.
async function priceShippingOption(
  quote: WhccShippingQuote,
  request: WhccClient.CalculateRequest,
  time: TimeRemaining
): Promise<Stripe.Checkout.SessionCreateParams.ShippingOption | undefined> {
  if (quote.priority === WHCC_LOWEST_COST_PRIORITY) {
    return toShippingOption(quote, 0);
  }
  try {
    return toShippingOption(
      quote,
      await quoteMinimumSurcharge(request, quote.priority, time)
    );
  } catch (e) {
    console.warn(
      `Not offering WHCC shipping ${quote.priority}: its minimum surcharge could not be quoted`,
      e
    );
    return undefined;
  }
}

// One product per variant, built from its first photo.
// Shipping depends on product and quantity, not the image.
export async function quoteWhccShipping(
  items: ShippingQuoteItem[]
): Promise<Stripe.Checkout.SessionCreateParams.ShippingOption[]> {
  const byVariant = new Map<
    MerchInternalVariant,
    { photoIdentifier: string; quantity: number }
  >();
  for (const item of items) {
    const entry = byVariant.get(item.variant);
    if (entry) {
      entry.quantity += item.quantity;
    } else {
      byVariant.set(item.variant, {
        photoIdentifier: required(item.print, `print for ${item.variant}`)
          .photoIdentifier,
        quantity: item.quantity,
      });
    }
  }
  const lines = [...byVariant].map(([variant, line]) => {
    return {
      // Originals are not served through the Cloudflare bypass origin.
      request: buildWhccConfiguredProduct(
        variant,
        getOriginalPublicUrl(line.photoIdentifier)
      ),
      quantity: line.quantity,
    };
  });
  const time = TimeRemaining.of(WHCC_QUOTE_TIME_MS);
  const built = await buildConfiguredProductsInOrder(
    lines.map((l) => l.request),
    time
  );
  const request: WhccClient.CalculateRequest = {
    items: built.map((b, i) => ({
      configuredProductId: b.configuredProductId,
      quantity: lines[i].quantity,
    })),
    shipping: { type: 'dropship', address: WHCC_QUOTE_ADDRESS },
  };
  const offered = offeredShipping(await WhccClient.calculate(request, time));
  const options = (
    await Promise.all(
      offered.map((quote) => priceShippingOption(quote, request, time))
    )
  ).filter((o) => o !== undefined);
  if (!options.length) {
    throw new Error('WHCC returned no shipping options');
  }
  return options;
}
