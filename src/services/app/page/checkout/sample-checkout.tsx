"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useCheckout } from "@/services/app/state/checkout";
import { useUser } from "@/services/app/state/user";
import { AddressSearch } from "@/lib/components/address-search";
import { Button } from "@/lib/components/ui/button";
import { Input } from "@/lib/components/ui/input";
import { TextField } from "@/lib/components/ui/text-field";
import { shopInfo } from "@/lib/shop-info";
import { storefrontText as text } from "@/lib/ui-text";
import { CutAgreement, OrderLines } from "./order-lines";

/** 견본 상점의 주문서. 적은 배송지는 어디에도 남기지 않고, 이 브라우저에만 주문을 남긴다. */
export function SampleCheckout() {
  const router = useRouter();
  const shopper = useUser((s) => s.me.data);
  const { cart, cartActions } = useCart((s) => ({
    cart: shopper ? s.cart.load(shopper.id) : s.cart,
    cartActions: s.actions,
  }));
  const { actions, pending, error } = useCheckout((s) => ({
    actions: s.actions,
    pending: s.isSaving,
    error: s.error,
  }));
  const hydrated = useHydrated();
  const [agreed, setAgreed] = useState(!shopInfo.exchange);
  if (!cart.data || !hydrated) return null;
  if (!cart.data.items.length)
    return (
      <main className="shop-section re-checkout">
        <h1 className="shop-page-title">견본 주문서</h1>
        <div className="shop-empty">
          <p>담은 상품이 없어요.</p>
          <Button asChild>
            <Link href="/products">상품 둘러보기</Link>
          </Button>
        </div>
      </main>
    );
  return (
    <main className="shop-section re-checkout">
      <Link href="/cart" className="re-more">
        {text.cart}로 돌아가기
      </Link>
      <h1 className="shop-page-title">견본 주문서</h1>
      <OrderLines items={cart.data.items} shippingFee={cart.data.shippingFee} />
      <form
        className="re-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (!agreed) return;
          const id = await actions.placeSample();
          if (!id) return;
          router.replace("/account/orders/" + id);
          await cartActions.refresh();
        }}
      >
        <h2>배송지 (선택)</h2>
        <p className="re-note">
          입력한 배송지는 저장하지 않습니다. 비워 두셔도 됩니다.
        </p>
        <AddressFields />
        <CutAgreement agreed={agreed} onChange={setAgreed} />
        <p className="re-note">{text.sampleOrder}</p>
        {error && <p role="alert">{error}</p>}
        <Button
          className="re-wide"
          type="submit"
          disabled={
            !agreed ||
            pending ||
            cart.data.items.some((line) => !line.purchasable)
          }
        >
          {cart.data.totalLabel} 견본 주문 체험하기
        </Button>
      </form>
    </main>
  );
}

function AddressFields() {
  const [place, setPlace] = useState({ postalCode: "", address: "" });
  const detail = useRef<HTMLInputElement>(null);
  return (
    <>
      <TextField label="받는 분">
        <Input name="name" autoComplete="off" placeholder="홍길동" />
      </TextField>
      <TextField label="연락처">
        <Input
          name="phone"
          inputMode="tel"
          autoComplete="off"
          placeholder="010-0000-0000"
        />
      </TextField>
      <div className="flex items-end gap-2">
        <TextField label="우편번호" className="flex-1">
          <Input
            name="postalCode"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder="00000"
            value={place.postalCode}
            onChange={(event) =>
              setPlace({ ...place, postalCode: event.target.value })
            }
          />
        </TextField>
        <AddressSearch
          onSelect={(value) => {
            setPlace(value);
            // 창이 닫히며 초점을 되돌린 다음에 상세 주소로 옮긴다.
            window.setTimeout(() => detail.current?.focus(), 300);
          }}
        />
      </div>
      <TextField label="주소">
        <Input
          name="address"
          autoComplete="off"
          placeholder="도로명 주소"
          value={place.address}
          onChange={(event) =>
            setPlace({ ...place, address: event.target.value })
          }
        />
      </TextField>
      <TextField label="상세 주소">
        <Input ref={detail} name="detail" placeholder="동·호수, 층" />
      </TextField>
    </>
  );
}
