"use strict";

const KEYS = {
  admissions: "gorbaanoAdmissions",
  analytics: "gorbaanoAnalytics",
  links: "gorbaanoManagedLinks",
  settings: "gorbaanoAdminSettings",
  fees: "gorbaanoCourseFees",
  notificationSeen: "gorbaanoNotificationSeen",
  session: "gorbaanoAdminSession"
};
const db = window.gorbaanoSupabase;
let applications = [];
let activePage = "overview";
let realtimeChannel = null;

document.addEventListener("DOMContentLoaded", async () => {
  bindLogin();
  bindNavigation();
  bindActions();
  const { data: { session } } = await db.auth.getSession();
  if (session && await isAuthorizedAdmin(session.user.id)) showDashboard();
});

function bindLogin() {
  document.getElementById("toggle-password").onclick = e => {
    const input = document.getElementById("admin-password");
    input.type = input.type === "password" ? "text" : "password";
    e.target.textContent = input.type === "password" ? "Show" : "Hide";
  };
  document.getElementById("login-form").onsubmit = async e => {
    e.preventDefault();
    const email = document.getElementById("admin-email").value.trim().toLowerCase();
    const password = document.getElementById("admin-password").value;
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (!error && data.user && await isAuthorizedAdmin(data.user.id)) {
      document.getElementById("login-error").textContent = "";
      showDashboard();
    } else {
      if (data?.user) await db.auth.signOut();
      document.getElementById("login-error").textContent = error?.message || "This account does not have admin access.";
    }
  };
}

async function isAuthorizedAdmin(userId) {
  const { data, error } = await db.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  return !error && Boolean(data);
}

function showDashboard() {
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("admin-app").classList.remove("hidden");
  loadData();
  startRealtimeNotifications();
}

function bindNavigation() {
  document.querySelectorAll(".nav-tab").forEach(btn => btn.onclick = () => openPage(btn.dataset.page));
  document.querySelectorAll("[data-go]").forEach(btn => btn.onclick = () => openPage(btn.dataset.go));
  document.getElementById("menu-btn").onclick = () => document.getElementById("sidebar").classList.toggle("open");
}

function openPage(page) {
  activePage = page;
  document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-tab").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  document.getElementById(`page-${page}`).classList.add("active");
  document.getElementById("page-title").textContent = ({overview:"Overview",applications:"Student Applications",fees:"Course Fees",analytics:"Website Analytics",links:"URL Manager",settings:"Settings"})[page];
  document.getElementById("page-eyebrow").textContent = page === "overview" ? "Dashboard" : "Administration";
  document.getElementById("sidebar").classList.remove("open");
  loadData();
}

function bindActions() {
  document.getElementById("logout-btn").onclick = async () => { await db.auth.signOut(); location.reload(); };
  document.getElementById("refresh-btn").onclick = () => { loadData(); toast("Dashboard refreshed"); };
  document.getElementById("student-search").oninput = renderApplications;
  document.getElementById("status-filter").onchange = renderApplications;
  document.getElementById("export-btn").onclick = exportCSV;
  document.getElementById("add-student-btn").onclick = () => openStudentForm();
  document.getElementById("add-link-btn").onclick = () => openLinkForm();
  document.getElementById("modal-close").onclick = closeModal;
  document.getElementById("modal-backdrop").onclick = e => { if (e.target.id === "modal-backdrop") closeModal(); };
  document.getElementById("seed-btn").onclick = seedApplications;
  document.getElementById("clear-btn").onclick = clearApplications;
  document.getElementById("profile-form").onsubmit = saveSettings;
  document.getElementById("fee-form").onsubmit = saveFees;
  document.getElementById("notification-btn").onclick = e => {
    e.stopPropagation();
    document.getElementById("notification-panel").classList.toggle("hidden");
  };
  document.getElementById("mark-read-btn").onclick = markNotificationsRead;
  document.addEventListener("click", e => {
    if (!e.target.closest(".notification-wrap")) document.getElementById("notification-panel").classList.add("hidden");
  });
}

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
}
function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

