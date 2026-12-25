import type { Query } from "@comwit/state";
import type { CartView } from "@/lib/commerce";
export type * from "@/lib/commerce";
export type CartState = {
  cart: Query<CartView | null, string>;
  isSaving: boolean;
  error: string | null;
};
export type CartActions = {
  add(skuId: string, quantity: number): Promise<boolean>;
  /** 조각 셋과 상자의 SKU 를 한 상자로 담는다. */
  addBox(skuIds: string[]): Promise<boolean>;
  removeBox(box: string): Promise<void>;
  setQuantity(skuId: string, quantity: number): Promise<void>;
  refresh(): Promise<void>;
};
