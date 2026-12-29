"""Measure a published sitemap or local mirror, including indexed child maps."""
import argparse
from collections import Counter
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
parser.add_argument("source", help="local sitemap XML or HTTPS URL")
parser.add_argument("--origin", default="https://www.hawkeri.com")
args = parser.parse_args()
limit = 50 * 1024 ** 2
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
counts = Counter()
seen = set()
sizes = []


def read(source):
    if isinstance(source, Path):
        stream = source.open("rb")
    else:
        stream = urlopen(source, timeout=40)
    with stream:
        xml = stream.read(limit + 1)
    if len(xml) > limit:
        raise SystemExit("FAIL uncompressed sitemap exceeds 50 MiB")
    return ET.fromstring(xml), len(xml)


def location(node):
    url = node.findtext(ns + "loc", "")
    parts = urlsplit(url)
    if f"{parts.scheme}://{parts.netloc}" != args.origin or parts.fragment:
        raise SystemExit("FAIL unexpected URL origin or fragment")
    return url


def measure(root, size):
    if root.tag != ns + "urlset":
        raise SystemExit("FAIL expected a sitemap urlset")
    nodes = root.findall(ns + "url")
    if not nodes or len(nodes) > 50000:
        raise SystemExit("FAIL empty or oversized sitemap")
    for node in nodes:
        url = location(node)
        if url in seen:
            raise SystemExit("FAIL duplicate URL")
        seen.add(url)
        parts = urlsplit(url).path.strip("/").split("/")
        kind = parts[0] if len(parts) == 2 and parts[0] in ("product", "brand", "category", "store") else "static"
        counts[kind] += 1
    sizes.append(size)


remote = args.source.startswith("https://")
source = args.source if remote else Path(args.source)
root, size = read(source)
if root.tag == ns + "sitemapindex":
    children = [location(node) for node in root.findall(ns + "sitemap")]
    if not children or len(children) > 50000 or len(set(children)) != len(children):
        raise SystemExit("FAIL empty, oversized or duplicate sitemap index")
    for child in children:
        if remote:
            measure(*read(child))
        else:
            mirror = source.parent.resolve()
            path = (mirror / urlsplit(child).path.lstrip("/")).resolve()
            if not path.is_relative_to(mirror):
                raise SystemExit("FAIL invalid mirror path")
            measure(*read(path))
else:
    measure(root, size)
print(f"{len(seen)} unique URLs across {len(sizes)} urlsets, {sum(sizes)} bytes, largest {max(sizes)} bytes", dict(sorted(counts.items())))
