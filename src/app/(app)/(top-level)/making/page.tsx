import { buildMetadata } from "@/lib/seo";
import { storefrontText as text } from "@/lib/ui-text";
import Making from "@/services/app/page/making";

export const metadata = buildMetadata({
  title: text.pages.making,
  description: "비누마다 만든 날과 다 굳는 날, 다음에 만드는 날을 적어 두었어요.",
  path: "/making",
});

export default function Page() {
  return <Making />;
}
