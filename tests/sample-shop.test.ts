import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  batchOf,
  cutPrice,
  productDetailSchema,
  thicknessOf,
} from "@/lib/commerce";
import {
  sampleCart,
  sampleCatalog,
  sampleData,
  sampleOrders,
} from "@/lib/sample-shop";
import { shopInfo } from "@/lib/shop-info";
import { SETUP_PROMPT } from "@/lib/setup-prompt";
import { samplePhotos } from "../scripts/seed/catalog";

vi.mock("@/server/repository", () => ({}));

function browser(blocked = false) {
  const saved = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, value: string) {
      if (blocked) throw new Error("storage is blocked");
      saved.set(key, value);
    },
  };
  vi.stubGlobal("window", { localStorage });
  vi.stubGlobal("localStorage", localStorage);
}
beforeEach(() => browser());
afterEach(() => vi.unstubAllGlobals());

const { products, categories, home } = sampleData;

it("links every photo, section and category to something that exists", () => {
  const links = [
    "/cut",
    "/making",
    "/products",
    ...categories.map((category) => "/products?category=" + category.id),
    ...products.map((product) => "/products/" + product.id),
  ];
  for (const { href } of home.banners) expect(links).toContain(href);
  for (const section of home.collections)
    expect(section.products.length).toBeGreaterThan(0);
  for (const category of categories)
    expect(products.some((p) => p.categoryId === category.id)).toBe(true);
  expect(new Set(products.map((p) => p.slug)).size).toBe(products.length);
});

it("has every picture file and stays inside the limits of the admin form", () => {
  for (const file of Object.values(samplePhotos()))
    expect(existsSync(file), file).toBe(true);
  const absolute = JSON.stringify(products.map((p) => p.detail)).replaceAll(
    '"/sample/',
    '"https://assets.invalid/',
  );
  for (const detail of JSON.parse(absolute))
    expect(productDetailSchema.parse(detail)).toEqual(detail);
});

it("lays every soap on the bar once and prices each cut by its weight", () => {
  const soaps = products.filter(({ detail }) => detail.bar);
  expect(home.bar.map(({ id }) => id).toSorted()).toEqual(
    soaps.map(({ id }) => id).toSorted(),
  );
  // 옆자리의 색이 같으면 어디까지가 한 비누인지 알 수 없다.
  home.bar.forEach(({ detail }, index) =>
    expect(detail.bar!.color).not.toBe(home.bar[index + 1]?.detail.bar!.color),
  );
  for (const { name, detail, skus } of soaps)
    for (const sku of skus)
      expect(sku.price, `${name} ${sku.optionLabel}`).toBe(
        cutPrice(detail.bar!, thicknessOf(sku.options)!),
      );
});

it("always has soap to cut now and soap still curing, whatever the day", () => {
  const batches = home.bar.map(({ detail }) => batchOf(detail.bar));
  expect(batches.some((batch) => batch?.curing)).toBe(true);
  expect(batches.filter((batch) => !batch?.curing).length).toBeGreaterThan(2);
  // 견본 날짜라는 표시가 관리자까지 따라간다.
  for (const { detail } of home.bar) expect(detail.bar!.sampleDate).toBe(true);
});

it("makes no medical claim about soap", () => {
  // 고형 비누도 화장품이다. 치료하거나 균을 없앤다고 적을 수 없다.
  expect(JSON.stringify([sampleData, shopInfo])).not.toMatch(
    /아토피|여드름|건선|습진|항균|살균|소독|항염|염증|치료|치유|완치|재생|해독|디톡스|면역|무독성|천연|유기농|저자극|약용|의약/,
  );
});

it("uses each photo at the ratio of its place", async () => {
  for (const [url, file] of Object.entries(samplePhotos())) {
    const { width, height } = await sharp(file).metadata();
    const ratio = /\/(hand|wrap)/.test(url) ? 4 / 5 : 1;
    expect(width! / height!, url).toBeCloseTo(ratio, 1);
  }
});

it("has one neutral bar, a stone and four grains to colour every soap with", async () => {
  const size = async (name: string) => {
    const { width, height, hasAlpha } = await sharp(
      `public/soap/${name}.webp`,
    ).metadata();
    return { ratio: width! / height!, hasAlpha };
  };
  expect((await size("bar-wide")).ratio).toBeCloseTo(3, 1);
  expect((await size("bar-tall")).ratio).toBeCloseTo(0.4, 1);
  expect((await size("stone-wide")).ratio).toBeGreaterThan(1);
  expect((await size("stone-tall")).ratio).toBeLessThan(1);
  for (const grain of ["plain", "swirl", "layer", "fleck"])
    for (const kind of ["grain", "face"])
      expect((await size(`${kind}-${grain}`)).ratio).toBe(1);
});

