<p align="center">
  <img src="docs/assets/banner.svg" alt="mini-JobLog Banner" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-18181b?style=for-the-badge" alt="HTML5" /> <img src="https://img.shields.io/badge/CSS3-18181b?style=for-the-badge" alt="CSS3" /> <img src="https://img.shields.io/badge/JavaScript-18181b?style=for-the-badge" alt="JavaScript" /> <img src="https://img.shields.io/badge/localStorage-18181b?style=for-the-badge" alt="localStorage" /> <img src="https://img.shields.io/badge/CI_Tested-18181b?style=for-the-badge" alt="CI Tested" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge" alt="MIT License" />
</p>

---

## Overview

mini-JobLog is a clean, offline-first job search tracker helping candidates log applications, monitor interview stages, record recruiter notes, and filter opportunities without spreadsheets.

For deeper system design notes, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Architecture

```mermaid
flowchart LR
    User["User / Browser"] --> UI["Application UI & Views"]
    UI --> State["Client State / Offline Fallback Store"]
    UI --> API["API Routes / Domain Services"]
    API --> Data["Persistent DB or Local Storage"]
    CI["GitHub Actions CI"] --> Tests["Lint · Typecheck · Automated Tests · Build"]
```

---

## Key Features

- Full CRUD application pipeline (Applied, Interviewing, Offer, Rejected) persisted in `localStorage`.
- Search, status filtering, and CSV/JSON backup export for portable job search records.
- Zero-dependency architecture with automated tests and CI pipeline.

---

## Getting Started

```bash
git clone https://github.com/HarryMofoka/mini-JobLog.git
cd mini-JobLog
npm install
npm run dev
```

## Available Scripts

| Script | Command |
| --- | --- |
| `npm run lint` | `node --check src/jobStore.js && node --check script.js && node --check tests/joblog.test.mjs` |
| `npm run test` | `node --test tests/joblog.test.mjs` |
| `npm run serve` | `npx --yes serve .` |

---

## Security & Privacy Review

- **Secret Hygiene**: Verified via repository-wide secret scanning — zero API keys, private keys, or live credentials committed.
- **Configuration Safety**: Sensitive runtime variables belong in local `.env` files (ignored by `.gitignore`; see `.env.example` where applicable).
- **CI Verification**: Automated tests and build checks run via `.github/workflows/ci.yml`.

---

## Possible Features to Add & Recommended Fixes

### Possible Features to Add
- **Follow-Up Reminders & Calendar Export**: Generate `.ics` interview invites and overdue follow-up highlights.
- **Resume Version Tagging**: Link which tailored resume/cover letter was sent to each role.
- **Funnel Conversion Analytics**: Visualize response rate and stage-to-stage interview conversion charts.

### Recommended Fixes & Hardening
- Add optional encrypted cloud sync (Supabase/Firebase) for accessing logs across mobile and desktop.
- Add drag-and-drop Kanban board view alongside the tabular list view.

---

## License

MIT License — see [LICENSE](LICENSE) for details.
