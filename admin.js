/* ==========================================================================
   Smiley Photography — Private Admin Console (Supabase Auth + RLS)
   ========================================================================== */

let sbClient = null;
let allOrders = [];
let allReviews = [];
let statusFilter = "All";
let editingOrderId = null;

document.addEventListener("DOMContentLoaded", async () => {
  sbClient = window.createSmileySupabase ? window.createSmileySupabase() : null;

  if (!sbClient) {
    document.getElementById("setupNoticeView").hidden = false;
    return;
  }

  initAuthHandlers();
  initTabs();
  initOrderControls();
  initModal();

  const { data } = await sbClient.auth.getSession();
  if (data && data.session) {
    await enterDashboard(data.session.user);
  } else {
    document.getElementById("loginView").hidden = false;
  }
});

function initAuthHandlers() {
  const loginForm = document.getElementById("adminLoginForm");
  const errEl = document.getElementById("loginError");
  const logoutBtn = document.getElementById("adminLogoutBtn");

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const { data, error } = await sbClient.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      errEl.textContent = error ? error.message : "Invalid login credentials.";
      errEl.hidden = false;
      return;
    }

    await enterDashboard(data.user);
  });

  logoutBtn.addEventListener("click", async () => {
    await sbClient.auth.signOut();
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("adminLogoutBtn").hidden = true;
    document.getElementById("loginView").hidden = false;
    showToast("Signed out.");
  });
}

async function enterDashboard(user) {
  const { data: isAdmin, error: roleErr } = await sbClient.rpc("is_admin");
  if (roleErr || !isAdmin) {
    await sbClient.auth.signOut();
    document.getElementById("dashboardView").hidden = true;
    document.getElementById("adminLogoutBtn").hidden = true;
    document.getElementById("loginView").hidden = false;
    const errEl = document.getElementById("loginError");
    errEl.textContent = "Access denied: this email is not authorized as Admin.";
    errEl.hidden = false;
    return;
  }

  document.getElementById("loginView").hidden = true;
  document.getElementById("setupNoticeView").hidden = true;
  document.getElementById("dashboardView").hidden = false;
  document.getElementById("adminLogoutBtn").hidden = false;
  document.getElementById("adminEmailBadge").textContent = user.email || "Admin";
  await refreshData();
}

async function refreshData() {
  const [ordRes, revRes] = await Promise.all([
    sbClient.from("orders").select("*").order("created_at", { ascending: false }),
    sbClient.from("reviews").select("*").order("created_at", { ascending: false }),
  ]);

  if (ordRes.error) {
    showToast(`Orders error: ${ordRes.error.message}`);
  } else {
    allOrders = ordRes.data || [];
  }

  if (revRes.error) {
    showToast(`Reviews error: ${revRes.error.message}`);
  } else {
    allReviews = revRes.data || [];
  }

  renderOrders();
  renderReviews();
}

function initTabs() {
  const buttons = Array.from(document.querySelectorAll("[data-admin-tab]"));
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.toggle("active", b === btn));
      const tab = btn.dataset.adminTab;
      document.getElementById("tabOrders").hidden = tab !== "orders";
      document.getElementById("tabReviews").hidden = tab !== "reviews";
    });
  });
}

