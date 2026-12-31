export const people = { bear: "小熊", bunny: "小兔", both: "我们俩" };
export type Owner = keyof typeof people;
export type Person = Exclude<Owner, "both">;
export type Draft = {
  title: string;
  detail: string;
  owner: Owner;
  due: string;
  sticker: number;
  progress: number;
};
export type Wish = Draft & {
  id: string;
  maker: Person;
  revision: number;
  created: number;
  updated: number;
  finished: number | null;
};
export type Moment = {
  id: string;
  wishId: string;
  kind: "create" | "edit" | "step" | "hug" | "note";
  progress: number;
  author: Person;
  created: number;
  note: string;
};
export type Letter = {
  id: string;
  author: Person;
  message: string | null;
  opening: string;
  created: number;
  seen: number | null;
};
export type Book = {
  wishes: Wish[];
  moments: Moment[];
  letters: Letter[];
  me: Person;
  today: string;
  now: number;
};
export type Action =
  | { type: "create"; draft: Draft; id: string }
  | { type: "edit"; draft: Draft; id: string; revision: number }
  | {
      type: "step";
      id: string;
      revision: number;
      progress: number;
      note: string;
    }
  | { type: "hug" | "delete" | "read"; id: string; revision?: number }
  | { type: "note"; id: string; note: string }
  | { type: "mail"; id: string; opening: string; message: string };

export const dateInChina = (n: number) => new Date(n + 28800000).toISOString().slice(0, 10);
export function yearClock(today: string) {
  const day = Math.floor((Date.parse(today) - Date.UTC(2027, 0, 1)) / 86400000) + 1;
  const elapsed = Math.max(0, Math.min(day, 365));
  return { day, elapsed, percent: Math.floor((elapsed / 365) * 1000) / 10 };
}
export function shortDate(d: string) {
  return (d.slice(0, 4) === "2027" ? "" : d.slice(0, 4) + "年") + Number(d.slice(5, 7)) + "月" + Number(d.slice(8, 10)) + "日";
}
export const timeLabel = (t: number) => shortDate(dateInChina(t)) + " " + new Date(t + 28800000).toISOString().slice(11, 16);
export const other = (me: Person) => (me === "bear" ? "bunny" : "bear");
export const labels = ["合影", "美食", "旅行", "小家", "成长", "生活", "小熊", "小兔", "心意"];
export const ideas: [number, string, string, string][] = [
  [0, "收集四个季节的合照", "12-21", "同一个姿势，春夏秋冬各拍一次，年底拼在一起。"],
  [1, "一起做一顿拿手菜", "02-14", "你掌勺，我打下手。吃完再用石头剪刀布决定谁洗碗。"],
  [2, "去一座没去过的小城", "05-20", "挑个周末，只订第一晚的房间，剩下的交给好奇心。"],
  [3, "装扮一个属于我们的角落", "09-01", "留一盏暖灯，放两只喜欢的杯子，再挑一张我们的合照。"],
  [5, "一起养一盆会开花的植物", "04-22", "从第一片新叶开始，轮流给它拍照。"],
  [8, "写一封给年底的信", "12-31", "猜猜一年后的我们，会在哪里一起拆开它？"],
  [4, "读完彼此推荐的一本书", "08-08", "在喜欢的句子旁边，写下想对你说的话。"],
  [0, "给平凡的一天拍部短片", "07-17", "从早安到晚安，一人拍一半，再一起看。"],
  [1, "复刻对方小时候的味道", "10-01", "悄悄问问家里人，那道菜里究竟放了什么。"],
];
