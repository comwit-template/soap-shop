/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈으로 짓는다.
 * 덩이의 사진과 결은 `public/soap/` 에 한 벌만 있고, 비누마다 `bar` 의 색과 결을 그 위에 입힌다.
 */
import type { Bar } from "@/lib/commerce/cut";

type Batch = {
  /** 며칠 전에 만들었는지. 견본 날짜는 여는 날에 맞춰 움직인다. */
  madeDaysAgo: number;
  /** 며칠 뒤에 다시 만드는지. */
  nextInDays?: number;
};
export type SampleItem = {
  id: string;
  name: string;
  /** 상품명 곁에 작게 나오는 영어 이름. */
  label?: string;
  /** 아래 `categories` 의 id. */
  category: string;
  /** 덩이로 파는 비누는 비운다. 100g 값과 두께로 계산한다. */
  price?: number;
  description: string;
  images: string[];
  scent?: string;
  bar?: Pick<Bar, "color" | "grain" | "per100"> & Batch;
  /** 조각 세 개를 담는 상자. */
  box?: boolean;
  /** 품절로 보일 두께. */
  soldOut?: number[];
  care?: string[];
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
};

/** 자를 수 있는 두께(cm). 얇은 것부터 적는다. */
export const thicknesses = [2, 2.5, 3, 4];
/** 자른 면 7.5 × 5.5cm, 1cm³ 에 1.05g, 손으로 잘라 4%까지 가벼울 수 있다. */
export const mold = { width: 7.5, height: 5.5, density: 1.05, loss: 4 };
/** 6주 동안 굳힌다. */
export const cureDays = 42;

/** 견본 사진의 크기. 종류는 파일 이름의 앞으로 안다. */
export const pictureSize = (file: string): [width: number, height: number] =>
  /^(hand|wrap)/.test(file) ? [1080, 1350] : [1000, 1000];

export const categories: { id: string; name: string; image?: string }[] = [
  { id: "soap", name: "비누" },
  { id: "beside", name: "곁에 두는 것" },
];

export const detailNotice =
  "손으로 자른 비누는 무게와 결이 조금씩 다릅니다. 두께별 최소 무게를 기준으로 가격을 정하고 100원 미만은 버립니다.";

const care = [
  "젖은 손이나 거품망에 문질러 거품을 낸 뒤 물로 씻어 내세요.",
  "물이 빠지는 받침에 올려 두면 덜 무르고 오래 써요.",
  "큰 조각은 반으로 잘라 한쪽씩 쓰고 나머지는 건조한 곳에 보관하세요.",
  "자른 면이 하얗게 마르기도 해요. 비누가 마르며 생기는 가루라 물에 닿으면 사라져요.",
];
const oil = {
  image: "material-oil.webp",
  title: "올리브유와 코코넛유, 시어버터",
  text: "세 가지 중 올리브유를 가장 많이 넣어요. 기름을 녹여 천천히 저은 뒤 낮은 온도에서 굳힙니다.",
};
const cosmetic = (ingredients: string): [string, string][] => [
  ["전성분", ingredients],
  ["사용 기한", "제조일로부터 12개월, 개봉 후 6개월"],
  ["화장품책임판매업자", "로우엣지 · 제0000호"],
  ["제조국", "대한민국"],
  [
    "주의할 점",
    "쓰는 동안이나 쓴 뒤에 붉은 반점, 부어오름, 가려움이 생기면 전문의와 상담하세요. 상처가 있는 곳에는 쓰지 말고, 어린이 손이 닿지 않는 그늘에 두세요. 눈에 들어가면 바로 물로 씻어 내세요.",
  ],
];
const BASE = "올리브오일, 코코넛오일, 정제수, 소듐하이드록사이드, 시어버터";

