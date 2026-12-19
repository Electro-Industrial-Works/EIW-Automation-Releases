"""Generate the public EIW catalogs, Atom feed and text sitemap."""

import argparse
import re
import subprocess
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from html import escape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin


ROOT = Path(__file__).resolve().parents[1]
BASE = "https://electro-industrial-works.github.io/EIW-Automation-Releases/"
FEED = BASE + "updates.xml"
CATALOGS = {"vi": "catalog/", "en": "en/catalog/"}
SITEMAP = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
ATOM = "http://www.w3.org/2005/Atom"
LOCAL_TIME = timezone(timedelta(hours=7))
CATEGORIES = {
    "utilities": ("Tiện ích hằng ngày", "Daily utilities"),
    "knowledge": ("Knowledge Hub", "Knowledge Hub"),
    "electronics-lab": ("Electronics Lab", "Electronics Lab"),
    "docs": ("Tài liệu PDF", "PDF guides"),
    "engineering-tools": ("Công cụ kỹ thuật", "Engineering Tools"),
    "weekly-challenge": ("Thử thách hằng tuần", "Weekly Challenge"),
    "products": ("Phần mềm", "Software"),
    "pdf-tools": ("Tiện ích PDF", "PDF tools"),
    "help": ("Hướng dẫn sử dụng", "Help Center"),
}


class Page(HTMLParser):
    def __init__(self, path, include_links=False):
        super().__init__()
        self.lang = "vi"
        self.title = []
        self.description = ""
        self.links = []
        self.in_title = False
        html = (ROOT / path).read_text(encoding="utf-8-sig")
        self.feed(html if include_links else re.split(r"</head\s*>", html, maxsplit=1, flags=re.I)[0])

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.lang = attrs.get("lang", "vi").split("-")[0]
        elif tag == "title":
            self.in_title = True
        elif tag == "meta" and attrs.get("name", "").lower() == "description":
            self.description = attrs.get("content", "")
        elif tag == "a":
            self.links.append(attrs)

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)


@dataclass(frozen=True)
class Entry:
    url: str
    source: str
    language: str
    category: str
    title: str
    description: str = ""


def collect(urls):
    skip = {BASE, BASE + "en/", *(BASE + directory for directory in CATALOGS.values())}
    entries = []
    for url in urls:
        # Canonical URLs can use the verified host. Keep discovery links on the local deployment.
        if url.startswith("https://eiwtools.com/"):
            url = BASE + url.removeprefix("https://eiwtools.com/")
        if url in skip:
            continue
        path = url.removeprefix(BASE)
        if path == url or "?" in path or "#" in path or ".." in Path(path).parts:
            raise ValueError(f"Unexpected public sitemap URL: {url}")
        source = path + "index.html" if path.endswith("/") else path
        page = Page(source)
        category = path.removeprefix("en/").split("/")[0]
        title = " ".join("".join(page.title).split())
        if not title or page.lang not in CATALOGS:
            raise ValueError(f"Missing title or unsupported language: {source}")
        entries.append(Entry(url, source, page.lang, category if category in CATEGORIES else "help", title, page.description))

    for language, lab in (("vi", "electronics-lab/"), ("en", "en/electronics-lab/")):
        guides = {}
        for attrs in Page(lab + "index.html", include_links=True).links:
            target = urljoin(BASE + lab, attrs.get("href", ""))
            title = attrs.get("aria-label", "")
            if attrs.get("hreflang") != language or not title:
                continue
            if target.startswith(BASE + "electronics-lab/docs/") and target.endswith(".pdf"):
                title = re.sub(r"^(?:Tải|Download) PDF\s*·\s*|\s*·\s*(?:VI|EN)$", "", title)
                guides[target] = Entry(target, target.removeprefix(BASE), language, "docs", f"{title} (PDF)")
        entries.extend(guides.values())
    return entries


def revision_dates():
    history = subprocess.check_output(
        ["git", "log", "--no-renames", "--name-only", "--format=@%cI"],
        cwd=ROOT, encoding="utf-8",
    )
    dates = {}
    for line in history.splitlines():
        if line.startswith("@"):
            date = datetime.fromisoformat(line[1:]).astimezone(LOCAL_TIME)
        elif line:
            dates[line] = max(date, dates.get(line, date))
    return dates


