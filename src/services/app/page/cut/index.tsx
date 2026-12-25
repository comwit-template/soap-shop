"use client";
import { Suspense } from "react";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { ShopFooter } from "@/services/app/_components/shop-footer";
import { BoxMaker } from "./box-maker";

export default function CutBox() {
  return (
    <AppScreen>
      <main className="re-cut-page re-stone">
        <Suspense
          fallback={
            <div className="shop-loading" role="status">
              덩이를 올리는 중…
            </div>
          }
        >
          <BoxMaker />
        </Suspense>
      </main>
      <ShopFooter />
    </AppScreen>
  );
}
