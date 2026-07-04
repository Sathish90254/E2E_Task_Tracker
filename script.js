// =========================================================
// TASK TRACKER — dummy design interactions (no backend)
// =========================================================

// ---- role → nav-link visibility map -------------------------------------
// These are the roles from the access model:
// admin, manager, hr, tech_lead, team_lead_dev, testing_lead, dm_lead, employee
const ROLE_LABELS = {
  admin: "Admin",
  manager: "Manager",
  hr: "HR",
  tech_lead: "Technical Lead",
  team_lead_dev: "Team Lead (Developer)",
  testing_lead: "Testing Lead",
  dm_lead: "Digital Marketing Lead",
  employee: "Employee"
};

// which nav items each role can see on the dashboard
const ROLE_NAV = {
  admin:          ["dashboard", "assign"],
  manager:        ["dashboard", "assign"],
  hr:             ["dashboard", "view-only"],
  tech_lead:      ["dashboard", "assign"],
  team_lead_dev:  ["dashboard", "assign"],
  testing_lead:   ["dashboard", "assign"],
  dm_lead:        ["dashboard", "assign"],
  employee:       ["dashboard", "view"]
};

function initSidebarToggle(){
  const btn = document.querySelector("[data-hamburger]");
  const sidebar = document.querySelector(".sidebar");
  if(!btn || !sidebar) return;
  btn.addEventListener("click", () => sidebar.classList.toggle("open"));
  document.addEventListener("click", (e) => {
    if(window.innerWidth > 900) return;
    if(!sidebar.contains(e.target) && !btn.contains(e.target)){
      sidebar.classList.remove("open");
    }
  });
}

function getPreviewRole(){
  return localStorage.getItem("tt_preview_role") || "admin";
}

function applyRolePreview(){
  const select = document.querySelector("[data-role-select]");
  const role = getPreviewRole();
  if(select) select.value = role;

  const visible = ROLE_NAV[role] || [];
  document.querySelectorAll("[data-nav-for]").forEach(el => {
    const keys = el.getAttribute("data-nav-for").split(" ");
    el.style.display = keys.some(k => visible.includes(k)) ? "" : "none";
  });

  // reflect role in identity chip if present
  document.querySelectorAll("[data-role-label]").forEach(el => {
    el.textContent = ROLE_LABELS[role] || role;
  });

  // assign-page permission note
  document.querySelectorAll("[data-permission-note]").forEach(el => {
    el.textContent = roleScopeText(role);
  });

  if(select){
    select.addEventListener("change", (e) => {
      localStorage.setItem("tt_preview_role", e.target.value);
      applyRolePreview();
      renderRoster(role);
    });
  }
}

function roleScopeText(role){
  switch(role){
    case "admin":
    case "manager":
      return "Full access — you can assign and view tasks for every employee in the company.";
    case "tech_lead":
      return "Scoped access — you can assign and view tasks for Software Development and Testing only.";
    case "team_lead_dev":
      return "Scoped access — you can assign tasks to your own Development team members only.";
    case "testing_lead":
      return "Scoped access — you can assign tasks to your own Testing team members only.";
    case "dm_lead":
      return "Scoped access — you can assign tasks to your own Digital Marketing team members only.";
    case "hr":
      return "View-only access — you can see every employee's tasks, but assigning and editing is disabled.";
    default:
      return "You can view tasks assigned to you and update their status.";
  }
}

// ---- mock roster, scoped by role ----------------------------------------
const ROSTER = [
  { name:"Arun Kumar", id:"E2E-014", dept:"Development", designation:"Senior Developer", load:"4 open" },
  { name:"Priya Ramesh", id:"E2E-021", dept:"Development", designation:"Developer", load:"2 open" },
  { name:"Naveen S", id:"E2E-033", dept:"Development", designation:"Intern Developer", load:"1 open" },
  { name:"Divya Shree", id:"E2E-018", dept:"Testing", designation:"QA Engineer", load:"3 open" },
  { name:"Karthik R", id:"E2E-027", dept:"Testing", designation:"QA Intern", load:"2 open" },
  { name:"Meena Iyer", id:"E2E-041", dept:"Digital Marketing", designation:"SEO Executive", load:"2 open" },
  { name:"Suresh Babu", id:"E2E-009", dept:"Digital Marketing", designation:"Content Lead", load:"1 open" },
  { name:"Lakshmi N", id:"E2E-052", dept:"HR", designation:"HR Executive", load:"0 open" }
];

function renderRoster(role){
  const list = document.querySelector("[data-roster]");
  if(!list) return;

  let scoped = ROSTER;
  if(role === "tech_lead") scoped = ROSTER.filter(p => p.dept === "Development" || p.dept === "Testing");
  if(role === "team_lead_dev") scoped = ROSTER.filter(p => p.dept === "Development");
  if(role === "testing_lead") scoped = ROSTER.filter(p => p.dept === "Testing");
  if(role === "dm_lead") scoped = ROSTER.filter(p => p.dept === "Digital Marketing");
  if(role === "hr") scoped = ROSTER; // HR sees everyone, view-only

  const canAssign = role !== "hr";

  list.innerHTML = scoped.map(p => `
    <div class="roster-row">
      <div class="avatar">${initials(p.name)}</div>
      <div class="roster-info">
        <div class="rname">${p.name} <span class="mono" style="color:var(--text-500); font-weight:500; font-size:12px;">· ${p.id}</span></div>
        <div class="rmeta">${p.designation} — ${p.dept}</div>
      </div>
      <span class="load-chip">${p.load}</span>
      ${canAssign
        ? `<a class="btn btn-primary btn-sm" href="task-assign-form.html?to=${encodeURIComponent(p.name)}&dept=${encodeURIComponent(p.dept)}">Assign task</a>`
        : `<span class="btn btn-ghost btn-sm" style="pointer-events:none; opacity:.6;">View only</span>`
      }
    </div>
  `).join("");
}

function initials(name){
  return name.split(" ").map(w => w[0]).slice(0,2).join("").toUpperCase();
}

// ---- task-assign-form.html: prefill "To" from query string --------------
function initAssignForm(){
  const toField = document.querySelector("[data-to-field]");
  if(!toField) return;
  const params = new URLSearchParams(window.location.search);
  const to = params.get("to");
  if(to) toField.value = to;

  const form = document.querySelector("[data-assign-form]");
  if(form){
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      showToast(`Task assigned to ${toField.value || "employee"}`);
      form.reset();
      if(to) toField.value = to;
    });
  }
}

// ---- task-view.html: status track buttons --------------------------------
function initStatusTracks(){
  document.querySelectorAll(".status-track").forEach(track => {
    track.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        track.querySelectorAll("button").forEach(b => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const row = track.closest(".task-row");
        if(row){
          row.classList.remove("st-completed","st-pending","st-blocked");
          row.classList.add("st-" + btn.dataset.status);
        }
        showToast(`Marked "${row?.dataset.taskName || "task"}" as ${btn.textContent.trim()}`);
      });
    });
  });
}

function showToast(message){
  let toast = document.querySelector(".toast");
  if(!toast){
    toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span class="dot"></span><span data-toast-text></span>`;
    document.body.appendChild(toast);
  }
  toast.querySelector("[data-toast-text]").textContent = message;
  toast.classList.add("show");
  clearTimeout(window.__ttToastTimer);
  window.__ttToastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

document.addEventListener("DOMContentLoaded", () => {
  initSidebarToggle();
  applyRolePreview();
  renderRoster(getPreviewRole());
  initAssignForm();
  initStatusTracks();
});