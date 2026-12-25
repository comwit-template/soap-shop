"use client";
import type { ReactNode } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { batchOf } from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { Button } from "@/lib/components/ui/button";
import type { Cut, SoapProduct } from "./use-cut";

/** 다 굳었는지, 언제 보내는지 한 줄. 굳는 중이면 보내는 날을 적는다. */
export function CureLine({ soap }: { soap: SoapProduct }) {
  const batch = batchOf(soap.detail.bar, { live: !sampleShop });
  if (!batch) return null;
  return (
    <p className="re-cure" data-curing={batch.curing || undefined}>
      {!batch.curing ? (
        <>{shortDate(batch.madeOn)}에 만들어 다 굳은 비누예요.</>
      ) : batch.sendOn === batch.readyOn ? (
        <>
          <b>{shortDate(batch.sendOn, { weekday: true })}요일</b>에 다 굳어요.
          그날 잘라 보내요.
        </>
      ) : (
        <>
          <b>{shortDate(batch.readyOn)}</b>에 다 굳어요.{" "}
          <b>{shortDate(batch.sendOn, { weekday: true })}요일</b>에 잘라 보내요.
        </>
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
          <span>{cut.grams}g 이상</span>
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
  const { name, detail, description } = soap;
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
        <p className="re-about">{description.split("\n")[0]}</p>
        <CureLine soap={soap} />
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
