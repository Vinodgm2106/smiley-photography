/* ==========================================================================
   Smiley Photography — Order Bookings & Payments Ledger Logic
   ========================================================================== */

const BOOKINGS_CONFIG = {
  brandName: "Smiley Photography",
  // Replace with your verified UPI ID anytime (e.g., yourname@okicici / number@ybl)
  upiId: "7676342895@ybl",
  ordersStorageKey: "smiley_photography_orders_v1",
};

let activeStatusFilter = "All";
let editingOrderId = null;

document.addEventListener("DOMContentLoaded", () => {
  initYear();
  initMobileNav();
  initFiltersAndSearch();
  initPaymentControls();
  initPaymentModal();
  renderAll();
});

function initYear() {
  const el = document.getElementById("year");
  if (el) el.textContent = String(new Date().getFullYear());
}

function initMobileNav() {
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  links.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    });
  });
}

function loadOrders() {
  try {
    const raw = localStorage.getItem(BOOKINGS_CONFIG.ordersStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  try {
    localStorage.setItem(BOOKINGS_CONFIG.ordersStorageKey, JSON.stringify(list));
  } catch {
    /* ignore storage quota issues */
  }
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatDate(iso) {
  if (!iso) return "TBD";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function computeStatus(order) {
  const total = Number(order.totalAmount || 0);
  const paid = Number(order.amountPaid || 0);
  const remaining = Math.max(total - paid, 0);
  if (total > 0 && remaining === 0) return "Paid in Full";
  if (paid > 0) return "Advance Paid";
  return "Pending";
}

function statusClass(status) {
  if (status === "Paid in Full") return "status-paid";
  if (status === "Advance Paid") return "status-partial";
  return "status-pending";
}

function getFilteredOrders(orders) {
  const searchEl = document.getElementById("orderSearch");
  const q = searchEl ? searchEl.value.trim().toLowerCase() : "";

  return orders.filter((o) => {
    const status = computeStatus(o);
    if (activeStatusFilter !== "All" && status !== activeStatusFilter) return false;
    if (!q) return true;
    const hay = `${o.orderCode} ${o.clientName} ${o.phone} ${o.shootType} ${o.eventDate} ${o.location} ${o.packageName}`.toLowerCase();
    return hay.includes(q);
  });
}

function renderAll() {
  const all = loadOrders();
  const filtered = getFilteredOrders(all);

  renderKpis(all);
  renderTable(filtered);
  renderMobileCards(filtered);
  renderOrderDropdown(all);
  updateUpiLinks();

  const emptyEl = document.getElementById("ordersEmpty");
  const tableWrap = document.querySelector(".orders-table-wrap");
  const hasRows = filtered.length > 0;
  if (emptyEl) emptyEl.hidden = hasRows;
  if (tableWrap) tableWrap.hidden = !hasRows;
}

function renderKpis(orders) {
  const totalVal = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const totalPaid = orders.reduce((s, o) => s + Number(o.amountPaid || 0), 0);
  const totalRem = orders.reduce((s, o) => s + Math.max(Number(o.totalAmount || 0) - Number(o.amountPaid || 0), 0), 0);
  const pendingCount = orders.filter((o) => computeStatus(o) !== "Paid in Full").length;
  const pct = totalVal > 0 ? Math.round((totalPaid / totalVal) * 100) : 0;

  document.getElementById("kpiOrders").textContent = String(orders.length);
  document.getElementById("kpiPendingCount").textContent = `${pendingCount} with balance due`;
  document.getElementById("kpiTotal").textContent = formatInr(totalVal);
  document.getElementById("kpiPaid").textContent = formatInr(totalPaid);
  document.getElementById("kpiPct").textContent = `${pct}% collected`;
  document.getElementById("kpiRemaining").textContent = formatInr(totalRem);
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderTable(orders) {
  const tbody = document.getElementById("ordersTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  orders.forEach((o) => {
    const total = Number(o.totalAmount || 0);
    const paid = Number(o.amountPaid || 0);
    const remaining = Math.max(total - paid, 0);
    const status = computeStatus(o);

    const tr = document.createElement("tr");

    tr.appendChild(createEl("td", "mono-cell", o.orderCode || "-"));

    const clientTd = document.createElement("td");
    clientTd.appendChild(createEl("strong", "", o.clientName));
    clientTd.appendChild(createEl("div", "cell-sub", o.phone || ""));
    tr.appendChild(clientTd);

    const shootTd = document.createElement("td");
    shootTd.appendChild(createEl("span", "", o.shootType));
    shootTd.appendChild(createEl("div", "cell-sub", o.packageName || ""));
    tr.appendChild(shootTd);

    const dateTd = document.createElement("td");
    dateTd.appendChild(createEl("span", "", formatDate(o.eventDate)));
    dateTd.appendChild(createEl("div", "cell-sub", o.location || ""));
    tr.appendChild(dateTd);

    tr.appendChild(createEl("td", "", total > 0 ? formatInr(total) : "TBD"));
    tr.appendChild(createEl("td", "paid-cell", formatInr(paid)));
    tr.appendChild(createEl("td", remaining > 0 ? "rem-cell" : "paid-cell", total > 0 ? formatInr(remaining) : "TBD"));
    tr.appendChild(createEl("td", "", o.paymentMethod || "Pending"));

    const statusTd = document.createElement("td");
    statusTd.appendChild(createEl("span", `status-pill ${statusClass(status)}`, status));
    tr.appendChild(statusTd);

    const actTd = document.createElement("td");
    const actWrap = createEl("div", "row-actions");
    const payBtn = createEl("button", "tbl-btn pay", "Pay / Update");
    payBtn.type = "button";
    payBtn.addEventListener("click", () => openPaymentModal(o.id));
    const delBtn = createEl("button", "tbl-btn del", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteOrder(o.id, o.clientName));
    actWrap.appendChild(payBtn);
    actWrap.appendChild(delBtn);
    actTd.appendChild(actWrap);
    tr.appendChild(actTd);

    tbody.appendChild(tr);
  });
}

function renderMobileCards(orders) {
  const wrap = document.getElementById("ordersMobileList");
  if (!wrap) return;
  wrap.innerHTML = "";

  orders.forEach((o) => {
    const total = Number(o.totalAmount || 0);
    const paid = Number(o.amountPaid || 0);
    const remaining = Math.max(total - paid, 0);
    const status = computeStatus(o);

    const card = createEl("article", "order-m-card");
    const head = createEl("div", "order-m-head");
    const left = document.createElement("div");
    left.appendChild(createEl("span", "mono-cell", o.orderCode));
    left.appendChild(createEl("h3", "", o.clientName));
    left.appendChild(createEl("p", "cell-sub", `${o.phone} • ${o.shootType}`));
    head.appendChild(left);
    head.appendChild(createEl("span", `status-pill ${statusClass(status)}`, status));
    card.appendChild(head);

    const meta = createEl("div", "order-m-meta");
    meta.appendChild(createEl("span", "", `Date: ${formatDate(o.eventDate)}`));
    meta.appendChild(createEl("span", "", `Venue: ${o.location || "TBD"}`));
    meta.appendChild(createEl("span", "", `Method: ${o.paymentMethod || "Pending"}`));
    card.appendChild(meta);

    const nums = createEl("div", "order-m-nums");
    const n1 = createEl("div");
    n1.appendChild(createEl("small", "", "Total"));
    n1.appendChild(createEl("strong", "", total > 0 ? formatInr(total) : "TBD"));
    const n2 = createEl("div");
    n2.appendChild(createEl("small", "", "Paid"));
    n2.appendChild(createEl("strong", "paid-cell", formatInr(paid)));
    const n3 = createEl("div");
    n3.appendChild(createEl("small", "", "Remaining"));
    n3.appendChild(createEl("strong", remaining > 0 ? "rem-cell" : "paid-cell", total > 0 ? formatInr(remaining) : "TBD"));
    nums.appendChild(n1);
    nums.appendChild(n2);
    nums.appendChild(n3);
    card.appendChild(nums);

    const actions = createEl("div", "order-m-actions");
    const payBtn = createEl("button", "btn btn-gold btn-sm", "Pay / Update");
    payBtn.type = "button";
    payBtn.addEventListener("click", () => openPaymentModal(o.id));
    const delBtn = createEl("button", "btn btn-outline btn-sm", "Delete");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => deleteOrder(o.id, o.clientName));
    actions.appendChild(payBtn);
    actions.appendChild(delBtn);
    card.appendChild(actions);

    wrap.appendChild(card);
  });
}

function initFiltersAndSearch() {
  const buttons = Array.from(document.querySelectorAll("[data-status-filter]"));
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStatusFilter = btn.dataset.statusFilter;
      buttons.forEach((b) => b.classList.toggle("active", b === btn));
      renderAll();
    });
  });

  const search = document.getElementById("orderSearch");
  if (search) search.addEventListener("input", renderAll);

  const exportBtn = document.getElementById("exportCsvBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", exportOrdersCsv);
  }
}