function mapApplication(row) {
  return {
    id: row.id,
    applicationId: row.application_id,
    studentName: row.student_name,
    mobile: row.mobile,
    whatsapp: row.whatsapp,
    email: row.email,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    address: row.address,
    city: row.city,
    qualification: row.qualification,
    preferredBatch: row.preferred_batch,
    joiningMonth: row.joining_month,
    message: row.message,
    status: row.application_status || "Pending",
    monthlyFee: Number(row.monthly_fee || 0),
    admissionFee: Number(row.admission_fee || 0),
    paymentStatus: row.payment_status || "Unpaid",
    amountPaid: Number(row.amount_paid || 0),
    paymentMethod: row.payment_method,
    paymentReference: row.payment_reference,
    paymentUpdatedAt: row.payment_updated_at,
    submittedAt: row.created_at
  };
}

async function loadData() {
  const [{ data: rows, error }, { data: feeRow }, { data: links }] = await Promise.all([
    db.from("applications").select("*").order("created_at", { ascending: false }),
    db.from("course_fees").select("*").eq("id", 1).single(),
    db.from("managed_links").select("*").order("created_at", { ascending: true })
  ]);
  if (!error && rows) applications = rows.map(mapApplication);
  if (feeRow) writeJSON(KEYS.fees, {currency:feeRow.currency,monthlyFee:Number(feeRow.monthly_fee),admissionFee:Number(feeRow.admission_fee),effectiveDate:feeRow.effective_date,updatedAt:feeRow.updated_at});
  if (links) writeJSON(KEYS.links, links);
  updateStats();
  renderApplications();
  renderRecent();
  renderAnalytics();
  renderLinks();
  renderFees();
  renderNotifications();
  loadSettings();
}

function statusCounts() {
  return applications.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {Pending:0, Approved:0, Contacted:0, Rejected:0});
}

function updateStats() {
  const counts = statusCounts();
  const analytics = readJSON(KEYS.analytics, {totalViews:0});
  setText("stat-total", applications.length);
  setText("stat-pending", counts.Pending);
  setText("stat-approved", counts.Approved);
  setText("stat-views", analytics.totalViews || 0);
  setText("nav-app-count", applications.length);
  setText("donut-total", applications.length);
  ["pending","approved","contacted","rejected"].forEach(s => setText(`legend-${s}`, counts[capital(s)]));
  const total = applications.length || 1;
  const p1 = counts.Pending / total * 100, p2 = p1 + counts.Approved / total * 100, p3 = p2 + counts.Contacted / total * 100;
  document.getElementById("status-donut").style.background = `conic-gradient(#c9963c 0 ${p1}%,#268b68 ${p1}% ${p2}%,#397fb4 ${p2}% ${p3}%,#d75d5d ${p3}% 100%)`;
}

function renderRecent() {
  const root = document.getElementById("recent-list");
  const recent = [...applications].sort((a,b) => new Date(b.submittedAt)-new Date(a.submittedAt)).slice(0,5);
  root.innerHTML = recent.length ? recent.map(a => `<div class="recent-item"><span class="initial">${initials(a.studentName)}</span><div><p>${safe(a.studentName)}</p><small>${safe(a.applicationId || "No ID")} · ${formatDate(a.submittedAt)}</small></div><span class="badge ${a.status.toLowerCase()}">${a.status}</span></div>`).join("") : `<div class="empty-mini">No applications have been submitted yet.</div>`;
}

