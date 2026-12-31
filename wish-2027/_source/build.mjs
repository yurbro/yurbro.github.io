import { build, transform } from "esbuild";
import fs from "node:fs";
import { createHash } from "node:crypto";
const keyring = fs.readFileSync("envelopes.json", "utf8");
fs.mkdirSync("dist", { recursive: true });
const config = await build({
  entryPoints: ["index.tsx"],
  write: false,
  platform: "browser",
  target: ["es2021", "safari15.4"],
  format: "iife",
  bundle: true,
  jsx: "automatic",
  minify: true,
  legalComments: "inline",
  define: { INVITATION: keyring, "process.env.NODE_ENV": '"production"' },
});
let source = config.outputFiles[0].text;
let style = (
  await transform(fs.readFileSync("app/globals.css", "utf8") + "\n" + fs.readFileSync("app/gate.css", "utf8"), { loader: "css", minify: true })
).code;
function stamp(data) {
  return createHash("sha256").update(data).digest("hex").slice(0, 12);
}
const main = "diary-" + stamp(source) + ".min.js",
  css = "paper-" + stamp(style) + ".min.css";
for (const name of fs.readdirSync("dist")) if (/^(diary-|paper-)/.test(name)) fs.unlinkSync("dist/" + name);
fs.writeFileSync("dist/" + main, source);
fs.writeFileSync("dist/" + css, style);
const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="referrer" content="no-referrer" />
    <meta name="robots" content="noindex, nofollow, noarchive" />
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'" />
    <meta name="theme-color" content="#fffbf5" />
    <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
    <link rel="stylesheet" href="./${css}" />
    <link rel="preload" href="./picnic.webp" as="image" />
    <title>我们的 2027 · 心愿小屋</title>
    <script defer src="./${main}"></script>
  </head>
  <body>
    <div id="root"><noscript>请启用 JavaScript，再用你的专属钥匙打开小屋。</noscript></div>
  </body>
</html>
`;
fs.writeFileSync("dist/index.html", html);
console.log("release", main, css, source.length);
