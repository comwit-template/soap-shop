"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { batchOf, formatMoney, type ProductView } from "@/lib/commerce";
import { shortDate } from "@/lib/kst";
import { shopInfo } from "@/lib/shop-info";
import { sampleShop } from "@/lib/shop-mode";
import { faceOf, SoapFace } from "@/services/app/_components/soap-face";
import {
  cutsOf,
  isSoap,
  type SoapProduct,
} from "@/services/app/_components/use-cut";

/** 구매 정보 아래로 이어지는 상세페이지. 관리자 상품 수정의 "상세페이지"에서 고치고, 비운 칸은 나오지 않는다. */
export function Story({ product }: { product: ProductView }) {
  const { scenes, facts, table, notice, care } = product.detail;
  const soap = isSoap(product) ? product : null;
  const cuts = soap ? cutsOf(soap) : [];
  return (
    <div className="shop-story">
      {soap && <Section soap={soap} />}
      {scenes.length > 0 && (
        <section className="re-scenes">
          <h2>재료</h2>
          <ul>
            {scenes.map(({ image, title, text }, index) => (
              <li key={image.url + index}>
                <img
                  src={image.url}
                  width={image.width}
                  height={image.height}
                  alt=""
                  loading="lazy"
                />
                {title && <h3>{title}</h3>}
                {text && <p>{text}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {care.length > 0 && (
        <Split title={soap ? "쓰는 법" : "쓰는 법과 보관"}>
          <ol className="re-care">
            {care.map((text, index) => (
              <li key={index}>{text}</li>
            ))}
          </ol>
        </Split>
      )}
      {soap && cuts.length > 0 && (
        <Split title="두께별 무게와 가격">
          <Table
            columns={["두께", "무게", "한 조각 가격"]}
            rows={cuts.map(({ cm, grams, sku }) => [
              `${cm}cm`,
              `${grams}g 이상`,
              sku.priceLabel,
            ])}
          />
          <p className="re-note">
            100g당 {formatMoney(soap.detail.bar.per100)}. {notice}
          </p>
        </Split>
      )}
      {table.rows.length > 0 && (
        <Split title={table.title}>
          <Table columns={table.columns} rows={table.rows} />
        </Split>
      )}
      {(facts.length > 0 || (!soap && notice)) && (
        <Split title="상품 정보">
          <dl className="re-facts">
            {facts.map(({ name, value }, index) => (
              <div key={index}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {!soap && notice && <p className="re-note">{notice}</p>}
        </Split>
      )}
      {(shopInfo.delivery || shopInfo.exchange) && (
        <Split title="배송과 교환·반품">
          <div className="re-policy">
            {shopInfo.delivery && <p>{shopInfo.delivery}</p>}
            {shopInfo.exchange && <p>{shopInfo.exchange}</p>}
          </div>
        </Split>
      )}
    </div>
  );
}

/** 자른 면과 만든 날. */
function Section({ soap }: { soap: SoapProduct }) {
  const { description, detail } = soap;
  const batch = batchOf(detail.bar, { live: !sampleShop });
  return (
    <section className="re-section">
      <SoapFace {...faceOf(soap)} />
      <div>
        <p className="shop-description">{description}</p>
        <dl className="re-facts">
          {detail.scent && (
            <div>
              <dt>향</dt>
              <dd>{detail.scent}</dd>
            </div>
          )}
          <div>
            <dt>자른 면</dt>
            <dd>
              {detail.bar.width} × {detail.bar.height}cm
            </dd>
          </div>
          {batch && (
            <>
              <div>
                <dt>제조일</dt>
                <dd>{shortDate(batch.madeOn)}</dd>
              </div>
              <div>
                <dt>숙성 완료일</dt>
                <dd>
                  {shortDate(batch.readyOn)}
                  {batch.curing && ` · ${batch.daysLeft}일 남음`}
                </dd>
              </div>
              {batch.curing && (
                <div>
                  <dt>발송 예정일</dt>
                  <dd>{shortDate(batch.sendOn, { weekday: true })}요일</dd>
                </div>
              )}
            </>
          )}
        </dl>
        <Link href="/cut" className="re-more">
          세 조각 상자 구성하기
        </Link>
      </div>
    </section>
  );
}

function Split({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="re-split">
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}

function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>
            {columns.map((name, index) => (
              <th key={index} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values], row) => (
            <tr key={row}>
              <th scope="row">{name}</th>
              {values.map((value, index) => (
                <td key={index}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
