import type * as Types from "@/lib/commerce";
import type { PageRequest, Pageable } from "@/server/repository/types";
export type * from "@/lib/commerce";
export interface CartAPI {
  find(): Promise<Types.CartView>;
  /** 상자에 담지 않은 조각과 상품의 수량. 0이면 뺀다. */
  setQuantity(skuId: string, quantity: number): Promise<void>;
  /** 서로 다른 조각 셋과 상자의 SKU 를 한 상자로 담는다. */
  addBox(skuIds: string[]): Promise<void>;
  removeBox(box: string): Promise<void>;
}
