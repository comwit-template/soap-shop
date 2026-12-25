"use server";
import { createAction } from "@/lib/utils";
import { boxKey } from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { cartRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _removeBox(box: string): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    await cartRepository.removeBox(actor.id, boxKey.parse(box));
  });
}
export const removeBox = createAction(_removeBox);
