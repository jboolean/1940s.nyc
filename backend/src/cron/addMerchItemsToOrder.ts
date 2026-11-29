import { AppDataSource } from '../createConnection';
import getFulfillmentProvider from '../business/merch/providers/getFulfillmentProvider';
import type TimeRemaining from '../business/utils/TimeRemaining';
import MerchOrder from '../entities/MerchOrder';
import MerchOrderItem from '../entities/MerchOrderItem';
import MerchItemState from '../enum/MerchItemState';
import MerchOrderState from '../enum/MerchOrderState';

// Printful creates the item and then polls for its placement.
const ADD_ITEM_WORST_CASE_MS = 30_000;

export default async function addMerchItemsToOrder(
  time: TimeRemaining
): Promise<void> {
  const itemRepository = AppDataSource.getRepository(MerchOrderItem);
  const orderRepository = AppDataSource.getRepository(MerchOrder);
  const items = await itemRepository
    .createQueryBuilder('custom_merch_items')
    .leftJoinAndSelect('custom_merch_items.order', 'order')
    .where({
      state: MerchItemState.READY_FOR_FULFILLMENT,
    })
    .getMany();

  for (const item of items) {
    if (!time.hasTimeFor(ADD_ITEM_WORST_CASE_MS)) {
      break;
    }
    await getFulfillmentProvider(item.order.provider).addItemToOrder(item);

    await itemRepository.update(item.id, {
      state: MerchItemState.ADDED_TO_ORDER,
    });

    // Determine if all items in the order have been added
    const order = await orderRepository.findOneByOrFail({ id: item.order.id });
    const allItemsAdded = order.items.every(
      (i) => i.state === MerchItemState.ADDED_TO_ORDER
    );

    if (allItemsAdded && order.state === MerchOrderState.BUILDING) {
      order.state = MerchOrderState.PENDING_SUBMISSION;
      await orderRepository.save(order);
    }
  }
}
