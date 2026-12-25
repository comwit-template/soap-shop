"use client";

import Link from "next/link";
import {
  batchOf,
  formatMoney,
  formatPriceFrom,
  type ProductView,
} from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { Skeleton } from "@/lib/components/ui/skeleton";
import { faceOf, SoapFace } from "./soap-face";

/**
 * 상품 카드(목록·홈 공용). 정식 상세 주소로 가는 평범한 `<Link>` 다 — 클릭 액션이 없다. 상세는 detail 모델의 `seed` 가
 * list 캐시에서 이 항목을 찾아 바로 그린다(state.ai.md → Detail seed).
 */
export function ProductCard({
  product,
  eager,
}: {
  product: ProductView;
  eager?: boolean;
}) {
  const soldOut = product.skus.every((item) => !item.active || !item.available);
  const { bar, scent, box } = product.detail;
  const batch = batchOf(bar, { live: !sampleShop });
  return (
    <Link href={box ? "/cut" : `/products/${product.id}`} className="re-card">
      <SoapFace {...faceOf(product)} eager={eager} />
      <span className="re-card-text">
        <b>{product.name}</b>
        <span>
          {soldOut
            ? "품절"
            : bar
              ? `100g ${formatMoney(bar.per100)}`
              : formatPriceFrom(product.skus.map((item) => item.price))}
        </span>
        <small>
          {batch?.curing ? `${shortDate(batch.sendOn)}에 보내요` : scent}
        </small>
      </span>
    </Link>
  );
}

/** ProductCard 와 같은 자리·크기의 뼈대. 목록·홈 Suspense fallback 이 쓴다. */
export function ProductCardBones() {
  return (
    <div aria-hidden className="re-card">
      <Skeleton className="aspect-square w-full rounded-none" />
      <span className="re-card-text">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="mt-2 h-4 w-16" />
      </span>
    </div>
  );
}
