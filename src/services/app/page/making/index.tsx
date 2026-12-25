"use client";
import { Suspense } from "react";
import { batchOf } from "@/lib/commerce";
import { kstToday, shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { storefrontText as text } from "@/lib/ui-text";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { useCatalog } from "@/services/app/state/catalog";
import { CureChart } from "@/services/app/_components/cure-chart";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { faceOf, SoapFace } from "@/services/app/_components/soap-face";
import { isSoap } from "@/services/app/_components/use-cut";

export default function Making() {
  return (
    <AppScreen>
      <main className="shop-section re-making">
        <h1 className="shop-page-title">{text.pages.making}</h1>
        <Suspense fallback={<p role="status">날짜를 불러오는 중…</p>}>
          <Dates />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}

function Dates() {
  const home = useCatalog((s) => s.home.suspend().data);
  const today = kstToday();
  const soaps = (home?.bar ?? []).filter(isSoap);
  const dated = soaps
    .filter(({ detail }) => batchOf(detail.bar, { live: !sampleShop }))
    .toSorted((a, b) => b.detail.bar.madeOn.localeCompare(a.detail.bar.madeOn));
  const next = soaps
    .filter(
      ({ detail: { bar } }) =>
        bar.nextOn > today && (sampleShop || !bar.sampleDate),
    )
    .toSorted((a, b) => a.detail.bar.nextOn.localeCompare(b.detail.bar.nextOn));
  if (!dated.length && !next.length) return <p>아직 적어 둔 날짜가 없어요.</p>;
  return (
    <>
      <p className="re-lead">
        한 덩이를 부어 6주 동안 굳힙니다. 아직 굳는 비누도 먼저 담을 수 있고, 다
        굳는 날에 잘라 보내요.
      </p>
      {dated.length > 0 && (
        <section aria-label="굳히는 날짜">
          <CureChart legend soaps={dated} />
        </section>
      )}
      {next.length > 0 && (
        <section className="re-next">
          <h2>다음에 만드는 날</h2>
          <ul>
            {next.map((soap) => (
              <li key={soap.id}>
                <SoapFace {...faceOf(soap)} />
                <strong>
                  {shortDate(soap.detail.bar.nextOn, { weekday: true })}
                </strong>
                <span>{soap.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
