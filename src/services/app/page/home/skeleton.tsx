"use client";

/** 홈 첫 화면의 Suspense fallback. 덩이가 들어올 자리를 돌 색으로 비워 둔다. */
export function HomeSkeleton() {
  return (
    <main className="shop-home" aria-busy="true">
      <div className="re-stage re-stone" />
    </main>
  );
}
