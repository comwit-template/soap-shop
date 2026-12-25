"use client";
import { formatMoney, type CartView } from "@/lib/commerce";
import { shopInfo } from "@/lib/shop-info";
import { Checkbox } from "@/lib/components/ui/checkbox";
import { LineGroups, ShipNote } from "@/services/app/_components/line-group";

/** 주문서의 상품과 배송비. 실제 주문서와 견본 주문서가 함께 쓴다. */
export function OrderLines({
  items,
  shippingFee,
}: Pick<CartView, "items" | "shippingFee">) {
  return (
    <section className="re-order">
      <LineGroups lines={items} after={(line) => <p>{line.quantity}개</p>} />
      <p className="re-order-fee">
        배송비<b>{shippingFee ? formatMoney(shippingFee) : "무료"}</b>
      </p>
      <ShipNote lines={items} />
    </section>
  );
}

/** 주문받고 자르는 비누의 교환·반품 기준. 읽고 동의해야 주문할 수 있다. */
export function CutAgreement({
  agreed,
  onChange,
}: {
  agreed: boolean;
  onChange(agreed: boolean): void;
}) {
  if (!shopInfo.exchange) return null;
  return (
    <div className="re-exchange">
      <h2>교환·반품</h2>
      <p>{shopInfo.exchange}</p>
      <label>
        <Checkbox
          checked={agreed}
          onCheckedChange={(checked) => onChange(checked === true)}
        />
        손으로 잘라 무게가 조금 다를 수 있다는 것과 교환·반품 기준을 확인했어요.
      </label>
    </div>
  );
}
