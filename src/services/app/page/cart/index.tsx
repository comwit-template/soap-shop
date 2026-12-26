"use client";
import Link from "next/link";
import { formatMoney } from "@/lib/commerce";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { LineGroups, ShipNote } from "@/services/app/_components/line-group";
import { Stepper } from "@/services/app/_components/stepper";
import { AppScreen } from "@/lib/components/ui/app-screen";
import { Button } from "@/lib/components/ui/button";
import { Alert } from "@/lib/components/ui/alert";

export default function Cart() {
  const me = useUser((s) => s.me.data);
  return (
    <AppScreen>
      <main className="shop-section re-narrow">
        <h1 className="shop-page-title">장바구니</h1>
        {me ? (
          <CartItems userId={me.id} />
        ) : (
          <div className="shop-empty">
            <p>로그인하면 담아 둔 상품을 볼 수 있어요.</p>
            <Button size="lg" asChild>
              <Link href="/login">로그인</Link>
            </Button>
          </div>
        )}
      </main>
    </AppScreen>
  );
}

function CartItems({ userId }: { userId: string }) {
  const state = useCart((s) => ({
    cart: s.cart.load(userId),
    error: s.error,
    busy: s.isSaving,
    actions: s.actions,
  }));
  const hydrated = useHydrated();
  const cart = state.cart.data;
  if (state.cart.isError)
    return (
      <Alert tone="destructive">
        장바구니를 불러오지 못했습니다.
        <Button onClick={() => void state.actions.refresh()}>다시 시도</Button>
      </Alert>
    );
  if (!cart || !hydrated) return <p role="status">장바구니를 불러오는 중…</p>;
  if (cart.items.length === 0)
    return (
      <div className="shop-empty">
        <p>아직 담은 상품이 없어요.</p>
        <div>
          <Button size="lg" asChild>
            <Link href="/cut">{text.pages.cut}</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/products">상품 둘러보기</Link>
          </Button>
        </div>
      </div>
    );
  return (
    <div className="re-cart">
      <div>
        {state.error && <Alert tone="destructive">{state.error}</Alert>}
        <ShipNote lines={cart.items} />
        <LineGroups
          lines={cart.items}
          after={(item) => (
            <div className="re-line-tools">
              <Stepper
                label={item.name}
                count={item.quantity}
                max={item.available}
                disabled={state.busy}
                onChange={(quantity) =>
                  void state.actions.setQuantity(item.skuId, quantity)
                }
              />
              <Remove
                label={item.name}
                disabled={state.busy}
                onClick={() => void state.actions.setQuantity(item.skuId, 0)}
              />
              {!item.purchasable && <SoldOut />}
            </div>
          )}
          afterBox={(box, lines) => (
            <div className="re-line-tools">
              <Remove
                label="상자"
                disabled={state.busy}
                onClick={() => void state.actions.removeBox(box)}
              />
              {lines.some((line) => !line.purchasable) && <SoldOut />}
            </div>
          )}
        />
      </div>
      <div className="shop-cart-total">
        <dl>
          <div>
            <dt>상품 금액</dt>
            <dd>{formatMoney(cart.subtotal)}</dd>
          </div>
          <div>
            <dt>배송비</dt>
            <dd>{cart.shippingFee ? formatMoney(cart.shippingFee) : "무료"}</dd>
          </div>
          <div>
            <dt>합계</dt>
            <dd>{cart.totalLabel}</dd>
          </div>
        </dl>
        {state.busy || cart.items.some((item) => !item.purchasable) ? (
          <Button size="lg" disabled>
            주문서 작성
          </Button>
        ) : (
          <Button size="lg" asChild>
            <Link href="/checkout">주문서 작성</Link>
          </Button>
        )}
        {shopInfo.exchange && <p className="re-note">{shopInfo.exchange}</p>}
      </div>
    </div>
  );
}

function Remove({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick(): void;
}) {
  return (
    <Button
      variant="plain"
      size="none"
      className="re-take"
      aria-label={`${label} 빼기`}
      disabled={disabled}
      onClick={onClick}
    >
      빼기
    </Button>
  );
}

const SoldOut = () => (
  <span className="text-destructive">품절이거나 재고가 부족합니다.</span>
);
