import {
  boxProblem,
  formatMoney,
  pieceOf,
  type CartView,
  type OrderView,
} from "@/lib/commerce";
import type { CartAPI } from "@/services/app/api/cart";
import type { CustomerOrdersAPI } from "@/services/app/api/orders";
import type { UserAPI } from "@/services/app/api/user";
import { read, write } from "./browser";
import { sampleProducts } from "./catalog";

const SHIPPING_FEE = 3000;
const FREE_SHIPPING_FROM = 50000;
const CART = "sample-shop:cart";
const ORDERS = "sample-shop:orders";

/** 로그인 없이 쓰는 견본 손님. 장바구니와 주문 화면이 로그인한 손님과 같은 길로 열린다. */
export const sampleUser: UserAPI = {
  getMe: async () => ({
    id: "sample-shopper",
    name: "견본 손님",
    email: "sample@example.com",
    emailVerified: true,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }),
};

type Line = { skuId: string; quantity: number; box: string };
/** 예전 모양으로 남은 값은 버린다. */
const savedLines = (): Line[] => {
  const saved = read<unknown>(CART, []);
  return Array.isArray(saved) ? (saved as Line[]) : [];
};
const count = (lines: Line[], skuId: string) =>
  lines
    .filter((line) => line.skuId === skuId)
    .reduce((sum, line) => sum + line.quantity, 0);
function findSku(skuId: string) {
  for (const product of sampleProducts()) {
    const sku = product.skus.find((entry) => entry.id === skuId);
    if (sku) return { product, sku };
  }
  return null;
}

export const sampleCart: CartAPI = {
  async find(): Promise<CartView> {
    const lines = savedLines();
    const items: CartView["items"] = lines.flatMap(
      ({ skuId, quantity, box }) => {
        const found = findSku(skuId);
        if (!found) return [];
        const { product, sku } = found;
        return {
          skuId,
          box,
          productId: product.id,
          cut: pieceOf(product.detail, sku.options),
          image: product.images[0] ?? null,
          name: product.name,
          optionLabel: sku.optionLabel,
          quantity,
          available: sku.available,
          unitPrice: sku.price,
          priceLabel: sku.priceLabel,
          purchasable: sku.available >= count(lines, skuId),
        };
      },
    );
    const subtotal = items.reduce(
      (sum, line) => sum + line.unitPrice * line.quantity,
      0,
    );
    const shippingFee =
      items.length && subtotal < FREE_SHIPPING_FROM ? SHIPPING_FEE : 0;
    const total = subtotal + shippingFee;
    return {
      items,
      subtotal,
      shippingFee,
      total,
      totalLabel: formatMoney(total),
    };
  },
  async setQuantity(skuId, quantity) {
    const found = findSku(skuId);
    if (!found || !Number.isInteger(quantity) || quantity < 0)
      throw new Error("수량을 확인해 주세요.");
    if (quantity && found.product.detail.box)
      throw new Error("상자는 조각 세 개와 함께 담아 주세요.");
    const lines = savedLines();
    const mine = lines.findIndex((line) => line.skuId === skuId && !line.box);
    const others = lines.filter((_, index) => index !== mine);
    const { available } = found.sku;
    if (quantity && quantity + count(others, skuId) > available)
      throw new Error(`한 번에 ${available}개까지 담을 수 있어요.`);
    if (!quantity) return write(CART, others);
    const line = { skuId, quantity, box: "" };
    write(
      CART,
      mine < 0
        ? [...lines, line]
        : lines.map((saved, index) => (index === mine ? line : saved)),
    );
  },
  async addBox(skuIds) {
    const lines = savedLines();
    const picked = skuIds.flatMap((skuId) => findSku(skuId) ?? []);
    const problem = boxProblem(
      picked.map(({ product }) => ({
        productId: product.id,
        quantity: 1,
        detail: product.detail,
      })),
    );
    if (problem) throw new Error(problem);
    const short = picked.find(
      ({ sku }) => sku.available < count(lines, sku.id) + 1,
    );
    if (short) throw new Error(`${short.product.name}의 재고가 부족해요.`);
    const box = `box-${Date.now().toString(36)}-${lines.length}`;
    write(CART, [
      ...lines,
      ...skuIds.map((skuId) => ({ skuId, quantity: 1, box })),
    ]);
  },
  async removeBox(box) {
    if (!box) return;
    write(
      CART,
      savedLines().filter((line) => line.box !== box),
    );
  },
};

const savedOrders = () => read<OrderView[]>(ORDERS, []);

/** 결제와 배송이 없는 주문. 최근 10건만 이 브라우저에 남긴다. */
export const sampleOrders: CustomerOrdersAPI & {
  place(): Promise<string>;
} = {
  async findAll(_filter, { page, limit }) {
    const orders = savedOrders();
    return {
      items: orders.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: orders.length,
      totalPages: Math.ceil(orders.length / limit),
    };
  },
  async find(id) {
    const order = savedOrders().find((entry) => entry.id === id);
    if (!order) throw new Error("주문을 찾을 수 없어요.");
    return order;
  },
  async cancel(id) {
    write(
      ORDERS,
      savedOrders().filter((order) => order.id !== id),
    );
  },
  async place() {
    const cart = await sampleCart.find();
    if (!cart.items.length || cart.items.some((line) => !line.purchasable))
      throw new Error("장바구니를 확인해 주세요.");
    const now = new Date();
    const id = `sample-${now.getTime()}`;
    const order: OrderView = {
      id,
      number: `견본-${String(now.getTime()).slice(-6)}`,
      customerEmail: "",
      status: "sample",
      statusLabel: "견본 주문",
      paymentStatus: "sample",
      paymentLabel: "결제 없음",
      fulfillmentStatus: "sample",
      fulfillmentLabel: "배송 없음",
      total: cart.total,
      totalLabel: cart.totalLabel,
      createdLabel: now.toLocaleDateString("ko-KR", {
        month: "long",
        day: "numeric",
      }),
      expiresLabel: "",
      subtotalLabel: formatMoney(cart.subtotal),
      shippingFee: cart.shippingFee,
      shippingLabel: formatMoney(cart.shippingFee),
      address: {
        name: "",
        phone: "",
        postalCode: "",
        address: "견본 주문은 배송하지 않습니다.",
        detail: "",
        memo: "",
      },
      items: cart.items.map((line) => ({
        id: line.skuId + line.box,
        skuId: line.skuId,
        box: line.box,
        cut: line.cut,
        name: line.name,
        skuCode: line.skuId,
        optionLabel: line.optionLabel,
        unitPrice: line.unitPrice,
        priceLabel: line.priceLabel,
        quantity: line.quantity,
        refundedQuantity: 0,
        refundableQuantity: 0,
        image: line.image,
      })),
      payment: null,
      refunds: [],
      shipment: null,
      history: [],
    };
    write(ORDERS, [order, ...savedOrders()].slice(0, 10));
    write(CART, []);
    return id;
  },
};
