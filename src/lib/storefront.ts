import { z } from "zod";
import type { ImageAsset } from "@/lib/image";
import {
  imageSchema,
  entityId,
  type ProductView,
  type CategoryView,
} from "@/lib/commerce";
// Keep links inside this shop; reject protocol-relative and script URLs.
export const storefrontHref = z
  .string()
  .trim()
  .max(500)
  .refine(
    (value) => /^\/(?!\/)/.test(value) && !/[\\\u0000-\u0020]/.test(value),
    "쇼핑몰 내부 주소를 입력해주세요.",
  );
export const storefrontSchema = z.object({
  banners: z
    .array(
      z.object({
        image: imageSchema,
        alt: z.string().trim().min(1).max(160),
        href: storefrontHref,
        enabled: z.boolean(),
        title: z.string().trim().max(60).optional(),
        text: z.string().trim().max(120).optional(),
      }),
    )
    .max(12)
    .default([]),
  collections: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(80),
        productIds: z.array(entityId).max(24),
        /** 상품과 함께 놓는 큰 사진. 비우면 상품만 나온다. */
        image: imageSchema.optional(),
      }),
    )
    .max(24)
    .default([]),
  /** 첫 화면의 덩이에 놓는 비누와 순서. 비우면 덩이로 파는 상품을 모두 놓는다. */
  bar: z.array(entityId).max(24).default([]),
});
export type StorefrontInput = z.infer<typeof storefrontSchema>;
export type StorefrontView = {
  name: string;
  banners: StorefrontInput["banners"];
  collections: {
    title: string;
    image?: ImageAsset;
    products: ProductView[];
  }[];
  categories: CategoryView[];
  /** 덩이에 놓인 순서대로. */
  bar: ProductView[];
  /** 조각 세 개를 담는 상자. 팔지 않으면 null 이고 상자 화면이 나오지 않는다. */
  box: ProductView | null;
};
export const emptyStorefront = (): StorefrontInput => ({
  banners: [],
  collections: [],
  bar: [],
});

/** 살 수 있는 상품 가운데 덩이에 놓을 비누와 상자를 고른다. 견본과 DB 가 함께 쓴다. */
export function shelve(products: ProductView[], order: string[]) {
  const soaps = products.filter(({ detail }) => detail.bar);
  const placed = order.flatMap(
    (id) => soaps.find((product) => product.id === id) ?? [],
  );
  return {
    bar: placed.length ? placed : soaps,
    box: products.find(({ detail }) => detail.box) ?? null,
  };
}
