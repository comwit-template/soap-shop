"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { Button } from "@/lib/components/ui/button";
import { AddCut } from "@/services/app/_components/add-cut";
import { CutPanel } from "@/services/app/_components/cut-panel";
import { SoapBar } from "@/services/app/_components/soap-bar";
import { useCut, type SoapProduct } from "@/services/app/_components/use-cut";

/** 첫 화면. 자르지 않은 덩이가 화면을 가로지르고, 고른 자리에서 바로 잘라 담는다. */
export function CutStage({ soaps }: { soaps: SoapProduct[] }) {
  const { soap, cuts, cut, pick, slide } = useCut(soaps);
  if (!soap) return null;
  const at = soaps.indexOf(soap);
  const step = (by: number, label: string, Icon: typeof ChevronLeft) => (
    <Button
      variant="plain"
      size="none"
      aria-label={label}
      disabled={!soaps[at + by]}
      onClick={() => pick(soaps[at + by].id)}
    >
      <Icon />
    </Button>
  );
  return (
    <section className="re-stage re-stone" aria-label={text.bar}>
      <header className="re-stage-head">
        <h1>
          <span className="sr-only">{shopInfo.wordmark} </span>긴 비누 한
          덩이에서 고른 두께만큼 잘라 드려요.
        </h1>
        <div>
          {step(-1, "앞 비누", ChevronLeft)}
          <span aria-hidden="true">
            {at + 1} / {soaps.length}
          </span>
          {step(1, "다음 비누", ChevronRight)}
        </div>
      </header>
      <SoapBar
        upright
        soaps={soaps}
        soap={soap}
        cuts={cuts}
        cut={cut}
        stamp={shopInfo.wordmark}
        onPick={pick}
        onSlide={slide}
      />
      <CutPanel linked soap={soap} cuts={cuts} cut={cut} onSlide={slide}>
        <AddCut soap={soap} cut={cut} />
      </CutPanel>
    </section>
  );
}
