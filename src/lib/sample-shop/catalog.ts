import {
  cutPrice,
  formatMoney,
  formatOptions,
  formatPriceRange,
  THICKNESS,
  thicknessLabel,
  type Bar,
  type CategoryView,
  type ProductView,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { addDays, kstToday } from "@/lib/kst";
import { shopInfo } from "@/lib/shop-info";
import { shelve, type StorefrontView } from "@/lib/storefront";
import type { CatalogAPI } from "@/services/app/api/catalog";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import {
  banners,
  barOrder,
  categories as groups,
  cureDays,
  detailNotice,
  items,
  mold,
  pictureSize,
  sections,
  thicknesses,
  type SampleItem,
} from "./items";

const STOCK = 20;
const address = (file: string) => `/sample/${file}`;
function picture(file: string): ImageAsset {
  const [width, height] = pictureSize(file);
  return { url: address(file), width, height };
}

/** 상품 사진에는 목록에서 쓰는 480px 사진(`-s.webp`)이 함께 있다. */
const productPicture = (file: string): ImageAsset => ({
  ...picture(file),
  thumb: address(file.replace(/\.webp$/, "-s.webp")),
});

const categories: CategoryView[] = groups.map(({ id, name, image }) => ({
  id,
  slug: id,
  name,
  image: image ? picture(image) : null,
}));

function barOn(
  today: string,
  { madeDaysAgo, nextInDays, ...look }: NonNullable<SampleItem["bar"]>,
): Bar {
  return {
    ...look,
    ...mold,
    madeOn: addDays(today, -madeDaysAgo),
    cureDays,
    nextOn: nextInDays ? addDays(today, nextInDays) : "",
    sampleDate: true,
  };
}

function productOn(today: string, item: SampleItem): ProductView {
  const bar = item.bar ? barOn(today, item.bar) : null;
  const cuts = bar
    ? thicknesses.map((cm) => ({
        options: [{ name: THICKNESS, value: thicknessLabel(cm) }],
        price: cutPrice(bar, cm),
        soldOut: item.soldOut?.includes(cm),
      }))
    : [{ options: [], price: item.price ?? 0, soldOut: false }];
  const skus = cuts.map(({ options, price, soldOut }, index) => {
    const code = `${item.id}-${index + 1}`;
    const available = soldOut ? 0 : STOCK;
    return {
      id: code,
      code,
      options,
      optionLabel: formatOptions(options),
      price,
      priceLabel: formatMoney(price),
      onHand: available,
      reserved: 0,
      available,
      active: true,
    };
  });
  return {
    id: item.id,
    slug: item.id,
    name: item.name,
    description: item.description,
    categoryId: item.category || null,
    status: "active",
    statusLabel: "판매 중",
    images: item.images.map(productPicture),
    detail: {
      label: item.label ?? "",
      scent: item.scent ?? "",
      bar,
      box: item.box ?? false,
      care: item.care ?? [],
      scenes: (item.scenes ?? []).map((scene) => ({
        ...scene,
        image: picture(scene.image),
      })),
      swatches: [],
      facts: (item.facts ?? []).map(([name, value]) => ({ name, value })),
      table: item.table ?? { title: "", columns: [], rows: [] },
      notice: bar ? detailNotice : "",
    },
    skus,
    priceLabel: formatPriceRange(skus.map((sku) => sku.price)),
    createdLabel: "",
  };
}

/** 견본의 만든 날은 여는 날에 맞춰 움직여서 늘 굳는 중인 비누가 있다. 오래 떠 있는 서버에서도 날짜가 묵지 않게 물을 때마다 만든다. */
function shopOn(today: string) {
  const products = items.map((item) => productOn(today, item));
  const home: StorefrontView = {
    name: shopInfo.name,
    categories,
    banners: banners.map(({ image, alt, title, text, href }) => ({
      image: picture(image),
      alt,
      title,
      text,
      href: href ?? "/making",
      enabled: true,
    })),
    collections: sections.map(({ title, image, items }) => ({
      title,
      ...(image ? { image: picture(image) } : {}),
      products: items.flatMap(
        (id) => products.find((product) => product.id === id) ?? [],
      ),
    })),
    ...shelve(products, barOrder),
  };
  return { products, categories, home };
}

/** 화면, 테스트, 스토리, `pnpm seed:catalog` 가 함께 쓰는 견본 내용. */
export const sampleData = shopOn(kstToday());
export const sampleProducts = () => shopOn(kstToday()).products;

export const sampleStorefront: StorefrontAPI = {
  find: async () => shopOn(kstToday()).home,
};

const compact = (text: string) =>
  text.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();

export const sampleCatalog: CatalogAPI = {
  find: async (id) =>
    sampleProducts().find((product) => product.id === id) ?? null,
  categories: async () => structuredClone(categories),
  async findAll(filter, { page, limit }) {
    const search = compact(filter.search);
    const found = sampleProducts().filter(
      (product) =>
        (!filter.categoryId || product.categoryId === filter.categoryId) &&
        compact(
          product.name + product.detail.label + product.detail.scent,
        ).includes(search),
    );
    return {
      items: found.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: found.length,
      totalPages: Math.ceil(found.length / limit),
    };
  },
};
