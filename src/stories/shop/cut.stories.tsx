/* oxlint-disable custom/kebab-case-filename -- Storybook CSF convention. */
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import TopLevelLayout from "@/app/(app)/(top-level)/layout";
import CutBox from "@/services/app/page/cut";
import Making from "@/services/app/page/making";
import { sampleStore } from "../fixtures";
import { cart } from "../mocks/app-api/cart";

const meta = {
  id: "shop-cut",
  title: "쇼핑몰/세 조각 상자",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/cut" } },
    apiMock: { data: sampleStore },
  },
  render: () => (
    <TopLevelLayout>
      <CutBox />
    </TopLevelLayout>
  ),
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const EmptyBox: Story = {
  name: "빈 상자",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("button", { name: "3조각 남았어요" }),
    ).toBeDisabled();
  },
};

const bar = sampleStore.storefront.bar.map((id) =>
  sampleStore.products.find((item) => item.id === id)!,
);
const pieces = [bar[0].skus[2], bar[1].skus[0], bar[4].skus[1]];
export const FullBox: Story = {
  name: "다 채운 상자",
  parameters: {
    nextjs: {
      appDirectory: true,
      navigation: {
        pathname: "/cut",
        query: { pieces: pieces.map(({ id }) => id).join(",") },
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("button", { name: "상자 담기" }),
    ).toBeEnabled();
    await userEvent.click(canvas.getByRole("button", { name: "상자 담기" }));
    const box = sampleStore.products.find(({ detail }) => detail.box)!;
    await waitFor(() =>
      expect(cart.addBox).toHaveBeenCalledWith(
        [...pieces, box.skus[0]].map(({ id }) => id),
      ),
    );
  },
};

export const Dates: Story = {
  name: "만드는 날",
  parameters: {
    nextjs: { appDirectory: true, navigation: { pathname: "/making" } },
  },
  render: () => (
    <TopLevelLayout>
      <Making />
    </TopLevelLayout>
  ),
};