function renderApplications() {
  if (!document.getElementById("applications-body")) return;
  const query = document.getElementById("student-search").value.toLowerCase();
  const status = document.getElementById("status-filter").value;
  const filtered = applications.filter(a => {
    const haystack = [a.studentName,a.applicationId,a.mobile,a.email,a.city].join(" ").toLowerCase();
    return haystack.includes(query) && (status === "All" || a.status === status);
  });
  const body = document.getElementById("applications-body");
  body.innerHTML = filtered.map(a => {
    const index = applications.indexOf(a);
    return `<tr><td><div class="table-avatar"><span class="initial">${initials(a.studentName)}</span><div><strong>${safe(a.studentName)}</strong><small>${safe(a.applicationId || "No ID")}</small></div></div></td><td><strong>${safe(a.mobile)}</strong><small>${safe(a.email)}</small></td><td>${safe(a.city)}</td><td>${safe(a.preferredBatch || "—")}</td><td>${formatDate(a.submittedAt)}</td><td><select class="status-select ${a.status}" onchange="changeStatus(${index},this.value)"><option ${selected(a.status,"Pending")}>Pending</option><option ${selected(a.status,"Contacted")}>Contacted</option><option ${selected(a.status,"Approved")}>Approved</option><option ${selected(a.status,"Rejected")}>Rejected</option></select></td><td><select class="payment-select ${a.paymentStatus}" onchange="changePaymentStatus(${index},this.value)"><option ${selected(a.paymentStatus,"Unpaid")}>Unpaid</option><option ${selected(a.paymentStatus,"Partial")}>Partial</option><option ${selected(a.paymentStatus,"Paid")}>Paid</option></select><small>${money(a.amountPaid || 0)}</small></td><td><button class="action-btn" onclick="viewStudent(${index})" title="View">◉</button><button class="action-btn" onclick="editPayment(${index})" title="Edit payment">₹</button><button class="action-btn" onclick="deleteStudent(${index})" title="Delete">×</button></td></tr>`;
  }).join("");
  document.getElementById("applications-empty").classList.toggle("hidden", filtered.length > 0);
  document.querySelector(".table-scroll").classList.toggle("hidden", filtered.length === 0);
}

window.changeStatus = async (index, status) => {
  applications[index].status = status;
  const { error } = await db.from("applications").update({ application_status: status }).eq("id", applications[index].id);
  if (error) return toast(error.message);
  await loadData();
  toast(`Application marked ${status}`);
};

window.changePaymentStatus = async (index, status) => {
  applications[index].paymentStatus = status;
  if (status === "Paid") applications[index].amountPaid = Number(applications[index].admissionFee || getFees().admissionFee);
  if (status === "Unpaid") applications[index].amountPaid = 0;
  const a = applications[index];
  const { error } = await db.from("applications").update({payment_status:a.paymentStatus,amount_paid:a.amountPaid,payment_updated_at:new Date().toISOString()}).eq("id",a.id);
  if (error) return toast(error.message);
  await loadData();
  toast(`Payment marked ${status}`);
};

window.editPayment = index => {
  const a = applications[index];
  openModal(`<h3>Edit fee payment</h3><form class="modal-form" id="payment-form"><div class="detail full"><small>Student</small><strong>${safe(a.studentName)} · ${safe(a.applicationId)}</strong></div><label>Admission fee<input name="admissionFee" type="number" min="0" value="${Number(a.admissionFee || getFees().admissionFee)}" required></label><label>Amount paid<input name="amountPaid" type="number" min="0" value="${Number(a.amountPaid || 0)}" required></label><label>Payment status<select name="paymentStatus"><option ${selected(a.paymentStatus,"Unpaid")}>Unpaid</option><option ${selected(a.paymentStatus,"Partial")}>Partial</option><option ${selected(a.paymentStatus,"Paid")}>Paid</option></select></label><label>Payment method<select name="paymentMethod"><option ${selected(a.paymentMethod,"Cash")}>Cash</option><option ${selected(a.paymentMethod,"UPI")}>UPI</option><option ${selected(a.paymentMethod,"Bank Transfer")}>Bank Transfer</option><option ${selected(a.paymentMethod,"Card")}>Card</option><option ${selected(a.paymentMethod,"Other")}>Other</option></select></label><label class="full">Transaction ID / Note<input name="paymentReference" value="${attr(a.paymentReference || "")}" placeholder="Optional reference"></label><div class="modal-actions full"><button type="button" class="secondary-btn" onclick="closeModal()">Cancel</button><button class="primary-btn">Save payment</button></div></form>`);
  document.getElementById("payment-form").onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    const update={admission_fee:Number(data.admissionFee),amount_paid:Number(data.amountPaid),payment_status:data.paymentStatus,payment_method:data.paymentMethod,payment_reference:data.paymentReference||null,payment_updated_at:new Date().toISOString()};
    const { error }=await db.from("applications").update(update).eq("id",a.id);
    if(error)return toast(error.message);
    closeModal(); await loadData(); toast("Payment details updated");
  };
};

