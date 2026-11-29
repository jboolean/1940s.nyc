import MerchProvider from '../../enum/MerchProvider';
import * as MerchOrderService from '../merch/MerchOrderService';
import TimeRemaining from '../utils/TimeRemaining';
import * as WhccClient from './whccApi';
import whccSubmissionToCosts from './whccSubmissionToCosts';
import whccSubmissionToFulfillmentState from './WhccToMerchOrderStatusMap';

// Re-reads the submission from WHCC and applies its status.
export async function syncSubmission(
  submissionId: string,
  time: TimeRemaining
): Promise<void> {
  const submission = await WhccClient.getSubmission(submissionId, time);

  const order = await MerchOrderService.onPrinterStatusChanged(
    MerchProvider.WHCC,
    submissionId,
    whccSubmissionToFulfillmentState(submission)
  );

  // No tracking URL, no shipped email.
  const trackingUrl = (submission.orders ?? [])
    .flatMap((o) => o.shippingInfo ?? [])
    .map((s) => s.trackingUrl)
    .filter((url): url is string => !!url)
    .pop();
  if (trackingUrl) {
    await MerchOrderService.onShipmentSent(
      MerchProvider.WHCC,
      submissionId,
      trackingUrl
    );
  }

  // Sales tax is settled only after the order is placed, so the costs are recorded again here.
  const costs = whccSubmissionToCosts(submission);
  if (order && costs) {
    await MerchOrderService.onFulfillmentCostsReported(order, costs, time);
  }
}

// The webhook route checks the signature. Only the ConfirmationId is used.
export async function handleEvent(event: {
  eventType: string;
  confirmationId: string;
  sequenceNumber: string;
}): Promise<void> {
  const { submissions } = await WhccClient.listSubmissions(
    { confirmationId: event.confirmationId },
    TimeRemaining.unlimited()
  );
  console.log(
    `WHCC event ${event.eventType} ${event.confirmationId} ${event.sequenceNumber} ->`,
    submissions.length
      ? submissions.map((s) => s.reference ?? s.id).join(', ')
      : 'no matching order'
  );
  if (!submissions.length) {
    console.warn(
      'WHCC event for an order we do not know',
      event.confirmationId
    );
    return;
  }
  for (const { id } of submissions) {
    await syncSubmission(id, TimeRemaining.unlimited());
  }
}
