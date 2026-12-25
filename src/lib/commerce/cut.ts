import { addDays, kstToday, nextWorkday } from "@/lib/kst";
import type { SkuOption } from "./index";
import type { ProductDetail } from "./product-detail";

export type Bar = NonNullable<ProductDetail["bar"]>;
/** 비누의 색과 결. 사진 한 장에 이 둘을 입혀 덩이와 조각을 보여 준다. */
export type SoapLook = Pick<Bar, "color" | "grain">;
/** 주문한 순간의 조각. 나중에 관리자에서 값을 바꿔도 주문 내역은 그대로다. */
export type CutPiece = SoapLook & {
  cm: number;
  /** 가장 가벼운 조각의 무게(g). 값도 이 무게로 정한다. */
  grams: number;
  /** 굳는 중에 예약했으면 보내는 날. 바로 보내면 빈 글. */
  sendOn: string;
};

/** 두께 옵션의 이름. SKU 옵션 값은 "2.5cm" 처럼 적는다. */
export const THICKNESS = "두께";
/** 한 상자에 담는 조각의 수. */
export const BOX_PIECES = 3;

export const thicknessLabel = (cm: number) => `${cm}cm`;
export function thicknessOf(options: SkuOption[]): number | null {
  const value = options.find(({ name }) => name === THICKNESS)?.value ?? "";
  const [, number] = /^(\d+(?:\.\d+)?)\s*cm$/.exec(value) ?? [];
  return number && Number(number) > 0 ? Number(number) : null;
}

// 소수 곱셈의 끝자리 오차로 1g 이 모자라게 나오지 않게 한다.
const floor = (value: number) => Math.floor(value + 1e-6);

/** 손으로 자르면 무게가 조금씩 다르다. 나올 수 있는 가장 가벼운 조각의 무게. */
export const leastGrams = (
  { width, height, density, loss }: Bar,
  cm: number,
): number => floor(width * height * cm * density * (1 - loss / 100));

/** 가장 가벼운 무게에 100g 값을 곱하고 100원 아래는 버린다. */
export const cutPrice = (bar: Bar, cm: number): number =>
  floor((leastGrams(bar, cm) * bar.per100) / 100 / 100) * 100;

/**
 * 덩이로 파는 비누는 값을 손으로 적지 않는다. 100g 값과 두께로 SKU 가격을 다시 계산한다.
 * 견본, 관리자 화면, DB 저장이 모두 이 함수를 쓴다.
 */
export function priceByCut<T extends { options: SkuOption[]; price: number }>(
  detail: Pick<ProductDetail, "bar">,
  skus: T[],
): T[] {
  const { bar } = detail;
  if (!bar) return skus;
  return skus.map((sku) => {
    const cm = thicknessOf(sku.options);
    if (!cm) throw new Error("두께 옵션을 2.5cm 처럼 적어 주세요.");
    const price = cutPrice(bar, cm);
    if (!price) throw new Error("100g 값과 두께를 확인해 주세요.");
    return { ...sku, price };
  });
}

export type Batch = {
  madeOn: string;
  /** 다 굳는 날. */
  readyOn: string;
  /** 예약한 조각을 보내는 날. 주말이면 다음 월요일. */
  sendOn: string;
  curing: boolean;
  daysLeft: number;
  /** 굳은 정도 0~1. */
  progress: number;
};

const DAY = 86_400_000;
const days = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/**
 * 만든 날에서 다 굳는 날과 보내는 날을 계산한다. 만든 날이 없으면 null.
 * 실제로 판매하는 상점(`live`)에서는 견본 날짜를 손님에게 보이지 않는다.
 */
export function batchOf(
  bar: Bar | null,
  { live = false, today = kstToday() }: { live?: boolean; today?: string } = {},
): Batch | null {
  if (!bar?.madeOn || (live && bar.sampleDate)) return null;
  const readyOn = addDays(bar.madeOn, bar.cureDays);
  const daysLeft = Math.max(0, days(today, readyOn));
  return {
    madeOn: bar.madeOn,
    readyOn,
    sendOn: nextWorkday(readyOn),
    curing: daysLeft > 0,
    daysLeft,
    progress: bar.cureDays
      ? Math.min(1, Math.max(0, days(bar.madeOn, today) / bar.cureDays))
      : 1,
  };
}

export function pieceOf(
  { bar }: Pick<ProductDetail, "bar">,
  options: SkuOption[],
  when?: { live?: boolean; today?: string },
): CutPiece | null {
  const cm = thicknessOf(options);
  if (!bar || !cm) return null;
  const batch = batchOf(bar, when);
  return {
    color: bar.color,
    grain: bar.grain,
    cm,
    grams: leastGrams(bar, cm),
    sendOn: batch?.curing ? batch.sendOn : "",
  };
}

/** 한 상자에 든 줄을 보고 담을 수 없는 까닭을 준다. 담을 수 있으면 빈 글. */
export function boxProblem(
  lines: {
    productId: string;
    quantity: number;
    detail: Pick<ProductDetail, "bar" | "box">;
  }[],
): string {
  const pieces = lines.filter(({ detail }) => detail.bar);
  if (lines.some(({ quantity }) => quantity !== 1))
    return "한 상자에는 조각을 하나씩 담아 주세요.";
  if (
    pieces.length !== BOX_PIECES ||
    new Set(pieces.map(({ productId }) => productId)).size !== BOX_PIECES
  )
    return "서로 다른 비누 세 조각을 골라 주세요.";
  if (
    lines.length !== BOX_PIECES + 1 ||
    lines.filter(({ detail }) => detail.box).length !== 1
  )
    return "상자를 다시 담아 주세요.";
  return "";
}

/** 한 번에 보내므로 가장 늦게 굳는 조각에 맞춘다. 모두 굳었으면 빈 글. */
export const shipsOn = (pieces: { cut: CutPiece | null }[]): string =>
  pieces.reduce(
    (last, { cut }) => (cut && cut.sendOn > last ? cut.sendOn : last),
    "",
  );

/** 상자에 든 줄을 상자끼리 묶고 나머지는 그대로 둔다. 담은 순서를 지킨다. */
export function groupBoxes<T extends { box: string }>(
  lines: T[],
): { box: string; lines: T[] }[] {
  const groups: { box: string; lines: T[] }[] = [];
  for (const line of lines) {
    const group = line.box && groups.find(({ box }) => box === line.box);
    if (group) group.lines.push(line);
    else groups.push({ box: line.box, lines: [line] });
  }
  return groups;
}
