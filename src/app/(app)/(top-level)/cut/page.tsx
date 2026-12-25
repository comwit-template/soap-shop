import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import CutBox from "@/services/app/page/cut";

export const metadata = buildMetadata({
  title: text.pages.cut,
  description:
    "서로 다른 비누 세 조각을 두께까지 골라 한 상자에 담아요. 무게와 값이 바로 나와요.",
  path: "/cut",
});

export default function Page() {
  return <CutBox />;
}
