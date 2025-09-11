const jobForm = document.getElementById("jobForm");
const jobList = document.getElementById("jobList");
const searchInput = document.getElementById("searchInput");
const filterStatus = document.getElementById("filterStatus");
const hamburger = document.getElementById("hamburger");
const navLinks = document.getElementById("navLinks");
const scrollUpBtn = document.getElementById("scrollUpBtn");

// Load applications
let applications = JSON.parse(localStorage.getItem("applications")) || [];

// Save to LocalStorage
function saveApplications() {
  localStorage.setItem("applications", JSON.stringify(applications));
}

// Render applications with search + filter
function renderApplications() {
  const searchTerm = searchInput.value.toLowerCase();
  const filterValue = filterStatus.value;

  jobList.innerHTML = "";
  applications
    .filter(app => {
      const matchesSearch =
        app.company.toLowerCase().includes(searchTerm) ||
        app.role.toLowerCase().includes(searchTerm);
      const matchesFilter =
        filterValue === "All" || app.status === filterValue;
      return matchesSearch && matchesFilter;
    })
    .forEach((app, index) => {
      const card = document.createElement("div");
      card.className = "job-card";

      const info = document.createElement("div");
      info.className = "job-info";
      info.innerHTML = `
        <h3>${app.role} @ ${app.company}</h3>
        <p>Date: ${app.date}</p>
      `;

      const statusSelect = document.createElement("select");
      statusSelect.className = "status-select";
      ["Applied", "Interviewing", "Rejected", "Offer"].forEach(status => {
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status;
        if (status === app.status) option.selected = true;
        statusSelect.appendChild(option);
      });

      statusSelect.addEventListener("change", (e) => {
        applications[index].status = e.target.value;
        saveApplications();
      });

      card.appendChild(info);
      card.appendChild(statusSelect);
      jobList.appendChild(card);
    });
}

// Add new application
jobForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const company = document.getElementById("company").value;
  const role = document.getElementById("role").value;
  const date = document.getElementById("date").value;
  const status = document.getElementById("status").value;

  const newApp = { company, role, date, status };
  applications.push(newApp);
  saveApplications();
  renderApplications();
  jobForm.reset();
});

// Search & Filter events
searchInput.addEventListener("input", renderApplications);
filterStatus.addEventListener("change", renderApplications);

// Scroll Up button
window.addEventListener("scroll", () => {
  if (window.scrollY > 150) {
    scrollUpBtn.style.display = "block";
  } else {
    scrollUpBtn.style.display = "none";
  }
});

scrollUpBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Hamburger menu toggle
hamburger.addEventListener("click", () => {
  navLinks.classList.toggle("open");
});

// Close menu when link is clicked
document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
  });
});

// Initial render
renderApplications();
