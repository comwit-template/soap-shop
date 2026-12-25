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
  expect(stage).toMatch(/잘라서 담기|예약 담기/);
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
