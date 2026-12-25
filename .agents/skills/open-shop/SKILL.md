---
name: open-shop
description: Turn the sample shop into the owner's own shop. Fits the name, colors, copy, products, contact details, shipping fee, tab titles and icons to the business, connects database and storage, copies the products, detail pages, photos, stock, banners and home sections into them, prepares the admin and switches the site to live data. Use when the user sends the setup message with their business details, asks to fit the site to their shop, connect a database or storage, edit products in the admin, start selling, take real orders or logins, or asks why the admin is empty or an order was not received.
---

# Open the shop

The tables, migrations and admin already exist; only the database and storage are
not connected. What visitors see now is a sample from `src/lib/sample-shop`, and
their cart and orders stay in their own browser. This skill makes that sample the
owner's shop, then moves it into the database so the owner edits it in the admin.

Run it from start to finish.

- The setup message with business details, or "우리 가게에 맞게 바꿔 줘": fit the shop first
  (steps 1 to 3), then connect.
- "DB 연동해줘" or "스토리지 연동해줘" alone: start at step 4 with the sample as it is.
  Copying needs both resources, so say in one sentence that you will connect both.

## Check what is already done

Run only the missing steps. Never print environment values.

| Step | Done when |
| --- | --- |
| Fitted to the business | `src/lib/shop-info.ts` and `src/lib/sample-shop/items.ts` hold the owner's details and products |
| Database, storage | `list_cloud_resources` shows both `ready`, and `.env` has `DATABASE_URL` and `COMWIT_STORAGE_PUBLIC_BASE_URL` |
| Tables and sample | `pnpm seed:catalog` succeeds with 0 new products (safe to rerun) |
| Live | `list_envs` has `NEXT_PUBLIC_SHOP_MODE=live` and the last deployment is newer |

## Steps

1. **Check what was given.** Read the message, any attached files and
   `src/lib/shop-info.ts`. Note what is filled in, what is blank and what is still a
   placeholder. If the shop is already live, change it in the admin instead of the
   sample files and skip to what is missing.
2. **Ask for the blanks once.** One message with everything you still need: the blank
   lines, legal details for the footer (대표, 사업자등록번호, 통신판매업 번호), whether they are
   registered as 화장품책임판매업 (see below), 전성분, 사용 기한, 제조국 and 주의사항 of each soap as
   printed on its label, the size of the cut face and what one slice really weighs, when each batch
   was made and how long it cures, a logo and photos (a loaf, cut faces, hands at work) if they have
   any, and the admin login ID and password (step 9). Do not
   ask again for what was given. If the owner says to decide or leaves something open,
   keep the sample there and list it at the end. Keep working on what is already known.
3. **Fit the shop to the business.** Change every place in the table below, then open the
   home, the product list, one soap, `/cut`, `/making`, the cart and the order sheet at
   1440px and 390px. Cut one soap at every thickness and compare weight and price with the owner's
   own list; if they differ, correct `mold` or `per100`, never a single price.
   `grep -rni "raw edge\|로우엣지" src docs/brand` must find nothing but comments.
   No sample name, product or placeholder may remain where the owner gave a real one.
4. **Say what will happen.** A database and a public photo storage will be created, the
   shop copied in, and the site switched to the real shop at the end. The setup message or
   a request to connect is the approval for the remaining steps, migration included: go
   on without asking again. When you are the one suggesting it, wait for a yes.
5. **Connect.** Follow `docs/shop-resources.md`: `setup_database`, then
   `setup_storage` with `"public": true`, and run every returned `nextSteps`. Keep
   the existing schema and storage client; do not install a generic scaffold.
6. **Create the tables.** Summarize `migrations/`, then run `pnpm drizzle-kit migrate`.
   If the database already holds other tables, stop and ask.
7. **Copy the shop.** Run `pnpm seed:catalog`. It uploads the photos and registers the
   categories, products with their detail pages, thicknesses and stock, process photos and home
   sections. It never overwrites a product the owner edited or a saved home, so fitting
   the shop (step 3) comes before this step.
8. **Settings.** Put these in the local `.env` and in `upsert_envs`:
   `NEXT_PUBLIC_SHOP_MODE=live`, `APP_URL` and `SITE_URL` (the deployed address in
   `upsert_envs`, see Deploy step 1 in `AGENTS.md`; the local one in `.env`, without
   `SITE_URL`), `SHOP_NAME`, `SHOP_SHIPPING_FEE` and `SHOP_FREE_SHIPPING_THRESHOLD`
   when the owner gave them, and
   different long random values for `APP_AUTH_SECRET` and `ADMIN_AUTH_SECRET` if
   missing. Keep existing secrets, since changing them signs everyone out. Set the admin
   path with `pnpm admin:path` and register `NEXT_PUBLIC_ADMIN_BASE_PATH` too.
9. **Admin account.** The owner chooses the login ID and password. Follow
   `src/services/admin/.ai.md`; never invent or show them.
10. **Check, then publish.** Locally compare the home, one product and the admin product
    list with what you checked in step 3 (or the sample). Run `pnpm run validate` and
    `pnpm test`, commit, push, publish and open the live site.

## What to change for the business

Use only what the owner gave. Never invent years in business, reviews, awards,
certifications, origins or ingredients; leave out what is unknown and list it at the end.

