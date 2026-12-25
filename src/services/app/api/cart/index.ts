import { resolveActions } from "@/lib/utils";
export * from "./types";
import { find } from "./actions/find";
import { setQuantity } from "./actions/set-quantity";
import { addBox } from "./actions/add-box";
import { removeBox } from "./actions/remove-box";
export const cart = resolveActions({ find, setQuantity, addBox, removeBox });