def catalog(entries, dates, language):
    english = language == "en"
    root = "../../" if english else "../"
    title = "Search EIW" if english else "Tìm nội dung EIW"
    description = ("Find lessons, simulations, guides and tools by topic or lesson code."
                   if english else "Tra cứu bài học, mô phỏng, tài liệu và công cụ theo chủ đề hoặc mã bài.")
    lang_label = "Language" if english else "Ngôn ngữ"
    group_label = "Category" if english else "Chuyên mục"
    all_label = "All" if english else "Tất cả"
    home = "EIW Tools home" if english else "Trang chủ EIW Tools"
    count = "{count} results" if english else "{count} kết quả"
    empty = "No results. Try another keyword or change the filters." if english else "Không tìm thấy kết quả. Hãy thử từ khóa khác hoặc đổi bộ lọc."
    recent_label = "Recently updated" if english else "Mới cập nhật"
    browse = "Browse all" if english else "Toàn bộ danh mục"
    example = "OP-AMP 12, PLCWork T11 or POWER-16" if english else "Nguồn dòng, RelayWork RW06 hoặc POWER-16"
    groups = {key: names[int(english)] for key, names in CATEGORIES.items()}
    options = "".join(f'<option value="{key}">{escape(name)}</option>' for key, name in groups.items())
    urls = {key: BASE + directory for key, directory in CATALOGS.items()}

    def row(entry, searchable=False, terms=None):
        href = root + entry.url.removeprefix(BASE)
        date = dates[entry.source].date().isoformat()
        attrs = (f' data-language="{entry.language}" data-category="{entry.category}"'
                 f' data-terms="{escape(terms or " ".join(CATEGORIES[entry.category]))}"') if searchable else ""
        summary = f'<p lang="{entry.language}">{escape(entry.description)}</p>' if searchable and entry.description else ""
        return (f'<li{attrs}><a href="{escape(href)}" hreflang="{entry.language}" lang="{entry.language}">{escape(entry.title)}</a>'
                f'<p class="catalog-meta">{escape(groups[entry.category])} · {entry.language.upper()} · <time datetime="{date}">{date}</time></p>{summary}</li>')

    recent = "\n".join(row(entry) for entry in entries[:8])
    ordered = list(entries)
    # Engineering Tools PDFs have custom search terms and are not standalone sitemap entries.
    guides = [
        ('vi', 'engineering-tools/docs/EIW-INDUSTRIAL-VI.pdf', 'Điện công nghiệp · Engineering Tools (PDF)', 'Engineering Tools ET01 ET02 ET03 ET04 ET05 ET21 ET22 ET23 ET24 ET25 ET26 ET27 ET28 Tài liệu PDF PDF guides'),
        ('vi', 'engineering-tools/docs/EIW-ELECTRONICS-VI.pdf', 'Điện tử · Engineering Tools (PDF)', 'Engineering Tools ET06 ET07 ET08 ET09 ET10 ET11 ET12 ET30 ET31 ET33 ET34 ET35 Tài liệu PDF PDF guides'),
        ('vi', 'engineering-tools/docs/EIW-PLC-VI.pdf', 'PLC và Tự động hóa · Engineering Tools (PDF)', 'Engineering Tools PLC Modbus PID encoder ET13 ET14 ET15 ET16 ET36 ET37 ET38 ET39 ET40 Tài liệu PDF PDF guides'),
        ('vi', 'engineering-tools/docs/EIW-MECHANICS-VI.pdf', 'Cơ khí và Quy đổi · Engineering Tools (PDF)', 'Engineering Tools Mechanics conversions Cơ khí Quy đổi ET17 ET18 ET19 ET20 ET42 Tài liệu PDF PDF guides'),
        ('en', 'engineering-tools/docs/EIW-INDUSTRIAL-EN.pdf', 'Industrial electrical · Engineering Tools (PDF)', 'Engineering Tools ET01 ET02 ET03 ET04 ET05 ET21 ET22 ET23 ET24 ET25 ET26 ET27 ET28 Tài liệu PDF PDF guides'),
        ('en', 'engineering-tools/docs/EIW-ELECTRONICS-EN.pdf', 'Electronics · Engineering Tools (PDF)', 'Engineering Tools ET06 ET07 ET08 ET09 ET10 ET11 ET12 ET30 ET31 ET33 ET34 ET35 Tài liệu PDF PDF guides'),
        ('en', 'engineering-tools/docs/EIW-PLC-EN.pdf', 'PLC and Automation · Engineering Tools (PDF)', 'Engineering Tools PLC Modbus PID encoder ET13 ET14 ET15 ET16 ET36 ET37 ET38 ET39 ET40 Tài liệu PDF PDF guides'),
        ('en', 'engineering-tools/docs/EIW-MECHANICS-EN.pdf', 'Mechanics and Conversions · Engineering Tools (PDF)', 'Engineering Tools Mechanics conversions Cơ khí Quy đổi ET17 ET18 ET19 ET20 ET42 Tài liệu PDF PDF guides'),
    ]
    keywords = {path: terms for _, path, _, terms in guides}
    ordered.extend(Entry(BASE + path, path, code, "docs", name) for code, path, name, _ in guides)
    ordered.sort(key=lambda entry: (entry.language == language, dates[entry.source]), reverse=True)
    results = "\n".join(row(entry, True, keywords.get(entry.source)) for entry in ordered)
    vi_current = ' aria-current="page"' if not english else ""
    en_current = ' aria-current="page"' if english else ""
    return f"""<!doctype html>
<html lang="{language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · EIW Tools</title>
<meta name="description" content="{escape(description)}">
<link rel="canonical" href="{urls[language]}">
<link rel="alternate" hreflang="vi" href="{urls['vi']}">
<link rel="alternate" hreflang="en" href="{urls['en']}">
<link rel="alternate" hreflang="x-default" href="{urls['vi']}">
<link rel="alternate" type="application/atom+xml" title="EIW Tools" href="{root}updates.xml">
<link rel="icon" href="{root}favicon.ico">
<link rel="stylesheet" href="{root}assets/eiw-tools/portal.css">
<link rel="stylesheet" href="{root}assets/eiw-tools/discovery.css">
<script src="{root}assets/eiw-tools/discovery.js" defer></script>
</head>
<body>
<a class="skip" href="#main">{'Skip to content' if english else 'Đến nội dung'}</a>
<header class="catalog-head"><div class="wrap">
  <a href="../">{home}</a>
  <nav aria-label="{lang_label}"><a href="{root}catalog/" lang="vi" hreflang="vi"{vi_current}>VI</a> <a href="{root}en/catalog/" lang="en" hreflang="en"{en_current}>EN</a></nav>
</div></header>
<main class="wrap catalog-main" id="main">
<h1>{title}</h1>
<p>{description}</p>
<section class="catalog-panel" aria-labelledby="all-title">
<h2 id="all-title">{browse}</h2>
<form class="catalog-filter" id="catalog-filter" role="search" hidden>
  <label>{'Keyword' if english else 'Từ khóa'} <input type="search" name="q" maxlength="120" placeholder="{example}"></label>
  <label>{lang_label} <select name="language"><option value="">{all_label}</option><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>
  <label>{group_label} <select name="category"><option value="">{all_label}</option>{options}</select></label>
  <button type="submit">{'Search' if english else 'Tìm'}</button>
</form>
<p id="catalog-status" class="catalog-status" role="status" data-count="{count}" data-empty="{empty}"></p>
<details id="recent" open>
<summary><strong>{recent_label}</strong></summary>
<p class="catalog-feed"><a href="{root}updates.xml">{'Subscribe to updates (Atom)' if english else 'Theo dõi cập nhật qua Atom'}</a></p>
<ul class="catalog-list">
{recent}
</ul>
</details>
<ul id="catalog" class="catalog-list">
{results}
</ul>
</section>
</main>
</body>
</html>
"""


