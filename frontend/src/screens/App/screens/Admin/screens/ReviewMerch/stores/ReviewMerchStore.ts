import { MerchOrderState, Order } from 'shared/utils/merch/Order';
import {
  getOrdersForReview,
  getOrdersNeedingAttention,
  getPrintfileUrl,
  updateOrderState,
} from 'shared/utils/merch/merchApi';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface State {
  orders: Order[];
  ordersNeedingAttention: Order[];
  // The state each order is being moved to while its request is in flight.
  pendingOrderStates: Record<number, MerchOrderState>;
}

interface Actions {
  approveOrder(orderId: number): void;
  cancelOrder(orderId: number): void;
  loadOrders(): void;
  loadOrdersNeedingAttention(): void;
  viewPrintfile(itemId: number): void;
}

type Set = (fn: (state: State) => void) => void;

async function updatePendingOrder(
  set: Set,
  orderId: number,
  newState: MerchOrderState
): Promise<void> {
  set((state) => {
    state.pendingOrderStates[orderId] = newState;
  });
  try {
    await updateOrderState(orderId, newState);
    set((state) => {
      state.orders = state.orders.filter((order) => order.id !== orderId);
    });
  } finally {
    set((state) => {
      delete state.pendingOrderStates[orderId];
    });
  }
}

const useReviewMerchStore = create(
  immer<State & Actions>((set) => ({
    orders: [],
    ordersNeedingAttention: [],
    pendingOrderStates: {},
    loadOrders: async () => {
      const orders = await getOrdersForReview();
      set((state) => {
        state.orders = orders;
      });
    },
    loadOrdersNeedingAttention: async () => {
      const orders = await getOrdersNeedingAttention();
      set((state) => {
        state.ordersNeedingAttention = orders;
      });
    },
    approveOrder: async (orderId: number) => {
      await updatePendingOrder(set, orderId, MerchOrderState.APPROVED);
    },
    cancelOrder: async (orderId: number) => {
      await updatePendingOrder(set, orderId, MerchOrderState.CANCELED);
    },
    viewPrintfile: async (itemId: number) => {
      const url = await getPrintfileUrl(itemId);
      window.open(url, '_blank', 'noopener,noreferrer');
    },
  }))
);

export default useReviewMerchStore;
