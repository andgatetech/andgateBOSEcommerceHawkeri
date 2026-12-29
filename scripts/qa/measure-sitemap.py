"""Read one sitemap on disk or via HTTPS and report capacity (exit 1 at the action threshold)."""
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
if args.source.startswith("https://"):
    with urlopen(args.source, timeout=40) as response:
        xml = response.read(50 * 1024 ** 2 + 1)
else:
    xml = Path(args.source).read_bytes()
if len(xml) > 50 * 1024 ** 2:
    raise SystemExit("FAIL uncompressed sitemap exceeds 50 MiB")
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
root = ET.fromstring(xml)
if root.tag != ns + "urlset":
    raise SystemExit("Expected a sitemap urlset")
urls = [node.findtext(ns + "loc", "") for node in root.findall(ns + "url")]
counts = Counter()
for url in urls:
    parsed = urlsplit(url)
    if f"{parsed.scheme}://{parsed.netloc}" != args.origin or parsed.fragment:
        raise SystemExit("FAIL unexpected URL origin or fragment")
    parts = parsed.path.strip("/").split("/")
    kind = parts[0] if len(parts) == 2 and parts[0] in ("product", "brand", "category", "store") else "static"
    counts[kind] += 1
print(f"{len(urls)} URLs, {len(set(urls))} unique, {len(xml)} bytes", dict(sorted(counts.items())))
if not urls or len(urls) != len(set(urls)):
    raise SystemExit("FAIL empty sitemap or duplicate URLs")
if len(urls) >= 40000 or len(xml) >= 40 * 1024 ** 2:
    raise SystemExit("ACTION review combined sitemap capacity and shortest per-collection pagination headroom")
