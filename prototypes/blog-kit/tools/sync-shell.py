#!/usr/bin/env python3
"""Put the site's header and footer (examples/shell/, written by tools/extract-shell.mjs) into
the post pages, between their shell markers:

    python3 tools/sync-shell.py [page.html ...]     # default: every examples/*/index.html

Each page keeps three marked regions: <!-- shell:css --> (a <style> in the head),
<!-- shell:header --> and <!-- shell:footer -->. Everything else in the page is left alone.
{{shell}} in the copied files becomes the path from the page to examples/shell/, so the pages
stay plain files that open from disk or any static server.
"""
from __future__ import annotations

import os
import re
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent
SHELL = KIT / 'examples' / 'shell'


def region(page: str, name: str, body: str) -> str:
    pat = re.compile(rf'<!-- shell:{name} -->.*?<!-- /shell:{name} -->', re.S)
    if not pat.search(page):
        raise SystemExit(f'no <!-- shell:{name} --> region')
    return pat.sub(lambda _: f'<!-- shell:{name} -->\n{body}<!-- /shell:{name} -->', page, count=1)


def sync(path: Path) -> None:
    rel = os.path.relpath(SHELL, path.parent)
    fill = lambda s: s.replace('{{shell}}', rel)
    page = path.read_text()
    page = region(page, 'css', '<style>\n' + fill((SHELL / 'shell.css').read_text()) + '</style>\n')
    page = region(page, 'header', fill((SHELL / 'header.html').read_text()))
    page = region(page, 'footer', fill((SHELL / 'footer.html').read_text()))
    path.write_text(page)
    print('synced', path.relative_to(KIT))


if __name__ == '__main__':
    pages = [Path(p).resolve() for p in sys.argv[1:]] or sorted(p for p in (KIT / 'examples').glob('*/index.html') if p.parent.name != 'shell')
    for p in pages:
        sync(p)
