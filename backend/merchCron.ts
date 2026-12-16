import addMerchItemsToOrderImpl from './src/cron/addMerchItemsToOrder';
import renderMerchPrintfilesImpl from './src/cron/renderMerchPrintfiles';
import {
  submitPendingOrders,
  syncSubmittedOrders,
} from './src/cron/submitOrders';

import type { Context } from 'aws-lambda';
import TimeRemaining from './src/business/utils/TimeRemaining';
import withSetup from './withSetup';

// Each step is independent, so one failing does not stop the others.
async function runStep(name: string, step: () => Promise<void>): Promise<void> {
  try {
    await step();
  } catch (e) {
    console.error(`[merch] ${name} failed`, e);
  }
}

export const handler = withSetup(async (_event: unknown, context?: Context) => {
  // Every step takes items while the time remaining fits the next one, so the steps that go first
  // are the ones slow rendering can never keep from running.
  const time = TimeRemaining.forLambda(context);
  // Sends orders that are approved, or need no review, to the printer.
  await runStep('submit orders', () => submitPendingOrders(time));
  // Re-reads the printer's status for submitted orders, in case a callback was missed.
  await runStep('sync submitted orders', () => syncSubmittedOrders(time));
  // Creates the print file for each customized item.
  await runStep('render printfiles', () => renderMerchPrintfilesImpl(time));
  // Adds items whose print file is ready to the printer's order, and marks the order ready to
  // submit once every item is in.
  await runStep('add items to orders', () => addMerchItemsToOrderImpl(time));
});
