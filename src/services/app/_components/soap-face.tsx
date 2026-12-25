import type { CSSProperties } from "react";
import type { CutPiece, ProductView, SoapLook } from "@/lib/commerce";
import type { ImageAsset } from "@/lib/image";
import { cn } from "@/lib/utils/cn";

/**
 * 비누의 단면이나 상품 사진 한 장(1:1). 사진을 아직 올리지 않은 비누는 중립색 단면 사진에 색을 입혀 보여 준다.
 * 새 비누는 관리자에서 색과 결만 골라도 목록, 장바구니, 주문에 바로 나온다.
 */
export function SoapFace({
  image,
  look,
  eager,
  className,
}: {
  image: ImageAsset | null | undefined;
  look?: SoapLook | CutPiece | null;
  eager?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("re-face", className)}
      aria-hidden="true"
      data-grain={image ? undefined : look?.grain}
      style={look ? ({ "--soap": look.color } as CSSProperties) : undefined}
    >
      {image && (
        <img
          src={image.thumb ?? image.url}
          width={image.width}
          height={image.height}
          alt=""
          loading={eager ? "eager" : "lazy"}
          decoding="async"
        />
      )}
    </span>
  );
}

export const faceOf = ({ images, detail }: ProductView) => ({
  image: images[0],
  look: detail.bar,
});
