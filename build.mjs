// Build docs.onedroid.ai from the markdown in content/.
//
// The repo is the source of truth and the site is a build artefact. Push markdown, Vercel
// runs this, the site updates. There is exactly one copy of every sentence.
//
// Design constraints, in order:
//   1. Markdown source is served as-is at <page>.md, and to AI-agent user-agents at the
//      canonical URL. An agent reading these docs gets the original, not a reconstruction.
//   2. One dependency (marked). Every package here is a thing somebody has to patch.
//   3. No client-side JavaScript. Docs that need JS to render are docs an agent cannot read.
//   4. Screenshots live in content/img/<page>/ and are copied byte for byte. PNG only, and
//      every image reference must resolve and carry alt text — or the build fails.
//
// Usage: node build.mjs          build into dist/
//        node build.mjs --check  exit 1 if the build output would differ (CI gate)

import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { marked } from "marked";

const ROOT = dirname(new URL(import.meta.url).pathname);
const CONTENT = join(ROOT, "content");
const DIST = join(ROOT, "dist");
const SITE = "https://docs.onedroid.ai";
const REPO = "https://github.com/OneDro1d/onedroid-docs";
const CHECK = process.argv.includes("--check");

// ---------------------------------------------------------------- frontmatter

/** Parse the `---` block. Deliberately not a YAML parser: keys are flat strings here,
 *  and pulling in js-yaml to read four fields is how a build turns into a dependency tree. */
function parse(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, "");
  }
  return { meta, body: raw.slice(m[0].length) };
}

// ---------------------------------------------------------------- discovery

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (entry.endsWith(".md")) out.push(full);
  }
  return out;
}

const pages = walk(CONTENT)
  .map((file) => {
    const raw = readFileSync(file, "utf8");
    const { meta, body } = parse(raw);
    const rel = relative(CONTENT, file).replace(/\\/g, "/");
    const slug = rel.replace(/\.md$/, "").replace(/(^|\/)index$/, "");
    if (!meta.title) throw new Error(`${rel}: frontmatter needs a title`);
    if (!meta.description) throw new Error(`${rel}: frontmatter needs a description`);
    return {
      rel,
      slug,
      url: slug ? `/${slug}` : "/",
      meta,
      body,
      raw,
      order: Number(meta.order ?? 999),
      section: meta.section ?? "",
    };
  })
  .sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

// ---------------------------------------------------------------- images

// PNG only. A docs repo that will serve any file type dropped into content/ is one careless
// upload away from publishing something it should not, and this repo is public.
const IMG_DIR = join(CONTENT, "img");

function walkImages(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkImages(full));
    else if (entry.endsWith(".png")) out.push(full);
    else throw new Error(`${relative(CONTENT, full)}: only .png files belong under content/img/`);
  }
  return out;
}

const images = existsSync(IMG_DIR) ? walkImages(IMG_DIR) : [];
const imagePaths = new Set(images.map((f) => "/" + relative(CONTENT, f).replace(/\\/g, "/")));

// Every image reference must resolve, and must say what it shows. A broken image is the
// same silent failure as a dead anchor — the build succeeds and the reader gets nothing —
// and alt text is the only part of a screenshot an agent or a screen reader can read.
for (const p of pages) {
  for (const m of p.body.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
    const [, alt, src] = m;
    if (!src.startsWith("/img/")) throw new Error(`${p.rel}: image ${src} must live under /img/`);
    if (!imagePaths.has(src)) throw new Error(`${p.rel}: image ${src} does not exist under content/`);
    if (!alt.trim()) throw new Error(`${p.rel}: image ${src} needs alt text`);
  }
}

// ---------------------------------------------------------------- rendering

marked.setOptions({ gfm: true });

