/**
 * Pure, framework-free state store for mini-JobLog.
 * Features versioned localStorage (`joblog.applications.v1`) with legacy migration,
 * stable UUIDs, full CRUD, filtering/sorting, KPI summary, and safe CSV/JSON export-import.
 */

export const STORAGE_KEY = "joblog.applications.v1";
export const LEGACY_KEY = "applications";
export const STATUSES = ["Applied", "Interviewing", "Offer", "Rejected"];

export function createId(prefix = "app") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeUrl(raw) {
  const cleaned = String(raw ?? "").trim();
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
  } catch {
    return "";
  }
}

export function sanitizeRecords(raw) {
  if (!Array.isArray(raw)) return [];
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set();
  const list = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const company = String(item.company ?? "").trim();
    const role = String(item.role ?? "").trim();
    if (!company || !role) continue;

    let id = typeof item.id === "string" && item.id.trim() ? item.id.trim() : createId("app");
    if (seen.has(id)) id = createId("app");
    seen.add(id);

    list.push({
      id,
      company,
      role,
      date: typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : today,
      status: STATUSES.includes(item.status) ? item.status : "Applied",
      url: normalizeUrl(item.url),
      notes: String(item.notes ?? "").trim(),
    });
  }
  return list;
}

export function filterAndSortApplications(apps, { query = "", status = "all", sortBy = "date-desc" } = {}) {
  const q = String(query ?? "").trim().toLowerCase();
  const filtered = apps.filter((app) => {
    if (status !== "all" && app.status !== status) return false;
    if (q) {
      const hay = `${app.company} ${app.role} ${app.notes || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (sortBy === "date-asc") sorted.sort((a, b) => a.date.localeCompare(b.date));
  else if (sortBy === "company-asc") sorted.sort((a, b) => a.company.localeCompare(b.company));
  else sorted.sort((a, b) => b.date.localeCompare(a.date));
  return sorted;
}

export function computeSummary(apps) {
  const counts = { total: apps.length, Applied: 0, Interviewing: 0, Offer: 0, Rejected: 0 };
  for (const app of apps) {
    if (counts[app.status] !== undefined) counts[app.status] += 1;
  }
  return counts;
}

/**
 * RFC-4180 CSV export with formula-injection neutralization (=, +, -, @, tab, CR).
 */
export function exportApplicationsCSV(apps) {
  const safeCell = (val) => {
    let str = String(val ?? "");
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = ["Company", "Role", "Date", "Status", "URL", "Notes"].join(",");
  const rows = apps.map((a) =>
    [a.company, a.role, a.date, a.status, a.url || "", a.notes || ""].map(safeCell).join(",")
  );
  return [header, ...rows].join("\n") + "\n";
}

function getDefaultStorage() {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  } catch {
    return null;
  }
  return null;
}

export class JobStore {
  constructor(storage = getDefaultStorage()) {
    this.storage = storage;
    this.lastError = "";
    this.applications = this._load();
  }

  _load() {
    this.lastError = "";
    if (!this.storage) return [];
    try {
      const v1 = this.storage.getItem(STORAGE_KEY);
      if (v1) return sanitizeRecords(JSON.parse(v1));

      // Automatic migration from legacy "applications" key
      const legacy = this.storage.getItem(LEGACY_KEY);
      if (legacy) {
        const migrated = sanitizeRecords(JSON.parse(legacy));
        this.applications = migrated;
        this._save();
        return migrated;
      }
      return [];
    } catch {
      this.lastError = "Stored application data was unreadable and has been safely reset.";
      return [];
    }
  }

  _save() {
    this.lastError = "";
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.applications));
    } catch {
      this.lastError = "Unable to save to browser storage (quota or privacy restriction).";
    }
  }

  addApplication({ company, role, date, status = "Applied", url = "", notes = "" }) {
    const cleanCompany = String(company ?? "").trim();
    const cleanRole = String(role ?? "").trim();
    if (!cleanCompany || !cleanRole) {
      throw new Error("Both company and role are required.");
    }
    const record = {
      id: createId("app"),
      company: cleanCompany,
      role: cleanRole,
      date: typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : new Date().toISOString().slice(0, 10),
      status: STATUSES.includes(status) ? status : "Applied",
      url: normalizeUrl(url),
      notes: String(notes ?? "").trim(),
    };
    this.applications.push(record);
    this._save();
    return record;
  }

  updateStatus(id, nextStatus) {
    if (!STATUSES.includes(nextStatus)) return null;
    const found = this.applications.find((a) => a.id === id);
    if (!found) return null;
    found.status = nextStatus;
    this._save();
    return found;
  }

  updateApplication(id, updates) {
    const found = this.applications.find((a) => a.id === id);
    if (!found) return null;

    const cleanCompany = updates.company !== undefined ? String(updates.company).trim() : found.company;
    const cleanRole = updates.role !== undefined ? String(updates.role).trim() : found.role;
    if (!cleanCompany || !cleanRole) {
      throw new Error("Both company and role are required.");
    }
    found.company = cleanCompany;
    found.role = cleanRole;
    if (typeof updates.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(updates.date)) {
      found.date = updates.date;
    }
    if (updates.status && STATUSES.includes(updates.status)) {
      found.status = updates.status;
    }
    if (updates.url !== undefined) found.url = normalizeUrl(updates.url);
    if (updates.notes !== undefined) found.notes = String(updates.notes).trim();
    this._save();
    return found;
  }

  deleteApplication(id) {
    const before = this.applications.length;
    this.applications = this.applications.filter((a) => a.id !== id);
    if (this.applications.length === before) return false;
    this._save();
    return true;
  }

  exportJSON() {
    return JSON.stringify({ version: 1, applications: this.applications }, null, 2);
  }

  importJSON(rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error("Invalid JSON file.");
    }
    const list = Array.isArray(parsed) ? parsed : parsed?.applications;
    if (!Array.isArray(list)) {
      throw new Error("JSON must contain an applications array.");
    }
    const sanitized = sanitizeRecords(list);
    const existingKeys = new Set(
      this.applications.map((a) => `${a.company.toLowerCase()}|${a.role.toLowerCase()}|${a.date}`)
    );
    let added = 0;
    for (const item of sanitized) {
      const key = `${item.company.toLowerCase()}|${item.role.toLowerCase()}|${item.date}`;
      if (!existingKeys.has(key)) {
        this.applications.push(item);
        existingKeys.add(key);
        added += 1;
      }
    }
    this._save();
    return added;
  }
}
