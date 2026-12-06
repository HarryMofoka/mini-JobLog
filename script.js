import {
  JobStore,
  STATUSES,
  computeSummary,
  exportApplicationsCSV,
  filterAndSortApplications,
} from "./src/jobStore.js";

/**
 * mini-JobLog UI Controller:
 * - Updates status by unique record ID (never filtered array index)
 * - XSS-safe DOM creation (textContent only, zero innerHTML)
 * - Full Edit/Delete CRUD, KPI summary, sorting, CSV/JSON export & JSON import
 * - Accessible mobile drawer (aria-expanded, Escape & outside-click close) + dark/light theme
 */

const THEME_KEY = "joblog.theme.v1";
const store = new JobStore();

const jobForm = document.getElementById("jobForm");
const formHeading = document.getElementById("formHeading");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const companyEl = document.getElementById("company");
const roleEl = document.getElementById("role");
const dateEl = document.getElementById("date");
const statusEl = document.getElementById("status");
const jobUrlEl = document.getElementById("jobUrl");
const notesEl = document.getElementById("notes");
const formErrorEl = document.getElementById("formError");
const storageBannerEl = document.getElementById("storageBanner");

const searchInput = document.getElementById("searchInput");
const filterStatus = document.getElementById("filterStatus");
const sortBySelect = document.getElementById("sortBy");
const jobList = document.getElementById("jobList");

const kpiTotal = document.getElementById("kpiTotal");
const kpiApplied = document.getElementById("kpiApplied");
const kpiInterviewing = document.getElementById("kpiInterviewing");
const kpiOffer = document.getElementById("kpiOffer");
const kpiRejected = document.getElementById("kpiRejected");

const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("navLinks");
const themeToggle = document.getElementById("themeToggle");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const exportJsonBtn = document.getElementById("exportJsonBtn");
const importJsonInput = document.getElementById("importJsonInput");

let editingId = null;

function initTheme() {
  let theme = "light";
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") theme = saved;
    else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      theme = "dark";
    }
  } catch {
    theme = "light";
  }
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark";
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  themeToggle.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Ignore storage errors
  }
}

function setMenuOpen(open) {
  navLinks.classList.toggle("open", open);
  hamburger.setAttribute("aria-expanded", String(open));
}

function resetFormMode() {
  editingId = null;
  formHeading.textContent = "Add Job Application";
  submitBtn.textContent = "Add Application";
  cancelEditBtn.hidden = true;
  jobForm.reset();
  dateEl.value = new Date().toISOString().slice(0, 10);
  formErrorEl.hidden = true;
}

