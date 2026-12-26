"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/lib/components/ui/alert";
import { Button } from "@/lib/components/ui/button";
import { useCart } from "@/services/app/state/cart";
import { useUser } from "@/services/app/state/user";
import type { Cut } from "./use-cut";

/** 고른 조각 하나를 담는다. 담은 뒤에는 같은 단추가 장바구니로 이어진다. */
export function AddCut({ cut }: { cut: Cut | undefined }) {
  const [added, setAdded] = useState("");
  const cart = useCart((s) => ({
    busy: s.isSaving,
    error: s.error,
    actions: s.actions,
  }));
  const me = useUser((s) => s.me.data);
  if (!cut || cut.soldOut)
    return (
      <Button size="lg" disabled>
        품절
      </Button>
    );
  if (!me)
    return (
      <Button size="lg" asChild>
        <Link href="/login">로그인하고 담기</Link>
      </Button>
    );
  return (
    <>
      {added === cut.sku.id ? (
        <Button size="lg" variant="outline" asChild>
          <Link href="/cart">장바구니 보기</Link>
        </Button>
      ) : (
        <Button
          size="lg"
          disabled={cart.busy}
          onClick={async () => {
            if (await cart.actions.add(cut.sku.id, 1)) setAdded(cut.sku.id);
          }}
        >
          장바구니 담기
        </Button>
      )}
      {cart.error && <Alert tone="destructive">{cart.error}</Alert>}
    </>
  );
}