export const items: SampleItem[] = [
  {
    id: "kaolin",
    name: "백토 비누",
    label: "Kaolin",
    category: "soap",
    scent: "향 없음",
    description:
      "향료 없이 백토를 넣어 만든 비누로, 거품이 잘고 고와요.\n기름과 흙 냄새가 옅게 납니다.",
    images: ["soap-kaolin.webp"],
    bar: { color: "#e2ddd2", grain: "plain", per100: 6800, madeDaysAgo: 58 },
    care,
    scenes: [
      oil,
      {
        image: "material-clay.webp",
        title: "백토는 체에 세 번 내려요",
        text: "고운 흙만 남겨 기름에 풀면 색이 우유처럼 뽀얗게 나와요.",
      },
    ],
    facts: cosmetic(`${BASE}, 카올린`),
  },
  {
    id: "madder",
    name: "꼭두서니 비누",
    label: "Madder",
    category: "soap",
    scent: "제라늄, 로즈우드",
    description:
      "제라늄의 싱그러운 풀 향과 로즈우드의 나무 향이 어우러져요.\n꼭두서니 뿌리로 분홍빛을 내고 반죽을 두 번 저어 물결무늬를 냈어요.",
    images: ["soap-madder.webp"],
    bar: { color: "#b8736c", grain: "swirl", per100: 7800, madeDaysAgo: 51 },
    care,
    scenes: [
      {
        image: "material-root.webp",
        title: "색은 꼭두서니 뿌리에서",
        text: "말린 뿌리를 올리브유에 한 달쯤 담가 붉은 기름을 냅니다. 뿌리를 담근 날에 따라 분홍이 짙거나 옅어요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 꼭두서니뿌리가루, 향료`),
  },
  {
    id: "indigo",
    name: "쪽 비누",
    label: "Indigo",
    category: "soap",
    scent: "유칼립투스, 라벤더",
    description:
      "유칼립투스의 시원한 향에 라벤더 꽃향을 더했어요.\n쪽잎 가루로 층을 내서 자르는 위치에 따라 줄무늬의 굵기가 달라요.",
    images: ["soap-indigo.webp"],
    bar: {
      color: "#4e6580",
      grain: "layer",
      per100: 8400,
      madeDaysAgo: 30,
      nextInDays: 24,
    },
    care,
    scenes: [
      {
        image: "material-root.webp",
        title: "쪽은 두 번에 나눠 넣어요",
        text: "쪽잎 가루를 조금 넣은 반죽이 굳기 시작할 때 짙은 반죽을 한 번 더 부어요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 쪽잎가루, 향료`),
  },
  {
    id: "rice",
    name: "쌀겨 비누",
    label: "Rice bran",
    category: "soap",
    scent: "향 없음",
    description:
      "볶은 쌀겨를 갈아 넣어 손끝에 고운 알갱이가 느껴져요.\n볶은 곡물 냄새가 은은하게 납니다.",
    images: ["soap-rice.webp"],
    bar: { color: "#cdb994", grain: "fleck", per100: 6900, madeDaysAgo: 65 },
    care,
    scenes: [
      {
        image: "material-husk.webp",
        title: "쌀겨는 약한 불에 볶아요",
        text: "볶은 쌀겨를 곱게 갈아 마지막에 섞습니다. 손에 닿으면 알갱이가 살짝 느껴져요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 쌀겨가루`),
  },
  {
    id: "mugwort",
    name: "쑥 비누",
    label: "Mugwort",
    category: "soap",
    scent: "쑥, 시더우드",
    description:
      "말린 쑥잎을 갈아 넣어 시간이 지나면 풀빛이 갈색으로 조금씩 변해요.\n쑥 냄새에 마른 나무 향을 더했어요.",
    images: ["soap-mugwort.webp"],
    bar: {
      color: "#838a66",
      grain: "fleck",
      per100: 7200,
      madeDaysAgo: 47,
      nextInDays: 10,
    },
    care,
    scenes: [
      {
        image: "material-root.webp",
        title: "쑥은 그늘에서 말려요",
        text: "줄기를 골라내고 잎만 갈아 씁니다. 햇볕을 오래 받으면 풀색이 옅어지니 서랍에 두는 편이 좋아요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 쑥잎가루, 향료`),
  },
  {
    id: "persimmon",
    name: "감물 비누",
    label: "Persimmon",
    category: "soap",
    scent: "오렌지, 정향",
    description:
      "풋감 즙으로 반죽해 숙성할수록 갈색이 짙어져요.\n상큼한 오렌지 껍질 향에 정향의 알싸한 향이 섞여요.",
    images: ["soap-persimmon.webp"],
    bar: {
      color: "#a5683f",
      grain: "swirl",
      per100: 7600,
      madeDaysAgo: 19,
      nextInDays: 38,
    },
    care,
    scenes: [
      {
        image: "material-husk.webp",
        title: "물 대신 감물을 넣어요",
        text: "굳는 동안 색이 점점 짙어져요. 만든 날보다 다 굳은 날의 갈색이 깊습니다.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 감즙, 향료`),
  },
  {
    id: "charcoal",
    name: "숯 비누",
    label: "Charcoal",
    category: "soap",
    scent: "소나무",
    description:
      "숯가루를 조금만 넣은 잿빛 비누. 거품은 흰색이에요.\n소나무 가지를 꺾었을 때의 향이 납니다.",
    images: ["soap-charcoal.webp"],
    bar: { color: "#8b8a86", grain: "plain", per100: 7000, madeDaysAgo: 72 },
    care,
    scenes: [
      {
        image: "material-husk.webp",
        title: "숯은 한 틀에 두 숟갈",
        text: "많이 넣으면 받침에 검은 물이 남아 잿빛이 돌 만큼만 넣어요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 숯가루, 향료`),
  },
  {
    id: "ochre",
    name: "황토 비누",
    label: "Ochre",
    category: "soap",
    scent: "베티베르",
    description:
      "비 온 뒤 흙냄새를 닮은 베티베르 향이 납니다.\n황토와 백토를 번갈아 부어 한 겹씩 굳혔어요.",
    images: ["soap-ochre.webp"],
    bar: {
      color: "#be9253",
      grain: "layer",
      per100: 7200,
      madeDaysAgo: 8,
      nextInDays: 52,
    },
    care,
    scenes: [
      {
        image: "material-clay.webp",
        title: "흙 두 가지를 번갈아",
        text: "황토를 먼저, 백토를 얇게, 다시 황토를. 한 켜가 버틸 만큼 굳은 뒤에 다음 켜를 부어요.",
      },
      oil,
    ],
    facts: cosmetic(`${BASE}, 황토, 카올린, 향료`),
  },
  {
    id: "offcuts",
    name: "자투리 비누 300g",
    label: "Offcuts",
    category: "beside",
    price: 9800,
    scent: "조각마다 다른 향",
    description:
      "덩이의 양 끝과 자르다 남은 조각을 종이봉투에 모았어요.\n색과 모양은 고를 수 없어요. 거품망에 넣어 쓰기 좋아요.",
    images: ["offcuts.webp"],
    care: care.slice(0, 2),
    facts: cosmetic(`${BASE}, 카올린, 황토, 쑥잎가루, 숯가루, 향료`),
  },
  {
    id: "cedar-rest",
    name: "삼나무 비누 받침",
    label: "Cedar rest",
    category: "beside",
    price: 14000,
    description:
      "홈 네 줄로 물이 빠지는 받침. 4cm 조각까지 올라가요.\n기름을 먹이지 않은 나무라 쓰면서 색이 짙어져요.",
    images: ["cedar-rest.webp"],
    facts: [
      ["크기", "가로 11cm, 세로 7.5cm, 높이 2cm"],
      ["소재", "삼나무"],
      ["제조국", "대한민국"],
      ["관리", "쓴 뒤 세워서 말려 주세요."],
    ],
  },
  {
    id: "box-of-three",
    name: "세 조각 상자",
    label: "Box of three",
    category: "beside",
    price: 2500,
    box: true,
    description:
      "서로 다른 비누 세 조각을 담는 종이 상자입니다. 비누 가격은 별도입니다.\n조각마다 두께를 따로 고를 수 있어요.",
    images: ["box-of-three.webp"],
    facts: [
      ["크기", "가로 17cm, 세로 9cm, 높이 6.5cm"],
      ["소재", "재활용 골판지, 면 끈"],
      ["제조국", "대한민국"],
    ],
  },
];

/** 덩이에 놓이는 순서. 옆자리의 색이 또렷이 다르게 둔다. */
export const barOrder = [
  "kaolin",
  "madder",
  "indigo",
  "rice",
  "mugwort",
  "persimmon",
  "charcoal",
  "ochre",
];

/** 만드는 과정의 세로 사진(4:5). */
export const banners: {
  image: string;
  alt: string;
  title: string;
  text: string;
  href?: string;
}[] = [
  {
    image: "hand-pour.webp",
    alt: "긴 나무틀에 묽은 비누 반죽을 붓는 두 손",
    title: "붓기",
    text: "길이 1m의 나무틀에 한 번에 부어 비누 한 덩이를 만듭니다.",
  },
  {
    image: "hand-turn.webp",
    alt: "선반에 놓인 긴 비누 덩이를 돌려 놓는 두 손",
    title: "숙성",
    text: "그늘에서 6주 동안 숙성하며 일주일에 한 번씩 뒤집습니다.",
    href: "/making",
  },
  {
    image: "hand-cut.webp",
    alt: "팽팽한 철사로 비누 덩이를 자르는 두 손",
    title: "자르기",
    text: "주문하신 두께에 맞춰 비누를 와이어로 자릅니다.",
    href: "/cut",
  },
  {
    image: "wrap.webp",
    alt: "비누 조각을 얇은 종이로 감싸 끈으로 묶는 두 손",
    title: "포장",
    text: "조각마다 얇은 종이로 싸고 제조일을 찍어 보냅니다.",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "곁에 두는 것",
    items: ["cedar-rest", "offcuts", "box-of-three"],
  },
];
