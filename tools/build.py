#!/usr/bin/env python3
"""turns content/projects/*.md into pages. run it after you change or add a project:

    python3 tools/build.py            write everything
    python3 tools/build.py --check    write nothing, fail if something is out of date (the deploy runs this)

content/projects/luminet.md becomes shresthakrish.com.np/luminet/
it also writes: /projects/ (all of them), js/projects.js (the home page reads it),
the links inside index.html between the "projects:" comments, and sitemap.xml.
nothing to install, plain python 3. if something is wrong it says what, and writes nothing.
"""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "content/projects"
SITE = "https://shresthakrish.com.np"
MARK = "<!-- made by tools/build.py from content/projects. edit that, not this. -->"
RESERVED = {"assets", "audio", "css", "cv", "js", "tools", "content", "projects", "index", "404"}
COLORS = {"cyan": "c4", "paper": "card", "copper": "c1", "orange": "c7", "yellow": "c6", "green": "c5", "blue": "c3", "purple": "c2"}
KNOWN = {"title", "order", "when", "kind", "color", "summary", "tools", "image", "repo", "demo", "published"}
KIND = {"$ ": "cmd", "# ": "dim", "+ ": "ok", "! ": "bad", "* ": "hi", "  ": ""}
esc = html.escape


def die(msg):
    sys.exit(f"stopped, nothing was written.\n  {msg}")


def inline(s):
    s = esc(s, quote=False)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"!\[([^\]]*)\]\(((?:https://|/)[^)\s]+)\)", lambda m: f'<img src="{esc(m[2])}" alt="{esc(m[1])}" loading="lazy" decoding="async">', s)
    return re.sub(r"\[([^\]]+)\]\(((?:https://|/|mailto:)[^)\s]+)\)", lambda m: f'<a href="{esc(m[2])}">{m[1]}</a>', s)


def capture(lines):
    out = []
    for l in lines:
        if not l.strip():
            continue
        if l[:2] not in KIND:
            die(f'a capture line has to start with "$ ", "# ", "+ ", "! ", "* " or two spaces: {l!r}')
        out.append([KIND[l[:2]], l[2:] if l[:2] != "# " else (l if not l[2:].startswith(("PLAY", "Process")) else l[2:])])
    return out


def block(kind, lines):
    if kind == "capture":
        rows = "".join(f'<span class="{k or "out"}">{esc(t)}</span>' for k, t in capture(lines))
        return f'<figure class="term" tabindex="0" aria-label="terminal, example output"><figcaption>example output</figcaption><pre>{rows}</pre></figure>'
    if kind == "flow":
        steps = []
        for l in filter(str.strip, lines):
            names, _, note = l.partition("|")
            boxes = "".join(f"<b>{esc(n.strip())}</b>" for n in names.split(" + "))
            steps.append(f'<li><span class="bx">{boxes}</span>' + (f"<small>{esc(note.strip())}</small>" if note.strip() else "") + "</li>")
        return f'<ol class="flow">{"".join(steps)}</ol>'
    return f'<figure class="term" tabindex="0" aria-label="code"><pre>{esc(chr(10).join(lines))}</pre></figure>'


def body(text, name):
    out, para, items, fence, buf, log, opened = [], [], [], None, [], None, False

    def flush():
        if para:
            out.append(f"<p>{inline(' '.join(para))}</p>"); para.clear()
        if items:
            out.append("<ul>" + "".join(f"<li>{inline(i)}</li>" for i in items) + "</ul>"); items.clear()
    for line in re.sub(r"<!--.*?-->", "", text, flags=re.S).splitlines():
        if fence is not None:
            if line.startswith("```"):
                out.append(block(fence, buf))
                if fence == "capture" and log is None:
                    log = capture(buf)
                fence = None
            else:
                buf.append(line)
        elif line.startswith("```"):
            flush(); fence, buf = line[3:].strip(), []
        elif line.startswith("## "):
            flush(); out.append(("</section>" if opened else "") + f"<section><h2>{inline(line[3:])}</h2>"); opened = True
        elif line.startswith("- "):
            if para:
                flush()
            items.append(line[2:])
        elif not line.strip():
            flush()
        elif items:
            items[-1] += " " + line.strip()
        else:
            para.append(line.strip())
    if fence is not None:
        die(f"{name}: a ``` block is not closed")
    flush()
    return "\n".join(out) + ("</section>" if opened else ""), log or []


