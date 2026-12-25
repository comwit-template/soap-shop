import { shelve } from "@/lib/storefront";
import type { StorefrontAPI } from "@/services/app/api/storefront";
import { mockApi } from "../runtime";
export const storefront = {
  find: mockApi<StorefrontAPI["find"]>((db) => ({
    name: db.settings.name,
    banners: db.storefront.banners.filter((banner) => banner.enabled),
    categories: db.categories,
    ...shelve(
      db.products.filter((product) => product.status === "active"),
      db.storefront.bar ?? [],
    ),
    collections: db.storefront.collections
      .map((section) => ({
        title: section.title,
        image: section.image,
        products: section.productIds.flatMap((id) =>
          db.products.filter(
            (product) => product.id === id && product.status === "active",
          ),
        ),
      }))
      .filter((section) => section.products.length > 0),
  })),
} satisfies StorefrontAPI;
