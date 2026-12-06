import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  JobStore,
  LEGACY_KEY,
  STORAGE_KEY,
  computeSummary,
  exportApplicationsCSV,
  filterAndSortApplications,
} from "../src/jobStore.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("status updates target record by ID even when filtered, plus full CRUD", () => {
  const store = new JobStore(createMemoryStorage());
  const a = store.addApplication({ company: "Alpha", role: "Backend", date: "2026-01-01", status: "Applied" });
  const b = store.addApplication({ company: "Beta", role: "Frontend", date: "2026-01-02", status: "Applied" });

  // Filter to only Beta, update its status by ID, ensure Alpha stays Applied
  const filtered = filterAndSortApplications(store.applications, { query: "beta" });
  assert.equal(filtered.length, 1);
  store.updateStatus(filtered[0].id, "Interviewing");

  assert.equal(store.applications.find((x) => x.id === a.id).status, "Applied");
  assert.equal(store.applications.find((x) => x.id === b.id).status, "Interviewing");

  store.updateApplication(b.id, { role: "Senior Frontend", notes: "Tech screen Friday" });
  assert.equal(store.applications.find((x) => x.id === b.id).role, "Senior Frontend");

  assert.throws(() => store.addApplication({ company: "   ", role: "Dev" }), /required/i);
  assert.equal(store.deleteApplication(a.id), true);
  assert.equal(store.applications.length, 1);
});

test("legacy storage migration, KPI summary, CSV formula neutralization, and JSON import/export", () => {
  const legacyPayload = JSON.stringify([
    { company: "=CMD()", role: "Analyst", date: "2026-02-01", status: "Offer" },
  ]);
  const storage = createMemoryStorage({ [LEGACY_KEY]: legacyPayload });
  const store = new JobStore(storage);

  assert.equal(store.applications.length, 1);
  assert.ok(store.applications[0].id.startsWith("app-"));
  assert.ok(storage.getItem(STORAGE_KEY));

  const summary = computeSummary(store.applications);
  assert.equal(summary.total, 1);
  assert.equal(summary.Offer, 1);

  const csv = exportApplicationsCSV(store.applications);
  assert.match(csv, /'=CMD\(\)/);

  const backup = store.exportJSON();
  const second = new JobStore(createMemoryStorage());
  assert.equal(second.importJSON(backup), 1);
  assert.equal(second.importJSON(backup), 0); // deduplicates re-import
});

test("HTML, CSS, and JS hygiene: no innerHTML XSS, mobile job-info column, ARIA controls", () => {
  const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");
  const css = fs.readFileSync(path.join(repoRoot, "style.css"), "utf8");
  const js = fs.readFileSync(path.join(repoRoot, "script.js"), "utf8");

  assert.equal(js.includes(".innerHTML"), false);
  assert.ok(html.includes('aria-controls="navLinks"'));
  assert.ok(html.includes('aria-expanded="false"'));
  assert.ok(css.includes("flex-direction: column;"));
});