window.viewStudent = index => {
  const a = applications[index];
  const fields = [["Application ID",a.applicationId],["Student name",a.studentName],["Mobile",a.mobile],["WhatsApp",a.whatsapp],["Email",a.email],["Date of birth",a.dateOfBirth],["Gender",a.gender],["Address",a.address],["City",a.city],["Qualification",a.qualification],["Preferred batch",a.preferredBatch],["Joining month",a.joiningMonth],["Message",a.message],["Monthly fee",money(a.monthlyFee || getFees().monthlyFee)],["Admission fee",money(a.admissionFee || getFees().admissionFee)],["Payment",`${a.paymentStatus} · ${money(a.amountPaid || 0)}`],["Payment method",a.paymentMethod || "—"],["Applied on",formatDateTime(a.submittedAt)],["Status",a.status]];
  openModal(`<h3>Student application</h3><div class="detail-grid">${fields.map(([k,v]) => `<div class="detail"><small>${k}</small><strong>${safe(v || "—")}</strong></div>`).join("")}</div><div class="modal-actions"><a class="secondary-btn" href="tel:${safe(a.mobile)}">Call student</a><a class="primary-btn" href="https://wa.me/91${safe(a.whatsapp)}" target="_blank">Open WhatsApp</a></div>`);
};

window.deleteStudent = async index => {
  if (!confirm(`Delete ${applications[index].studentName}'s application?`)) return;
  const { error }=await db.from("applications").delete().eq("id",applications[index].id);
  if(error)return toast(error.message);
  await loadData();
  toast("Application deleted");
};

function openStudentForm() {
  openModal(`<h3>Add student application</h3><form class="modal-form" id="student-form"><label>Student name<input name="studentName" required></label><label>Mobile number<input name="mobile" pattern="[0-9]{10}" required></label><label>Email<input name="email" type="email" required></label><label>City<input name="city" required></label><label>Preferred batch<select name="preferredBatch"><option>Morning Batch</option><option>Afternoon Batch</option><option>Evening Batch</option></select></label><label>Status<select name="status"><option>Pending</option><option>Contacted</option><option>Approved</option></select></label><label class="full">Address<textarea name="address"></textarea></label><div class="modal-actions full"><button type="button" class="secondary-btn" onclick="closeModal()">Cancel</button><button class="primary-btn">Save application</button></div></form>`);
  document.getElementById("student-form").onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.applicationId = `GOR2026-${Math.floor(1000+Math.random()*9000)}`;
    data.submittedAt = new Date().toISOString();
    data.whatsapp = data.mobile;
    data.monthlyFee = getFees().monthlyFee;
    data.admissionFee = getFees().admissionFee;
    data.paymentStatus = "Unpaid";
    data.amountPaid = 0;
    const row={application_id:data.applicationId,student_name:data.studentName,mobile:data.mobile,whatsapp:data.whatsapp,email:data.email,city:data.city,address:data.address||null,preferred_batch:data.preferredBatch,application_status:data.status,monthly_fee:data.monthlyFee,admission_fee:data.admissionFee,payment_status:"Unpaid",amount_paid:0};
    const { error }=await db.from("applications").insert(row);
    if(error)return toast(error.message);
    closeModal(); await loadData(); toast("Student application added");
  };
}