def atom(entries, dates):
    ET.register_namespace("", ATOM)
    feed = ET.Element(f"{{{ATOM}}}feed")

    def field(parent, name, value=None, **attrs):
        element = ET.SubElement(parent, f"{{{ATOM}}}{name}", attrs)
        element.text = value
        return element

    field(feed, "id", FEED)
    field(feed, "title", "EIW Tools — Nội dung mới / Updates")
    field(feed, "updated", dates[entries[0].source].isoformat())
    field(feed, "link", href=FEED, rel="self", type="application/atom+xml")
    field(feed, "link", href=BASE + CATALOGS["vi"], rel="alternate", type="text/html")
    field(field(feed, "author"), "name", "EIW Tools")
    for entry in entries[:30]:
        item = field(feed, "entry")
        item.set("{http://www.w3.org/XML/1998/namespace}lang", entry.language)
        field(item, "id", entry.url)
        field(item, "title", entry.title)
        field(item, "updated", dates[entry.source].isoformat())
        field(item, "link", href=entry.url, rel="alternate")
        if entry.description:
            field(item, "summary", entry.description)
    ET.indent(feed)
    return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(feed, encoding="unicode") + "\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail if published files need regeneration.")
    args = parser.parse_args()
    urls = [node.text.strip() for node in ET.parse(ROOT / "sitemap.xml").iter(SITEMAP + "loc")]
    if len(urls) != len(set(urls)) or not all(BASE + path in urls for path in CATALOGS.values()):
        raise SystemExit("Check for duplicate sitemap URLs and include both catalog pages.")
    entries = collect(urls)
    dates = revision_dates()
    missing = sorted({entry.source for entry in entries if entry.source not in dates or not (ROOT / entry.source).is_file()})
    if missing:
        raise SystemExit("Commit published content before building the catalog: " + ", ".join(missing))
    entries.sort(key=lambda entry: (dates[entry.source], entry.url), reverse=True)
    output = {path + "index.html": catalog(entries, dates, lang) for lang, path in CATALOGS.items()}
    output.update({"updates.xml": atom(entries, dates), "sitemap.txt": "\n".join(urls) + "\n"})
    stale = []
    for path, content in output.items():
        destination = ROOT / path
        if args.check:
            if not destination.exists() or destination.read_text(encoding="utf-8") != content:
                stale.append(path)
        else:
            destination.write_text(content, encoding="utf-8", newline="\n")
    if stale:
        raise SystemExit("Regenerate: " + ", ".join(stale))
    print(f"{len(entries)} catalog entries, {len(urls)} sitemap URLs, {min(30, len(entries))} Atom entries")


if __name__ == "__main__":
    main()