// Heading anchors, by hand. `headerIds` was a marked option until v13 removed it; the call
// kept accepting it silently, so every `#anchor` link on the site pointed at nothing while
// the build reported success. Deep links are how Troubleshooting sends you to the one curl
// probe that matters, so this is load-bearing, not decoration.
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/<[^>]*>/g, "")     // strip inline markup (code spans, emphasis)
    .replace(/&[a-z]+;/g, "")    // strip entities the renderer already emitted
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

marked.use({
  renderer: {
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(text)}">${text}</h${depth}>\n`;
    },
  },
});

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function nav(current) {
  const groups = new Map();
  for (const p of pages) {
    const key = p.section || "Documentation";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  let out = "";
  for (const [section, items] of groups) {
    out += `<p class="nav-section">${esc(section)}</p><ul>`;
    for (const p of items) {
      const here = p.url === current ? ' aria-current="page"' : "";
      out += `<li><a href="${p.url}"${here}>${esc(p.meta.nav || p.meta.title)}</a></li>`;
    }
    out += "</ul>";
  }
  return out;
}

const CSS = `
:root{--bg:#0f1012;--fg:#e8e6e3;--muted:#a5a29d;--line:#2a2c30;--accent:#e8e6e3;--code:#16181b}
@media(prefers-color-scheme:light){:root{--bg:#fbfaf9;--fg:#1a1a1a;--muted:#5c5a57;--line:#e3e0dc;--accent:#111;--code:#f3f1ee}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;overflow-wrap:break-word}
a{color:inherit;text-decoration:underline;text-underline-offset:.2em;text-decoration-color:var(--muted)}
a:hover{text-decoration-color:var(--fg)}
.wrap{max-width:1120px;margin:0 auto;padding:0 24px;display:grid;grid-template-columns:240px minmax(0,1fr);gap:56px}
header{border-bottom:1px solid var(--line)}
header .wrap{display:flex;justify-content:space-between;align-items:center;padding-top:18px;padding-bottom:18px;gap:24px}
.brand{font-weight:600;letter-spacing:.02em;text-decoration:none}
.brand span{color:var(--muted);font-weight:400}
nav.side{padding:36px 0;font-size:14px;position:sticky;top:0;align-self:start;max-height:100vh;overflow-y:auto}
nav.side ul{list-style:none;margin:0 0 22px;padding:0}
nav.side li{margin:.35em 0}
nav.side a{text-decoration:none;color:var(--muted)}
nav.side a:hover{color:var(--fg)}
nav.side a[aria-current=page]{color:var(--fg);font-weight:600}
.nav-section{font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:var(--muted);margin:0 0 .5em;opacity:.75}
main{padding:36px 0 96px;min-width:0}
main h1{font-size:34px;line-height:1.2;margin:0 0 .3em;letter-spacing:-.02em}
main h2{font-size:23px;margin:2em 0 .5em;letter-spacing:-.01em}
main h3{font-size:17px;margin:1.8em 0 .4em}
main .lede{color:var(--muted);font-size:18px;margin:0 0 2em}
code{background:var(--code);padding:.15em .4em;border-radius:4px;font-size:.88em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
pre{background:var(--code);padding:16px 18px;border-radius:8px;overflow-x:auto;border:1px solid var(--line)}
pre code{background:none;padding:0;font-size:13.5px;line-height:1.6}
blockquote{margin:1.5em 0;padding:.1em 0 .1em 18px;border-left:3px solid var(--line);color:var(--muted)}
table{border-collapse:collapse;width:100%;margin:1.5em 0;font-size:14.5px;display:block;overflow-x:auto}
th,td{border:1px solid var(--line);padding:9px 12px;text-align:left;vertical-align:top}
th{background:var(--code);font-weight:600}
hr{border:0;border-top:1px solid var(--line);margin:2.5em 0}
main img{display:block;max-width:100%;height:auto;margin:1.5em 0;border:1px solid var(--line);border-radius:8px}
footer{border-top:1px solid var(--line);color:var(--muted);font-size:14px}
footer .wrap{display:block;padding-top:24px;padding-bottom:48px}
footer p{margin:0 0 .7em;max-width:70ch}
header nav.top{display:flex;gap:20px;font-size:14px}
header nav.top a{text-decoration:none;color:var(--muted)}
header nav.top a:hover{color:var(--fg)}
.src{margin-top:3em;padding-top:1.2em;border-top:1px solid var(--line);font-size:13.5px;color:var(--muted)}
@media(max-width:820px){.wrap{grid-template-columns:1fr;gap:0}nav.side{position:static;max-height:none;padding:24px 0 0;border-bottom:1px solid var(--line)}main{padding-top:24px}}
`.trim();

function page(p) {
  const canonical = `${SITE}${p.url}`;
  const html = marked.parse(p.body);
  const mdHref = (p.slug ? `/${p.slug}` : "/index") + ".md";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.meta.title)} — OneDroid Docs</title>
