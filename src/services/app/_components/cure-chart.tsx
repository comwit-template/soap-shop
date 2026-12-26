"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { batchOf } from "@/lib/commerce";
import { kstToday, shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import type { SoapProduct } from "./use-cut";

const at = (date: string, from: number, to: number) =>
  `${((Date.parse(date) - from) / (to - from)) * 100}%`;

/** 만든 날부터 다 굳는 날까지의 줄. 오늘 선까지 비누의 색이 차오른다. 곁의 글로도 같은 날짜를 읽을 수 있다. */
export function CureChart({
  soaps,
  legend,
}: {
  soaps: SoapProduct[];
  /** 줄 위에 만든 날, 오늘, 다 굳는 날을 적는다. */
  legend?: boolean;
}) {
  const today = kstToday();
  const rows = soaps.flatMap((soap) => {
    const batch = batchOf(soap.detail.bar, { live: !sampleShop, today });
    return batch ? { soap, batch } : [];
  });
  if (!rows.length) return null;
  const dates = [
    today,
    ...rows.flatMap(({ batch }) => [batch.madeOn, batch.readyOn]),
  ];
  const from = Math.min(...dates.map((date) => Date.parse(date)));
  const to = Math.max(...dates.map((date) => Date.parse(date)));
  return (
    <div style={{ "--today": at(today, from, to) } as CSSProperties}>
      {legend && (
        <p className="re-legend" aria-hidden="true">
          <span>제조일</span>
          <span>오늘 {shortDate(today)}</span>
          <span>숙성 완료일</span>
        </p>
      )}
      <ul className="re-chart">
        {rows.map(({ soap, batch }) => {
          const { bar } = soap.detail;
          return (
            <li
              key={soap.id}
              style={
                {
                  "--soap": bar.color,
                  "--from": at(batch.madeOn, from, to),
                  "--to": at(batch.readyOn, from, to),
                  "--done": `${batch.progress * 100}%`,
                } as CSSProperties
              }
            >
              <Link href={`/products/${soap.id}`}>
                <b>
                  {soap.name}
                  {batch.curing && (
                    <small className="block text-sm font-normal">
                      숙성까지 {batch.daysLeft}일
                    </small>
                  )}
                </b>
                <span className="re-track" aria-hidden="true">
                  <i />
                </span>
                <span>
                  제조일 {shortDate(batch.madeOn)}
                  <br />
                  숙성 완료일 {shortDate(batch.readyOn)}
                  {batch.curing && (
                    <>
                      <br />
                      <strong>발송 예정일 {shortDate(batch.sendOn)}</strong>
                    </>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
