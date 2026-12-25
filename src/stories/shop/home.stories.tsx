/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import Home from "@/services/app/page/home";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import { product, sampleStore } from "../fixtures";
const meta = {
  title: "쇼핑몰/홈",
  parameters: { nextjs: { navigation: { pathname: "/" } } },
  render: () => (
    <TopLevelLayout>
      <Home />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Sample: Story = {
  name: "견본 상점",
  parameters: { apiMock: { data: sampleStore } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [, first, second] = sampleStore.storefront.bar.map((id) =>
      sampleStore.products.find((item) => item.id === id)!,
    );
    // 두께를 바꾸면 철사, 무게, 값이 함께 바뀐다.
    const wire = await canvas.findByRole("slider", {
      name: `${first.name} 두께`,
    });
    for (const sku of first.skus) {
      await userEvent.click(
        canvas.getByRole("button", { name: sku.optionLabel }),
      );
      await expect(wire).toHaveAttribute(
        "aria-valuenow",
        String(parseFloat(sku.optionLabel)),
      );
      await expect(
        within(canvasElement.querySelector(".re-buy")!).getByText(
          sku.priceLabel,
        ),
      ).toBeVisible();
    }
    // 화살표 키로도 옮긴다.
    wire.focus();
    await userEvent.keyboard("{Home}");
    await expect(wire).toHaveAttribute(
      "aria-valuenow",
      String(parseFloat(first.skus[0].optionLabel)),
    );
    // 다른 구간을 누르면 철사가 그 비누로 옮겨 간다.
    await userEvent.click(
      canvas.getByRole("button", { name: new RegExp(`^${second.name}`) }),
    );
    await expect(
      await canvas.findByRole("slider", { name: `${second.name} 두께` }),
    ).toBeVisible();
  },
};
export const ManagedCollection: Story = {
  name: "덩이 없음 · 관리자 진열",
  parameters: {
    apiMock: {
      data: {
        storefront: {
          banners: [],
          collections: [
            { title: "관리자가 등록한 진열", productIds: [product.id] },
          ],
        },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { name: "관리자가 등록한 진열" });
    await expect(canvas.queryByRole("slider")).toBeNull();
  },
};
export const Empty: Story = {
  name: "등록 콘텐츠 없음",
  parameters: { apiMock: { mode: "empty" } },
};
export const Loading: Story = {
  name: "불러오는 중",
  parameters: { apiMock: { mode: "loading" } },
};
