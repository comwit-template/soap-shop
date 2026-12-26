import { sampleShop } from "@/lib/shop-mode";
import Link from "next/link";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";

/** 가게 정보. 내용은 `src/lib/shop-info.ts` 에서 고친다. */
export function ShopFooter() {
  return (
    <footer className="shop-footer">
      <p className="re-footer-mark" aria-hidden="true">
        {shopInfo.wordmark}
      </p>
      <nav aria-label="하단 메뉴">
        <Link href="/products">{text.allProducts}</Link>
        <Link href="/cut">{text.pages.cut}</Link>
        <Link href="/making">{text.pages.making}</Link>
        <Link href="/account/orders">{text.pages.orders}</Link>
      </nav>
      {sampleShop ? (
        <p>
          {shopInfo.company} · {shopInfo.hours}
        </p>
      ) : (
        <>
          <p>
            <a href={`mailto:${shopInfo.email}`}>{shopInfo.email}</a>
            <br />
            {[shopInfo.phone, shopInfo.hours].filter(Boolean).join(" · ")}
          </p>
          <p>
            {shopInfo.company} · 대표 {shopInfo.owner} · 사업자등록번호{" "}
            {shopInfo.businessNumber}
            <br />
            통신판매업 {shopInfo.mailOrderNumber} · 화장품책임판매업{" "}
            {shopInfo.cosmeticsNumber}
            <br />
            {shopInfo.address}
          </p>
        </>
      )}
    </footer>
  );
}