def load():
    found, notes = [], []
    for f in sorted(SRC.glob("*.md")):
        n, slug = f.name, f.stem
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug) or slug in RESERVED:
            die(f"{n}: this name can't be a web address. use small letters, numbers and dashes, and not: {', '.join(sorted(RESERVED))}")
        head, _, text = f.read_text("utf-8").replace("\r\n", "\n").partition("\n\n")
        m = {}
        for l in head.splitlines():
            k, sep, v = l.partition(":")
            if not sep or k.strip() not in KNOWN:
                die(f"{n}: i don't know this line at the top: {l!r}")
            m[k.strip()] = v.strip()
        for k in ("title", "order", "when", "summary", "tools"):
            if not m.get(k):
                die(f'{n}: "{k}:" is missing or empty')
        if not m["order"].isdigit():
            die(f'{n}: "order:" has to be a number')
        if m.get("color", "cyan") not in COLORS:
            die(f"{n}: color has to be one of {', '.join(COLORS)}")
        for k in ("repo", "demo"):
            if m.get(k) and not m[k].startswith("https://"):
                die(f'{n}: "{k}:" has to start with https://')
        for img in [m.get("image", "")] + re.findall(r"\]\((/[^)\s]+\.(?:png|jpe?g|webp|svg|gif))\)", re.sub(r"<!--.*?-->", "", text, flags=re.S)):
            if img and not (ROOT / img.lstrip("/")).is_file():
                die(f"{n}: the picture {img} is not in the folder")
        if m.get("published", "yes") != "yes":
            notes.append(f"{n}: not published, skipped"); continue
        m["html"], m["log"] = body(text, n)
        m["id"], m["color"] = slug, COLORS[m.get("color", "cyan")]
        m["tools"] = [t.strip() for t in m["tools"].split(",") if t.strip()]
        found.append(m)
    found.sort(key=lambda p: (int(p["order"]), p["id"]))
    return found, notes


VER = re.search(r"style\.css\?v=(\w+)", (ROOT / "index.html").read_text("utf-8"))[1]


def head(title, desc, url, image, kind):
    return f"""<!DOCTYPE html>
<html lang="en">
{MARK}
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | Krish Shrestha</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{SITE}{url}">
<meta property="og:type" content="{kind}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{SITE}{url}">
<meta property="og:image" content="{SITE}{image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/fonts.css?v={VER}">
<link rel="stylesheet" href="/css/project.css?v={VER}">
</head>"""


BAR = """<header class="bar"><a class="brand" href="/">krish<span>.sh</span></a><a href="/#l4">← back to the stack</a><a class="cv" href="/cv/Krish-Shrestha-CV.pdf" download>cv ↓</a></header>"""


def shelf(ps, here=None):
    """every project as a volume on a shelf. the same html is used on the home page"""
    li = "".join(
        f'<li><a class="vol" style="--c:var(--{p["color"]});--i:{i}" href="/{p["id"]}/"' + (' aria-current="page"' if p["id"] == here else "") +
        f'><b>{i + 1}</b><span>{esc(p["title"])}</span><small>{esc(p["when"][-4:])}</small></a></li>' for i, p in enumerate(ps))
    return f'<ol class="shelf">{li}<li class="soon" aria-hidden="true"><i class="vol"><b>{len(ps) + 1}</b><span>next one</span></i></li></ol>'


def page(ps, i):
    p, n = ps[i], len(ps)
    links = "".join(f'<a class="go" href="{esc(p[k])}" target="_blank" rel="noopener">{t}</a>' for k, t in (("demo", "see it running"), ("repo", "read the code")) if p.get(k))
    nav = "".join(f'<a class="{c}" rel="{r}" href="/{ps[j]["id"]}/"><small>{t}</small>{esc(ps[j]["title"])}</a>' for c, r, t, j in (("p", "prev", "← before this", i - 1), ("n", "next", "next →", i + 1)) if 0 <= j < n)
    ld = json.dumps({"@context": "https://schema.org", "@type": "TechArticle", "headline": p["title"], "description": p["summary"], "url": f"{SITE}/{p['id']}/",
                     "author": {"@type": "Person", "name": "Krish Shrestha", "url": SITE + "/"}}, ensure_ascii=False).replace("<", "\\u003c")
    return head(p["title"], p["summary"], f"/{p['id']}/", p.get("image") or "/assets/og.png", "article") + f"""
<body style="--c:var(--{p['color']})">
<script type="application/ld+json">{ld}</script>
{BAR}
<main>
<header class="cover">
<p class="no" aria-hidden="true">{i + 1}</p>
<p class="kind">{esc(p.get('kind') or 'project')} · {esc(p['when'])}</p>
<h1{' class="long"' if len(p['title']) > 14 else ''}>{esc(p['title'])}</h1>
<p class="sum">{esc(p['summary'])}</p>
<p class="tools">{"".join(f"<span>{esc(t)}</span>" for t in p['tools'])}</p>{f'<p class="links">{links}</p>' if links else ''}
</header>
<article>
{p['html']}
</article>
</main>
<footer>
<nav class="turn" aria-label="other projects">{nav}</nav>
<h2 class="all"><a href="/projects/">all projects</a></h2>
{shelf(ps, p['id'])}
<p class="bye"><a href="/#tx-msg">write to krish</a><a href="/#l4">back to the stack</a><a href="/cv/Krish-Shrestha-CV.pdf" download>cv (pdf)</a></p>
</footer>
</body>
</html>
"""