it("filters by category and searches names without spaces", async () => {
  const find = async (search: string, categoryId?: string) =>
    (
      await sampleCatalog.findAll(
        { search, categoryId, status: "" },
        { page: 1, limit: 50 },
      )
    ).items;
  const [first] = products;
  expect(
    (await find(first.name.replaceAll(" ", ""))).map((p) => p.id),
  ).toContain(first.id);
  expect(await find("", first.categoryId!)).toEqual(
    products.filter((p) => p.categoryId === first.categoryId),
  );
  expect(await sampleCatalog.find("없는 상품")).toBeNull();
});

it.each([
  ["saved", false],
  ["blocked", true],
])(
  "keeps the cart and orders in the browser when storage is %s",
  async (_name, blocked) => {
    browser(blocked);
    await sampleCart.setQuantity(products[0].skus[0].id, 2);
    const cart = await sampleCart.find();
    expect(cart.items).toMatchObject([
      { productId: products[0].id, quantity: 2, purchasable: true },
    ]);
    expect(cart.total).toBe(cart.subtotal + cart.shippingFee);
    await expect(
      sampleCart.setQuantity(products[0].skus[0].id, 1000),
    ).rejects.toThrow("까지 담을 수 있어요");

    const id = await sampleOrders.place();
    expect((await sampleCart.find()).items).toEqual([]);
    expect(await sampleOrders.find(id)).toMatchObject({
      total: cart.total,
      paymentLabel: "결제 없음",
      items: [{ name: products[0].name, quantity: 2 }],
    });
    await expect(sampleOrders.place()).rejects.toThrow("장바구니");
  },
);

it("keeps a box of three together and never sells it empty", async () => {
  const [a, b, c] = home.bar;
  const box = home.box!.skus[0];
  const pick = [a.skus[0], b.skus[1], c.skus[2]];
  const ids = [...pick, box].map(({ id }) => id);
  await sampleCart.setQuantity(a.skus[0].id, 2);
  await sampleCart.addBox(ids);
  await sampleCart.addBox(ids);
  const { items, subtotal } = await sampleCart.find();
  const boxes = [...new Set(items.map((line) => line.box))].filter(Boolean);
  expect(boxes).toHaveLength(2);
  const boxTotal = pick.reduce((sum, sku) => sum + sku.price, box.price);
  expect(subtotal).toBe(a.skus[0].price * 2 + boxTotal * 2);

  await sampleCart.removeBox(boxes[0]);
  expect((await sampleCart.find()).subtotal).toBe(
    a.skus[0].price * 2 + boxTotal,
  );
  // 따로 담은 조각과 상자 안의 조각은 같은 재고를 쓴다.
  await expect(
    sampleCart.setQuantity(a.skus[0].id, a.skus[0].available),
  ).rejects.toThrow("까지 담을 수 있어요");
  await expect(sampleCart.setQuantity(box.id, 1)).rejects.toThrow("조각 세 개");
  await expect(
    sampleCart.addBox([a.skus[0], a.skus[1], b.skus[0], box].map((s) => s.id)),
  ).rejects.toThrow("서로 다른");
  const order = await sampleOrders.find(await sampleOrders.place());
  expect(order.items.filter((line) => line.box)).toHaveLength(4);
  expect(order.items[0].cut).toMatchObject({
    cm: thicknessOf(pick[0].options),
  });
});

it("shows the same setup message in the admin guide, README and AGENTS", () => {
  for (const file of ["README.md", "AGENTS.md"]) {
    // 인용 표시와 들여쓰기만 떼고 줄까지 비교한다.
    const text = readFileSync(file, "utf8").replaceAll(/^ *> ?/gm, "");
    expect(text, file).toContain(SETUP_PROMPT);
  }
  // 작업 화면의 입력칸에 그대로 들어간다. 채울 빈칸이 줄마다 하나씩 있어야 한다.
  expect(SETUP_PROMPT.length).toBeLessThanOrEqual(1000);
  const blanks = SETUP_PROMPT.split("\n").filter((line) => line.endsWith(":"));
  expect(blanks.length).toBeGreaterThanOrEqual(5);
  expect(blanks.length).toBeLessThanOrEqual(8);
});
