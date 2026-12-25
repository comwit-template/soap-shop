import "server-only";
import { atomic, type AddStatement } from "./atomic";
import {
  boxProblem,
  pieceOf,
  productDetailSchema,
  type CutPiece,
} from "@/lib/commerce";
import { sampleShop } from "@/lib/shop-mode";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  cartItems,
  carts,
  orderItems,
  products,
  skus,
} from "@/server/db/schema";
import {
  ensure,
  shopSettings,
  stamp,
  updated,
  type Executor,
} from "./commerce-support";
import { uuid } from "./id";

const detailOf = (product: typeof products.$inferSelect) =>
  productDetailSchema.parse(JSON.parse(product.detail));

/** 지금 담으면 받을 조각의 두께, 무게, 보내는 날. 주문은 이 값을 그대로 남긴다. */
export const cutOf = ({
  sku,
  product,
}: {
  sku: typeof skus.$inferSelect;
  product: typeof products.$inferSelect;
}): CutPiece | null =>
  pieceOf(detailOf(product), JSON.parse(sku.options), { live: !sampleShop });

/** 같은 상자의 줄을 모아 세 조각과 상자 하나가 맞는지 본다. 상자만 따로 살 수도 없다. */
export function ensureBoxes(
  lines: {
    box: string;
    quantity: number;
    product: typeof products.$inferSelect;
  }[],
) {
  for (const box of new Set(lines.map((line) => line.box))) {
    const group = lines
      .filter((line) => line.box === box)
      .map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
        detail: detailOf(product),
      }));
    const problem = box
      ? boxProblem(group)
      : group.some(({ detail }) => detail.box)
        ? "상자는 조각 세 개와 함께 담아 주세요."
        : "";
    ensure(!problem, problem);
  }
}

