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
  await runStep('submit orders', () => submitPendingOrders(time));
  await runStep('sync submitted orders', () => syncSubmittedOrders(time));
  await runStep('render printfiles', () => renderMerchPrintfilesImpl(time));
  await runStep('add items to orders', () => addMerchItemsToOrderImpl(time));
});
