import { type Action, type Book, type Wish, type Letter, type Moment, type Person, type Draft, dateInChina } from "./book";
export type EventData = { uid: string; at: number; clock: number; by: Person; a: Action; delta?: Partial<Draft> };
export const fields = ["title", "owner", "sticker", "progress", "detail", "due"] as const;
export function fold(current: EventData[], incoming: EventData[]) {
  const all = new Map(current.map((e) => [e.uid, e]));
  for (const e of incoming) if (!all.has(e.uid)) all.set(e.uid, e);
  return [...all.values()].sort((a, b) => a.clock - b.clock || a.at - b.at || (a.uid < b.uid ? -1 : 1));
}
function realDate(d: string) {
  return /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
}
export function materialize(events: EventData[], me: Person, now = Date.now()): Book {
  const today = dateInChina(now);
  const wishes = new Map<string, Wish>(),
    letters = new Map<string, Letter>(),
    removed = new Set<string>();
  const rows: Moment[] = [];
  for (const e of events) {
    const { a, at, uid, by } = e;
    const progress = (p: number) => Number.isInteger(p) && p >= 0 && p <= 100;
    if (!uid || !a.id || !Number.isSafeInteger(e.clock) || !Number.isFinite(at) || !["bear", "bunny"].includes(by)) throw Error("更新格式有误。");
    if (a.type === "mail") {
      if (!realDate(a.opening) || typeof a.message !== "string" || !a.message.trim() || a.message.length > 2000)
        throw Error("请检查信件内容或日期。");
      if (!letters.has(a.id))
        letters.set(a.id, {
          id: a.id,
          author: by,
          created: at,
          message: a.opening > today && me !== by ? null : a.message,
          seen: null,
          opening: a.opening,
        });
      continue;
    }
    if (a.type === "read") {
      const l = letters.get(a.id);
      if (l && l.author !== by && dateInChina(at) >= l.opening && !l.seen) l.seen = at;
      continue;
    }
    if (removed.has(a.id)) continue;
    let w = wishes.get(a.id);
    if (a.type === "delete") {
      if (w && w.maker === by) {
        removed.add(a.id);
        wishes.delete(a.id);
      }
      continue;
    }
    if (a.type === "create") {
      if (w) continue;
      w = { ...a.draft, id: a.id, maker: by, revision: 1, created: at, updated: at, finished: a.draft.progress === 100 ? at : null };
      wishes.set(a.id, w);
    } else if (!w) continue;
    else if (a.type === "edit" || a.type === "step") {
      if (a.type === "edit")
        for (const k of fields) {
          if (e.delta && k in e.delta) Object.assign(w, { [k]: e.delta[k] });
        }
      else w.progress = a.progress;
      w.revision++;
      w.updated = at;
      w.finished = w.progress === 100 ? (w.finished ?? at) : null;
    }
    if (
      !w.title.trim() ||
      w.title.length > 60 ||
      !w.due.startsWith("2027-") ||
      !realDate(w.due) ||
      !progress(w.progress) ||
      !["bear", "bunny", "both"].includes(w.owner)
    )
      throw Error("请检查愿望内容及 2027 年目标日期。");
    rows.push({ id: uid, wishId: w.id, author: by, kind: a.type, progress: w.progress, created: at, note: "note" in a ? a.note : "" });
  }
  return {
    wishes: [...wishes.values()].reverse(),
    moments: rows.filter((m) => wishes.has(m.wishId)).reverse(),
    letters: [...letters.values()].reverse(),
    me,
    today,
    now,
  };
}
export function record(events: EventData[], me: Person, a: Action, at = Date.now()): EventData {
  const e: EventData = { at, by: me, a, uid: crypto.randomUUID(), clock: (events.at(-1)?.clock ?? 0) + 1 };
  if (a.type === "mail" && a.opening < dateInChina(at)) throw Error("不能将信寄往过去，请重新选择日期。");
  if (!["mail", "read", "create"].includes(a.type)) {
    const current = materialize(events, me, at).wishes.find((w) => w.id === a.id);
    if (!current || ("revision" in a && a.revision != null && current.revision !== a.revision)) throw Error("这条愿望已变更，请重新打开后再试。");
    if (a.type === "delete" && current.maker !== me) throw Error("只有许愿人能删除。");
    if (a.type === "edit") e.delta = Object.fromEntries(fields.filter((k) => a.draft[k] !== current[k]).map((k) => [k, a.draft[k]]));
  }
  return e;
}