<meta name="description" content="${esc(p.meta.description)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="canonical" href="${canonical}">
<link rel="alternate" type="text/markdown" href="${mdHref}">
<meta property="og:title" content="${esc(p.meta.title)} — OneDroid Docs">
<meta property="og:description" content="${esc(p.meta.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="article">
<meta property="og:image" content="https://onedroid.ai/assets/og-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The OneDroid wordmark">
<meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style>
</head>
<body>
<header><div class="wrap"><a class="brand" href="/">ONEDROID <span>Docs</span></a><nav class="top"><a href="${REPO}">Source on GitHub</a><a href="https://synapse.onedroid.ai">Open Synapse</a></nav></div></header>
<div class="wrap">
<nav class="side">${nav(p.url)}</nav>
<main>
<h1>${esc(p.meta.title)}</h1>
<p class="lede">${esc(p.meta.description)}</p>
${html}
<p class="src"><strong>Source of truth:</strong> this page is generated from <a href="${REPO}/blob/main/content/${p.rel}"><code>content/${p.rel}</code></a> in a public repo. The repo is authoritative — if this page and the markdown disagree, the markdown is right and the site is stale. <a href="${REPO}/edit/main/content/${p.rel}">Edit this page</a> · <a href="${mdHref}">read it as markdown</a> · <a href="${REPO}/issues">report a problem</a>.</p>
</main>
</div>
<footer><div class="wrap"><p>These docs are open source. Every page lives as markdown in <a href="${REPO}">OneDro1d/onedroid-docs</a> and this site is built from it — one copy, publicly auditable, and readable by any agent.</p><p>OneDroid (onedroid.ai) is AI agent infrastructure by Providentia Worldwide. Unrelated to Android or the OneDroid Android projects.</p></div></footer>
</body>
</html>
`;
}

// ---------------------------------------------------------------- emit

const files = new Map();

for (const p of pages) {
  files.set(p.slug ? `${p.slug}/index.html` : "index.html", page(p));
  // The markdown twin is the SOURCE, byte for byte — not a re-render of a render.
  files.set(p.slug ? `${p.slug}.md` : "index.md", p.raw);
}

for (const f of images) files.set(relative(CONTENT, f).replace(/\\/g, "/"), readFileSync(f));

// The OneDroid favicon: the same bytes as https://onedroid.ai/favicon.svg (onedroid-landing/favicon.svg), kept at the repo root.
files.set("favicon.svg", readFileSync(join(ROOT, "favicon.svg")));

files.set(
  "llms.txt",
  `# OneDroid Docs\n\n` +
    `> Documentation for OneDroid Argus (end-to-end tests the builder cannot see), Dark\n` +
    `> Factory (the same governed agent on every machine), OneDroid Synapse (a governed MCP\n` +
    `> gateway), OneDroid Engram (versioned agent memory in your own Postgres) and OneDroid\n` +
    `> Indie (a free local recorder for Claude Code: signed sessions, agent claims checked\n` +
    `> against the record, token cost per commit, leaked-credential alerts).\n\n` +
    `Every page below is also available as markdown by appending .md to its path, and is\n` +
    `served as markdown to AI-agent user-agents at the canonical URL.\n\n` +
    `## Docs\n\n` +
    pages.map((p) => `- [${p.meta.title}](${SITE}${p.url}): ${p.meta.description}`).join("\n") +
    `\n`
);

