"""Re-download the public filings that are listed in data/bronze/MANIFEST.json but not committed.

Usage:  SEC_USER_AGENT="Your Name your@email" python scripts/fetch_public.py

- Only URLs already recorded in the manifest are fetched; nothing else is contacted.
- Each file is checked against the SHA-256 recorded on the original access date. A mismatch is
  reported and the file is kept under a .mismatch suffix, so the original evidence is never overwritten
  silently (the source may have been re-published).
- The SEC asks automated clients to declare a contact in the User-Agent; supply your own.
- The analytical engine does not need these files: the extracted facts live in simplify/evidence.py.
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def main() -> int:
    ua = os.environ.get("SEC_USER_AGENT")
    if not ua:
        print("Set SEC_USER_AGENT (name and contact e-mail), as the SEC requires for automated access.")
        return 2
    man = json.load(open(os.path.join(ROOT, "data/bronze/MANIFEST.json")))
    bad = 0
    for e in man:
        if e.get("committed", True):
            continue
        dest = os.path.join(ROOT, e["path"])
        if os.path.exists(dest) and hashlib.sha256(open(dest, "rb").read()).hexdigest() == e["sha256"]:
            print("ok (present)", e["path"]); continue
        req = urllib.request.Request(e["source_url"], headers={"User-Agent": ua})
        body = urllib.request.urlopen(req, timeout=60).read()
        h = hashlib.sha256(body).hexdigest()
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        if h == e["sha256"]:
            open(dest, "wb").write(body); print("ok (fetched)", e["path"])
        else:
            open(dest + ".mismatch", "wb").write(body); bad += 1
            print(f"HASH MISMATCH {e['path']}: expected {e['sha256'][:12]}, got {h[:12]} (kept as .mismatch)")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
