"use client";
import type { ReactElement } from "react";
import {
  batchOf,
  cutPrice,
  formatMoney,
  leastGrams,
  THICKNESS,
  thicknessLabel,
  thicknessOf,
  type Bar,
  type ProductInput,
} from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { DatePicker } from "@/lib/components/ui/date-picker";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";

const GRAINS: { id: Bar["grain"]; name: string }[] = [
  { id: "plain", name: "민결" },
  { id: "swirl", name: "물결" },
  { id: "layer", name: "켜" },
  { id: "fleck", name: "알갱이" },
];
const NEW_BAR: Bar = {
  color: "#c9b79a",
  grain: "plain",
  per100: 7000,
  width: 7.5,
  height: 5.5,
  density: 1.05,
  loss: 4,
  madeOn: "",
  cureDays: 42,
  nextOn: "",
  sampleDate: false,
};
/** 새로 덩이로 팔 때 넣어 주는 두께. SKU 목록에서 더하거나 뺄 수 있다. */
const FIRST_CUTS = [2, 2.5, 3, 4];

/** 비누의 색과 결, 100g 값, 자른 면, 만든 날. 두께마다 무게와 값을 바로 계산해 SKU 가격에 넣는다. */
export function BarEditor({
  draft,
  onChange,
}: {
  draft: ProductInput;
  onChange(draft: ProductInput): void;
}) {
  const { bar } = draft.detail;
  const save = (next: Bar | null, skus = draft.skus) =>
    onChange({
      ...draft,
      detail: { ...draft.detail, bar: next, ...(next ? { box: false } : {}) },
      skus: skus.map((sku) => {
        const cm = next && thicknessOf(sku.options);
        return cm ? { ...sku, price: Math.max(1, cutPrice(next, cm)) } : sku;
      }),
    });
  const start = () =>
    save(
      NEW_BAR,
      draft.skus.some(({ options }) => thicknessOf(options))
        ? draft.skus
        : FIRST_CUTS.map((cm, index) => ({
            // 이미 있던 SKU 는 고쳐 쓴다.
            ...draft.skus[index],
            code:
              draft.skus[index]?.code || `${draft.slug || "soap"}-${index + 1}`,
            options: [{ name: THICKNESS, value: thicknessLabel(cm) }],
            price: 1,
            active: true,
          })),
    );
  const toggle = (
    <label className="flex items-center gap-2 text-body-sm">
      <Checkbox
        checked={Boolean(bar)}
        onCheckedChange={(checked) => (checked === true ? start() : save(null))}
      />
      긴 덩이에서 두께로 잘라 팝니다. 첫 화면의 덩이에 이 비누가 이어집니다.
    </label>
  );
  if (!bar) return toggle;

  const update = (patch: Partial<Bar>) => save({ ...bar, ...patch });
  /** 실제 날짜를 하나 고르면 남은 견본 날짜는 비운다. 견본이 실제 날짜로 섞이지 않는다. */
  const setDate = (date: { madeOn?: string; nextOn?: string }) =>
    update({
      ...(bar.sampleDate ? { madeOn: "", nextOn: "" } : {}),
      ...date,
      sampleDate: false,
    });
  const number = (key: keyof Bar, value: string) => {
    const parsed = Number(value);
    if (value && Number.isFinite(parsed)) update({ [key]: parsed });
  };
  const batch = batchOf(bar);
  const cuts = draft.skus.map(({ options }) => thicknessOf(options));
  return (
    <div className="space-y-4">
      {toggle}
      {bar.sampleDate && (
        <Alert tone="warning">
          만든 날과 다음에 만드는 날이 견본 날짜입니다. 하나를 실제 날짜로
          바꾸면 다른 견본 날짜는 비워집니다. 바꾸기 전까지 판매 화면에는 날짜가
          나오지 않습니다.
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-2 text-body-sm">
        <Input
          bare
          type="color"
          aria-label="비누 색"
          className="size-9 cursor-pointer rounded-control"
          value={bar.color}
          onChange={(event) => update({ color: event.target.value })}
        />
        비누 색<span className="ml-4">결</span>
        {GRAINS.map(({ id, name }) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={bar.grain === id ? "default" : "outline"}
            aria-pressed={bar.grain === id}
            onClick={() => update({ grain: id })}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
        <Field label="100g 값 (원)">
          <Input
            type="number"
            min={1}
            value={bar.per100}
            onChange={(event) => number("per100", event.target.value)}
          />
        </Field>
        <Field label="자른 면 가로 (cm)">
          <Input
            type="number"
            min={1}
            max={30}
            step={0.1}
            value={bar.width}
            onChange={(event) => number("width", event.target.value)}
          />
        </Field>
        <Field label="자른 면 세로 (cm)">
          <Input
            type="number"
            min={1}
            max={30}
            step={0.1}
            value={bar.height}
            onChange={(event) => number("height", event.target.value)}
          />
        </Field>
        <Field label="1cm³ 무게 (g)">
          <Input
            type="number"
            min={0.5}
            max={2}
            step={0.01}
            value={bar.density}
            onChange={(event) => number("density", event.target.value)}
          />
        </Field>
        <Field label="가벼워질 수 있는 정도 (%)">
          <Input
            type="number"
            min={0}
            max={30}
            step={0.5}
            value={bar.loss}
            onChange={(event) => number("loss", event.target.value)}
          />
        </Field>
        <Field label="굳히는 날 수">
          <Input
            type="number"
            min={0}
            max={365}
            value={bar.cureDays}
            onChange={(event) => number("cureDays", event.target.value)}
          />
        </Field>
        <Field label={bar.sampleDate ? "만든 날 (견본)" : "만든 날"}>
          <DatePicker
            value={bar.madeOn}
            onChange={(madeOn) => setDate({ madeOn })}
          />
        </Field>
        <Field
          label={bar.sampleDate ? "다음 만드는 날 (견본)" : "다음 만드는 날"}
        >
          <DatePicker
            value={bar.nextOn}
            onChange={(nextOn) => setDate({ nextOn })}
          />
        </Field>
      </div>
      <ul className="divide-y divide-border border-y border-border text-body-sm">
        {cuts.map((cm, index) => (
          <li key={index} className="flex justify-between gap-4 py-2">
            {cm ? (
              <>
                <span>{thicknessLabel(cm)}</span>
                <span>{leastGrams(bar, cm)}g 이상</span>
                <b>{formatMoney(cutPrice(bar, cm))}</b>
              </>
            ) : (
              <span className="text-destructive">
                SKU {index + 1}의 옵션을 {THICKNESS} / 2.5cm 처럼 적어 주세요.
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-body-sm text-muted-foreground">
        값은 가장 가벼운 조각의 무게에 100g 값을 곱하고 100원 아래를 버려
        정합니다. 두께는 SKU의 옵션에서 더하거나 뺍니다.
        {batch &&
          ` ${shortDate(batch.readyOn)}에 다 굳고, 그 전에 들어온 주문은 ${shortDate(batch.sendOn, { weekday: true })}요일에 보냅니다.`}
      </p>
    </div>
  );
}

const Field = ({
  label,
  children,
}: {
  label: string;
  children: ReactElement;
}) => <TextField label={label}>{children}</TextField>;
