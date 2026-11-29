import type { Order as ProdigiOrder } from 'prodigi-print-api';
import prodigiOrderToCosts from '../prodigi/prodigiOrderToCosts';
import type { Order as PrintfulOrder } from '../utils/printfulApi';
import type { Submission } from '../whcc/whccApi';
import whccSubmissionToCosts from '../whcc/whccSubmissionToCosts';
import printfulOrderToCosts from './printfulOrderToCosts';

// Shaped after real responses from each printer's sandbox.
function whcc(salesTax: string): Submission {
  return {
    id: 'sub_1',
    status: 'placed',
    totalPrice: {
      value: '35.38',
      code: 'USD',
      total: { value: '32.50', code: 'USD' },
      subtotals: {
        shipping: { value: '14.50', code: 'USD' },
        salesTax: { value: salesTax, code: 'USD' },
      },
    },
  };
}

const prodigi = {
  charges: [
    {
      totalCost: { amount: '17.85', currency: 'USD' },
      totalTax: { amount: '0.00', currency: 'USD' },
      items: [
        { cost: { amount: '6.85', currency: 'USD' }, chargeType: 'Shipping' },
        { cost: { amount: '11.00', currency: 'USD' }, chargeType: 'Item' },
      ],
    },
  ],
} as unknown as ProdigiOrder;

const printful = {
  costs: {
    calculation_status: 'done',
    currency: 'USD',
    subtotal: '20.00',
    shipping: '4.99',
    tax: '1.50',
    vat: '0.00',
    total: '26.49',
  },
} as unknown as PrintfulOrder;

it.each([
  [
    'WHCC',
    whccSubmissionToCosts(whcc('2.88')),
    { currency: 'USD', product: '18.00', shipping: '14.50', tax: '2.88' },
  ],
  [
    'WHCC before sales tax is final',
    whccSubmissionToCosts(whcc('TBD')),
    { currency: 'USD', product: '18.00', shipping: '14.50', tax: undefined },
  ],
  [
    'Prodigi',
    prodigiOrderToCosts(prodigi),
    { currency: 'USD', product: '11.00', shipping: '6.85', tax: '0.00' },
  ],
  [
    'Prodigi before it adds charges',
    prodigiOrderToCosts({ charges: [] } as unknown as ProdigiOrder),
    undefined,
  ],
  [
    'Printful',
    printfulOrderToCosts(printful),
    { currency: 'USD', product: '20.00', shipping: '4.99', tax: '1.50' },
  ],
])('reads what %s charges', (_name, costs, expected) => {
  expect(costs).toEqual(expected);
});
