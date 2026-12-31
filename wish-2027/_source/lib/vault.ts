import { gzipSync, gunzipSync } from "fflate";
const encoder = new TextEncoder(),
  decoder = new TextDecoder();
const aad = encoder.encode("wish-2027 / updates / v1");
export function pack(bytes: Uint8Array) {
  let s = "";
  for (let j = 0; j < bytes.length; j += 8192) s += String.fromCharCode(...bytes.subarray(j, j + 8192));
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
export function unpack(s: string) {
  if (!s || !/^[a-zA-Z0-9_-]+$/.test(s)) throw new Error("这份内容不完整，请重新复制。");
  return Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), (c) => c.charCodeAt(0));
}
export async function seal(data: unknown, key: CryptoKey) {
  const compressed = gzipSync(encoder.encode(JSON.stringify(data)), { level: 6 });
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: aad }, key, compressed.slice());
  const buf = new Uint8Array(12 + payload.byteLength);
  buf.set(iv);
  buf.set(new Uint8Array(payload), 12);
  return "W27." + pack(buf);
}
export async function unseal(s: string, key: CryptoKey) {
  if (!s.startsWith("W27.") || s.length > 5500000) throw new Error("请选择从心愿小屋导出的加密更新。");
  try {
    const bytes = unpack(s.slice(4));
    const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: aad }, key, bytes.slice(12));
    return JSON.parse(decoder.decode(gunzipSync(new Uint8Array(clear))));
  } catch {
    throw new Error("无法打开这份更新，请核对来源或重新发送完整文件。");
  }
}
