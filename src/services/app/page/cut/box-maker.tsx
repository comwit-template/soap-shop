"use client";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { X } from "lucide-react";
import {
  BOX_PIECES,
  formatMoney,
  pieceOf,
  shipsOn,
  type ProductView,
} from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";
import { storefrontText as text } from "@/lib/ui-text";
import { usePageParams } from "@/lib/use-page-params";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { EmptyState } from "@/lib/components/ui/empty-state";
import { useCart } from "@/services/app/state/cart";
import { useCatalog } from "@/services/app/state/catalog";
import { useUser } from "@/services/app/state/user";
import { CutPanel } from "@/services/app/_components/cut-panel";
import { SoapBar } from "@/services/app/_components/soap-bar";
import { faceOf, SoapFace } from "@/services/app/_components/soap-face";
import {
  cutsOf,
  isSoap,
  useCut,
  type Cut,
  type SoapProduct,
} from "@/services/app/_components/use-cut";

type Piece = { soap: SoapProduct; cut: Cut };

/** 주소에 적힌 조각 가운데 지금 살 수 있고 비누가 겹치지 않는 것만 셋까지. */
function readPieces(soaps: SoapProduct[], value: string): Piece[] {
  const pieces: Piece[] = [];
  for (const skuId of value.split(",")) {
    for (const soap of soaps) {
      const cut = cutsOf(soap).find(({ sku }) => sku.id === skuId);
      if (
        cut &&
        !cut.soldOut &&
        pieces.length < BOX_PIECES &&
        !pieces.some((piece) => piece.soap.id === soap.id)
      )
        pieces.push({ soap, cut });
    }
  }
  return pieces;
}

export function BoxMaker() {
  const home = useCatalog((s) => s.home.suspend().data);
  const soaps = (home?.bar ?? []).filter(isSoap);
  if (!home?.box || soaps.length < BOX_PIECES)
    return <EmptyState title="지금은 세 조각 상자를 주문할 수 없습니다." />;
  return <Maker soaps={soaps} box={home.box} />;
}

function Maker({ soaps, box }: { soaps: SoapProduct[]; box: ProductView }) {
  const params = usePageParams("/cut");
  const pieces = readPieces(soaps, params.get("pieces") ?? "");
  const { soap, cuts, cut, pick, slide } = useCut(
    soaps,
    // 이미 담긴 비누 다음 것부터 고르게 한다.
    soaps.find(({ id }) => !pieces.some((piece) => piece.soap.id === id))?.id,
  );
  if (!soap) return null;
  const same = pieces.find((piece) => piece.soap.id === soap.id);
  const inBox = Boolean(cut) && same?.cut.sku.id === cut?.sku.id;
  const save = (next: Piece[]) => {
    const query = next.map(({ cut }) => cut.sku.id).join(",");
    window.history.replaceState(
      null,
      "",
      query ? `/cut?pieces=${query}` : "/cut",
    );
  };
  return (
    <>
      <div className="re-cut-side">
        <h1 className="shop-page-title">{text.pages.cut}</h1>
        <p className="re-box-info">
          서로 다른 비누 3종 · 합계에 상자값 {box.priceLabel} 포함
        </p>
        <SoapBar
          soaps={soaps}
          soap={soap}
          cuts={cuts}
          cut={cut}
          stamp={shopInfo.wordmark}
          onPick={pick}
          onSlide={slide}
        />
        <CutPanel linked soap={soap} cuts={cuts} cut={cut} onSlide={slide}>
          <Button
            size="lg"
            variant={inBox ? "outline" : "default"}
            disabled={
              !cut || cut.soldOut || (!same && pieces.length === BOX_PIECES)
            }
            onClick={() => {
              if (!cut) return;
              if (inBox) save(pieces.filter((piece) => piece !== same));
              else if (same)
                save(
                  pieces.map((piece) =>
                    piece === same ? { soap, cut } : piece,
                  ),
                );
              else save([...pieces, { soap, cut }]);
            }}
          >
            {inBox
              ? "상자에서 빼기"
              : same
                ? "이 두께로 바꾸기"
                : pieces.length === BOX_PIECES
                  ? "세 조각 선택 완료"
                  : "상자에 넣기"}
          </Button>
        </CutPanel>
      </div>
      <Tray
        pieces={pieces}
        box={box}
        onOpen={(piece) => {
          pick(piece.soap.id);
          slide(piece.cut.cm);
        }}
        onRemove={(piece) => save(pieces.filter((item) => item !== piece))}
        onDone={() => save([])}
      />
    </>
  );
}

/** 위에서 본 상자. 조각을 넣은 순서대로 두께만큼 자리를 차지한다. */
function Tray({
  pieces,
  box,
  onOpen,
  onRemove,
  onDone,
}: {
  pieces: Piece[];
  box: ProductView;
  onOpen(piece: Piece): void;
  onRemove(piece: Piece): void;
  onDone(): void;
}) {
  const [added, setAdded] = useState(false);
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  const [boxSku] = box.skus;
  const left = BOX_PIECES - pieces.length;
  const done = added && !pieces.length;
  const total =
    boxSku.price + pieces.reduce((sum, { cut }) => sum + cut.sku.price, 0);
  const sendOn = shipsOn(
    pieces.map(({ soap, cut }) => ({
      cut: pieceOf(soap.detail, cut.sku.options, { live: !sampleShop }),
    })),
  );
  return (
    <aside className="re-tray" aria-label="상자">
      <ol>
        {Array.from({ length: BOX_PIECES }, (_, index) => {
          const piece = pieces[index];
          if (!piece)
            return (
              <li key={index} className="re-slot">
                {index + 1}
              </li>
            );
          const { soap, cut } = piece;
          return (
            <li
              key={soap.id}
              className="re-slot"
              data-full
              style={{ "--cm": cut.cm } as CSSProperties}
            >
              <Button
                variant="plain"
                size="none"
                aria-label={`${soap.name} 두께 바꾸기`}
                onClick={() => onOpen(piece)}
              >
                <SoapFace {...faceOf(soap)} eager />
              </Button>
              <p>
                <b>{soap.name}</b>
                <span>
                  {cut.cm}cm · {cut.grams}g 이상
                </span>
                <span>{cut.sku.priceLabel}</span>
              </p>
              <Button
                variant="plain"
                size="none"
                className="re-remove"
                aria-label={`${soap.name} 빼기`}
                onClick={() => onRemove(piece)}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ol>
      <div className="re-tray-sum">
        <p aria-live="polite">
          {done ? (
            <strong>담았어요</strong>
          ) : (
            <>
              <span>상자 {boxSku.priceLabel} 포함</span>
              <strong>{formatMoney(total)}</strong>
            </>
          )}
        </p>
        {sendOn && (
          <p className="re-note">
            {shortDate(sendOn, { weekday: true })}요일 발송 예정
          </p>
        )}
        {done ? (
          <Button size="lg" variant="outline" asChild>
            <Link href="/cart">장바구니 보기</Link>
          </Button>
        ) : !me ? (
          <Button size="lg" asChild>
            <Link href="/login">로그인하고 담기</Link>
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={left > 0 || cart.busy || boxSku.available < 1}
            onClick={async () => {
              if (
                await cart.actions.addBox([
                  ...pieces.map(({ cut }) => cut.sku.id),
                  boxSku.id,
                ])
              ) {
                setAdded(true);
                onDone();
              }
            }}
          >
            {boxSku.available < 1
              ? "상자 품절"
              : left > 0
                ? `${left}조각 더 선택`
                : "상자 담기"}
          </Button>
        )}
        {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
      </div>
    </aside>
  );
}
