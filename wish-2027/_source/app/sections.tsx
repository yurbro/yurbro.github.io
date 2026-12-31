"use client";
import { useState, type ReactNode } from "react";
import {
  ChevronDown,
  Heart,
  Footprints,
  Mail,
  MailOpen,
  Plus,
  RefreshCw,
  Sparkles,
  LockKeyhole,
  CircleCheck,
  PenLine,
  CalendarHeart,
  SlidersHorizontal,
} from "lucide-react";
import { type Book, type Draft, type Letter, type Wish, type Owner, people, ideas, other, timeLabel, shortDate, dateInChina } from "@/lib/book";
import { Avatar, Sticker, PeopleSelect, Idea, LuckyStar, WishCard, MomentRow, Meter } from "./widgets";

export function Empty({ i, children }: { i: number; children: ReactNode }) {
  return (
    <div className="empty">
      <Sticker i={i} size={102} />
      {children}
    </div>
  );
}

export function List({
  book: b,
  busy,
  open,
  create,
  hug,
}: {
  book: Book;
  busy: boolean;
  open: (w: Wish) => void;
  create: (d: Draft) => void;
  hug: (w: Wish) => void;
}) {
  const [owner, setOwner] = useState<Owner | "all">("all");
  const [mode, modeSet] = useState("any");
  const [round, reroll] = useState(0);
  const family = owner === "all" ? b.wishes : b.wishes.filter((w) => w.owner === owner);
  const visible = family.filter((w) =>
    mode === "done" ? w.progress === 100 : mode === "todo" ? w.progress === 0 : mode === "doing" ? w.progress > 0 && w.progress < 100 : true
  );
  if (mode === "due") visible.sort((w, v) => Number(w.progress === 100) - Number(v.progress === 100) || w.due.localeCompare(v.due));
  const canSuggest = mode === "any" && visible.length < 3;
  const pool = ideas.map((_, i) => i).filter((i) => !b.wishes.some((w) => w.title === ideas[i][1]));
  const suggest = canSuggest && pool.length > 0;
  const showIdeas = () => reroll((v) => v + Math.max(1, 3 - visible.length));
  const restored = () => {
    modeSet("any");
    setOwner("all");
  };
  function make(i?: number) {
    const idea = i === undefined ? null : ideas[i];
    create({
      owner: owner === "all" ? (idea ? "both" : b.me) : owner,
      sticker: idea?.[0] ?? 4,
      title: idea?.[1] ?? "",
      detail: idea?.[3] ?? "",
      due: "2027-" + (idea?.[2] ?? "12-31"),
      progress: 0,
    });
  }
  return (
    <section className="sheet">
      <div className="section-title">
        <h2>
          <LuckyStar />
          愿望清单
        </h2>
        <span className="count">
          已实现 <b>{family.filter((w) => w.progress === 100).length}</b>
          <span>/</span>
          {family.length}
        </span>
        <button className="primary" onClick={() => make()}>
          <Plus strokeWidth={2.6} />
          许个愿
        </button>
      </div>
      <div className="filters">
        <PeopleSelect
          all
          value={owner}
          select={(v) => {
            setOwner(v);
            modeSet("any");
          }}
        />
        {suggest && pool.length > 3 - visible.length ? (
          <button className="soft-link" onClick={showIdeas}>
            <RefreshCw size={16} />
            换组灵感
          </button>
        ) : family.length > 0 ? (
          <label className="select">
            <SlidersHorizontal size={16} />
            <select aria-label="筛选和排序" value={mode} onChange={(e) => modeSet(e.target.value)}>
              <option value="any">全部状态</option>
              <option value="todo">刚许下</option>
              <option value="doing">进行中</option>
              <option value="done">已实现</option>
              <option value="due">目标日优先</option>
            </select>
            <ChevronDown size={16} />
          </label>
        ) : null}
      </div>
      <div className="cards">
        {visible.map((w) => (
          <WishCard key={w.id} w={w} open={() => open(w)} b={b} hug={() => hug(w)} busy={busy} />
        ))}
        {suggest &&
          Array.from({ length: Math.min(3 - visible.length, pool.length) }, (_, k) => {
            const i = pool[(round + k) % pool.length];
            return <Idea key={i + "-" + round} index={i} choose={() => make(i)} />;
          })}
      </div>
      {!suggest && !visible.length && (
        <Empty i={5}>
          <h3>这一页还在等你们落笔</h3>
          <button className="soft-link rose" onClick={restored}>
            查看所有愿望
          </button>
        </Empty>
      )}
      {visible.length > 0 && !suggest && (
        <button
          className="idea-link"
          onClick={() => {
            const h = pool.length ? pool : ideas.map((_, i) => i);
            make(h[Math.floor(Math.random() * h.length)]);
          }}
        >
          <Sparkles size={16} />
          抽一张心愿灵感
        </button>
      )}
    </section>
  );
}

