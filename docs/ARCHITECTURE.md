# Architecture Overview — mini-JobLog

- `src/jobStore.js` — Pure `JobStore` managing versioned `localStorage` (`joblog.applications.v1`) with legacy migration from `applications`, stable UUIDs, filtering/sorting, KPI summary, and formula-safe CSV/JSON export-import.
- `script.js` — XSS-safe DOM controller (`textContent` only) updating statuses by record ID, managing Edit/Delete flows, accessible mobile drawer state, and dark/light theme persistence.
- `index.html` & `style.css` — Semantic landmarks, labeled form/filter controls, responsive mobile layout, and SEO/Open Graph metadata.
- `tests/joblog.test.mjs` — Node.js `node:test` suite verifying ID-based updates under active filters, legacy migration, CSV formula escaping, deduplicating import, and XSS/a11y hygiene.
