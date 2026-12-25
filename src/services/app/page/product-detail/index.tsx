"use client";

import type { ReactNode } from "react";
import { keepPreviousKey } from "@/lib/state";
import type { ProductView } from "@/lib/commerce";
import { useCatalog } from "@/services/app/state/catalog";
import { useMobile } from "@comwit/ui";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { faceOf, SoapFace } from "@/services/app/_components/soap-face";
import { isSoap } from "@/services/app/_components/use-cut";
import { Purchase } from "./purchase";
import { SoapDetail } from "./soap-stage";
import { Story } from "./story";
import { ProductNotFound } from "./not-found";

export { ProductDetailSkeleton } from "./skeleton";
export { ProductNotFound } from "./not-found";

// 상품 상세. 디자인은 섹션 파일로 나눠 바꾼다(page.ai.md). 담기는 useCart.actions.
//
// 진입 셋이 같은 `.suspend(id)` 한 줄을 탄다(state.ai.md → Detail seed).
//   - 직접 진입·새로고침·공유·봇: suspend → 같은 요청에서 SSR(SEO), 결과는 클라 캐시로 스트리밍.
//   - 목록에서 소프트 내비: detail 모델의 `seed` 가 list 캐시의 항목을 찾아 바로 그린다(`isPartial: true`, 스켈레톤 없음).
//     커밋 뒤 백그라운드로 전체 상세를 다시 받아 최신 재고로 올라간다.
//   - 목록 캐시가 없는 소프트 내비(장바구니 → 상품): 클라에서 기다리는 동안 스켈레톤.
export default function ProductDetail({
  productId,
}: {
  productId: string | undefined;
}) {
  const { isMobile } = useMobile();
  // 뒤로 가는 동안 라우터에서 ID가 사라져도 이 화면의 마지막 조회를 유지한다.
  const { detail } = useCatalog((state) => ({
    detail: state.detail.suspend(productId ?? keepPreviousKey),
  }));
  const product = detail.data;
  if (productId == null && !product && !detail.isSuccess) return null;

  // 없는 상품은 queryFn 이 null 을 돌려준다(목록 캐시에 남은 삭제 상품도 재조회가 null). 오류는 not-found 가 아니다:
  // seed 위에서 재조회가 실패하면 `isError` 와 함께 목록 항목이 그대로 남는다.
  if (!product) return <ProductNotFound />;

  const purchase = (
    <Purchase key={product.id} product={product} mobile={isMobile} />
  );
  // 이 템플릿의 목록 항목은 곧 상세(같은 presentProduct)라 `isPartial` 동안에도 모든 필드가 있다.
  // 상세에만 있는 필드를 더하면 `detail.isPartial ? <SectionBones /> : <Section data={product.x} />` 로 가른다.
  return (
    <>
      <main
        aria-busy={detail.isPartial}
        className="shop-detail"
        data-mobile={isMobile || undefined}
      >
        {isSoap(product) ? (
          <SoapDetail key={product.id} soap={product} mobile={isMobile} />
        ) : (
          <>
            <Goods product={product}>{!isMobile && purchase}</Goods>
            <Story product={product} />
            {isMobile && purchase}
          </>
        )}
      </main>
      {!isMobile && <ShopFooter />}
    </>
  );
}

/** 자르지 않고 낱개로 파는 상품. */
function Goods({
  product,
  children,
}: {
  product: ProductView;
  children: ReactNode;
}) {
  const { label } = product.detail;
  return (
    <div className="re-goods">
      <div className="shop-gallery">
        {product.images.length ? (
          product.images.map((image, index) => (
            <img
              key={image.url}
              src={image.url}
              width={image.width}
              height={image.height}
              alt={`${product.name} ${index + 1}`}
              loading={index === 0 ? "eager" : "lazy"}
            />
          ))
        ) : (
          <SoapFace {...faceOf(product)} />
        )}
      </div>
      <section className="shop-product-info">
        {label && (
          <p className="re-label" lang="en">
            {label}
          </p>
        )}
        <h1>{product.name}</h1>
        <p className="shop-description">{product.description}</p>
        {children}
      </section>
    </div>
  );
}
