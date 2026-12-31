"use client";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { CalendarHeart, Check, CircleCheck, Heart, Plus, X, Sparkles, CalendarDays, Pencil, MessageCircle, Star } from "lucide-react";
import { type Book, type Owner, type Wish, type Moment, type Draft, people, ideas, shortDate, yearClock, timeLabel, labels } from "@/lib/book";

export function Sticker({ i, size, style }: { i: number; size?: number; style?: CSSProperties }) {
  return (
    <span
      aria-hidden
      className="sticker"
      style={{
        width: size,
        height: size,
        backgroundPosition: `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%`,
        ...style,
      }}
    />
  );
}
export function Avatar({ who, size = 28 }: { who: Owner; size?: number }) {
  return who === "both" ? <Heart className="pair-heart" size={size * 0.76} strokeWidth={2.1} /> : <Sticker i={who === "bear" ? 6 : 7} size={size} />;
}
export function Duo() {
  return (
    <span className="duo">
      <span>
        <Avatar who="bear" size={34} />
      </span>
      <span>
        <Avatar who="bunny" size={34} />
      </span>
      <Heart size={16} strokeWidth={2.4} />
    </span>
  );
}
export function LuckyStar({ size = 35 }: { size?: number }) {
  return (
    <svg className="lucky" width={size} height={size} viewBox="0 0 46 46" aria-hidden>
      <path
        d="M16 13 20 5Q23 -1 26 5L31 14L40 15Q47 16 42 22L35 29L36 39Q36 45 31 42L22 37L12 41Q5 43 8 35L10 27L4 20Q-1 14 6 14Z"
        fill="#ffda62"
        stroke="#bc7840"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <g stroke="#7a4940" strokeLinecap="round" strokeWidth="2.7">
        <path d="M16 21v2m13-1v2" />
        <path d="M20 25q2 4 5 0" strokeWidth="1.8" fill="none" />
      </g>
      <path d="M12 25h3m15 1h3" strokeLinecap="round" strokeWidth="3" stroke="#fa9772" />
    </svg>
  );
}
export function Hero({ today, onTap }: { today: string; onTap: () => void }) {
  const { percent, day } = yearClock(today);
  return (
    <section className="hero" aria-label="2027 年进度">
      <button type="button" onClick={onTap} className="paint" aria-label="摸摸小熊和小兔，收下今天的悄悄话">
        <img alt="小熊和小兔挨在一起，在野餐垫上写下今年的心愿" src="./picnic.webp" fetchPriority="high" />
      </button>
      <div className="hero-copy">
        <h1>
          <span>我们的</span>
          <em>
            2027
            <svg viewBox="0 0 186 16" aria-hidden>
              <path d="M4 13Q72 -4 181 9M33 13Q91 5 162 11" fill="none" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round" />
            </svg>
          </em>
          <svg className="sketch" viewBox="0 0 56 54" aria-hidden>
            <path d="M20 44C-11 4 16 2 22 24C29 -12 68 12 20 44Z" stroke="#f27679" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M39 40l7 4m-11 2 3 6" stroke="#ffa56d" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        </h1>
        <p>{day === 1 ? "新年快乐！今年的第一颗星，送给你。" : "和你一起，把小愿望过成好日子。"}</p>
        <div className="year">
          <div className="year-title">
            <CalendarHeart size={18} />
            2027 年进度 <strong>{percent}%</strong>
          </div>
          <div className="year-track" role="progressbar" aria-valuenow={percent} aria-label="今年已走过" aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: percent + "%" }}>
              <Heart size={21} />
            </span>
          </div>
          <div className="time-hint">
            {day < 1 ? (
              `再过 ${1 - day} 天，我们的 2027 就开始啦`
            ) : day > 365 ? (
              "这一年的每一天，都值得珍藏。"
            ) : (
              <>
                第 {day} 天 <span> / 365 天</span>
                <span>{day === 365 ? "明年也要一起呀" : "还有 " + (365 - day) + " 天可以慢慢来"}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Popup({
  title,
  close,
  children,
  wide = false,
  busy = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = prev;
    };
  }, []);
  return (
    <dialog
      aria-labelledby="dialog-name"
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) close();
      }}
    >
      <div className="dialog-in">
        <div className="dialog-top">
          <h2 id="dialog-name">{title}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={close} disabled={busy}>
            <X size={21} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function PeopleSelect({ value, select, all = false }: { value: Owner | "all"; select: (v: Owner | "all") => void; all?: boolean }) {
  const keys: (Owner | "all")[] = all ? ["all", "bear", "bunny", "both"] : ["bear", "bunny", "both"];
  return (
    <div className="owners" role="group" aria-label={all ? "按许愿人筛选" : "愿望属于谁"}>
      {keys.map((k) => (
        <button key={k} type="button" onClick={() => select(k)} aria-pressed={value === k} className={"owner " + k}>
          {k === "all" ? (
            "全部"
          ) : (
            <>
              <Avatar who={k} size={23} />
              {people[k]}
            </>
          )}
        </button>
      ))}
    </div>
  );
}
export function Meter({ progress }: { progress: number }) {
  return (
    <div className="meter">
      <div className="track" role="progressbar" aria-label="愿望进度" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div style={{ width: progress + "%" }} />
      </div>
      <strong>{progress}%</strong>
    </div>
  );
}

