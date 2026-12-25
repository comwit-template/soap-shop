import { action } from "@comwit/state";
import { cart as api } from "../../source";
import { mutate } from "@/lib/commerce-state";
import { cart } from "../model";
import type { CartActions } from "../types";
export const manageActions = action<CartActions>(({ state }) => {
  class CartActions {
    private model = state(cart);
    add(skuId: string, quantity: number) {
      return this.put(async () => {
        const { items } = await api.find();
        const saved = items.find((item) => item.skuId === skuId && !item.box);
        await api.setQuantity(skuId, (saved?.quantity ?? 0) + quantity);
      });
    }
    addBox(skuIds: string[]) {
      return this.put(() => api.addBox(skuIds));
    }
    private async put(work: () => Promise<void>) {
      if (this.model.isSaving) return false;
      this.model.isSaving = true;
      this.model.error = null;
      try {
        await work();
        await this.refresh();
        return true;
      } catch (error) {
        this.model.error =
          error instanceof Error ? error.message : "담지 못했습니다.";
        return false;
      } finally {
        this.model.isSaving = false;
      }
    }
    async refresh() {
      await this.model.cart.refetch();
    }
    async removeBox(box: string) {
      await mutate(this.model, async () => {
        await api.removeBox(box);
        await this.refresh();
      });
    }
    async setQuantity(skuId: string, quantity: number) {
      await mutate(this.model, async () => {
        await api.setQuantity(skuId, quantity);
        await this.refresh();
      });
    }
  }
  return new CartActions();
});
