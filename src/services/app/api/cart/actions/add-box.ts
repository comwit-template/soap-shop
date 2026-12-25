"use server";
import { createAction } from "@/lib/utils";
import { z } from "zod";
import { BOX_PIECES, entityId } from "@/lib/commerce";
import { commerceAction } from "@/server/commerce";
import { cartRepository } from "@/server/repository";
import { requireCustomer } from "@/server/auth";
async function _addBox(skuIds: string[]): Promise<void> {
  return commerceAction(async () => {
    const actor = await requireCustomer();
    await cartRepository.addBox(
      actor.id,
      z
        .array(entityId)
        .length(BOX_PIECES + 1)
        .parse(skuIds),
    );
  });
}
export const addBox = createAction(_addBox);