export function Slider({ value, change }: { value: number; change: (v: number) => void }) {
  return (
    <div>
      <div className="field-title row">
        <label htmlFor="progress">心愿进度</label>
        <strong className="rose">{value}%</strong>
      </div>
      <input
        type="range"
        id="progress"
        min={0}
        max={100}
        step={1}
        value={value}
        style={{ "--p": value + "%" } as CSSProperties}
        onChange={(e) => change(Number(e.target.value))}
      />
      <div className="row presets">
        {[0, 25, 50, 75, 100].map((v) => (
          <button type="button" key={v} aria-pressed={value === v} onClick={() => change(v)}>
            {v === 0 ? "刚许下" : v === 100 ? "实现啦" : v + "%"}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Idea({ index, choose }: { index: number; choose: () => void }) {
  const [i, title] = ideas[index];
  return (
    <button className={`idea paper tone-${i}`} onClick={choose} aria-label={"试试这个心愿 · " + title}>
      <span className="tape" />
      <span className="idea-note">
        <Sparkles size={16} />
        心愿灵感
      </span>
      <span className="try">
        <Plus size={20} />
      </span>
      <Sticker i={i} size={96} />
      <strong>{title}</strong>
      <span className="caption">
        {
          [
            "春夏秋冬，镜头里都有你",
            "一个人切菜，另一个人偷吃",
            "不赶行程，只管牵手",
            "哪怕只是一扇小小的窗",
            "等花开的时候一起拍照",
            "寄给一年后的我们",
            "在书页里交换悄悄话",
            "做一天彼此的摄影师",
            "把儿时的味道端上餐桌",
          ][index]
        }
      </span>
    </button>
  );
}
export function WishCard({ w, b, open, hug, busy }: { w: Wish; b: Book; open: () => void; hug: () => void; busy: boolean }) {
  const moments = b.moments.filter((m) => m.wishId === w.id);
  const hugs = moments.filter((m) => m.kind === "hug");
  const notes = moments.filter((m) => m.note);
  const done = w.progress === 100;
  return (
    <article className={`wish paper tone-${w.sticker} ${done ? "done" : ""}`}>
      <span className="tape" />
      <button className="wish-click" onClick={open} aria-label={"查看愿望 · " + w.title}>
        <span className="who">
          <Avatar who={w.owner} size={25} /> {people[w.owner]}
        </span>
        <div className="wish-body">
          <Sticker i={w.sticker} size={74} />
          <div>
            <h3>{w.title}</h3>
            <span className="due">
              {done ? (
                <>
                  <CircleCheck size={15} />
                  已实现
                </>
              ) : (
                <>
                  <CalendarDays size={15} />
                  {shortDate(w.due)} 前
                </>
              )}
            </span>
          </div>
        </div>
        <Meter progress={w.progress} />
        <div className="card-end">
          <span>
            <MessageCircle size={15} />
            {notes.length ? notes.length + " 条留言" : "留句话"}
          </span>
          <span>
            <Pencil size={14} />
            {done ? "看看回忆" : "记进度"}
          </span>
        </div>
      </button>
      <button
        className={"hug" + (hugs.some((m) => m.author === b.me) ? " hugged" : "")}
        aria-label={"给「" + w.title + "」送个抱抱"}
        title="送个抱抱"
        onClick={hug}
        disabled={busy}
      >
        <Heart size={20} />
        {hugs.length || ""}
      </button>
    </article>
  );
}

export function MomentRow({ moment: m, wish: w, open }: { moment: Moment; wish: Wish; open?: () => void }) {
  const action =
    m.kind === "create"
      ? "许下了愿望"
      : m.kind === "hug"
        ? "送来了一个抱抱"
        : m.kind === "note"
          ? "留了一句话"
          : m.kind === "edit"
            ? "修改了愿望"
            : m.progress === 100
              ? "实现了愿望！"
              : "把进度记到了 " + m.progress + "%";
  return (
    <div className="moment">
      <Avatar who={m.author} size={36} />
      <div className="record">
        <div className="byline">
          <b>{people[m.author]}</b> {action}
          {m.kind === "hug" && <Heart size={15} fill="#eb7885" stroke="none" />}
        </div>
        {open && (
          <button className="text-link" onClick={open}>
            《{w.title}》
          </button>
        )}
        {m.note && <p>{m.note}</p>}
        <time>{timeLabel(m.created)}</time>
      </div>
    </div>
  );
}

export function WishForm({ initial, save, busy, edit }: { initial: Draft; save: (draft: Draft) => void; busy: boolean; edit: boolean }) {
  const [d, set] = useState(initial);
  function update<K extends keyof Draft>(k: K, value: Draft[K]) {
    set((o) => ({ ...o, [k]: value }));
  }
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (d.title.trim()) save(d);
      }}
    >
      <label>
        想实现什么？
        <input
          placeholder="比如，牵手去看一次海"
          autoComplete="off"
          value={d.title}
          maxLength={60}
          onChange={(e) => update("title", e.target.value)}
          required
        />
      </label>
      <div>
        <div className="field-title">谁的愿望</div>
        <PeopleSelect
          value={d.owner}
          select={(v) => {
            if (v !== "all") update("owner", v);
          }}
        />
      </div>
      <div>
        <div className="field-title">选一张贴纸</div>
        <div className="stickers">
          {labels.map((l, i) => (
            <button type="button" key={l} title={l} aria-label={l} aria-pressed={d.sticker === i} onClick={() => update("sticker", i)}>
              <Sticker i={i} />
            </button>
          ))}
        </div>
      </div>
      <label>
        预计完成日期
        <input type="date" value={d.due} required min="2027-01-01" max="2027-12-31" onChange={(e) => update("due", e.target.value)} />
      </label>
      <label>
        给这个愿望加点细节 <small>选填</small>
        <textarea rows={2} value={d.detail} maxLength={600} placeholder="可以从哪一小步开始？" onChange={(e) => update("detail", e.target.value)} />
      </label>
      <Slider value={d.progress} change={(v) => update("progress", v)} />
      <button className="primary" disabled={busy || !d.title.trim()}>
        {edit ? <Check /> : <Star />}
        {busy ? "正在保存…" : edit ? "保存修改" : "许下这个愿望"}
      </button>
    </form>
  );
}
