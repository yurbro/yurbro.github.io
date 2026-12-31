"use client";
import { useState } from "react";
import { Check, Pencil, Heart, Trash2, Send, Reply, Sparkles, CircleCheck } from "lucide-react";
import { type Wish, type Book, type Letter, type Person, people, other, timeLabel, shortDate } from "@/lib/book";
import { Avatar, Sticker, MomentRow, Slider } from "./widgets";

export function WishDetail({
  b,
  w,
  edit,
  remove,
  save,
  hug,
  busy,
}: {
  b: Book;
  w: Wish;
  edit: () => void;
  remove: () => void;
  save: (n: number, note: string) => void;
  hug: () => void;
  busy: boolean;
}) {
  const [n, setN] = useState(w.progress);
  const [note, setNote] = useState("");
  const moments = b.moments.filter((m) => m.wishId === w.id);
  const changed = b.wishes.find((v) => v.id === w.id)?.revision !== w.revision;
  const dirty = n !== w.progress;
  return (
    <div className="stack">
      <div className={"focus-wish tone-" + w.sticker}>
        <Sticker i={w.sticker} size={75} />
        <div>
          <h3>{w.title}</h3>
          <div className="who">
            <Avatar who={w.owner} size={21} />
            {people[w.owner]} · 目标 {shortDate(w.due)}
          </div>
        </div>
      </div>
      {w.detail && <p className="detail">{w.detail}</p>}
      {w.finished && (
        <div className="done-stamp">
          <CircleCheck size={18} />
          {timeLabel(w.finished).split(" ")[0]}，我们做到了！
        </div>
      )}
      <div className="row detail-actions">
        <button className="soft-link rose" disabled={busy} onClick={hug}>
          <Heart size={17} />
          送个抱抱 · {moments.filter((m) => m.kind === "hug").length}
        </button>
        <button className="soft-link" onClick={edit} disabled={busy || changed}>
          <Pencil size={16} />
          编辑愿望
        </button>
        {b.me === w.maker && (
          <button className="icon-btn" title="删除愿望" aria-label="删除愿望" onClick={remove} disabled={busy || changed}>
            <Trash2 size={17} />
          </button>
        )}
      </div>
      {changed && <p className="notice">这条心愿有更新，重新打开就能看到最新进度。</p>}
      <Slider value={n} change={setN} />
      <textarea
        rows={2}
        aria-label="记录进展或留言"
        placeholder="记下这一小步，或给对方留句话…"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
      />
      <button
        className="primary"
        onClick={() => {
          save(n, note);
        }}
        disabled={busy || (!dirty && !note.trim()) || changed}
      >
        {dirty && n === 100 ? <Sparkles /> : <Check />}
        {busy ? "正在保存…" : dirty ? (n === 100 ? "庆祝实现" : "记下进度") : note.trim() ? "留下这句话" : "记下进度"}
      </button>
      <div className="history">
        <h3>心愿足迹</h3>
        {moments.map((m) => (
          <MomentRow key={m.id} moment={m} wish={w} />
        ))}
      </div>
    </div>
  );
}

export function WriteLetter({ me, today, busy, save }: { me: Person; today: string; busy: boolean; save: (message: string, date: string) => void }) {
  const [txt, set] = useState("");
  const [opening, pick] = useState(today);
  const [confirm, ask] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (txt.trim()) {
          if (confirm) save(txt, opening);
          else ask(true);
        }
      }}
    >
      <div className="stationery">
        <b>亲爱的{people[other(me)]}，</b>
        <textarea
          rows={6}
          aria-label="信的正文"
          autoFocus
          placeholder="今天特别想告诉你…"
          maxLength={2000}
          value={txt}
          onChange={(e) => {
            set(e.target.value);
            ask(false);
          }}
          required
        />
        <div>想你的{people[me]}</div>
      </div>
      <label>
        哪天可以拆信？
        <input
          type="date"
          min={today}
          max={today > "2027-12-31" ? today : "2027-12-31"}
          value={opening}
          required
          onChange={(e) => {
            pick(e.target.value);
            ask(false);
          }}
        />
      </label>
      <p className="hint">
        {opening === today ? "对方合并更新后就能读到。" : shortDate(opening) + " 北京时间零点后，页面会显示正文。"}
        写好后，请把加密更新分享给对方。{confirm ? "装好后就不能再修改啦。" : ""}
      </p>
      <button className="primary" disabled={busy || !txt.trim() || !opening}>
        <Send />
        {busy ? "装信中…" : confirm ? "保存并分享" : "把信装好"}
      </button>
    </form>
  );
}

export function LetterView({ l, b, reply }: { l: Letter; b: Book; reply: () => void }) {
  const mine = l.author === b.me;
  if (l.message === null)
    return (
      <div className="empty">
        <Sticker i={8} size={108} />
        <h3>留给{shortDate(l.opening)}的惊喜</h3>
        <p>等北京时间零点，再来拆这封信吧。</p>
      </div>
    );
  return (
    <div className="stack">
      <div className="stationery opening">
        <b>亲爱的{people[other(l.author)]}，</b>
        <p>{l.message}</p>
        <div>想你的{people[l.author]}</div>
      </div>
      <div className="hint">
        {timeLabel(l.created)} 寄出 · {l.opening > b.today ? shortDate(l.opening) + " 可拆" : l.seen ? "已读" : "等待对方拆信"}
      </div>
      {!mine && (
        <button className="primary" onClick={reply}>
          <Reply />给{people[l.author]}回信
        </button>
      )}
    </div>
  );
}
