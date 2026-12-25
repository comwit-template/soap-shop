import type { CartAPI } from "@/services/app/api/cart";
import { mockApi } from "../runtime";
import { cartView } from "../commerce";
export const cart = {
  find: mockApi<CartAPI["find"]>((db) => cartView(db)),
  setQuantity: mockApi<CartAPI["setQuantity"]>((db, skuId, quantity) => {
    if (!Number.isInteger(quantity) || quantity < 0)
      throw new Error("수량을 확인해주세요.");
    db.cart[skuId] = quantity;
  }),
  // 예시 장바구니는 수량만 기억한다. 상자의 묶음은 견본 상점과 실제 API 의 테스트가 확인한다.
  addBox: mockApi<CartAPI["addBox"]>((db, skuIds) => {
    for (const skuId of skuIds) db.cart[skuId] = (db.cart[skuId] ?? 0) + 1;
  }),
  removeBox: mockApi<CartAPI["removeBox"]>(() => {}),
} satisfies CartAPI;
