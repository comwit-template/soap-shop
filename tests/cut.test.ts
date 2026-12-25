import { describe, expect, it } from "vitest";
import {
  batchOf,
  boxProblem,
  cutPrice,
  groupBoxes,
  leastGrams,
  pieceOf,
  priceByCut,
  shipsOn,
  thicknessOf,
  type Bar,
} from "@/lib/commerce";
import { addDays, kstToday, nextWorkday, shortDate } from "@/lib/kst";

/** 견본과 따로 둔 숫자. 받은 사람이 상품을 바꿔도 이 계산은 그대로여야 한다. */
const bar: Bar = {
  color: "#b8736c",
  grain: "swirl",
  per100: 7800,
  width: 7.5,
  height: 5.5,
  density: 1.05,
  loss: 4,
  madeOn: "2026-12-01",
  cureDays: 42,
  nextOn: "",
  sampleDate: false,
};
const thickness = (value: string) => [{ name: "두께", value }];

describe("weight and price of a cut", () => {
  it.each([
    // 7.5 × 5.5 × 두께 × 1.05g 에서 4%를 뺀 무게. 1g 아래는 버린다.
    [2, 83, 6400],
    [2.5, 103, 8000],
    [3, 124, 9600],
    [4, 166, 12900],
  ])("cuts %scm into at least %sg for %s won", (cm, grams, price) => {
    expect(leastGrams(bar, cm)).toBe(grams);
    expect(cutPrice(bar, cm)).toBe(price);
  });

  it("never charges for more than the lightest slice can weigh", () => {
    for (let cm = 1; cm <= 6; cm += 0.5) {
      const heaviest = 7.5 * 5.5 * cm * 1.05;
      const grams = leastGrams(bar, cm);
      expect(grams).toBeLessThanOrEqual(heaviest * 0.96 + 1e-6);
      expect(cutPrice(bar, cm)).toBeLessThanOrEqual((grams * 7800) / 100);
      expect(cutPrice(bar, cm) % 100).toBe(0);
    }
  });

  it("does not lose a gram or 100 won to floating point", () => {
    const plain = { ...bar, width: 10, height: 1, density: 1.1, loss: 0 };
    expect(leastGrams(plain, 3)).toBe(33); // 10 × 1 × 3 × 1.1 = 33.000000000000004
    expect(leastGrams({ ...plain, density: 0.7 }, 1)).toBe(7);
    expect(cutPrice({ ...plain, density: 1, per100: 8000 }, 10)).toBe(8000);
  });

  it("reads the thickness only from its own option", () => {
    expect(thicknessOf(thickness("2.5cm"))).toBe(2.5);
    expect(thicknessOf(thickness("3 cm"))).toBe(3);
    expect(thicknessOf(thickness("두껍게"))).toBeNull();
    expect(thicknessOf([{ name: "크기", value: "3cm" }])).toBeNull();
  });

  it("replaces hand-written prices and refuses a bar without a thickness", () => {
    const skus = [
      { options: thickness("2cm"), price: 1 },
      { options: thickness("4cm"), price: 999_999 },
    ];
    expect(priceByCut({ bar }, skus).map(({ price }) => price)).toEqual([
      6400, 12900,
    ]);
    expect(priceByCut({ bar: null }, skus)).toBe(skus);
    expect(() => priceByCut({ bar }, [{ options: [], price: 100 }])).toThrow(
      "두께",
    );
    expect(() => priceByCut({ bar: { ...bar, per100: 1 } }, skus)).toThrow(
      "100g 값",
    );
  });
});