function deleteOrder(id, name) {
  if (!window.confirm(`Delete order for "${name}"?`)) return;
  const updated = loadOrders().filter((o) => o.id !== id);
  saveOrders(updated);
  renderAll();
  showToast("Order deleted.");
}

function exportOrdersCsv() {
  const orders = loadOrders();
  if (!orders.length) {
    showToast("No orders to export yet.");
    return;
  }
  const headers = ["Order ID", "Client Name", "Phone", "Shoot Type", "Package", "Event Date", "Location", "Total", "Paid", "Remaining", "Method", "Status", "Notes"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = orders.map((o) => {
    const total = Number(o.totalAmount || 0);
    const paid = Number(o.amountPaid || 0);
    const rem = Math.max(total - paid, 0);
    return [o.orderCode, o.clientName, o.phone, o.shootType, o.packageName, o.eventDate, o.location, total, paid, rem, o.paymentMethod, computeStatus(o), o.notes].map(esc).join(",");
  });
  const csv = "\uFEFF" + [headers.map(esc).join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "smiley_photography_orders.csv";
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("Exported orders CSV!");
}

/* ---------- Payment Methods & UPI Link Builder ---------- */
function renderOrderDropdown(orders) {
  const select = document.getElementById("payOrderSelect");
  if (!select) return;
  const prev = select.value;
  select.innerHTML = `<option value="">-- Select a booking (optional) --</option>`;
  orders.forEach((o) => {
    const total = Number(o.totalAmount || 0);
    const rem = Math.max(total - Number(o.amountPaid || 0), 0);
    const opt = document.createElement("option");
    opt.value = o.id;
    opt.textContent = `${o.orderCode} — ${o.clientName} (${total > 0 ? `Due ${formatInr(rem)}` : "Custom Quote"})`;
    select.appendChild(opt);
  });
  if (orders.some((o) => o.id === prev)) select.value = prev;
}

function updateUpiLinks() {
  const amtInput = document.getElementById("payAmountInput");
  const select = document.getElementById("payOrderSelect");
  const amount = Math.max(0, Number(amtInput ? amtInput.value : 0) || 0);
  const note = select && select.value ? `Smiley Order Payment` : `Smiley Photography Booking`;
  const params = new URLSearchParams({
    pa: BOOKINGS_CONFIG.upiId,
    pn: BOOKINGS_CONFIG.brandName,
    cu: "INR",
    tn: note,
  });
  if (amount > 0) params.set("am", String(amount));

  const href = `upi://pay?${params.toString()}`;
  document.querySelectorAll(".upi-launch-btn").forEach((btn) => {
    btn.href = href;
  });
}

function initPaymentControls() {
  const upiText = document.getElementById("studioUpiText");
  if (upiText) upiText.textContent = BOOKINGS_CONFIG.upiId;

  const copyUpiBtn = document.getElementById("copyUpiBtn");
  if (copyUpiBtn) {
    copyUpiBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(BOOKINGS_CONFIG.upiId);
        showToast("UPI ID copied!");
      } catch {
        showToast("Copy unavailable — copy manually.");
      }
    });
  }

  const select = document.getElementById("payOrderSelect");
  const amtInput = document.getElementById("payAmountInput");
  if (select) {
    select.addEventListener("change", () => {
      const order = loadOrders().find((o) => o.id === select.value);
      if (order && amtInput) {
        const rem = Math.max(Number(order.totalAmount || 0) - Number(order.amountPaid || 0), 0);
        if (rem > 0) amtInput.value = String(rem);
      }
      updateUpiLinks();
    });
  }
  if (amtInput) amtInput.addEventListener("input", updateUpiLinks);

  const cardBtn = document.getElementById("recordCardBtn");
  if (cardBtn) {
    cardBtn.addEventListener("click", () => {
      const selectedId = select && select.value;
      const orders = loadOrders();
      const targetId = selectedId || (orders[0] && orders[0].id);
      if (!targetId) {
        showToast("Confirm an order first to record a card payment.");
        return;
      }
      openPaymentModal(targetId, "Card");
    });
  }
}

