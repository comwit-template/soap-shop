"use client";
import type { ReactNode } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { batchOf, formatMoney } from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { Button } from "@/lib/components/ui/button";
import type { Cut, SoapProduct } from "./use-cut";

/** 다 굳었는지, 언제 보내는지 한 줄. 굳는 중이면 보내는 날을 적는다. */
function CureLine({ batch }: { batch: ReturnType<typeof batchOf> }) {
  if (!batch) return null;
  return (
    <p className="re-cure" data-curing={batch.curing || undefined}>
      {batch.curing ? (
        <b>예약 · {shortDate(batch.sendOn)} 발송 예정</b>
      ) : (
        "숙성 완료 · 주문 다음 평일 발송"
      )}
    </p>
  );
}

/** 가장 가벼운 조각의 무게와 그 값. 두께를 바꾸면 화면을 읽어 주는 기기에도 바로 알린다. */
export function CutPrice({ cut }: { cut: Cut | undefined }) {
  return (
    <p aria-live="polite">
      {cut ? (
        <>
          <span>한 조각 {cut.grams}g 이상</span>
          <strong>{cut.sku.priceLabel}</strong>
        </>
      ) : (
        <strong>품절</strong>
      )}
    </p>
  );
}

/** 덩이 아래에 붙는 이름, 두께, 무게와 값. 담는 단추는 화면마다 달라 `children` 으로 받고, 없으면 값도 나오지 않는다. */
export function CutPanel({
  soap,
  cuts,
  cut,
  linked,
  onSlide,
  children,
}: {
  soap: SoapProduct;
  cuts: Cut[];
  cut: Cut | undefined;
  /** 이름을 누르면 상세로 간다. */
  linked?: boolean;
  onSlide(cm: number): void;
  children?: ReactNode;
}) {
  const { name, detail } = soap;
  const batch = batchOf(detail.bar, { live: !sampleShop });
  return (
    <div className="re-panel">
      <div className="re-panel-name">
        {linked ? (
          <h2>
            <Link href={`/products/${soap.id}`}>{name}</Link>
          </h2>
        ) : (
          <h1>{name}</h1>
        )}
        {detail.scent && <p className="re-scent">{detail.scent}</p>}
        <p className="re-about">
          100g당 {formatMoney(detail.bar.per100)}
          {batch && <> · 제조일 {shortDate(batch.madeOn)}</>}
        </p>
        <CureLine batch={batch} />
      </div>
      <div className="re-cuts" role="group" aria-label="두께">
        {cuts.map((item) => (
          <Button
            key={item.cm}
            variant="plain"
            size="none"
            aria-pressed={item.cm === cut?.cm}
            disabled={item.soldOut}
            onClick={() => onSlide(item.cm)}
          >
            <i
              aria-hidden="true"
              style={
                { "--cm": item.cm, "--soap": detail.bar.color } as CSSProperties
              }
            />
            {item.cm}cm
            {item.soldOut && <small>품절</small>}
          </Button>
        ))}
      </div>
      {children && (
        <div className="re-buy">
          <CutPrice cut={cut} />
          {children}
        </div>
      )}
    </div>
  );
}
