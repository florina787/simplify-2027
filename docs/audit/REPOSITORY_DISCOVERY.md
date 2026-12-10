# Repository discovery and confidentiality audit

Checked on 10 Dec 2026 through the GitHub REST API (`gh api`) and local `git`. Nothing in this report is inferred: each line states the command result it rests on.

## 1. Repositories involved

| Repository | Visibility (API) | Role | Pushed to in this phase? |
|---|---|---|---|
| `florina787/Data-sets` | **public** (`private: false`, `has_pages: true`) | Original working repository. Branch `claude/sharp-bell-e1s12y` holds earlier case work | **No.** Visibility could not be changed from this session (API answered 403, "Repository settings writes are not permitted through this proxy"), so no push was made |
| `florina787/simplify-2027` | **private** (`private: true`, `has_pages: false`) | Created at the candidate's request for the confidential work | Yes. Before every push, `gh api repos/florina787/simplify-2027 --jq .private` returned `true` |

## 2. What is already public in `Data-sets` (exposure before this phase)

- Branch `claude/sharp-bell-e1s12y` (remote head `85dc021`) contains the `simplify2027/` prototype as of six earlier commits: 139 paths of code, synthetic data, charts and documents, including derived case figures.
- The branch was pushed while the repository was already public, before the confidentiality directive.
- Master and the 27 other branches contain no case content. The 11 pull requests and 2 releases are unrelated to this case.
- The **assessment brief (.docx) was never committed** to any branch. The only `.docx` files are synthetic test fixtures.
- GitHub Pages is enabled on the repository (`has_pages: true`). The Pages settings API is blocked from this session, so the published source branch could not be checked.
- There is a local, unpushed commit `fa7ac9a` and 41 uncommitted paths. They are preserved, not pushed, and not rewritten.

## 3. Manual steps for the owner (cannot be done from this session)

1. **Make `Data-sets` private:** GitHub → `florina787/Data-sets` → Settings → General → Danger Zone → *Change repository visibility* → *Make private*.
   - Alternatively, if the repository must stay public, delete the branch `claude/sharp-bell-e1s12y` on GitHub (Branches → delete). Its content now lives in the private repository with full history (`git subtree split`, 7 commits), so nothing is lost.
2. **Check Pages:** Settings → Pages. If a site is published from that branch, unpublish it.
3. Optionally check the forks list (Insights → Forks). The API showed no case-related forks, but a fork made before step 1 would keep its copy.

Until step 1 or 2 is done, the earlier case work stays publicly readable. This session has not pushed anything more to that repository.

## 4. Private repository contents

- **Tracked files:** 131, plus this phase's additions.
- **Ignored (regenerated, not committed):** full-size CSVs (gzipped copies are committed), `data/gold`, `data/silver`, `data/app.db`, `data/ingest`, SEC `.htm` copies (URL + SHA-256 in `data/bronze/MANIFEST.json`), and `.env`.
- **Secret scan** (grep for key, token, password and private-key patterns over the diff before each push): no secrets. The only hits were false positives such as "Risk-first", which contains "sk-".
