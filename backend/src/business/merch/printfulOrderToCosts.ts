import type { Order } from '../utils/printfulApi';
import fromCents from '../utils/fromCents';
import toCents from '../utils/toCents';
import type { FulfillmentCosts } from './providers/FulfillmentProvider';

// Undefined while Printful is still calculating. Tax and VAT are both charged on top of the item
// prices, so both count as tax.
export default function printfulOrderToCosts(
  order: Order
): FulfillmentCosts | undefined {
  const { costs } = order;
  if (costs.calculation_status !== 'done' || !costs.currency || !costs.total) {
    return undefined;
  }
  const shipping = toCents(costs.shipping ?? '0');
  const tax = toCents(costs.tax ?? '0') + toCents(costs.vat ?? '0');
  return {
    currency: costs.currency,
    product: fromCents(toCents(costs.total) - shipping - tax),
    shipping: fromCents(shipping),
    tax: fromCents(tax),
  };
}
