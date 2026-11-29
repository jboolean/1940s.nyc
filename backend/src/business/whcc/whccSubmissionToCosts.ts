import type { FulfillmentCosts } from '../merch/providers/FulfillmentProvider';
import fromCents from '../utils/fromCents';
import toCents from '../utils/toCents';
import type { Submission } from './whccApi';

// WHCC reports sales tax as "TBD" until it is finalized.
const TAX_NOT_FINAL = 'TBD';

export default function whccSubmissionToCosts(
  submission: Submission
): FulfillmentCosts | undefined {
  const preTax = submission.totalPrice?.total;
  const shipping = submission.totalPrice?.subtotals?.shipping;
  if (!preTax || !shipping) {
    return undefined;
  }
  const tax = submission.totalPrice?.subtotals?.salesTax?.value;
  return {
    currency: preTax.code,
    product: fromCents(toCents(preTax.value) - toCents(shipping.value)),
    shipping: fromCents(toCents(shipping.value)),
    tax: tax && tax !== TAX_NOT_FINAL ? fromCents(toCents(tax)) : undefined,
  };
}