export function Times({ b, open }: { b: Book; open: (w: Wish) => void }) {
  const [month, choose] = useState(0);
  const key = month ? "2027-" + String(month).padStart(2, "0") : "";
  const list = b.moments.filter((m) => dateInChina(m.created).startsWith(key));
  const due = b.wishes.filter((w) => w.due.startsWith(key)).sort((x, y) => x.due.localeCompare(y.due));
  const lookup = new Map(b.wishes.map((w) => [w.id, w]));
  const done = b.wishes.filter((w) => w.progress === 100).length;
  const avg = Math.round(b.wishes.reduce((t, w) => t + w.progress, 0) / Math.max(1, b.wishes.length));
  return (
    <section className="sheet">
      <div className="section-title">
        <h2>
          <Footprints />
          时光足迹
        </h2>
        <button className="soft-link" onClick={() => choose(0)} aria-pressed={!month}>
          全年
        </button>
      </div>
      <div className="yearbook">
        <div className="summary">
          <div>
            <b>全年心愿进度</b>
            <span>{b.wishes.length ? `已实现 ${done} 个，共 ${b.wishes.length} 个愿望` : "等一颗小小的心愿发芽"}</span>
          </div>
          <Meter progress={avg} />
        </div>
        <div className="months">
          {Array.from({ length: 12 }, (_, i) => {
            const n = i + 1;
            const target = b.wishes.filter((w) => Number(w.due.slice(5, 7)) === n);
            const mark = target.length > 0 && target.every((w) => w.progress === 100);
            return (
              <button key={n} aria-pressed={month === n} onClick={() => choose(month === n ? 0 : n)}>
                {n}月<small>{mark ? <Heart size={15} fill="currentColor" /> : target.length ? target.length + " 个" : "·"}</small>
              </button>
            );
          })}
        </div>
      </div>
      <div className="split">
        <div className="panel">
          <h3>
            <CalendarHeart size={20} />
            {month ? month + " 月的约定" : "按目标日看看"}
          </h3>
          {due.length ? (
            due.map((w) => (
              <button className="appointment" key={w.id} onClick={() => open(w)}>
                <Sticker i={w.sticker} size={48} />
                <div>
                  <b>{w.title}</b>
                  <small>
                    {shortDate(w.due)} · {people[w.owner]}
                  </small>
                </div>
                <span>{w.progress === 100 ? <CircleCheck size={20} /> : w.progress + "%"}</span>
              </button>
            ))
          ) : (
            <Empty i={0}>
              <p>{month ? "这个月留了点空白，随心安排吧。" : "许下愿望后，约定的日子会排在这里。"}</p>
            </Empty>
          )}
        </div>
        <div className="panel">
          <h3>
            <Footprints size={20} />
            {month ? month + " 月的足迹" : "一路走来的小事"}
          </h3>
          {list.length ? (
            list.map((m) => {
              const w = lookup.get(m.wishId);
              return w && <MomentRow key={m.id} moment={m} wish={w} open={() => open(w)} />;
            })
          ) : (
            <Empty i={4}>
              <p>每次更新、留言和抱抱，都会留在这里。</p>
            </Empty>
          )}
        </div>
      </div>
    </section>
  );
}

export function Postbox({ b, read, write }: { b: Book; read: (l: Letter) => void; write: () => void }) {
  const [sent, setSent] = useState(false);
  const letters = b.letters.filter((l) => (l.author === b.me) === sent);
  const otherName = people[other(b.me)];
  return (
    <section className="sheet">
      <div className="section-title">
        <h2>
          <Mail />
          双人信箱
        </h2>
        <button className="primary" onClick={write}>
          <PenLine />
          写封信
        </button>
      </div>
      <div className="filters">
        <div className="owners">
          <button className="owner" aria-pressed={!sent} onClick={() => setSent(false)}>
            收到的信
          </button>
          <button className="owner" aria-pressed={sent} onClick={() => setSent(true)}>
            寄出的信
          </button>
        </div>
      </div>
      {letters.length ? (
        <div className="cards">
          {letters.map((l) => {
            const sealed = l.opening > b.today;
            return (
              <button key={l.id} className="letter-card paper" onClick={() => read(l)}>
                <span className="row">
                  <b>
                    <Avatar who={sent ? other(b.me) : l.author} /> {sent ? "写给" : "来自"}
                    {otherName}
                  </b>
                  <small>
                    {sealed ? (
                      <>
                        <LockKeyhole size={14} />
                        等待拆信
                      </>
                    ) : l.seen ? (
                      <>
                        <MailOpen size={15} />
                        已读
                      </>
                    ) : sent ? (
                      "等待对方拆信"
                    ) : (
                      <span className="new">新来信</span>
                    )}
                  </small>
                </span>
                <p>{l.message || "有一封寄往未来的信，等那天再打开吧。"}</p>
                <small>{sealed ? shortDate(l.opening) + " 开启" : timeLabel(l.created)}</small>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="panel">
          <Empty i={8}>
            <h3>{sent ? "第一封信，想写给哪一天？" : "这里会收到" + otherName + "的悄悄话"}</h3>
            <p>趁现在，给{otherName}寄一封今天或未来才能拆开的信。</p>
            <button className="soft-link rose" onClick={write}>
              给{otherName}写信
            </button>
          </Empty>
        </div>
      )}
    </section>
  );
}