function renderAnalytics() {
  const data = readJSON(KEYS.analytics, {totalViews:0,dailyViews:{},sections:{},lastVisit:null});
  const views = data.totalViews || 0;
  setText("analytics-views", views);
  setText("analytics-apps", applications.length);
  setText("analytics-rate", `${views ? Math.round(applications.length / views * 100) : 0}%`);
  setText("analytics-last", data.lastVisit ? formatDateTime(data.lastVisit) : "—");
  const days = Array.from({length:7}, (_,i) => { const d=new Date(); d.setDate(d.getDate()-(6-i)); return d; });
  const values = days.map(d => data.dailyViews?.[dateKey(d)] || 0);
  const max = Math.max(...values,1);
  document.getElementById("traffic-chart").innerHTML = days.map((d,i) => `<div class="bar-column"><div class="bar" data-value="${values[i]}" style="height:${Math.max(values[i]/max*100,3)}%"></div><small>${d.toLocaleDateString("en-IN",{weekday:"short"})}</small></div>`).join("");
  const sections = Object.entries(data.sections || {}).sort((a,b)=>b[1]-a[1]);
  const sectionMax = sections[0]?.[1] || 1;
  document.getElementById("section-stats").innerHTML = sections.length ? sections.slice(0,7).map(([name,count]) => `<div class="section-row"><span>${safe(name)}</span><div class="progress-track"><div class="progress-fill" style="width:${count/sectionMax*100}%"></div></div><b>${count}</b></div>`).join("") : `<div class="empty-mini">Section clicks will appear after visitors use the website.</div>`;
}

function getLinks() {
  return readJSON(KEYS.links, [
    {id:1,name:"WhatsApp Admission",url:"https://wa.me/919999999999",selector:"#floating-whatsapp",enabled:true},
    {id:2,name:"Instagram",url:"https://instagram.com",selector:'a[aria-label="Instagram"]',enabled:true},
    {id:3,name:"YouTube",url:"https://youtube.com",selector:'a[aria-label="YouTube"]',enabled:true}
  ]);
}

function renderLinks() {
  const links = getLinks();
  document.getElementById("link-grid").innerHTML = links.map(link => { const id=JSON.stringify(String(link.id)); return `<article class="link-card"><div class="link-card-head"><h4>${safe(link.name)}</h4><div class="toggle ${link.enabled?"on":""}" onclick='toggleLink(${id})'></div></div><p>${safe(link.url)}</p><code>${safe(link.selector)}</code><div class="link-actions"><a href="${safe(link.url)}" target="_blank">Open ↗</a><button onclick='openLinkForm(${id})'>Edit</button><button onclick='deleteLink(${id})'>Delete</button></div></article>`; }).join("") || `<div class="empty-mini">No managed links. Add your first URL.</div>`;
}

window.toggleLink = async id => {
  const links = getLinks(), link = links.find(l=>l.id===id); link.enabled=!link.enabled;
  const {error}=await db.from("managed_links").update({enabled:link.enabled,updated_at:new Date().toISOString()}).eq("id",id);
  if(error)return toast(error.message);await loadData();toast("Link setting updated");
};
window.deleteLink = async id => {
  if (!confirm("Delete this managed link?")) return;
  const {error}=await db.from("managed_links").delete().eq("id",id);if(error)return toast(error.message);await loadData();toast("Link deleted");
};
window.openLinkForm = function(id) {
  const link = getLinks().find(l=>l.id===id) || {name:"",url:"",selector:"",enabled:true};
  openModal(`<h3>${id?"Edit":"Add"} URL link</h3><form class="modal-form" id="link-form"><label class="full">Link name<input name="name" value="${attr(link.name)}" placeholder="Instagram" required></label><label class="full">Full URL<input name="url" type="url" value="${attr(link.url)}" placeholder="https://..." required></label><label class="full">Website CSS selector<input name="selector" value="${attr(link.selector)}" placeholder="#floating-whatsapp" required></label><label class="full"><span><input name="enabled" type="checkbox" ${link.enabled?"checked":""}> Enable this link</span></label><div class="modal-actions full"><button type="button" class="secondary-btn" onclick="closeModal()">Cancel</button><button class="primary-btn">Save link</button></div></form>`);
  document.getElementById("link-form").onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const updated={name:fd.get("name"),url:fd.get("url"),selector:fd.get("selector"),enabled:fd.has("enabled"),updated_at:new Date().toISOString()};
    const query=id?db.from("managed_links").update(updated).eq("id",id):db.from("managed_links").insert(updated);
    const {error}=await query;if(error)return toast(error.message);closeModal();await loadData();toast("URL link saved");
  };
};