function startEdit(app) {
  editingId = app.id;
  formHeading.textContent = "Edit Job Application";
  submitBtn.textContent = "Save Changes";
  cancelEditBtn.hidden = false;
  companyEl.value = app.company;
  roleEl.value = app.role;
  dateEl.value = app.date;
  statusEl.value = app.status;
  jobUrlEl.value = app.url || "";
  notesEl.value = app.notes || "";
  companyEl.focus();
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function renderApplications() {
  if (store.lastError) {
    storageBannerEl.textContent = store.lastError;
    storageBannerEl.hidden = false;
  } else {
    storageBannerEl.hidden = true;
  }

  const summary = computeSummary(store.applications);
  kpiTotal.textContent = String(summary.total);
  kpiApplied.textContent = String(summary.Applied);
  kpiInterviewing.textContent = String(summary.Interviewing);
  kpiOffer.textContent = String(summary.Offer);
  kpiRejected.textContent = String(summary.Rejected);

  const visible = filterAndSortApplications(store.applications, {
    query: searchInput.value,
    status: filterStatus.value,
    sortBy: sortBySelect.value,
  });

  jobList.replaceChildren();

  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    const msg = document.createElement("p");
    msg.textContent =
      store.applications.length === 0
        ? "No job applications tracked yet. Add your first application above."
        : "No applications match your active search or status filter.";
    empty.appendChild(msg);

    if (store.applications.length > 0) {
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn btn-ghost";
      resetBtn.textContent = "Clear Filters";
      resetBtn.addEventListener("click", () => {
        searchInput.value = "";
        filterStatus.value = "all";
        renderApplications();
      });
      empty.appendChild(resetBtn);
    }

    jobList.appendChild(empty);
    return;
  }

  visible.forEach((app) => {
    const card = document.createElement("article");
    card.className = "job-card";

    const info = document.createElement("div");
    info.className = "job-info";

    const title = document.createElement("h3");
    title.textContent = `${app.role} @ ${app.company}`;
    info.appendChild(title);

    const meta = document.createElement("p");
    meta.className = "job-meta";
    meta.textContent = `Applied: ${app.date}${app.notes ? ` · ${app.notes}` : ""}`;
    info.appendChild(meta);

    if (app.url) {
      const link = document.createElement("a");
      link.className = "job-link";
      link.href = app.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View Job Posting ↗";
      info.appendChild(link);
    }

    const actions = document.createElement("div");
    actions.className = "job-actions";

    const select = document.createElement("select");
    select.className = "status-select";
    select.setAttribute("aria-label", `Status for ${app.role} at ${app.company}`);
    STATUSES.forEach((st) => {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      opt.selected = st === app.status;
      select.appendChild(opt);
    });
    select.addEventListener("change", (e) => {
      store.updateStatus(app.id, e.target.value);
      renderApplications();
    });

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-ghost";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", `Edit ${app.role} at ${app.company}`);
    editBtn.addEventListener("click", () => startEdit(app));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-danger";
    delBtn.textContent = "Delete";
    delBtn.setAttribute("aria-label", `Delete ${app.role} at ${app.company}`);
    delBtn.addEventListener("click", () => {
      if (window.confirm(`Delete application for ${app.role} at ${app.company}?`)) {
        store.deleteApplication(app.id);
        if (editingId === app.id) resetFormMode();
        renderApplications();
      }
    });

    actions.append(select, editBtn, delBtn);
    card.append(info, actions);
    jobList.appendChild(card);
  });
}

jobForm.addEventListener("submit", (e) => {
  e.preventDefault();
  formErrorEl.hidden = true;
  try {
    const payload = {
      company: companyEl.value,
      role: roleEl.value,
      date: dateEl.value,
      status: statusEl.value,
      url: jobUrlEl.value,
      notes: notesEl.value,
    };
    if (editingId) store.updateApplication(editingId, payload);
    else store.addApplication(payload);
    resetFormMode();
    renderApplications();
  } catch (err) {
    formErrorEl.textContent = err.message;
    formErrorEl.hidden = false;
  }
});

cancelEditBtn.addEventListener("click", resetFormMode);
[searchInput, filterStatus, sortBySelect].forEach((el) => {
  el.addEventListener("input", renderApplications);
  el.addEventListener("change", renderApplications);
});

hamburger.addEventListener("click", (e) => {
  e.stopPropagation();
  setMenuOpen(!navLinks.classList.contains("open"));
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") setMenuOpen(false);
});

document.addEventListener("click", (e) => {
  if (navLinks.classList.contains("open") && !navLinks.contains(e.target) && e.target !== hamburger) {
    setMenuOpen(false);
  }
});

themeToggle.addEventListener("click", toggleTheme);

exportCsvBtn.addEventListener("click", () => {
  downloadFile(
    `joblog-${new Date().toISOString().slice(0, 10)}.csv`,
    exportApplicationsCSV(store.applications),
    "text/csv;charset=utf-8"
  );
});

exportJsonBtn.addEventListener("click", () => {
  downloadFile(
    `joblog-backup-${new Date().toISOString().slice(0, 10)}.json`,
    store.exportJSON(),
    "application/json"
  );
});

importJsonInput.addEventListener("change", async () => {
  const file = importJsonInput.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    store.importJSON(text);
    renderApplications();
  } catch (err) {
    storageBannerEl.textContent = err.message;
    storageBannerEl.hidden = false;
  } finally {
    importJsonInput.value = "";
  }
});

initTheme();
resetFormMode();
renderApplications();
