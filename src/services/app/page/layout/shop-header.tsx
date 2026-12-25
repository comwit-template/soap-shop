"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Search, ShoppingBag, UserRound } from "lucide-react";
import { useMobile } from "@comwit/ui";
import { Button } from "@/lib/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/lib/components/ui/dialog";
import { Input } from "@/lib/components/ui/input";
import { groupBoxes } from "@/lib/commerce";
import { shopInfo } from "@/lib/shop-info";
import { cn } from "@/lib/utils/cn";
import { storefrontText as text } from "@/lib/ui-text";
import { useHydrated } from "@/lib/use-hydrated";
import { useCart } from "@/services/app/state/cart";
import { useCatalog } from "@/services/app/state/catalog";
import { useUser } from "@/services/app/state/user";

// Non-tab desktop routes have no mobile back bar. Keep their navigation in the group.
export function DesktopShopNavigation() {
  const { isMobile, detected } = useMobile();
  return detected && !isMobile ? <StoreNavigation showMenu /> : null;
}

export function ShopHeader() {
  const { isMobile } = useMobile();
  return <StoreNavigation showMenu={!isMobile} />;
}

/** 돌 작업대로 시작하는 화면에서는 머리글도 같은 돌 색으로 잇는다. */
const onStone = (path: string) =>
  path === "/" || path === "/cut" || path.startsWith("/products/");

function StoreNavigation({ showMenu }: { showMenu: boolean }) {
  const stone = onStone(usePathname());
  return (
    <header className={cn("shop-header", stone && "re-stone")}>
      <Link href="/" className="shop-wordmark">
        {shopInfo.wordmark}
      </Link>
      {showMenu && <Menu />}
      <div className="re-tools">
        <SearchButton />
        {showMenu && (
          <Link href="/account" aria-label={text.pages.account}>
            <UserRound />
          </Link>
        )}
        <CartLink />
      </div>
    </header>
  );
}

function Menu() {
  const home = useCatalog((s) => s.home.load()).data;
  return (
    <nav aria-label="쇼핑 메뉴">
      <Link href="/products">{text.allCategories}</Link>
      {home?.categories?.map((category) => (
        <Link key={category.id} href={`/products?category=${category.id}`}>
          {category.name}
        </Link>
      ))}
      {home?.box && <Link href="/cut">{text.pages.cut}</Link>}
      <Link href="/making">{text.pages.making}</Link>
    </nav>
  );
}

function CartLink() {
  const me = useUser((s) => s.me?.data);
  const cart = useCart((s) => (me ? s.cart.load(me.id) : s.cart)?.data);
  const hydrated = useHydrated();
  const count = !hydrated
    ? 0
    : groupBoxes(cart?.items ?? []).reduce(
        // 상자는 조각 셋이 들어도 하나로 센다.
        (sum, { box, lines }) => sum + (box ? 1 : lines[0].quantity),
        0,
      );
  return (
    <Link href="/cart" aria-label={count ? `장바구니 ${count}개` : "장바구니"}>
      <ShoppingBag />
      {count > 0 && <b>{count}</b>}
    </Link>
  );
}

function SearchButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  return (
    <>
      <Button
        variant="plain"
        size="none"
        className="re-search-button"
        aria-label={text.searchProducts}
        onClick={() => setOpen(true)}
      >
        <Search />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined} className="re-search">
          <DialogTitle>{text.searchProducts}</DialogTitle>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const query = String(
                new FormData(event.currentTarget).get("search") ?? "",
              ).trim();
              setOpen(false);
              router.push(
                query
                  ? "/products?search=" + encodeURIComponent(query)
                  : "/products",
              );
            }}
          >
            <Input
              bare
              name="search"
              autoFocus
              maxLength={120}
              aria-label={text.searchProducts}
              placeholder="쑥, 황토, 받침"
            />
            <Button
              variant="plain"
              size="none"
              type="submit"
              aria-label={text.search}
            >
              <Search />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
