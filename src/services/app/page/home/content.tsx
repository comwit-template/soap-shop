"use client";
import Link from "next/link";
import { batchOf, BOX_PIECES } from "@/lib/commerce";
import { sampleShop } from "@/lib/shop-mode";
import { storefrontText as text } from "@/lib/ui-text";
import { useCatalog } from "@/services/app/state/catalog";
import { CureChart } from "@/services/app/_components/cure-chart";
import { ProductCard } from "@/services/app/_components/product-card";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { faceOf, SoapFace } from "@/services/app/_components/soap-face";
import { cutsOf, isSoap } from "@/services/app/_components/use-cut";
import { Collection } from "./collection";
import { CutStage } from "./cut-stage";

/** 상자에 담긴 모습으로 보여 줄 두께. 셋이 서로 달라야 고를 수 있다는 것이 보인다. */
const BOX_SAMPLE = [2, 3, 2.5];

export function HomeContent() {
  const home = useCatalog((s) => s.home.suspend().data);
  if (!home) return null;
  const { banners, collections, box } = home;
  const soaps = home.bar.filter(isSoap);
  const curing = soaps.filter(
    ({ detail }) => batchOf(detail.bar, { live: !sampleShop })?.curing,
  );
  const ready = soaps.filter((soap) => !curing.includes(soap));
  // 덩이의 앞에서부터 색이 겹치지 않게 하나 걸러 고른다.
  const boxed = ready
    .filter((_, index) => index % 2 === 0)
    .slice(0, BOX_PIECES)
    .map((soap, index) => ({ soap, cm: BOX_SAMPLE[index] }));
  const boxHref =
    "/cut?pieces=" +
    boxed
      .flatMap(({ soap, cm }) => {
        const cuts = cutsOf(soap);
        return (cuts.find((cut) => cut.cm === cm) ?? cuts[0])?.sku.id ?? [];
      })
      .join(",");
  return (
    <main className="shop-home">
      {soaps.length > 0 && <CutStage soaps={soaps} />}
      {ready.length > 0 && (
        <section className="re-block">
          <h2>{text.cured}</h2>
          <ul className="re-grid">
            {ready.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {curing.length > 0 && (
        <section className="re-block re-curing">
          <header>
            <h2>{text.curing}</h2>
            <p>
              6주를 다 채워야 단단해져요. 먼저 담아 두면 다 굳는 날에 잘라
              보내요.
            </p>
            <Link href="/making" className="re-more">
              {text.pages.making} 보기
            </Link>
          </header>
          <CureChart soaps={curing} />
        </section>
      )}
      {box && boxed.length === BOX_PIECES && (
        <section className="re-box-row re-stone">
          <Link href={boxHref} aria-label="이 세 조각으로 상자 채우기">
            {boxed.map(({ soap, cm }) => (
              <span key={soap.id} style={{ flexGrow: cm }}>
                <SoapFace {...faceOf(soap)} />
              </span>
            ))}
          </Link>
          <div>
            <h2>{box.name}</h2>
            <p>
              서로 다른 비누 셋을 골라 두께까지 정해 담아요. 상자는{" "}
              {box.priceLabel}이에요.
            </p>
            <Link href="/cut" className="re-more">
              상자 채우기
            </Link>
          </div>
        </section>
      )}
      {banners.length > 0 && (
        <section className="re-block" aria-label={text.banners}>
          <ul className="re-hands">
            {banners.map(({ image, alt, title, text, href }) => (
              <li key={image.url}>
                <Link href={href}>
                  <img
                    src={image.url}
                    width={image.width}
                    height={image.height}
                    alt={alt}
                    loading="lazy"
                  />
                  {title && <h3>{title}</h3>}
                  {text && <p>{text}</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {collections.map((collection, index) => (
        <Collection key={collection.title + index} collection={collection} />
      ))}
      <ShopFooter />
    </main>
  );
}