export async function find(customerId: string) {
  const db = await getDb();
  const [cart] = await db
    .select()
    .from(carts)
    .where(eq(carts.customerId, customerId));
  const items = cart
    ? await db
        .select({ item: cartItems, sku: skus, product: products })
        .from(cartItems)
        .innerJoin(skus, eq(skus.id, cartItems.skuId))
        .innerJoin(products, eq(products.id, skus.productId))
        .where(and(eq(cartItems.cartId, cart.id), isNull(cartItems.deletedAt)))
        .orderBy(asc(cartItems.createdAt))
    : [];
  const settings = shopSettings();
  const subtotal = items.reduce(
    (sum, r) => sum + r.sku.price * r.item.quantity,
    0,
  );
  const shippingFee =
    items.length && subtotal < settings.freeShippingThreshold
      ? settings.shippingFee
      : 0;
  return { items, subtotal, shippingFee, total: subtotal + shippingFee };
}
export async function setQuantity(
  customerId: string,
  skuId: string,
  quantity: number,
) {
  ensure(
    Number.isInteger(quantity) && quantity >= 0 && quantity <= 99,
    "수량을 확인해주세요.",
  );
  const db = await getDb();
  await atomic(async (tx, add) => {
    const [existingCart] = await tx
      .select()
      .from(carts)
      .where(eq(carts.customerId, customerId));
    const cart = existingCart ?? { id: uuid(), customerId, ...stamp() };
    if (!existingCart) add(tx.insert(carts).values(cart));
    if (!quantity) {
      add(
        tx
          .update(cartItems)
          .set({ deletedAt: new Date(), ...updated() })
          .where(
            and(
              eq(cartItems.cartId, cart.id),
              eq(cartItems.skuId, skuId),
              eq(cartItems.box, ""),
            ),
          ),
      );
      return;
    }
    const [row] = await tx
      .select({ sku: skus, product: products })
      .from(skus)
      .innerJoin(products, eq(products.id, skus.productId))
      .where(
        and(
          eq(skus.id, skuId),
          isNull(skus.deletedAt),
          eq(skus.active, true),
          eq(products.status, "active"),
          isNull(products.deletedAt),
        ),
      );
    ensure(row, "구매 가능한 상품을 확인해주세요.");
    ensureBoxes([{ box: "", quantity, product: row.product }]);
    const lines = await tx
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.skuId, skuId)));
    // 상자에 담은 같은 조각도 같은 재고를 쓴다.
    const boxed = lines
      .filter((line) => line.box && !line.deletedAt)
      .reduce((sum, line) => sum + line.quantity, 0);
    ensure(
      row.sku.onHand - row.sku.reserved >= quantity + boxed,
      "재고보다 많이 담을 수 없어요. 수량을 확인해주세요.",
    );
    const total = lines.find((line) => !line.box);
    if (total)
      add(
        tx
          .update(cartItems)
          .set({ quantity, deletedAt: null, ...updated() })
          .where(eq(cartItems.id, total.id)),
      );
    else {
      const entries = await tx
        .select({ id: cartItems.id })
        .from(cartItems)
        .where(and(eq(cartItems.cartId, cart.id), isNull(cartItems.deletedAt)))
        .limit(50);
      ensure(
        entries.length < 50,
        "장바구니에는 최대 50개 SKU를 담을 수 있습니다.",
      );
      add(
        tx
          .insert(cartItems)
          .values({ id: uuid(), cartId: cart.id, skuId, quantity, ...stamp() }),
      );
    }
  });
}
/** 서로 다른 조각 셋과 상자를 한 번에 담는다. 하나라도 살 수 없으면 아무것도 담지 않는다. */
export async function addBox(customerId: string, skuIds: string[]) {
  await atomic(async (tx, add) => {
    const [existingCart] = await tx
      .select()
      .from(carts)
      .where(eq(carts.customerId, customerId));
    const cart = existingCart ?? { id: uuid(), customerId, ...stamp() };
    if (!existingCart) add(tx.insert(carts).values(cart));
    const rows = await tx
      .select({ sku: skus, product: products })
      .from(skus)
      .innerJoin(products, eq(products.id, skus.productId))
      .where(
        and(
          inArray(skus.id, skuIds),
          isNull(skus.deletedAt),
          eq(skus.active, true),
          eq(products.status, "active"),
          isNull(products.deletedAt),
        ),
      );
    ensure(rows.length === skuIds.length, "구매 가능한 상품을 확인해주세요.");
    const box = uuid();
    ensureBoxes(rows.map(({ product }) => ({ box, quantity: 1, product })));
    const lines = await tx
      .select()
      .from(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), isNull(cartItems.deletedAt)));
    ensure(
      lines.length + rows.length <= 50,
      "장바구니에는 최대 50줄까지 담을 수 있어요.",
    );
    for (const { sku, product } of rows) {
      const saved = lines
        .filter((line) => line.skuId === sku.id)
        .reduce((sum, line) => sum + line.quantity, 0);
      ensure(
        sku.onHand - sku.reserved >= saved + 1,
        `${product.name}의 재고가 부족합니다.`,
      );
    }
    // 고른 순서대로 보이게 한다.
    skuIds.forEach((skuId, index) => {
      const at = new Date(Date.now() + index);
      add(
        tx.insert(cartItems).values({
          id: uuid(),
          cartId: cart.id,
          skuId,
          quantity: 1,
          box,
          ...stamp(),
          createdAt: at,
        }),
      );
    });
  });
}
export async function removeBox(customerId: string, box: string) {
  ensure(box, "상자를 확인해주세요.");
  const db = await getDb();
  const [cart] = await db
    .select()
    .from(carts)
    .where(eq(carts.customerId, customerId));
  if (!cart) return;
  await db
    .update(cartItems)
    .set({ deletedAt: new Date(), ...updated() })
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.box, box)));
}
/**
 * Takes the lines of a paid order out of the customer's cart. Stage it in the batch that
 * approves the payment, so a failed or abandoned payment leaves the cart as it was.
 * Only the ordered quantity leaves: what the customer added while paying stays.
 */
export async function removeOrdered(
  tx: Executor,
  add: AddStatement,
  order: { id: string; customerId: string },
) {
  const [cart] = await tx
    .select()
    .from(carts)
    .where(eq(carts.customerId, order.customerId));
  if (!cart) return;
  const ordered = await tx
    .select({
      skuId: orderItems.skuId,
      box: orderItems.box,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  if (!ordered.length) return;
  const lines = await tx
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.cartId, cart.id),
        isNull(cartItems.deletedAt),
        inArray(
          cartItems.skuId,
          ordered.map((item) => item.skuId),
        ),
      ),
    );
  for (const line of lines) {
    const bought = ordered
      .filter((item) => item.skuId === line.skuId && item.box === line.box)
      .reduce((sum, item) => sum + item.quantity, 0);
    if (!bought) continue;
    const left = line.quantity - bought;
    add(
      tx
        .update(cartItems)
        .set(
          left > 0
            ? { quantity: left, ...updated() }
            : { deletedAt: new Date(), ...updated() },
        )
        .where(eq(cartItems.id, line.id)),
    );
  }
}