def index(ps):
    rows = "".join(f'<li style="--c:var(--{p["color"]})"><a href="/{p["id"]}/"><b>{i + 1}</b><span><strong>{esc(p["title"])}</strong><em>{esc(p["summary"])}</em><small>{esc(p["when"])} · {esc(" / ".join(p["tools"][:4]))}</small></span></a></li>' for i, p in enumerate(ps))
    return head("Projects", "Network automation, memory forensics and security labs by Krish Shrestha.", "/projects/", "/assets/og.png", "website") + f"""
<body style="--c:var(--c4)">
{BAR}
<main class="list">
<h1>projects</h1>
<ol class="rows">{rows}</ol>
</main>
<footer><p class="bye"><a href="/#tx-msg">write to krish</a><a href="/#l4">back to the stack</a><a href="/cv/Krish-Shrestha-CV.pdf" download>cv (pdf)</a></p></footer>
</body>
</html>
"""


def between(text, name, new):
    a, b = f"<!-- {name}: tools/build.py writes this -->", f"<!-- /{name} -->"
    if text.count(a) != 1 or text.count(b) != 1:
        die(f'index.html: the "{name}" comments are gone, put them back')
    i, j = text.index(a) + len(a), text.index(b)
    return text[:i] + new + text[j:]


def main():
    ps, notes = load()
    if not ps:
        die("there are no published projects")
    files = {f"{p['id']}/index.html": page(ps, i) for i, p in enumerate(ps)}
    files["projects/index.html"] = index(ps)
    data = [{"id": p["id"], "title": p["title"], "when": p["when"], "kind": p.get("kind", ""), "summary": p["summary"], "tags": p["tools"], "color": p["color"], "len": len(p["html"].encode()), "log": p["log"]} for p in ps]
    files["js/projects.js"] = "/* made by tools/build.py from content/projects. edit that, not this. */\nwindow.PROJECTS = [\n" + ",\n".join(json.dumps(d, ensure_ascii=False) for d in data) + "\n];\n"
    files["sitemap.xml"] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"  <url><loc>{SITE}/{u}</loc></url>\n" for u in ["", "projects/", *(p["id"] + "/" for p in ps)]) + "</urlset>\n"
    files["index.html"] = between((ROOT / "index.html").read_text("utf-8"), "projects", "\n" + shelf(ps) + "\n")
    for name in files:   # never write over a page this tool did not make
        f = ROOT / name
        if name.endswith("/index.html") and f.exists() and MARK not in f.read_text("utf-8"):
            die(f"{name} already exists and was not made by this tool. rename one of the two")
    old = [d for d in ROOT.iterdir() if d.is_dir() and not d.name.startswith(".") and f"{d.name}/index.html" not in files and (d / "index.html").is_file() and MARK in (d / "index.html").read_text("utf-8")]
    changed = [n for n, t in files.items() if not (ROOT / n).is_file() or (ROOT / n).read_text("utf-8") != t]
    if "--check" in sys.argv:
        if changed or old:
            sys.exit("out of date: " + ", ".join(changed + [d.name + "/" for d in old]) + "\nrun: python3 tools/build.py")
        print("everything is up to date"); return
    for n in changed:
        (ROOT / n).parent.mkdir(exist_ok=True); (ROOT / n).write_text(files[n], "utf-8")
    for d in old:   # a project was renamed or unpublished: only the page we made goes away
        (d / "index.html").unlink()
        if not any(d.iterdir()):
            d.rmdir()
    for l in notes + [f"wrote {n}" for n in changed] + [f"removed {d.name}/" for d in old]:
        print(l)
    print(f"{len(ps)} projects: " + "  ".join(f"/{p['id']}/" for p in ps))


main()
