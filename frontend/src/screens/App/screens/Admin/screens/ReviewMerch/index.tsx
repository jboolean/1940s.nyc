import React from 'react';
import Button from 'shared/components/Button';
import TextButton from 'shared/components/TextButton';
import {
  isPrintOptions,
  MerchOrderState,
  isToteOptions,
  MerchItemState,
  MerchProvider,
  Order,
  OrderItem,
} from 'shared/utils/merch/Order';
import stylesheet from './ReviewMerch.less';
import useReviewMerchStore from './stores/ReviewMerchStore';

const PROVIDER_LABELS: Record<MerchProvider, string> = {
  [MerchProvider.PRINTFUL]: 'Printful',
  [MerchProvider.PRODIGI]: 'Prodigi',
  [MerchProvider.WHCC]: 'WHCC',
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeStyle: 'short',
});

function OrderMetadataView({ order }: { order: Order }): React.JSX.Element {
  return (
    <div className={stylesheet.metadata}>
      <div>
        <strong>Order #{order.id}</strong>
      </div>
      <div>
        <time dateTime={order.createdAt}>
          {DATE_FORMATTER.format(Date.parse(order.createdAt))}
        </time>
      </div>
      {order.email && <div>Email: {order.email}</div>}
      <div>Printer: {PROVIDER_LABELS[order.provider]}</div>
      <div>State: {order.state}</div>
      {order.fulfillmentState && (
        <div>Fulfillment: {order.fulfillmentState}</div>
      )}
    </div>
  );
}

function OrderItemView({ item }: { item: OrderItem }): React.JSX.Element {
  const reviewMerchStore = useReviewMerchStore();
  const options = item.customizationOptions;
  const toteOptions = options && isToteOptions(options) ? options : undefined;
  const printOptions = options && isPrintOptions(options) ? options : undefined;

  return (
    <div className={stylesheet.item}>
      <div>Item #{item.id}</div>
      <div>Variant: {item.internalVariant}</div>
      <div>State: {item.state}</div>
      {[
        MerchItemState.READY_FOR_FULFILLMENT,
        MerchItemState.ADDED_TO_ORDER,
      ].includes(item.state) && (
        <div>
          <TextButton
            onClick={() => reviewMerchStore.viewPrintfile(item.id)}
            className={stylesheet.printfileLink}
          >
            View Printfile
          </TextButton>
        </div>
      )}
      {toteOptions && (
        <div className={stylesheet.customization}>
          <strong>Customization:</strong>
          <div>Style: {toteOptions.style}</div>
          <div>Foreground: {toteOptions.foregroundColor}</div>
          <div>Background: {toteOptions.backgroundColor}</div>
          <div>
            Location: {toteOptions.lat}, {toteOptions.lng}
          </div>
        </div>
      )}
      {printOptions && (
        <div className={stylesheet.customization}>
          <strong>Customization:</strong>
          <div>Photo: {printOptions.photoIdentifier}</div>
          <div>Colorized: {printOptions.colorize ? 'yes' : 'no'}</div>
        </div>
      )}
    </div>
  );
}

export default function ReviewMerch(): React.JSX.Element {
  const reviewMerchStore = useReviewMerchStore();

  React.useEffect(() => {
    reviewMerchStore.loadOrders();
    reviewMerchStore.loadOrdersNeedingAttention();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={stylesheet.container}>
      <h1>Review Merch Orders</h1>

      <div className={stylesheet.orders}>
        {reviewMerchStore.orders.map((order) => {
          const pendingState = reviewMerchStore.pendingOrderStates[order.id];
          return (
            <div key={order.id} className={stylesheet.order}>
              <div className={stylesheet.orderHeader}>
                <OrderMetadataView order={order} />

                <div className={stylesheet.buttons}>
                  <Button
                    onClick={() => reviewMerchStore.approveOrder(order.id)}
                    disabled={pendingState !== undefined}
                    buttonStyle={'primary'}
                  >
                    {pendingState === MerchOrderState.APPROVED
                      ? 'Approving…'
                      : 'Approve'}
                  </Button>
                  <Button
                    onClick={() => reviewMerchStore.cancelOrder(order.id)}
                    disabled={pendingState !== undefined}
                    buttonStyle={'secondary'}
                  >
                    {pendingState === MerchOrderState.CANCELED
                      ? 'Canceling…'
                      : 'Cancel'}
                  </Button>
                </div>
              </div>

              <div className={stylesheet.items}>
                <h3>Items ({order.items.length})</h3>
                {order.items.map((item) => (
                  <OrderItemView key={item.id} item={item} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {reviewMerchStore.ordersNeedingAttention.length > 0 && (
        <div className={stylesheet.attentionSection}>
          <h2>Orders Needing Attention</h2>
          <div className={stylesheet.orders}>
            {reviewMerchStore.ordersNeedingAttention.map((order) => (
              <div key={order.id} className={stylesheet.order}>
                <OrderMetadataView order={order} />
                <div className={stylesheet.items}>
                  <h3>Items ({order.items.length})</h3>
                  {order.items.map((item) => (
                    <OrderItemView key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
