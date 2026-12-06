/* eslint-disable camelcase */
import { isPrintVariant, MerchInternalVariant } from 'shared/utils/merch/Order';

function sendEvent(name: string, params: Gtag.CustomParams): void {
  if (!__DEV__) window.gtag('event', name, params);
  console.debug('recordEvent', name, params);
}

type AnalyticsEvent = {
  category: string;
  action: string;
  label?: string;
  value?: number;
  nonInteraction?: boolean;
};
export default function recordEvent({
  category,
  action,
  label,
  value,
  nonInteraction,
}: AnalyticsEvent): void {
  sendEvent(action, {
    event_category: category,
    event_label: label,
    value: value,
    non_interaction: nonInteraction,
  });
}

export interface EcommerceLine {
  variant: MerchInternalVariant;
  label?: string;
  // In cents, as the product APIs return it.
  priceAmount: number;
  quantity: number;
}

type EcommerceEventName =
  | 'view_item'
  | 'add_to_cart'
  | 'view_cart'
  | 'begin_checkout'
  | 'purchase';

const CENTS_PER_DOLLAR = 100;

export function recordEcommerceEvent(
  name: EcommerceEventName,
  lines: EcommerceLine[],
  transactionId?: string
): void {
  sendEvent(name, {
    currency: 'USD',
    value:
      lines.reduce((sum, line) => sum + line.priceAmount * line.quantity, 0) /
      CENTS_PER_DOLLAR,
    transaction_id: transactionId,
    items: lines.map((line) => ({
      item_id: line.variant,
      item_name: line.label ?? line.variant,
      item_category: isPrintVariant(line.variant) ? 'print' : 'tote',
      price: line.priceAmount / CENTS_PER_DOLLAR,
      quantity: line.quantity,
    })),
  });
}

export const CHECKOUT_SESSION_ID_PARAM = 'checkoutSessionId';
// Stripe replaces the placeholder in a success URL with the checkout session id.
export const CHECKOUT_SESSION_ID_QUERY = `${CHECKOUT_SESSION_ID_PARAM}={CHECKOUT_SESSION_ID}`;

const PENDING_PURCHASE_KEY = 'pendingPurchase';

// The lines are kept for the return from Stripe, where the purchase is recorded.
export function recordBeginCheckout(lines: EcommerceLine[]): void {
  recordEcommerceEvent('begin_checkout', lines);
  try {
    const stored = lines.map(({ variant, label, priceAmount, quantity }) => ({
      variant,
      label,
      priceAmount,
      quantity,
    }));
    sessionStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(stored));
  } catch (err) {
    console.warn('Could not save the checkout for analytics', err);
  }
}

export function recordPendingPurchase(transactionId: string | null): void {
  let lines: EcommerceLine[] | null = null;
  try {
    const stored = sessionStorage.getItem(PENDING_PURCHASE_KEY);
    sessionStorage.removeItem(PENDING_PURCHASE_KEY);
    lines = stored ? (JSON.parse(stored) as EcommerceLine[]) : null;
  } catch (err) {
    console.warn('Could not read the checkout for analytics', err);
  }
  if (lines && transactionId) {
    recordEcommerceEvent('purchase', lines, transactionId);
  }
}