function exportCSV() {
  if (!applications.length) return toast("No applications to export");
  const columns=["applicationId","studentName","mobile","whatsapp","email","city","qualification","preferredBatch","joiningMonth","status","monthlyFee","admissionFee","paymentStatus","amountPaid","paymentMethod","paymentReference","submittedAt"];
  const csv=[columns.join(","),...applications.map(a=>columns.map(k=>`"${String(a[k]||"").replace(/"/g,'""')}"`).join(","))].join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})), a=document.createElement("a");
  a.href=url;a.download=`gorbaano-applications-${dateKey(new Date())}.csv`;a.click();URL.revokeObjectURL(url);
  toast("CSV downloaded");
}

async function seedApplications() {
  if (applications.length && !confirm("Add sample records to existing applications?")) return;
  const now=Date.now(), sample=[
    ["Ananya Sharma","9876543210","ananya@example.com","Pune","Morning Batch","Pending"],
    ["Riya Patil","9765432109","riya@example.com","Nashik","Evening Batch","Contacted"],
    ["Sakshi More","9654321098","sakshi@example.com","Mumbai","Afternoon Batch","Approved"],
    ["Meera Jadhav","9543210987","meera@example.com","Kolhapur","Morning Batch","Rejected"]
  ].map((x,i)=>({applicationId:`GOR2026-${2401+i}`,studentName:x[0],mobile:x[1],whatsapp:x[1],email:x[2],city:x[3],preferredBatch:x[4],status:x[5],address:"Maharashtra, India",qualification:"12th Pass",monthlyFee:getFees().monthlyFee,admissionFee:getFees().admissionFee,paymentStatus:i===2?"Paid":"Unpaid",amountPaid:i===2?getFees().admissionFee:0,submittedAt:new Date(now-i*86400000).toISOString()}));
  const rows=sample.map(a=>({application_id:a.applicationId,student_name:a.studentName,mobile:a.mobile,whatsapp:a.whatsapp,email:a.email,city:a.city,address:a.address,qualification:a.qualification,preferred_batch:a.preferredBatch,application_status:a.status,monthly_fee:a.monthlyFee,admission_fee:a.admissionFee,payment_status:a.paymentStatus,amount_paid:a.amountPaid,created_at:a.submittedAt}));
  const {error}=await db.from("applications").insert(rows);if(error)return toast(error.message);await loadData();toast("Sample applications loaded");
}
async function clearApplications(){if(confirm("Permanently delete every application from Supabase?")){const {error}=await db.from("applications").delete().not("id","is",null);if(error)return toast(error.message);await loadData();toast("All applications deleted");}}

function getFees() {
  return {monthlyFee:3000, admissionFee:150, currency:"₹", effectiveDate:"", ...readJSON(KEYS.fees,{})};
}

function renderFees() {
  const fees = getFees();
  document.getElementById("fee-currency").value = fees.currency;
  document.getElementById("monthly-fee").value = fees.monthlyFee;
  document.getElementById("admission-fee").value = fees.admissionFee;
  document.getElementById("fee-effective-date").value = fees.effectiveDate || "";
  setText("preview-monthly", money(fees.monthlyFee, fees.currency));
  setText("preview-admission", money(fees.admissionFee, fees.currency));
  const expected = applications.reduce((sum,a)=>sum+Number(a.admissionFee ?? fees.admissionFee),0);
  const collected = applications.reduce((sum,a)=>sum+Number(a.amountPaid || 0),0);
  setText("payment-expected", money(expected, fees.currency));
  setText("payment-collected", money(collected, fees.currency));
  setText("payment-paid-count", applications.filter(a=>a.paymentStatus==="Paid").length);
  setText("payment-unpaid-count", applications.filter(a=>a.paymentStatus!=="Paid").length);
}

