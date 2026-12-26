import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import type { StorefrontView } from "@/lib/storefront";
const state = vi.hoisted(() => ({ home: {} as StorefrontView }));
vi.mock("@/services/app/state/catalog", () => ({
  useCatalog: (select: (state: unknown) => unknown) =>
    select({ home: { suspend: () => ({ data: state.home }) } }),
}));
vi.mock("@/services/app/state/cart", () => ({ useCart: () => ({}) }));
vi.mock("@/services/app/state/user", () => ({
  useUser: () => ({ id: "shopper" }),
}));
import { sampleData } from "@/lib/sample-shop";
import { HomeContent } from "@/services/app/page/home/content";

const render = () => renderToStaticMarkup(createElement(HomeContent));

it("opens with the uncut bar so a slice can be bought before anything else", () => {
  state.home = structuredClone(sampleData.home);
  const html = render();
  const [stage] = html.split('class="re-block"');
  const { bar } = state.home;
  expect(stage.match(/re-segment/g)).toHaveLength(bar.length);
  for (const { name } of bar) expect(stage).toContain(name);
  expect(stage).toContain('role="slider"');
  expect(stage).toContain("장바구니 담기");
  // live에서는 이관한 견본 날짜를 숨기고, 공방이 입력한 제조일만 노출한다.
  expect(stage).not.toContain("제조일");
  bar[1].detail.bar!.sampleDate = false;
  expect(render()).toContain("제조일");
  expect(stage).toContain("100g당");
  expect(stage).toContain("한 조각");
  expect(stage).toContain(bar[1].detail.scent);
  // 관리자가 올린 사진과 진열이 그 뒤에 순서대로 나온다.
  const later = [...state.home.banners, ...state.home.collections].map(
    ({ title }) => html.lastIndexOf(`>${title}<`),
  );
  expect(later).toEqual(later.toSorted((a, b) => a - b));
  expect(later[0]).toBeGreaterThan(stage.length);
});

it("leaves out the bar, the box and the dates when the shop has none", () => {
  state.home = {
    ...structuredClone(sampleData.home),
    bar: [],
    box: null,
    banners: [],
  };
  const html = render();
  expect(html).not.toContain("re-stage");
  expect(html).not.toContain("re-chart");
  expect(html).not.toContain("re-box-row");
  expect(html).toContain(state.home.collections[0].title);
});
