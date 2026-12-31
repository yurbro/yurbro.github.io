import { fold, materialize, record, type EventData } from "./events";
import { pack, unpack, seal, unseal } from "./vault";
import { type Action, type Person } from "./book";
export type Invitation = { slots: string[]; verify: Record<Person, JsonWebKey> };
type Access = { me: Person; key: CryptoKey; writer: CryptoKey; readers: Record<Person, CryptoKey> };
type Row = EventData & { sig: string };
const curve = { name: "ECDSA", namedCurve: "P-256" };
const signAlgo = { name: "ECDSA", hash: "SHA-256" };
const encoder = new TextEncoder();
const slotAAD = encoder.encode("wish-2027 / invitations / v1");
export async function importTicket(text: string) {
  const t = text.trim().replace(/\s/g, "").replace(/^W27-/, "");
  if (t.length !== 43) throw Error("请粘贴邮件里的整串钥匙。");
  const bytes = unpack(t);
  if (pack(bytes) !== t) throw Error("请检查钥匙是否完整。");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["decrypt"]);
}
export async function unlock(ticket: CryptoKey, invitation: Invitation): Promise<Access> {
  for (const s of invitation.slots) {
    const bytes = unpack(s);
    let decoded;
    try {
      decoded = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: slotAAD }, ticket, bytes.slice(12));
    } catch {
      continue;
    }
    const { me, key, writer } = JSON.parse(new TextDecoder().decode(decoded));
    async function reader(who: Person) {
      return crypto.subtle.importKey("jwk", invitation.verify[who], curve, false, ["verify"]);
    }
    return {
      me,
      key: await crypto.subtle.importKey("raw", unpack(key), "AES-GCM", false, ["encrypt", "decrypt"]),
      writer: await crypto.subtle.importKey("jwk", writer, curve, false, ["sign"]),
      readers: { bear: await reader("bear"), bunny: await reader("bunny") },
    };
  }
  throw Error("钥匙不匹配，请复制各自邮件里的整串钥匙。");
}
const bytes = (event: EventData) => encoder.encode(JSON.stringify(event));
export const STORAGE = "wish-2027:book:1";
export const BASE = "https://yurbro.github.io/wish-2027/";
export function extract(source: string) {
  const txt = source.trim();
  const found = txt.match(/#update=(W27\.[A-Za-z0-9_-]+)/);
  if (found) return found[1];
  if (txt.startsWith("W27.")) return txt;
  throw Error("请粘贴对方分享的加密链接，或选择更新文件。");
}
export class Room {
  private access: Access;
  private storage: Pick<Storage, "getItem" | "setItem">;
  private latest = "";
  private events: Row[] = [];
  get me() {
    return this.access.me;
  }
  constructor(access: Access, storage: Pick<Storage, "getItem" | "setItem"> = localStorage) {
    this.access = access;
    this.storage = storage;
  }
  private async decode(packet: string): Promise<Row[]> {
    const data = await unseal(packet, this.access.key);
    if (data.v !== 1 || !Array.isArray(data.rows)) throw Error("不是心愿小屋的更新。");
    for (let i = 0; i < data.rows.length; i += 60) {
      await Promise.all(
        data.rows.slice(i, i + 60).map(async (raw: Row) => {
          const { sig, ...event } = raw;
          if (!this.access.readers[event.by] || !(await crypto.subtle.verify(signAlgo, this.access.readers[event.by], unpack(sig), bytes(event))))
            throw new Error("这份更新没有通过验证，未改动本机记录。");
        })
      );
    }
    return data.rows;
  }
  private async current(): Promise<Row[]> {
    const s = this.storage.getItem(STORAGE) || "";
    if (s === this.latest) return this.events;
    const rows = s ? await this.decode(s) : [];
    if (this.storage.getItem(STORAGE) !== (s || null)) return this.current() as Promise<Row[]>;
    this.latest = s;
    this.events = rows;
    return rows;
  }
  async view() {
    return materialize(await this.current(), this.me);
  }
  packet() {
    return this.storage.getItem(STORAGE) || "";
  }
  async preview(packet: string) {
    const more = await this.decode(packet);
    const old = await this.current();
    const all = fold(old, more);
    const b = materialize(all, this.me);
    return { count: all.length - old.length, wishes: b.wishes.length, letters: b.letters.length };
  }
  private async update(fn: (old: Row[]) => Promise<Row[]>) {
    const run = async () => {
      for (let i = 0; i < 3; i++) {
        const old = await this.current(),
          snapshot = this.latest;
        const rows = await fn(old);
        const book = materialize(rows, this.me);
        if (rows.length === old.length) return book;
        const packet = await seal({ v: 1, rows }, this.access.key);
        if (snapshot !== this.packet()) continue;
        try {
          this.storage.setItem(STORAGE, packet);
        } catch {
          throw Error("本机存储空间不足或被禁用，尚未保存。请先备份原来的记录。");
        }
        this.latest = packet;
        this.events = rows;
        return book;
      }
      throw Error("另一个窗口正在更新，请重试。");
    };
    if (typeof navigator !== "undefined" && navigator.locks) return navigator.locks.request(STORAGE, run);
    return run();
  }
  async merge(packet: string) {
    const incoming = await this.decode(packet);
    return this.update(async (old) => fold(old, incoming) as Row[]);
  }
  async write(a: Action) {
    return this.update(async (old) => {
      const event = record(old, this.me, a);
      const sig = pack(new Uint8Array(await crypto.subtle.sign(signAlgo, this.access.writer, bytes(event))));
      return [...old, { ...event, sig }];
    });
  }
}
