"use client";
import { shopInfo } from "@/lib/shop-info";
import { AddCut } from "@/services/app/_components/add-cut";
import { CutPanel, CutPrice } from "@/services/app/_components/cut-panel";
import { SoapBar } from "@/services/app/_components/soap-bar";
import { useCut, type SoapProduct } from "@/services/app/_components/use-cut";
import { Story } from "./story";

/** 덩이로 파는 비누의 상세. 이 비누만으로 이어진 덩이에서 두께를 고른다. 휴대폰에서는 값과 담기가 화면 아래에 붙는다. */
export function SoapDetail({
  soap,
  mobile,
}: {
  soap: SoapProduct;
  mobile: boolean;
}) {
  const { cuts, cut, slide } = useCut([soap], soap.id);
  const add = <AddCut soap={soap} cut={cut} />;
  return (
    <>
      <section className="re-solo re-stone" aria-label="두께로 자르기">
        <SoapBar
          solo
          soaps={[soap]}
          soap={soap}
          cuts={cuts}
          cut={cut}
          stamp={soap.detail.label || shopInfo.wordmark}
          onSlide={slide}
        />
        <CutPanel soap={soap} cuts={cuts} cut={cut} onSlide={slide}>
          {!mobile && add}
        </CutPanel>
      </section>
      <Story product={soap} />
      {mobile && (
        <div className="shop-buy-bar">
          <CutPrice cut={cut} />
          {add}
        </div>
      )}
    </>
  );
}
