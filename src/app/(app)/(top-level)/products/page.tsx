import { buildMetadata } from "@/lib/seo";
import Products from "@/services/app/page/products";

export const metadata = buildMetadata({
  title: "전체 상품",
  description: "비누 덩이와 받침, 자투리 비누를 한눈에 보세요.",
  path: "/products",
});

export default function Page() {
  return <Products />;
}