function initOrderControls() {
  document.getElementById("refreshAdminBtn").addEventListener("click", refreshData);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  document.getElementById("orderSearch").addEventListener("input", renderOrders);

  const filterBtns = Array.from(document.querySelectorAll("[data-status-filter]"));
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      statusFilter = btn.dataset.statusFilter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      renderOrders();
    });
  });
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatDate(iso) {
  if (!iso) return "TBD";
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function statusClass(status) {
  if (status === "Paid in Full" || status === "Completed") return "status-paid";
  if (status === "Advance Paid" || status === "Confirmed") return "status-partial";
  return "status-pending";
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function waReminderHref(order) {
  const digits = String(order.phone || "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const rem = Number(order.remaining_balance || 0);
  const msg =
    rem > 0
      ? `Hi ${order.client_name}, thank you for booking Smiley Photography (${order.order_code}) for ${formatDate(order.event_date)}. Your remaining balance is ${formatInr(rem)}. You can pay via Google Pay / PhonePe / Paytm UPI.`
      : `Hi ${order.client_name}, thank you for booking Smiley Photography (${order.order_code}) for ${formatDate(order.event_date)}. Your payment is complete — we can't wait to capture your story!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

function renderOrders() {
  const totalVal = allOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const totalPaid = allOrders.reduce((s, o) => s + Number(o.amount_paid || 0), 0);
  const totalRem = allOrders.reduce((s, o) => s + Number(o.remaining_balance || 0), 0);
  const pendingCount = allOrders.filter((o) => Number(o.remaining_balance || 0) > 0 && o.status !== "Cancelled").length;
  const pct = totalVal > 0 ? Math.round((totalPaid / totalVal) * 100) : 0;

  document.getElementById("kpiOrders").textContent = String(allOrders.length);
  document.getElementById("kpiPendingCount").textContent = `${pendingCount} with balance due`;
  document.getElementById("kpiTotal").textContent = formatInr(totalVal);
  document.getElementById("kpiPaid").textContent = formatInr(totalPaid);
  document.getElementById("kpiPct").textContent = `${pct}% collected`;
  document.getElementById("kpiRemaining").textContent = formatInr(totalRem);

  const q = document.getElementById("orderSearch").value.trim().toLowerCase();
  const filtered = allOrders.filter((o) => {
    if (statusFilter !== "All" && o.status !== statusFilter) return false;
    if (!q) return true;
    return `${o.order_code} ${o.client_name} ${o.phone} ${o.shoot_type} ${o.event_date} ${o.location}`.toLowerCase().includes(q);
  });

  const tbody = document.getElementById("adminOrdersTbody");
  const mobile = document.getElementById("adminOrdersMobile");
  tbody.innerHTML = "";
  mobile.innerHTML = "";

  filtered.forEach((o) => {
    const total = Number(o.total_amount || 0);
    const paid = Number(o.amount_paid || 0);
    const rem = Number(o.remaining_balance || 0);

    // Desktop row
    const tr = document.createElement("tr");
    tr.appendChild(el("td", "mono-cell", o.order_code));
    const cTd = document.createElement("td");
    cTd.appendChild(el("strong", "", o.client_name));
    cTd.appendChild(el("div", "cell-sub", o.phone));
    tr.appendChild(cTd);
    const sTd = document.createElement("td");
    sTd.appendChild(el("span", "", o.shoot_type));
    sTd.appendChild(el("div", "cell-sub", o.package_name));
    tr.appendChild(sTd);
    const dTd = document.createElement("td");
    dTd.appendChild(el("span", "", formatDate(o.event_date)));
    dTd.appendChild(el("div", "cell-sub", o.location));
    tr.appendChild(dTd);
    tr.appendChild(el("td", "", total > 0 ? formatInr(total) : "TBD"));
    tr.appendChild(el("td", "paid-cell", formatInr(paid)));
    tr.appendChild(el("td", rem > 0 ? "rem-cell" : "paid-cell", total > 0 ? formatInr(rem) : "TBD"));
    tr.appendChild(el("td", "", o.payment_method));
    const stTd = document.createElement("td");
    stTd.appendChild(el("span", `status-pill ${statusClass(o.status)}`, o.status));
    tr.appendChild(stTd);

    const aTd = document.createElement("td");
    const wrap = el("div", "row-actions");
    const upBtn = el("button", "tbl-btn pay", "Update");
    upBtn.type = "button";
    upBtn.addEventListener("click", () => openModal(o.id));
    const waLink = el("a", "tbl-btn pay", "WhatsApp");
    waLink.href = waReminderHref(o);
    waLink.target = "_blank";
    waLink.rel = "noopener noreferrer";
    const delBtn = el("button", "tbl-btn del", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteOrder(o.id, o.order_code));
    wrap.append(upBtn, waLink, delBtn);
    aTd.appendChild(wrap);
    tr.appendChild(aTd);
    tbody.appendChild(tr);

    // Mobile card
    const card = el("article", "order-m-card");
    const head = el("div", "order-m-head");
    const left = document.createElement("div");
    left.appendChild(el("span", "mono-cell", o.order_code));
    left.appendChild(el("h3", "", o.client_name));
    left.appendChild(el("p", "cell-sub", `${o.phone} • ${o.shoot_type}`));
    head.append(left, el("span", `status-pill ${statusClass(o.status)}`, o.status));
    card.appendChild(head);
    const meta = el("div", "order-m-meta");
    meta.append(
      el("span", "", `Date: ${formatDate(o.event_date)}`),
      el("span", "", `Venue: ${o.location}`),
      el("span", "", `Method: ${o.payment_method}`)
    );
    card.appendChild(meta);
    const nums = el("div", "order-m-nums");
    const n1 = document.createElement("div");
    n1.append(el("small", "", "Total"), el("strong", "", total > 0 ? formatInr(total) : "TBD"));
    const n2 = document.createElement("div");
    n2.append(el("small", "", "Paid"), el("strong", "paid-cell", formatInr(paid)));
    const n3 = document.createElement("div");
    n3.append(el("small", "", "Remaining"), el("strong", rem > 0 ? "rem-cell" : "paid-cell", total > 0 ? formatInr(rem) : "TBD"));
    nums.append(n1, n2, n3);
    card.appendChild(nums);
    const mAct = el("div", "order-m-actions");
    const mUp = el("button", "btn btn-gold btn-sm", "Update");
    mUp.type = "button";
    mUp.addEventListener("click", () => openModal(o.id));
    const mWa = el("a", "btn btn-outline btn-sm", "WhatsApp");
    mWa.href = waReminderHref(o);
    mWa.target = "_blank";
    mWa.rel = "noopener noreferrer";
    const mDel = el("button", "btn btn-outline btn-sm", "Delete");
    mDel.type = "button";
    mDel.addEventListener("click", () => deleteOrder(o.id, o.order_code));
    mAct.append(mUp, mWa, mDel);
    card.appendChild(mAct);
    mobile.appendChild(card);
  });

  document.getElementById("adminOrdersEmpty").hidden = filtered.length > 0;
  document.querySelector(".orders-table-wrap").hidden = filtered.length === 0;
}

function renderReviews() {
  const pendingCount = allReviews.filter((r) => !r.is_approved).length;
  document.getElementById("pendingReviewsCount").textContent = String(pendingCount);

  const grid = document.getElementById("adminReviewsGrid");
  grid.innerHTML = "";
  allReviews.forEach((r) => {
    const card = el("blockquote", "quote-card");
    const stars = el("div", "stars", "★".repeat(r.rating) + "☆".repeat(Math.max(0, 5 - r.rating)));
    const body = el("p", "", `“${r.comment}”`);
    const badge = el("span", `status-pill ${r.is_approved ? "status-paid" : "status-pending"}`, r.is_approved ? "Approved (Public)" : "Pending Approval");

    const footer = document.createElement("footer");
    const info = document.createElement("div");
    info.append(el("strong", "", r.name), el("span", "", `${r.shoot_type} • ${formatDate(r.created_at)}`));
    const acts = el("div", "row-actions");
    const togBtn = el("button", "tbl-btn pay", r.is_approved ? "Hide" : "Approve");
    togBtn.type = "button";
    togBtn.addEventListener("click", () => toggleReviewApproval(r.id, !r.is_approved));
    const delBtn = el("button", "tbl-btn del", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteReview(r.id, r.name));
    acts.append(togBtn, delBtn);
    footer.append(info, acts);

    card.append(badge, stars, body, footer);
    grid.appendChild(card);
  });

  document.getElementById("adminReviewsEmpty").hidden = allReviews.length > 0;
}

async function toggleReviewApproval(id, approve) {
  const { error } = await sbClient.from("reviews").update({ is_approved: approve }).eq("id", id);
  if (error) {
    showToast(`Failed: ${error.message}`);
    return;
  }
  showToast(approve ? "Review approved & published!" : "Review hidden from public site.");
  await refreshData();
}

async function deleteReview(id, name) {
  if (!window.confirm(`Delete review by "${name}"?`)) return;
  const { error } = await sbClient.from("reviews").delete().eq("id", id);
  if (error) {
    showToast(`Failed: ${error.message}`);
    return;
  }
  showToast("Review deleted.");
  await refreshData();
}

async function deleteOrder(id, code) {
  if (!window.confirm(`Delete order ${code}?`)) return;
  const { error } = await sbClient.from("orders").delete().eq("id", id);
  if (error) {
    showToast(`Failed: ${error.message}`);
    return;
  }
  showToast(`Deleted ${code}.`);
  await refreshData();
}

function initModal() {
  const modal = document.getElementById("paymentModal");
  const close = () => {
    modal.hidden = true;
    editingOrderId = null;
    document.body.style.overflow = "";
  };
  document.getElementById("payModalClose").addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.getElementById("payFullBtn").addEventListener("click", () => {
    const o = allOrders.find((x) => x.id === editingOrderId);
    if (!o) return;
    const total = Number(document.getElementById("modalTotalPrice").value || o.total_amount || 0);
    document.getElementById("modalAddAmount").value = String(Math.max(total - Number(o.amount_paid || 0), 0));
  });
  document.getElementById("recordPaymentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const o = allOrders.find((x) => x.id === editingOrderId);
    if (!o) return;
    const addAmt = Math.max(0, Number(document.getElementById("modalAddAmount").value) || 0);
    const total = Math.max(0, Number(document.getElementById("modalTotalPrice").value) || 0);
    const paid = Number(o.amount_paid || 0) + addAmt;
    const method = document.getElementById("modalMethod").value;
    let status = document.getElementById("modalStatus").value;
    if (total > 0 && paid >= total && status !== "Completed") status = "Paid in Full";
    else if (paid > 0 && status === "Pending") status = "Advance Paid";

    const { error } = await sbClient
      .from("orders")
      .update({
        total_amount: total,
        amount_paid: total > 0 ? Math.min(paid, total) : paid,
        payment_method: method,
        status,
      })
      .eq("id", o.id);

    if (error) {
      showToast(`Update failed: ${error.message}`);
      return;
    }
    close();
    showToast(`Updated ${o.order_code}!`);
    await refreshData();
  });
}

function openModal(id) {
  const o = allOrders.find((x) => x.id === id);
  if (!o) return;
  editingOrderId = id;
  document.getElementById("modalOrderTitle").textContent = `${o.order_code} — ${o.client_name}`;
  document.getElementById("modalOrderSub").textContent = `Paid: ${formatInr(o.amount_paid)} • Remaining: ${formatInr(o.remaining_balance)}`;
  document.getElementById("modalAddAmount").value = "0";
  document.getElementById("modalTotalPrice").value = String(o.total_amount || 0);
  document.getElementById("modalMethod").value = o.payment_method || "Google Pay";
  document.getElementById("modalStatus").value = o.status || "Pending";
  document.getElementById("paymentModal").hidden = false;
  document.body.style.overflow = "hidden";
}

function exportCsv() {
  if (!allOrders.length) {
    showToast("No orders to export.");
    return;
  }
  const headers = ["Order ID", "Client", "Phone", "Shoot Type", "Package", "Event Date", "Location", "Total", "Paid", "Remaining", "Method", "Status", "Notes"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = allOrders.map((o) =>
    [o.order_code, o.client_name, o.phone, o.shoot_type, o.package_name, o.event_date, o.location, o.total_amount, o.amount_paid, o.remaining_balance, o.payment_method, o.status, o.notes].map(esc).join(",")
  );
  const blob = new Blob(["\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "smiley_admin_orders.csv";
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("Exported CSV!");
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