describe("curing dates", () => {
  it("counts down to the day it is ready and then sells it at once", () => {
    // 2026-12-01 + 42일 = 2027-01-12 화요일
    expect(batchOf(bar, { today: "2026-12-22" })).toEqual({
      madeOn: "2026-12-01",
      readyOn: "2027-01-12",
      sendOn: "2027-01-12",
      curing: true,
      daysLeft: 21,
      progress: 0.5,
    });
    expect(batchOf(bar, { today: "2027-01-11" })).toMatchObject({
      curing: true,
      daysLeft: 1,
    });
    expect(batchOf(bar, { today: "2027-01-12" })).toMatchObject({
      curing: false,
      daysLeft: 0,
      progress: 1,
    });
  });

  it("sends on the next Monday when it is ready on a weekend", () => {
    expect(nextWorkday("2027-01-15")).toBe("2027-01-15"); // 금
    expect(nextWorkday("2027-01-16")).toBe("2027-01-18"); // 토
    expect(nextWorkday("2027-01-17")).toBe("2027-01-18"); // 일
    const weekend = { ...bar, madeOn: "2026-12-05" };
    expect(batchOf(weekend, { today: "2026-12-22" })).toMatchObject({
      readyOn: "2027-01-16",
      sendOn: "2027-01-18",
    });
  });

  it("hides sample dates from a live shop and missing dates everywhere", () => {
    const sample = { ...bar, sampleDate: true };
    expect(batchOf(sample, { today: "2026-12-22" })?.curing).toBe(true);
    expect(batchOf(sample, { today: "2026-12-22", live: true })).toBeNull();
    expect(batchOf(bar, { today: "2026-12-22", live: true })).not.toBeNull();
    expect(batchOf({ ...bar, madeOn: "" })).toBeNull();
    expect(batchOf(null)).toBeNull();
  });

  it("keeps the Korean date around midnight and across months", () => {
    expect(kstToday(new Date("2026-12-24T14:59:59Z"))).toBe("2026-12-24");
    expect(kstToday(new Date("2026-12-24T15:00:00Z"))).toBe("2026-12-25");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(shortDate("2027-01-12", { weekday: true })).toBe("1월 12일 화");
  });

  it("ships a mixed order on the last ready day", () => {
    const today = "2026-12-22";
    const now = pieceOf(
      { bar: { ...bar, madeOn: "2026-10-01" } },
      thickness("2cm"),
      { today },
    );
    const later = pieceOf({ bar }, thickness("4cm"), { today });
    expect(now).toMatchObject({ cm: 2, grams: 83, sendOn: "" });
    expect(later).toMatchObject({ cm: 4, grams: 166, sendOn: "2027-01-12" });
    expect(shipsOn([{ cut: now }, { cut: later }, { cut: null }])).toBe(
      "2027-01-12",
    );
    expect(shipsOn([{ cut: now }, { cut: null }])).toBe("");
    expect(pieceOf({ bar: null }, thickness("2cm"))).toBeNull();
  });
});

describe("box of three", () => {
  const soap = (productId: string, quantity = 1) => ({
    productId,
    quantity,
    detail: { bar, box: false },
  });
  const box = {
    productId: "box",
    quantity: 1,
    detail: { bar: null, box: true },
  };
  it("takes three different soaps and one box", () => {
    expect(boxProblem([soap("a"), soap("b"), soap("c"), box])).toBe("");
    for (const wrong of [
      [soap("a"), soap("b"), box],
      [soap("a"), soap("a"), soap("b"), box],
      [soap("a"), soap("b"), soap("c"), soap("d"), box],
    ])
      expect(boxProblem(wrong)).toContain("서로 다른 비누 세 조각");
    expect(boxProblem([soap("a"), soap("b"), soap("c")])).toContain("상자");
    expect(boxProblem([soap("a", 2), soap("b"), soap("c"), box])).toContain(
      "하나씩",
    );
  });
  it("groups box lines together and leaves the rest in order", () => {
    const lines = ["", "x", "x", "", "y", "x"].map((key, id) => ({
      box: key,
      id,
    }));
    expect(
      groupBoxes(lines).map(({ lines }) => lines.map(({ id }) => id)),
    ).toEqual([[0], [1, 2, 5], [3], [4]]);
  });
});