| What | Where |
| --- | --- |
| Name, logo letters, one-line intro, contact, address, opening hours, business numbers, delivery note, return policy | `src/lib/shop-info.ts`. Header, footer, app name, tab titles and share text follow it. `wordmark` is also pressed into the side of the loaf in one line: keep it to about 10 Latin letters, or lower the size of `.re-piece b`. `exchange` is shown before every order; write the owner's own rule for cut and opened soap. |
| Soaps, price per 100g, stock | `items` in `src/lib/sample-shop/items.ts`. Replace the sample products; do not mix them with real ones. A sold-out thickness goes in `soldOut`. |
| Color and grain of each soap | `bar.color` (hex measured from the real cut face in daylight) and `bar.grain`: `plain` 민결, `swirl` 물결, `layer` 켜, `fleck` 알갱이 |
| Thicknesses and weight | `thicknesses` and `mold` in `items.ts`. Measure the cut face in cm, weigh one slice, set `density` = grams ÷ (width × height × thickness) and `loss` = how much lighter a hand-cut slice can be. Weight and price follow by themselves. |
| Curing time and dates | `cureDays`, and `madeDaysAgo` / `nextInDays` per soap. Sample dates move with the day. Enter the real dates in the admin after step 7; until then a live shop shows none. Never make up a date. If the owner does not want dates, leave 만든 날 empty. |
| Order on the loaf | `barOrder` in `items.ts`. Neighbours need clearly different colors. |
| Box of three | The item with `box: true`: its price is the empty box. If the owner sells no box, delete the item and its id in `sections`, the 「세 조각 상자」 tab in `app-tabs.ts` and the link in `shop-footer.tsx`. |
| Process photos and home sections | `banners` (붓기, 굳히기, 자르기, 싸기), `sections` in `items.ts`. They name product ids, so change them with the products. |
| 전성분, 사용 기한, 제조국, 책임판매업자 | `cosmetic()` and `facts` in `items.ts`. The sample values are invented: replace every one with the text printed on the owner's label. |
| Menu, page titles and words such as 덩이, 조각 | `storefrontText` in `src/lib/ui-text.ts`, bottom tabs in `src/services/app/page/layout/app-tabs.ts`, `title` in `src/lib/seo/site-config.ts`, the sentence on the first screen in `src/services/app/page/home/cut-stage.tsx` |
| Text and background colors | "가게 테마" `:root` at the top of `src/app/globals.css` (`--stone`, `--plaster`), `themeColor` in `src/lib/pwa/config.ts`. Keep the theme to these two; the soaps bring the color. |
| Photos | `public/sample/`, sizes in `pictureSize` of `items.ts`; the shared loaf, grains and stone in `public/soap/`. The README table "사진" says how each place is shot. Product photos need a 480px copy named `-s.webp`. Without photos, keep the sample ones that still fit and give the owner the list of what to replace. |
| Favicon and app icon | `docs/brand/icon.html`, screenshot at 1024×1024, then `pnpm brand:icons <picture>` |
| Share image | `docs/brand/og.html`, screenshot at 1200×630 to `public/og.png` |

### Soap is a cosmetic, in this order

1. Ask whether the owner is registered as 화장품책임판매업. If not, fit and connect the shop but do
   not switch it to live orders; tell them registration comes first and leave the rest ready.
2. Put the registration number in `cosmeticsNumber` of `shop-info.ts` and the seller in `facts`.
3. Fill 전성분, 사용 기한, 제조국 and 주의할 점 from the label. 내용량 comes from the thickness.
4. Write no effect on skin beyond washing. Search the copy once more:
   `grep -rnE "아토피|여드름|항균|살균|치료|재생|천연|유기농" src/lib/sample-shop src/lib/shop-info.ts`.
   Do not add reviews, rankings or certifications the owner did not provide.

Tests and stories read the sample, so they follow these changes. If one fails after the
change, the sample broke a rule (a link to a missing product, a missing photo, a
thickness that is not written like `2.5cm`); fix the sample, not the test.

## If something fails

| Problem | Do |
| --- | --- |
| `seed:catalog` stops | Check that both resources are `ready` and the migration ran, then run it again. It continues where it stopped and skips uploaded photos. |
| Photos point to an old storage | Remove `.agents/state/seed-photos.json` and run it again before any product is registered. |
| The shop is empty after switching | Step 7 did not finish. Take `NEXT_PUBLIC_SHOP_MODE` out, publish, finish step 7, then switch again. |
| The home or a product did not change on a rerun | Intended: saved homes and existing products are never overwritten. Edit them in the admin. |

## Tell the user

- What still uses the sample: photos, texts and details the owner did not give.
- The live shop looks like the one just checked. Give the full admin address and say where things are:
  상품과 SKU → 수정 → 상세페이지 → 덩이에서 자르기 for color, grain, price per 100g and dates;
  상품과 SKU → 카테고리 관리 for category names; 재고 for stock per thickness; 연결 설정 → 홈 진열
  for the order of soaps on the loaf, process photos and home sections.
- Soaps marked 「견본 날짜」 in the product list still need their real 만든 날.
- Whatever is still a sample (prices, facts, stock, business details) must be replaced
  before selling.
- Orders open only after payment is set up. Until then checkout says payment is being
  prepared. When asked, continue with "Payment continuation" in `AGENTS.md`.

## Do not

- Do not switch to live before step 7 succeeds: an empty database shows an empty shop.
- Do not edit `src/lib/sample-shop` to change a live shop. Use the admin.
- Do not delete `src/lib/sample-shop` or `public/sample`: stories and tests use them.