/* ---------- Record Payment Modal ---------- */
function initPaymentModal() {
  const modal = document.getElementById("paymentModal");
  const closeBtn = document.getElementById("payModalClose");
  const form = document.getElementById("recordPaymentForm");
  const payFullBtn = document.getElementById("payFullBtn");

  const closeModal = () => {
    modal.hidden = true;
    editingOrderId = null;
    document.body.style.overflow = "";
  };

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeModal();
  });

  if (payFullBtn) {
    payFullBtn.addEventListener("click", () => {
      const order = loadOrders().find((o) => o.id === editingOrderId);
      if (!order) return;
      const total = Number(document.getElementById("modalTotalPrice").value || order.totalAmount || 0);
      const rem = Math.max(total - Number(order.amountPaid || 0), 0);
      document.getElementById("modalAddAmount").value = String(rem);
    });
  }

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const orders = loadOrders();
      const idx = orders.findIndex((o) => o.id === editingOrderId);
      if (idx === -1) return;

      const addAmt = Math.max(0, Number(document.getElementById("modalAddAmount").value) || 0);
      const method = document.getElementById("modalMethod").value;
      const customTotalInput = document.getElementById("modalTotalPrice");
      const newTotal = customTotalInput && !document.getElementById("modalTotalWrap").hidden
        ? Math.max(0, Number(customTotalInput.value) || 0)
        : Number(orders[idx].totalAmount || 0);

      const newPaid = Number(orders[idx].amountPaid || 0) + addAmt;
      orders[idx].totalAmount = newTotal;
      orders[idx].amountPaid = newTotal > 0 ? Math.min(newPaid, newTotal) : newPaid;
      orders[idx].remainingBalance = Math.max(newTotal - orders[idx].amountPaid, 0);
      orders[idx].paymentMethod = method;
      orders[idx].status = computeStatus(orders[idx]);

      saveOrders(orders);
      closeModal();
      renderAll();
      showToast(`Payment saved for ${orders[idx].orderCode}!`);
    });
  }
}

function openPaymentModal(orderId, defaultMethod) {
  const order = loadOrders().find((o) => o.id === orderId);
  if (!order) return;
  editingOrderId = orderId;

  const modal = document.getElementById("paymentModal");
  const total = Number(order.totalAmount || 0);
  const paid = Number(order.amountPaid || 0);
  const rem = Math.max(total - paid, 0);

  document.getElementById("modalOrderTitle").textContent = `${order.orderCode} — ${order.clientName}`;
  document.getElementById("modalOrderSub").textContent = `Total: ${total > 0 ? formatInr(total) : "TBD"} • Paid: ${formatInr(paid)} • Remaining: ${total > 0 ? formatInr(rem) : "TBD"}`;
  document.getElementById("modalAddAmount").value = rem > 0 ? String(rem) : "0";
  document.getElementById("modalMethod").value = defaultMethod || (order.paymentMethod && order.paymentMethod !== "Pending" ? order.paymentMethod : "Google Pay");

  const totalWrap = document.getElementById("modalTotalWrap");
  const totalInput = document.getElementById("modalTotalPrice");
  totalWrap.hidden = total > 0;
  totalInput.value = String(total);

  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
