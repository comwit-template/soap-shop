"use client";
import type { ReactNode } from "react";
import {
  formatMoney,
  groupBoxes,
  shipsOn,
  type CutPiece,
} from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { shortDate } from "@/lib/kst";
import { SoapFace } from "./soap-face";

type Line = {
  box: string;
  skuId: string;
  name: string;
  optionLabel: string;
  image: ImageAsset | null;
  cut: CutPiece | null;
  quantity: number;
  unitPrice: number;
};

/** 두께와 가장 가벼운 무게, 예약이면 보내는 날. 좁은 칸에서도 날짜와 무게의 가운데가 끊기지 않는다. */
function cutNote({ cm, grams, sendOn }: CutPiece, sample: boolean) {
  return [
    `${cm}cm`,
    `${grams}g 이상`,
    sendOn && `${shortDate(sendOn)} ${sample ? "발송 예시" : "발송 가능"}`,
  ]
    .filter(Boolean)
    .map((text) => text.replaceAll(" ", "\u00a0"))
    .join(" · ");
}

/** 장바구니, 주문서, 주문 상세가 함께 쓰는 목록. 상자에 담은 조각은 한 묶음으로 보인다. */
export function LineGroups<T extends Line>({
  lines,
  after,
  afterBox,
  sample = false,
}: {
  lines: T[];
  sample?: boolean;
  /** 수량처럼 줄마다 붙는 것. */
  after?(line: T): ReactNode;
  afterBox?(box: string, lines: T[]): ReactNode;
}) {
  return (
    <ul className="re-lines">
      {groupBoxes(lines).map(({ box, lines: group }) => {
        const pieces = group.filter(({ cut }) => cut);
        const holder = group.find(({ cut }) => !cut);
        if (!box || !holder)
          return group.map((line) => (
            <li key={line.skuId}>
              <SoapFace image={line.image} look={line.cut} />
              <div>
                <h2>{line.name}</h2>
                {line.cut && <p>{cutNote(line.cut, sample)}</p>}
                {after?.(line)}
              </div>
              <strong>{formatMoney(line.unitPrice * line.quantity)}</strong>
            </li>
          ));
        return (
          <li key={box} data-box>
            <span className="re-boxed">
              {pieces.map((line) => (
                <SoapFace key={line.skuId} image={line.image} look={line.cut} />
              ))}
            </span>
            <div>
              <h2>{holder.name}</h2>
              {pieces.map((line) => (
                <p key={line.skuId}>
                  {line.name} {line.cut && cutNote(line.cut, sample)}
                </p>
              ))}
              {afterBox?.(box, group)}
            </div>
            <strong>
              {formatMoney(
                group.reduce(
                  (sum, { unitPrice, quantity }) => sum + unitPrice * quantity,
                  0,
                ),
              )}
            </strong>
          </li>
        );
      })}
    </ul>
  );
}

/** 굳는 비누가 섞이면 주문 전체를 언제 보내는지 적는다. */
export function ShipNote({ lines }: { lines: Line[] }) {
  const sendOn = shipsOn(lines);
  if (!sendOn) return null;
  return (
    <p className="re-ship">
      <b>{shortDate(sendOn, { weekday: true })}요일 발송 예정</b>
      {lines.length > 1 && " · 모든 상품을 이날 함께 보냅니다."}
    </p>
  );
}
