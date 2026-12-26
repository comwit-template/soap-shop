"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { preload } from "react-dom";
import { batchOf, formatMoney } from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { sampleShop } from "@/lib/shop-mode";
import { Button } from "@/lib/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { nearestCut, type Cut, type SoapProduct } from "./use-cut";

/** 한 구간에 보이는 덩이의 길이(cm). 두께는 이 길이에 맞춰 실제 비율로 잘린다. */
const SEGMENT_CM = 5;
/** 덩이 사진 한 장에 드는 구간의 수. 넘으면 뒤집어 이어 붙여 끝없이 늘어난다. */
const TILE = { wide: 4, tall: 3 };
const RULER = [1, 2, 3, 4, 5];

/** 사진의 몇 번째 칸인지. 홀수 번째 장은 거울처럼 뒤집어 이음매를 맞춘다. */
function tile(index: number, size: number) {
  const flip = Math.floor(index / size) % 2 === 1;
  const at = index % size;
  return {
    at: `${((flip ? size - 1 - at : at) / (size - 1)) * 100}%`,
    flip: flip ? -1 : 1,
  };
}

/** 비누 색 위에서 잘 읽히는 글자색. 덩이 사진의 그늘을 곱해 색이 조금 어두워지므로 문턱을 0.179보다 높게 둔다. */
function inkOn(color: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(color.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#12110f" : "#fffdf8";
}

/**
 * 자르지 않은 비누 덩이. 구간 하나가 비누 하나이고, 누르면 그 자리에 철사가 내려온다.
 * 철사는 끌거나 눈금을 누르거나 화살표 키로 옮긴다. 휴대폰 홈에서는 덩이가 세로로 선다(`upright`).
 * `solo` 는 상세처럼 한 비누만으로 이어진 덩이다.
 */
export function SoapBar({
  soaps,
  soap,
  cuts,
  cut,
  stamp,
  solo,
  upright,
  onPick,
  onSlide,
}: {
  soaps: SoapProduct[];
  soap: SoapProduct;
  cuts: Cut[];
  cut: Cut | undefined;
  /** 옆면에 눌러 찍은 글자. */
  stamp: string;
  solo?: boolean;
  upright?: boolean;
  onPick?(id: string): void;
  onSlide(cm: number): void;
}) {
  preload("/soap/bar-wide.webp", { as: "image", fetchPriority: "high" });
  const rail = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const pan = usePan(box);
  /** 끄는 동안의 철사 자리. 놓으면 가장 가까운 눈금에 붙는다. */
  const [held, setHeld] = useState<number | null>(null);
  const line = solo ? Array.from({ length: 6 }, () => soap) : soaps;
  const chosen = solo ? 1 : soaps.findIndex(({ id }) => id === soap.id);

  // 고른 구간이 화면 밖에 걸리면 덩이를 밀어 보여 준다. 세로로 선 덩이는 처음 열 때 화면을 움직이지 않는다.
  const shown = useRef(chosen);
  useEffect(() => {
    const list = rail.current;
    const item = list?.children[chosen] as HTMLElement | undefined;
    const view = box.current;
    if (!list || !item || !view) return;
    if (getComputedStyle(list).flexDirection === "column") {
      if (shown.current !== chosen)
        item.scrollIntoView({ block: "nearest", behavior: "smooth" });
      shown.current = chosen;
      return;
    }
    if (view.scrollWidth <= view.clientWidth) return;
    const margin = item.offsetWidth * 0.3;
    const left = item.offsetLeft - margin;
    const right = item.offsetLeft + item.offsetWidth + margin;
    if (left < view.scrollLeft) view.scrollTo({ left, behavior: "smooth" });
    else if (right > view.scrollLeft + view.clientWidth)
      view.scrollTo({ left: right - view.clientWidth, behavior: "smooth" });
  }, [chosen]);

  function cmAt(event: PointerEvent) {
    const list = rail.current;
    const item = list?.children[chosen];
    if (!list || !item) return null;
    const { left, top, width, height } = item.getBoundingClientRect();
    const at =
      getComputedStyle(list).flexDirection === "column"
        ? (event.clientY - top) / height
        : (event.clientX - left) / width;
    return at * SEGMENT_CM;
  }
  function follow(event: PointerEvent) {
    const cm = cmAt(event);
    const first = cuts[0]?.cm;
    const last = cuts.at(-1)?.cm;
    if (cm === null || !first || !last) return;
    const kept = Math.min(last, Math.max(first, cm));
    setHeld(kept);
    const near = nearestCut(cuts, kept);
    if (near && near.cm !== cut?.cm) onSlide(near.cm);
  }
  const drag = {
    onPointerDown(event: PointerEvent) {
      if (event.button) return;
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      follow(event);
    },
    onPointerMove(event: PointerEvent) {
      if (held !== null) follow(event);
    },
    onPointerUp: () => setHeld(null),
    onPointerCancel: () => setHeld(null),
  };
  function onKeyDown(event: KeyboardEvent) {
    const open = cuts.filter(({ soldOut }) => !soldOut);
    const now = open.findIndex(({ cm }) => cm === cut?.cm);
    const next = {
      ArrowRight: now + 1,
      ArrowDown: now + 1,
      ArrowLeft: now - 1,
      ArrowUp: now - 1,
      Home: 0,
      End: open.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (open[next]) onSlide(open[next].cm);
  }

  const width = held ?? cut?.cm ?? SEGMENT_CM;
  return (
    <div
      ref={box}
      className={cn("re-bar", upright && "re-upright")}
      data-held={held !== null || undefined}
      {...pan}
    >
      <ul ref={rail} style={{ "--count": line.length } as CSSProperties}>
        {line.map((item, index) => {
          const { bar, label } = item.detail;
          const on = index === chosen;
          const wide = tile(index, TILE.wide);
          const tall = tile(index, TILE.tall);
          const batch = batchOf(bar, { live: !sampleShop });
          const piece = (part: "slice" | "rest") => (
            <span className="re-piece" data-part={part} data-grain={bar.grain}>
              <i />
              <b>
                <span>{stamp}</span>
                <span>{stamp}</span>
              </b>
            </span>
          );
          return (
            <li
              key={index}
              className="re-segment"
              data-at={on ? "on" : index < chosen ? "before" : "after"}
              style={
                {
                  "--index": index,
                  "--soap": bar.color,
                  "--ink-on": inkOn(bar.color),
                  "--wide": wide.at,
                  "--wide-flip": wide.flip,
                  "--tall": tall.at,
                  "--tall-flip": tall.flip,
                  "--cut": on ? width / SEGMENT_CM : 1,
                } as CSSProperties
              }
            >
              {solo ? (
                <span className="re-solid" aria-hidden="true">
                  {piece("slice")}
                  {piece("rest")}
                </span>
              ) : (
                <Button
                  variant="plain"
                  size="none"
                  className="re-solid"
                  aria-pressed={on}
                  onClick={() => onPick?.(item.id)}
                >
                  <span aria-hidden="true">
                    {piece("slice")}
                    {piece("rest")}
                  </span>
                  <span className="re-engraved">
                    <strong>{item.name}</strong>
                    {batch && (
                      <span>
                        {shortDate(batch.madeOn)}
                        <span className="sr-only">에 만듦</span>
                      </span>
                    )}
                    <span>100g {formatMoney(bar.per100)}</span>
                    {label && (
                      <span lang="en" className="sr-only">
                        {label}
                      </span>
                    )}
                  </span>
                </Button>
              )}
              {on && cut && (
                <>
                  <div key={item.id} className="re-wire" {...drag}>
                    <span
                      className="re-knob"
                      role="slider"
                      tabIndex={0}
                      aria-label={`${item.name} 두께`}
                      aria-valuemin={cuts[0].cm}
                      aria-valuemax={cuts.at(-1)!.cm}
                      aria-valuenow={cut.cm}
                      aria-valuetext={`${cut.cm}cm, ${cut.grams}g 이상, ${cut.sku.priceLabel}`}
                      onKeyDown={onKeyDown}
                    />
                  </div>
                  <div className="re-ruler" aria-hidden="true" {...drag}>
                    {RULER.map((cm) => (
                      <i
                        key={cm}
                        style={{ "--at": cm / SEGMENT_CM } as CSSProperties}
                      >
                        {cm}
                      </i>
                    ))}
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 마우스로 덩이를 잡고 옆으로 민다. 손가락과 트랙패드는 브라우저가 민다. */
function usePan(box: { current: HTMLDivElement | null }) {
  const start = useRef<{ x: number; left: number; moved: boolean } | null>(
    null,
  );
  return {
    onPointerDown(event: PointerEvent) {
      const view = box.current;
      if (event.pointerType !== "mouse" || event.button || !view) return;
      start.current = { x: event.clientX, left: view.scrollLeft, moved: false };
    },
    onPointerMove(event: PointerEvent) {
      const from = start.current;
      if (!from || !box.current) return;
      if (!event.buttons) {
        start.current = null;
        return;
      }
      const by = event.clientX - from.x;
      if (Math.abs(by) > 6) from.moved = true;
      if (from.moved)
        box.current.scrollTo({ left: from.left - by, behavior: "instant" });
    },
    // 밀고 놓은 자리의 비누를 고르지 않는다.
    onClickCapture(event: { preventDefault(): void; stopPropagation(): void }) {
      if (start.current?.moved) {
        event.preventDefault();
        event.stopPropagation();
      }
      start.current = null;
    },
  };
}
