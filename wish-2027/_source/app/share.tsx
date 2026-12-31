import { useRef, useEffect, useState } from "react";
import { Share2, Copy, Download, FileUp, Link2, Check, Heart, KeyRound, LockKeyhole, Mail } from "lucide-react";
import { BASE, Room, extract } from "@/lib/room";
import { people, other, type Book } from "@/lib/book";
import { Sticker } from "./widgets";
export function saveFile(room: Room) {
  const packet = room.packet();
  if (!packet) throw Error("先写下一条心愿吧。");
  const f = toFile(packet);
  const src = URL.createObjectURL(f);
  const a = document.createElement("a");
  a.href = src;
  a.download = f.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(src), 10000);
}
function toFile(text: string) {
  return new File([text], "愿望簿2027-" + new Date().toISOString().slice(0, 10) + ".txt", { type: "text/plain" });
}
export function Share({ room, initial, apply }: { room: Room; initial: string; apply: (b: Book, n: number) => void }) {
  const [tab, setTab] = useState(initial ? "in" : "out");
  const [text, setText] = useState("");
  const [pending, setPending] = useState("");
  const [busy, loading] = useState(false);
  const [note, notify] = useState("");
  const [status, info] = useState("");
  const [show, expose] = useState(false);
  const [preview, data] = useState<{ count: number; wishes: number; letters: number } | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const otherName = people[other(room.me)];
  let packet = "";
  try {
    packet = room.packet();
  } catch {}
  const link = BASE + "#update=" + packet;
  const large = link.length > 5200;
  async function check(txt: string) {
    data(null);
    loading(true);
    notify("");
    info("");
    try {
      const s = extract(txt);
      const preview = await room.preview(s);
      setPending(s);
      data(preview);
    } catch (e) {
      notify(e instanceof Error ? e.message : "请检查更新是否完整。");
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    if (initial) {
      setTab("in");
      void check(initial);
    }
  }, [initial]);
  async function doMerge() {
    loading(true);
    try {
      const b = await room.merge(pending);
      apply(b, preview?.count ?? 0);
    } catch (e) {
      notify(e instanceof Error ? e.message : "暂时无法保存，请备份后再试。");
    } finally {
      loading(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      info("已复制加密链接，发给" + otherName + "后，对方打开并确认合并即可。");
    } catch {
      expose(true);
      info("请长按上方的链接，全选并复制。");
    }
  }
  async function send() {
    if (!packet) return;
    const f = toFile(packet);
    const opts = large ? { files: [f] } : { url: link };
    if (!navigator.share || (navigator.canShare && !navigator.canShare(opts))) {
      if (large) {
        saveFile(room);
        info("请把下载的加密文件发给对方。");
      } else await copy();
      return;
    }
    try {
      await navigator.share(opts);
      info("请提醒对方在自己的浏览器里打开并确认合并。");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      if (large) {
        saveFile(room);
        info("请把下载的文件发给对方。");
      } else await copy();
    }
  }
  return (
    <div className="stack send-panel">
      <div className="owners">
        <button
          className="owner"
          aria-pressed={tab === "out"}
          onClick={() => {
            setTab("out");
            notify("");
            info("");
          }}
        >
          <Share2 size={16} />
          分享更新
        </button>
        <button
          className="owner"
          aria-pressed={tab === "in"}
          onClick={() => {
            setTab("in");
            notify("");
            info("");
          }}
        >
          <FileUp size={17} />
          接收更新
        </button>
      </div>
      {tab === "out" ? (
        <>
          <div className="share-intro">
            <Sticker i={8} size={76} />
            <h3>{packet ? "把最近的小事告诉" + otherName : "还没有可以分享的记录"}</h3>
            <p>
              {packet
                ? large
                  ? "这次内容较多，发送加密文件更可靠。对方点「接收更新」就可以导入。"
                  : "把加密链接发给对方。对方用自己的钥匙打开，确认合并后就能看到你的更新。"
                : "先许个愿，或给对方写一封信吧。"}
            </p>
          </div>
          <button className="primary" disabled={!packet} onClick={send}>
            <Share2 />
            {large ? "分享加密文件" : typeof navigator.share === "function" ? "分享加密链接" : "复制加密链接"}
          </button>
          {!large && !!packet && !!navigator.share && (
            <button className="soft-link" onClick={copy}>
              <Copy size={17} />
              复制加密链接
            </button>
          )}
          {!large && !!packet && (
            <button className="selectText" type="button" onClick={() => expose(!show)}>
              {show ? "收起链接" : "手动复制链接"}
            </button>
          )}
          {show && <textarea aria-label="加密链接" rows={3} readOnly value={link} onFocus={(e) => e.target.select()} />}
          <button
            className="soft-link"
            disabled={!packet}
            onClick={() => {
              saveFile(room);
              info("已生成加密文件。请和自己的钥匙分开保管。");
            }}
          >
            <Download size={17} />
            下载加密备份
          </button>
        </>
      ) : (
        <>
          {preview ? (
            <div className="share-intro">
              <Sticker i={4} size={74} />
              <h3>{preview.count ? "发现 " + preview.count + " 条新记录" : "这份更新已经合并过啦"}</h3>
              <p>
                合并后共有 {preview.wishes} 个愿望、{preview.letters} 封信。相同记录只保留一份，两边的足迹都会留下。
              </p>
              {preview.count > 0 && <p>同时改过同一项时会按记录顺序合并。许愿人已删除的愿望也会从这台设备移除。</p>}
            </div>
          ) : (
            <>
              <label>
                粘贴对方发来的链接或更新内容
                <textarea rows={3} value={text} placeholder="加密链接或以 W27. 开头的内容" onChange={(e) => setText(e.target.value)} />
              </label>
              <button className="primary" disabled={busy || !text.trim()} onClick={() => check(text)}>
                <Link2 />
                查看更新
              </button>
              <button className="soft-link" disabled={busy} onClick={() => ref.current?.click()}>
                <FileUp size={17} />
                选择加密文件
              </button>
              <input
                type="file"
                accept=".txt,text/plain"
                hidden
                ref={ref}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (f.size > 5600000) {
                    notify("文件过大，请选择小屋导出的文件。");
                    return;
                  }
                  try {
                    await check(await f.text());
                  } catch {
                    notify("读取文件失败，请重新选择。");
                  }
                }}
              />
            </>
          )}
          {preview && (
            <button className="primary" disabled={busy} onClick={doMerge}>
              <Check />
              {preview.count ? "合进我的愿望簿" : "回到小屋"}
            </button>
          )}
          {preview && (
            <button
              className="soft-link"
              disabled={busy}
              onClick={() => {
                data(null);
                setText("");
                notify("");
              }}
            >
              选择另一份更新
            </button>
          )}
        </>
      )}
      {busy && <small>正在核对记录…</small>}
      {note && (
        <div className="notice" role="alert">
          {note}
        </div>
      )}
      {status && (
        <p className="copied" role="status">
          {status}
        </p>
      )}
      <div className="private-hint">
        <LockKeyhole size={16} />
        <small>只分享加密更新，不要分享钥匙。更新包含整本记录，清除浏览器数据或换设备前请先备份。</small>
      </div>
    </div>
  );
}