files.set(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    pages.map((p) => `  <url><loc>${SITE}${p.url}</loc></url>`).join("\n") +
    `\n</urlset>\n`
);

files.set(
  "robots.txt",
  [
    "User-agent: *",
    "Allow: /",
    "",
    "# Explicitly welcome the agent crawlers. These docs exist to be read by machines.",
    ...["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "PerplexityBot", "Google-Extended", "CCBot"].flatMap(
      (ua) => [`User-agent: ${ua}`, "Allow: /", ""]
    ),
    `Sitemap: ${SITE}/sitemap.xml`,
    "",
  ].join("\n")
);

// RFC 9116: where to report a vulnerability, the same Contact and Policy as onedroid.ai and evidence.onedroid.ai
// (onedroid-landing #173, onedroid-app #51). Expires stays under a year ahead (RFC 9116 2.5.5): renew it before 2027-11-30.
files.set(
  ".well-known/security.txt",
  [
    "Contact: mailto:security@onedroid.ai",
    "Expires: 2027-11-30T00:00:00.000Z",
    "Preferred-Languages: en",
    `Canonical: ${SITE}/.well-known/security.txt`,
    "Policy: https://onedroid.ai/security",
    "",
  ].join("\n")
);

// Every link to one of our own pages must resolve, and a #fragment must name a heading there. The
// headings of indie-claims are whole sentences, so a reworded one moves its anchor and the reader
// lands at the top of a very long page with no error. Read from the rendered HTML, so it checks
// what is served.
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const fileOf = (p) => (p.slug ? `${p.slug}/index.html` : "index.html");
const idsOf = new Map(
  pages.map((p) => [
    p.url,
    new Set([...files.get(fileOf(p)).matchAll(/<[a-z0-9]+\b[^>]*?\sid="([^"]*)"/g)].map((m) => unescape(m[1]))),
  ])
);
const deadLinks = [];
for (const p of pages) {
  for (const m of files.get(fileOf(p)).matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
    const to = new URL(unescape(m[1]), SITE + p.url);
    if (to.origin !== SITE) continue;
    const path = to.pathname.replace(/(.)\/$/, "$1");
    if (!idsOf.has(path)) {
      if (!files.has(path.slice(1)) && !imagePaths.has(path)) deadLinks.push(`${p.rel}: ${m[1]} is not a page`);
    } else if (to.hash.length > 1 && !idsOf.get(path).has(decodeURIComponent(to.hash.slice(1)))) {
      deadLinks.push(`${p.rel}: ${m[1]} names no heading on ${path}`);
    }
  }
}
if (deadLinks.length) throw new Error(`dead links (${deadLinks.length}):\n  ${deadLinks.join("\n  ")}`);

if (CHECK) {
  let stale = [];
  for (const [rel, body] of files) {
    const path = join(DIST, rel);
    const same = existsSync(path) &&
      (Buffer.isBuffer(body) ? readFileSync(path).equals(body) : readFileSync(path, "utf8") === body);
    if (!same) stale.push(rel);
  }
  if (stale.length) {
    console.error(`STALE (${stale.length}): ${stale.slice(0, 8).join(", ")}`);
    process.exit(1);
  }
  console.log(`OK: dist matches content (${pages.length} pages).`);
  process.exit(0);
}

rmSync(DIST, { recursive: true, force: true });
for (const [rel, body] of files) {
  const path = join(DIST, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
}
console.log(`Built ${pages.length} pages, ${files.size} files -> dist/`);