async function saveFees(e) {
  e.preventDefault();
  const fees = {
    currency: document.getElementById("fee-currency").value.trim() || "₹",
    monthlyFee: Number(document.getElementById("monthly-fee").value),
    admissionFee: Number(document.getElementById("admission-fee").value),
    effectiveDate: document.getElementById("fee-effective-date").value,
    updatedAt: new Date().toISOString()
  };
  const {error}=await db.from("course_fees").update({currency:fees.currency,monthly_fee:fees.monthlyFee,admission_fee:fees.admissionFee,effective_date:fees.effectiveDate||null,updated_at:fees.updatedAt}).eq("id",1);
  if(error)return toast(error.message);
  writeJSON(KEYS.fees, fees);renderFees();
  toast("New course fees published");
}

function renderNotifications() {
  const seenAt = localStorage.getItem(KEYS.notificationSeen) || "";
  const sorted = [...applications].sort((a,b)=>new Date(b.submittedAt)-new Date(a.submittedAt));
  const unread = sorted.filter(a => !seenAt || new Date(a.submittedAt) > new Date(seenAt));
  const badge = document.getElementById("notification-badge");
  badge.textContent = unread.length > 99 ? "99+" : unread.length;
  badge.classList.toggle("hidden", unread.length === 0);
  document.getElementById("notification-list").innerHTML = sorted.length
    ? sorted.slice(0,8).map(a => {
        const index = applications.indexOf(a);
        const isNew = unread.includes(a);
        return `<div class="notification-item ${isNew?"new":""}" onclick="openNotification(${index})"><span class="initial">${initials(a.studentName)}</span><div><p>${isNew?"New application":"Application"} from ${safe(a.studentName)}</p><small>${safe(a.applicationId)} · ${formatDateTime(a.submittedAt)}</small></div></div>`;
      }).join("")
    : `<div class="notification-empty">No application notifications yet.</div>`;
}

function startRealtimeNotifications() {
  if(realtimeChannel) db.removeChannel(realtimeChannel);
  realtimeChannel=db.channel("admin-applications").on("postgres_changes",{event:"*",schema:"public",table:"applications"},async payload=>{
    await loadData();
    if(payload.eventType==="INSERT") toast("New student application received");
  }).subscribe();
}

function markNotificationsRead() {
  const latest = applications.reduce((max,a)=>new Date(a.submittedAt)>new Date(max)?a.submittedAt:max, new Date(0).toISOString());
  localStorage.setItem(KEYS.notificationSeen, latest);
  renderNotifications();
  toast("Notifications marked as read");
}

window.openNotification = index => {
  document.getElementById("notification-panel").classList.add("hidden");
  openPage("applications");
  viewStudent(index);
};

function loadSettings() {
  const s=readJSON(KEYS.settings,{});
  if(s.academy)document.getElementById("setting-academy").value=s.academy;
  if(s.name)document.getElementById("setting-name").value=s.name;
  if(s.email)document.getElementById("setting-email").value=s.email;
  if(s.phone)document.getElementById("setting-phone").value=s.phone;
}
function saveSettings(e) {
  e.preventDefault();
  writeJSON(KEYS.settings,{academy:document.getElementById("setting-academy").value,name:document.getElementById("setting-name").value,email:document.getElementById("setting-email").value,phone:document.getElementById("setting-phone").value});
  toast("Admin settings saved");
}

function openModal(html){document.getElementById("modal-content").innerHTML=html;document.getElementById("modal-backdrop").classList.remove("hidden");}
window.closeModal=function(){document.getElementById("modal-backdrop").classList.add("hidden");};
function toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200);}
function setText(id,value){const el=document.getElementById(id);if(el)el.textContent=value;}
function selected(current,value){return current===value?"selected":"";}
function capital(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function initials(name=""){return name.split(" ").slice(0,2).map(x=>x[0]).join("").toUpperCase()||"ST";}
function safe(value=""){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function attr(value=""){return safe(value);}
function formatDate(value){return value?new Date(value).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"—";}
function formatDateTime(value){return value?new Date(value).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}):"—";}
function dateKey(d){return d.toISOString().slice(0,10);}
function money(value,currency=getFees().currency){return `${currency}${Number(value||0).toLocaleString("en-IN")}`;}
