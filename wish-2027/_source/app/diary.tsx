"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  BookHeart,
  Footprints,
  Mail,
  Settings,
  Heart,
  LockKeyhole,
  HardDrive,
  Share2,
  LogOut,
  Download,
  CloudOff,
  RefreshCw,
  Star,
  CalendarHeart,
} from "lucide-react";
import { dateInChina, people, other, type Book, type Action, type Person, type Letter, type Wish, type Draft } from "@/lib/book";
import { Duo, Popup, Hero, Sticker, LuckyStar, WishForm } from "./widgets";
import { List, Times, Postbox } from "./sections";
import { WishDetail, WriteLetter, LetterView } from "./forms";

const nav = [
  ["愿望清单", BookHeart],
  ["时光足迹", Footprints],
  ["双人信箱", Mail],
] as const;
const surprises = [
  "见不到面的日子，也可以一起盼着同一天。",
  "今天的小任务：给对方发一张此刻看到的天空。",
  "如果今天只想休息，那就一起给愿望放个假。",
  "猜一猜，对方心里最想和你重过的是哪一天？",
  "第一次见面的时候，想到会有今天吗？",
  "抱一下，今天也辛苦啦。",
  "把最近偷偷记住的一个小细节，写进信里吧。",
  "等见面了，把这段时间欠下的抱抱，一次还清。",
];
import { Share, saveFile } from "./share";
import { Room, STORAGE } from "@/lib/room";
type Modal =
  | { type: "sync"; initial: string }
  | { type: "make"; id: string; initial: Draft }
  | { type: "edit"; wish: Wish }
  | { type: "detail"; wish: Wish }
  | { type: "remove"; wish: Wish }
  | { type: "settings" }
  | { type: "mail"; id: string }
  | { type: "letter"; id: string }
  | { type: "yay"; title: string };
const uuid = () => crypto.randomUUID();

