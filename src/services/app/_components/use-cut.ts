"use client";
import { useState } from "react";
import {
  leastGrams,
  thicknessOf,
  type Bar,
  type ProductView,
  type SkuView,
} from "@/lib/commerce";

export type Cut = { cm: number; grams: number; sku: SkuView; soldOut: boolean };
export type SoapProduct = ProductView & {
  detail: ProductView["detail"] & { bar: Bar };
};
export const isSoap = (product: ProductView): product is SoapProduct =>
  Boolean(product.detail.bar);

/** 이 덩이를 자를 수 있는 두께. 얇은 것부터. */
export const cutsOf = ({ detail, skus }: SoapProduct): Cut[] =>
  skus
    .flatMap((sku) => {
      const cm = thicknessOf(sku.options);
      return cm && sku.active
        ? {
            cm,
            sku,
            grams: leastGrams(detail.bar, cm),
            soldOut: sku.available < 1,
          }
        : [];
    })
    .toSorted((a, b) => a.cm - b.cm);

/** 살 수 있는 두께 가운데 바라는 두께에 가장 가까운 것. 모두 품절이면 그냥 가까운 것. */
export function nearestCut(cuts: Cut[], cm: number): Cut | undefined {
  const open = cuts.filter(({ soldOut }) => !soldOut);
  return (open.length ? open : cuts).toSorted(
    (a, b) => Math.abs(a.cm - cm) - Math.abs(b.cm - cm),
  )[0];
}

const FIRST_CM = 2.5;

/** 고른 비누와 두께. 비누를 바꿔도 고른 두께를 지킨다. */
export function useCut(soaps: SoapProduct[], firstId?: string) {
  const [soapId, setSoapId] = useState(firstId);
  const [cm, setCm] = useState(FIRST_CM);
  // 두 번째 비누를 먼저 골라 두면 양옆이 이어진 덩이로 보인다.
  const soap =
    soaps.find(({ id }) => id === soapId) ?? soaps[1] ?? soaps[0] ?? null;
  const cuts = soap ? cutsOf(soap) : [];
  return {
    soap,
    cuts,
    cut: nearestCut(cuts, cm),
    pick: setSoapId,
    slide: setCm,
  };
}
