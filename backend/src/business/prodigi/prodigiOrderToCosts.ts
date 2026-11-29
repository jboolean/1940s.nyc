import type { Order } from 'prodigi-print-api';
import type { FulfillmentCosts } from '../merch/providers/FulfillmentProvider';
import fromCents from '../utils/fromCents';
import toCents from '../utils/toCents';

interface Cost {
  amount: string;
  currency: string;
}

// The API puts chargeType on each charge item and a totalTax on each charge, which the client
// library's types do not declare.
interface ProdigiCharge {
  totalTax?: Cost;
  items: { chargeType?: string; cost?: Cost }[];
}

const SHIPPING_CHARGE = 'Shipping';

function sum(costs: (Cost | undefined)[]): number {
  return costs.reduce((cents, cost) => cents + toCents(cost?.amount ?? '0'), 0);
}

// Prodigi adds charges some time after an order is created, so a new order may have none yet.
export default function prodigiOrderToCosts(
  order: Order
): FulfillmentCosts | undefined {
  const charges = order.charges as unknown as ProdigiCharge[];
  const items = charges.flatMap((charge) => charge.items);
  const currency = items.find((item) => item.cost)?.cost?.currency;
  if (!currency) {
    return undefined;
  }
  const isShipping = (item: ProdigiCharge['items'][number]): boolean =>
    item.chargeType === SHIPPING_CHARGE;
  return {
    currency,
    product: fromCents(
      sum(items.filter((item) => !isShipping(item)).map((item) => item.cost))
    ),
    shipping: fromCents(sum(items.filter(isShipping).map((item) => item.cost))),
    tax: fromCents(sum(charges.map((charge) => charge.totalTax))),
  };
}