function Toast({ message }: { message: string }) {
  return message ? (
    <div className="toast" role="status">
      <Heart size={18} />
      {message}
    </div>
  ) : null;
}
function Shower({ seed }: { seed: number }) {
  return (
    <div key={seed} className="shower" aria-hidden>
      {Array.from({ length: 32 }, (_, k) => {
        const I = k % 3 === 0 ? Star : Heart;
        return (
          <I
            key={k}
            size={10 + (k % 4) * 6}
            style={
              {
                left: ((k * 31) % 101) + "%",
                animationDelay: (k % 9) * 0.09 + "s",
                color: ["#ed7585", "#ffbc4a", "#92c486", "#ff9a73"][k % 4],
                "--rot": (k % 2 === 0 ? "-" : "") + "240deg",
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
function draftOf({ title, detail, due, sticker, progress, owner }: Wish): Draft {
  return { title, detail, due, sticker, progress, owner };
}

export default function Diary({
  room,
  exit,
  incoming,
  clearIncoming,
}: {
  room: Room;
  exit: () => void;
  incoming: string;
  clearIncoming: () => void;
}) {
  const me = room.me;
  const [b, setBook] = useState<Book | null>(null);
  const [section, show] = useState(0);
  const [key, bump] = useState(0);
  const [modal, open] = useState<Modal | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, error] = useState("");
  const [offline, setOff] = useState(false);
  const [message, say] = useState("");
  const [party, burst] = useState(0);
  const seenAt = useRef(0);
  useEffect(() => {
    if (!party) return;
    const handle = setTimeout(() => burst(0), 3150);
    return () => clearTimeout(handle);
  }, [party]);
  const seq = useRef(0);
  const writing = useRef(false),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    surprise = useRef(0);
  const notice = useCallback((s: string) => {
    if (timer.current) clearTimeout(timer.current);
    say(s);
    timer.current = setTimeout(() => say(""), 4100);
  }, []);
  const close = () => {
    open(null);
    error("");
    say("");
  };
  const load = useCallback(async () => {
    if (writing.current || document.hidden) return;
    const k = ++seq.current;
    try {
      const data = await room.view();
      if (k !== seq.current) return;
      const recent = data.moments.find((m) => m.author !== me && m.created > seenAt.current);
      if (recent && seenAt.current && recent.kind !== "edit") {
        const name = people[recent.author];
        notice(
          name +
            (recent.kind === "hug"
              ? "给你送来了一个抱抱！"
              : recent.kind === "create"
                ? "刚许下一个新愿望。"
                : recent.kind === "note"
                  ? "在愿望旁边留了一句话。"
                  : recent.progress === 100
                    ? "又实现了一个愿望！"
                    : "记下了新的进度。")
        );
        if (recent.kind === "hug" || recent.progress === 100) burst((n) => n + 1);
      }
      seenAt.current = Math.max(seenAt.current, data.now);
      setBook(data);
      setOff(false);
    } catch {
      if (k === seq.current) setOff(true);
    }
  }, [me, notice, room]);
  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    const updated = (e: StorageEvent) => {
      if (e.key === STORAGE) load();
    };
    window.addEventListener("storage", updated);
    window.addEventListener("online", load);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      seq.current++;
      clearInterval(interval);
      window.removeEventListener("storage", updated);
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener("online", load);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [load]);
  const act = async (a: Action, success: () => void) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    error("");
    seq.current++;
    try {
      const data = await room.write(a);
      setBook(data);
      setOff(false);
      success();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "保存失败，请先备份。";
      if (modal) error(msg);
      else notice(msg);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  useEffect(() => {
    if (incoming && b && !modal) {
      open({ type: "sync", initial: incoming });
      clearIncoming();
    }
  }, [b, modal, incoming, clearIncoming]);
  function share() {
    error("");
    open({ type: "sync", initial: "" });
  }
  const startMail = () => {
    error("");
    open({ type: "mail", id: uuid() });
  };
  const read = (l: Letter) => {
    open({ type: "letter", id: l.id });
    if (l.author !== me && l.message && !l.seen) void act({ type: "read", id: l.id }, () => {});
  };
  const finish = (name: string) => {
    open({ type: "yay", title: name });
    burst((n) => n + 1);
  };
  const sendHug = (w: Wish) =>
    act({ type: "hug", id: w.id }, () => {
      notice("抱抱已记下，分享更新后对方就能收到。");
      burst((n) => n + 1);
    });
  const openWish = (w: Wish) => open({ type: "detail", wish: w });
  const newMail = b?.letters.filter((l) => l.author !== me && !l.seen && l.message !== null).length || 0;
  function go(i: number) {
    show(i);
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }
  function exportBook() {
    try {
      saveFile(room);
      notice("已生成加密备份，记得另存好钥匙。");
    } catch (e) {
      error(e instanceof Error ? e.message : "请检查浏览器存储。");
    }
  }
  function showModal(b: Book, m: Modal) {
    let title = "",
      body;
    switch (m.type) {
      case "sync":
        title = "交换心愿";
        body = (
          <Share
            room={room}
            initial={m.initial}
            apply={(next, n) => {
              setBook(next);
              bump((v) => v + 1);
              close();
              show(0);
              if (n) {
                burst((v) => v + 1);
                notice("合并好啦，共收到 " + n + " 条新记录。");
              }
            }}
          />
        );
        break;
      case "settings":
        title = "我们的小屋";
        body = (
          <div className="stack settings">
            <Duo />
            <h3>
              小熊 <Heart fill="currentColor" size={17} /> 小兔
            </h3>
            <p>
              你是{people[me]}
              。两个人都可以更新心愿和送抱抱，只有写下愿望的人可以删除它。
            </p>
            <div className="status">
              <div>
                <LockKeyhole />
                两把专属钥匙 · 不要转发给别人
              </div>
              <div>
                {offline ? (
                  <>
                    <CloudOff />
                    请检查本机存储
                  </>
                ) : (
                  <>
                    <HardDrive />
                    保存在这台设备 · 手动分享更新
                  </>
                )}
              </div>
              <div>
                <CalendarHeart />
                日期和拆信时间以北京时间为准
              </div>
            </div>
            <button className="primary" onClick={startMail}>
              <Mail />给{people[other(me)]}写封信
            </button>
            <button className="soft-link rose" onClick={share}>
              <Share2 size={17} />
              分享或接收加密更新
            </button>
            <button className="soft-link" onClick={exportBook}>
              <Download size={18} />
              保存加密备份
            </button>
            <small>清除浏览器数据前先备份。重新输入钥匙不能找回已清除的本机记录。</small>
            <button className="soft-link" onClick={exit}>
              <LogOut size={16} />
              锁上小屋，忘记本机钥匙
            </button>
          </div>
        );
        break;
      case "make":
      case "edit": {
        const editing = m.type === "edit";
        title = editing ? "编辑愿望" : "许个愿";
        body = (
          <WishForm
            busy={busy}
            initial={editing ? draftOf(m.wish) : m.initial}
            edit={editing}
            save={(d) => {
              const a: Action = editing
                ? {
                    type: "edit",
                    draft: d,
                    id: m.wish.id,
                    revision: m.wish.revision,
                  }
                : { type: "create", draft: d, id: m.id };
              void act(a, () => {
                if (!editing || (editing && m.wish.owner !== d.owner)) bump((k) => k + 1);
                if (d.progress === 100 && (!editing || m.wish.progress !== 100)) finish(d.title);
                else {
                  close();
                  notice(editing ? "愿望已经更新好啦。" : "愿望已存到本机，记得分享给对方。");
                }
              });
            }}
          />
        );
        break;
      }
      case "detail": {
        const w = m.wish;
        title = "心愿手记";
        body = (
          <WishDetail
            b={b}
            w={w}
            busy={busy}
            hug={() => sendHug(w)}
            edit={() => open({ type: "edit", wish: w })}
            remove={() => open({ type: "remove", wish: w })}
            save={(v, note) => {
              void act(
                v === w.progress
                  ? { type: "note", id: w.id, note }
                  : {
                      type: "step",
                      id: w.id,
                      revision: w.revision,
                      progress: v,
                      note,
                    },
                () => {
                  if (w.progress !== 100 && v === 100) finish(w.title);
                  else {
                    close();
                    notice(
                      v === w.progress
                        ? "已记下这句话，分享更新后对方就能收到。"
                        : v > w.progress
                          ? "又近了一小步，真好！"
                          : "按自己的节奏来，已经记下啦。"
                    );
                  }
                }
              );
            }}
          />
        );
        break;
      }
      case "remove":
        title = "要删掉这个愿望吗？";
        body = (
          <div className="stack">
            <p>《{m.wish.title}》和它的进度、留言、抱抱都会被删除，合并更新后会从对方的页面移除。已分享的旧副本不会自动删除。</p>
            <button
              className="primary danger"
              disabled={busy}
              onClick={() =>
                act({ type: "delete", id: m.wish.id, revision: m.wish.revision }, () => {
                  close();
                  notice("这条心愿已删除。");
                })
              }
            >
              确认删除
            </button>
            <button className="soft-link" onClick={() => openWish(m.wish)}>
              留下它
            </button>
          </div>
        );
        break;
      case "mail":
        title = "寄一封悄悄话";
        body = (
          <WriteLetter
            me={me}
            today={b.today}
            busy={busy}
            save={(message, opening) =>
              act({ type: "mail", message, opening, id: m.id }, () => {
                share();
              })
            }
          />
        );
        break;
      case "letter": {
        const l = b.letters.find((l) => l.id === m.id);
        title = l?.message ? "一封悄悄话" : "一封未来的信";
        body = l && <LetterView l={l} b={b} reply={startMail} />;
        break;
      }
      case "yay":
        title = "心愿实现啦！";
        body = (
          <div className="celebrate">
            <Sticker i={5} size={134} />
            <h3>《{m.title}》</h3>
            <p>
              还记得当初说的“有一天”吗？
              <br />
              那一天，就是今天。
            </p>
            <button className="primary" onClick={close}>
              <Heart />
              把今天珍藏起来
            </button>
            <button className="soft-link" onClick={startMail}>
              给{people[other(me)]}写封庆祝信
            </button>
          </div>
        );
        break;
    }
    return (
      <Popup key={m.type} busy={busy} title={title} close={close}>
        {body}
        {err && (
          <div role="alert" className="notice">
            {err}
          </div>
        )}
        <Toast message={message} />
        {party > 0 && <Shower seed={party} />}
      </Popup>
    );
  }
  return (
    <>
      <header className="mast">
        <div className="wrap top">
          <button className="logo" onClick={() => go(0)} aria-label="心愿小屋首页">
            <Sticker i={8} size={48} />
            心愿小屋
          </button>
          <nav aria-label="主要栏目">
            {nav.map(([title, Icon], i) => (
              <button key={title} aria-current={section === i ? "page" : undefined} onClick={() => go(i)}>
                <Icon strokeWidth={2.1} size={20} />
                {title}
                {i === 2 && newMail > 0 && <span className="badge">{newMail}</span>}
              </button>
            ))}
          </nav>
          <div className="personal">
            <button aria-label="分享或接收更新" className="exchange" onClick={share} disabled={!b}>
              <Share2 size={17} />
              <span>分享更新</span>
            </button>
            <button aria-label="小熊和小兔" title={"你是" + people[me]} onClick={() => b && open({ type: "settings" })}>
              <Duo />
            </button>
            <i />
            <button className="icon-btn" aria-label="小屋设置" onClick={() => b && open({ type: "settings" })}>
              <Settings size={22} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <Hero
          today={b?.today || dateInChina(Date.now())}
          onTap={() => {
            notice(surprises[surprise.current++ % surprises.length]);
            burst((v) => v + 1);
          }}
        />
        {offline && (
          <div className="warning" role="alert">
            <CloudOff size={20} />
            {b ? "读取本机数据失败，请先备份。" : "本机存储不可用，请检查浏览器设置。"}
            <button onClick={() => (b ? load() : location.reload())}>
              <RefreshCw size={15} />
              重试
            </button>
          </div>
        )}
        {b ? (
          section === 0 ? (
            <List key={key} book={b} busy={busy} open={openWish} create={(initial) => open({ type: "make", id: uuid(), initial })} hug={sendHug} />
          ) : section === 1 ? (
            <Times b={b} open={openWish} />
          ) : (
            <Postbox b={b} read={read} write={startMail} />
          )
        ) : !offline ? (
          <div className="opening-book">
            <LuckyStar size={30} />
            正在打开我们的心愿簿…
          </div>
        ) : null}
      </main>
      <footer>
        <Heart size={15} fill="currentColor" stroke="none" />
        小熊和小兔的 2027 · 本机保存
        <Heart size={15} fill="currentColor" stroke="none" />
      </footer>
      {modal && b ? showModal(b, modal) : <Toast message={message} />}
      {party > 0 && !modal && <Shower seed={party} />}
    </>
  );
}
