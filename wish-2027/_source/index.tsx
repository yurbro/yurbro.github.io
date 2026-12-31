import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { KeyRound, Heart, LockKeyhole, Eye, EyeOff, Check, Share2 } from "lucide-react";
import Diary from "./app/diary";
import { importTicket, Room, unlock, type Invitation } from "./lib/room";
declare const INVITATION: Invitation;
const pair = INVITATION;
function memory(mode: "remember" | "forget" | "read", key?: CryptoKey) {
  return new Promise<CryptoKey | undefined>((yes, no) => {
    const req = indexedDB.open("wish-2027:keys", 1);
    req.onerror = () => no(req.error);
    req.onupgradeneeded = () => req.result.createObjectStore("ring");
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction("ring", mode === "read" ? "readonly" : "readwrite");
      const store = tx.objectStore("ring");
      const task = mode === "remember" ? store.put(key, "key") : mode === "forget" ? store.delete("key") : store.get("key");
      tx.onabort = () => {
        db.close();
        no(tx.error);
      };
      tx.oncomplete = () => {
        const result = task.result;
        db.close();
        yes(result as CryptoKey | undefined);
      };
    };
  });
}
function incoming() {
  const hash = window.location.hash;
  if (hash.startsWith("#update=")) {
    history.replaceState(null, "", location.pathname);
    return hash;
  }
  return "";
}
const first = incoming();
function Entry() {
  const [room, setRoom] = useState<Room | null>(null);
  const [code, setCode] = useState("");
  const [see, toggle] = useState(false);
  const [busy, lock] = useState(true);
  const [err, info] = useState("");
  const [remember, keep] = useState(false);
  const [msg, setMsg] = useState(first);
  function enter(r: Room) {
    setRoom(r);
    setCode("");
    toggle(false);
    info("");
  }
  useEffect(() => {
    let active = true;
    const receive = () => {
      const m = incoming();
      if (m) setMsg(m);
    };
    window.addEventListener("hashchange", receive);
    (async () => {
      try {
        const key = await memory("read");
        if (key) {
          const r = new Room(await unlock(key, pair));
          if (active) enter(r);
        }
      } catch {
      } finally {
        if (active) lock(false);
      }
    })();
    return () => {
      active = false;
      window.removeEventListener("hashchange", receive);
    };
  }, []);
  async function start() {
    if (busy) return;
    lock(true);
    info("");
    try {
      if (!globalThis.crypto?.subtle) throw Error("请在手机或电脑的系统浏览器中使用 HTTPS 打开小屋。");
      const key = await importTicket(code);
      const access = await unlock(key, pair);
      const room = new Room(access);
      if (remember) {
        try {
          await memory("remember", key);
        } catch {
          keep(false);
          throw Error("这个浏览器无法记住钥匙。请取消勾选后再试。");
        }
      }
      enter(room);
    } catch (e) {
      info(e instanceof Error ? e.message : "钥匙无法使用。");
    } finally {
      lock(false);
    }
  }
  async function leave() {
    try {
      await memory("forget");
    } catch {
      if (remember) {
        alert("未能移除浏览器记住的钥匙，请检查本机存储设置。");
        return;
      }
    }
    setRoom(null);
    keep(false);
    setMsg("");
    info("");
  }
  if (room) return <Diary room={room} exit={leave} incoming={msg} clearIncoming={() => setMsg("")} />;
  return (
    <main className="gate">
      <section className="envelope">
        <div className="painting">
          <img src="./picnic.webp" alt="小熊和小兔依偎在一起写愿望" />
          <span className="paper-label">
            Our 2027 <Heart size={18} fill="currentColor" />
          </span>
        </div>
        <form
          className="gatebody"
          onSubmit={(e) => {
            e.preventDefault();
            void start();
          }}
        >
          <span className="mini">
            <span className="mini-line" />
            <LockKeyhole size={15} /> 两个人的心愿簿
            <span className="mini-line" />
          </span>
          <h1>
            我们的 <em>2027</em>
            <Heart size={26} />
          </h1>
          <p>{msg ? "收到一份加密更新，开门后就可以合并啦。" : "和你一起，把小愿望过成好日子。"}</p>
          <label className="key-label" htmlFor="ticket">
            小屋钥匙
          </label>
          <div className="key-box">
            <KeyRound size={21} />
            <input
              id="ticket"
              type={see ? "text" : "password"}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              maxLength={120}
              placeholder="粘贴邮件里的专属钥匙"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                info("");
              }}
              required
            />
            <button type="button" aria-label={see ? "隐藏钥匙" : "显示钥匙"} onClick={() => toggle(!see)}>
              {see ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {err && (
            <div className="gate-error" role="alert">
              {err}
            </div>
          )}
          <label className="remember">
            <input type="checkbox" checked={remember} onChange={(e) => keep(e.target.checked)} /> 在这台私人设备上记住我
          </label>
          <button type="submit" disabled={busy || !code.trim()} className="primary">
            <Heart size={18} fill="currentColor" />
            {busy ? "正在准备…" : "打开我们的小屋"}
          </button>
          <small>愿望在本机加密保存，分享更新后两人就能一起看。</small>
        </form>
      </section>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Entry />);
