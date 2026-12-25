"use client";
import type { StorefrontView } from "@/lib/storefront";
import { ProductCard } from "@/services/app/_components/product-card";

/** 관리자가 정한 상품 진열. 사진이 있으면 사진 옆에 붙는다. */
export function Collection({
  collection: { title, image, products },
}: {
  collection: StorefrontView["collections"][number];
}) {
  return (
    <section
      className="re-block re-collection"
      data-photo={image ? true : undefined}
    >
      <h2>{title}</h2>
      {image && (
        <img
          src={image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading="lazy"
        />
      )}
      <ul className="re-grid" data-count={products.length}>
        {products.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
