# JobLog — Mini Job Application Tracker

An accessible, zero-dependency job application tracker with ID-safe status updates, full CRUD, summary KPIs, dark/light theme, and formula-safe CSV/JSON backups.

---

## Features

- **Full Application CRUD:** Add, edit, update status, and delete job applications with optional job posting URLs and notes.
- **KPI Summary & Filtering:** Live counters for Total, Applied, Interviewing, Offers, and Rejected, plus search, status filtering, and sorting (Newest, Oldest, Company A–Z).
- **Safe Data Portability:** Export CSV (with formula-injection neutralization) and JSON backups, plus deduplicating JSON import and automatic migration from legacy `"applications"` storage.
- **Accessible & Responsive:** Semantic `<label>` / `aria-label` controls, `:focus-visible` outlines, smooth mobile drawer (`Escape` + outside click), and persistent Dark/Light theme respecting `prefers-color-scheme`.

---

## Getting Started

```bash
git clone https://github.com/HarryMofoka/mini-JobLog.git
cd mini-JobLog
npm run serve
```

## Testing

```bash
npm run lint
npm test
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture details.

## License

Licensed under the [MIT License](LICENSE).
