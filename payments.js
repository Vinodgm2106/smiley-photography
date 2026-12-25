/* ==========================================================================
   Smiley Photography — Dedicated Payments Page Logic
   ========================================================================== */

const PAYMENTS_CONFIG = {
  brandName: "Smiley Photography",
  // Replace with your verified UPI ID anytime (e.g., name@okicici / number@ybl)
  upiId: "7676342895@ybl",
  ordersStorageKey: "smiley_photography_orders_v1",
};

let editingOrderId = null;

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  initMobileNav();
  initPaymentControls();
  initPaymentModal();
  renderPaymentsView();
  window.addEventListener("pageshow", renderPaymentsView);
});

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
    const raw = localStorage.getItem(PAYMENTS_CONFIG.ordersStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  try {
    localStorage.setItem(PAYMENTS_CONFIG.ordersStorageKey, JSON.stringify(list));
  } catch {
    /* ignore storage quota issues */
  }
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function computeStatus(order) {
  const total = Number(order.totalAmount || 0);
  const paid = Number(order.amountPaid || 0);
  const rem = Math.max(total - paid, 0);
  if (total > 0 && rem === 0) return "Paid in Full";
  if (paid > 0) return "Advance Paid";
  return "Pending";
}

function renderPaymentsView() {
  const orders = loadOrders();
  const totalPaid = orders.reduce((s, o) => s + Number(o.amountPaid || 0), 0);
  const totalRem = orders.reduce((s, o) => s + Math.max(Number(o.totalAmount || 0) - Number(o.amountPaid || 0), 0), 0);
  const pendingOrders = orders.filter((o) => computeStatus(o) !== "Paid in Full").length;
  const fullCount = orders.filter((o) => computeStatus(o) === "Paid in Full").length;

  document.getElementById("payPendingOrders").textContent = String(pendingOrders);
  document.getElementById("payTotalPaid").textContent = formatInr(totalPaid);
  document.getElementById("payTotalRem").textContent = formatInr(totalRem);
  document.getElementById("payFullCount").textContent = String(fullCount);

  const select = document.getElementById("payOrderSelect");
  const prev = select.value;
  const params = new URLSearchParams(window.location.search);
  const urlOrderId = params.get("order");

  select.innerHTML = `<option value="">-- Select a booking (optional) --</option>`;
  orders.forEach((o) => {
    const total = Number(o.totalAmount || 0);
    const rem = Math.max(total - Number(o.amountPaid || 0), 0);
    const opt = document.createElement("option");
    opt.value = o.id;
    opt.textContent = `${o.orderCode} — ${o.clientName} (${total > 0 ? `Due ${formatInr(rem)}` : "Custom Quote"})`;
    select.appendChild(opt);
  });

  if (prev && orders.some((o) => o.id === prev)) {
    select.value = prev;
  } else if (urlOrderId && orders.some((o) => o.id === urlOrderId)) {
    select.value = urlOrderId;
    const o = orders.find((x) => x.id === urlOrderId);
    const rem = Math.max(Number(o.totalAmount || 0) - Number(o.amountPaid || 0), 0);
    if (rem > 0) document.getElementById("payAmountInput").value = String(rem);
  }

  updateUpiLinks();
}

function updateUpiLinks() {
  const amtInput = document.getElementById("payAmountInput");
  const select = document.getElementById("payOrderSelect");
  const amount = Math.max(0, Number(amtInput.value) || 0);
  const params = new URLSearchParams({
    pa: PAYMENTS_CONFIG.upiId,
    pn: PAYMENTS_CONFIG.brandName,
    cu: "INR",
    tn: select.value ? "Smiley Order Payment" : "Smiley Photography Booking",
  });
  if (amount > 0) params.set("am", String(amount));
  const href = `upi://pay?${params.toString()}`;
  document.querySelectorAll(".upi-launch-btn").forEach((btn) => {
    btn.href = href;
  });
}

function initPaymentControls() {
  document.getElementById("studioUpiText").textContent = PAYMENTS_CONFIG.upiId;
  document.getElementById("copyUpiBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(PAYMENTS_CONFIG.upiId);
      showToast("UPI ID copied!");
    } catch {
      showToast("Copy unavailable — copy manually.");
    }
  });

  const select = document.getElementById("payOrderSelect");
  const amtInput = document.getElementById("payAmountInput");
  select.addEventListener("change", () => {
    const order = loadOrders().find((o) => o.id === select.value);
    if (order) {
      const rem = Math.max(Number(order.totalAmount || 0) - Number(order.amountPaid || 0), 0);
      if (rem > 0) amtInput.value = String(rem);
    }
    updateUpiLinks();
  });
  amtInput.addEventListener("input", updateUpiLinks);

  document.getElementById("recordCardBtn").addEventListener("click", () => {
    const orders = loadOrders();
    const targetId = select.value || (orders[0] && orders[0].id);
    if (!targetId) {
      showToast("Confirm an order first under Confirm Orders.");
      return;
    }
    openPaymentModal(targetId, "Card");
  });
}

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

  closeBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeModal();
  });

  payFullBtn.addEventListener("click", () => {
    const order = loadOrders().find((o) => o.id === editingOrderId);
    if (!order) return;
    const total = Number(document.getElementById("modalTotalPrice").value || order.totalAmount || 0);
    document.getElementById("modalAddAmount").value = String(Math.max(total - Number(order.amountPaid || 0), 0));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.id === editingOrderId);
    if (idx === -1) return;

    const addAmt = Math.max(0, Number(document.getElementById("modalAddAmount").value) || 0);
    const method = document.getElementById("modalMethod").value;
    const totalWrap = document.getElementById("modalTotalWrap");
    const newTotal = !totalWrap.hidden
      ? Math.max(0, Number(document.getElementById("modalTotalPrice").value) || 0)
      : Number(orders[idx].totalAmount || 0);

    const newPaid = Number(orders[idx].amountPaid || 0) + addAmt;
    orders[idx].totalAmount = newTotal;
    orders[idx].amountPaid = newTotal > 0 ? Math.min(newPaid, newTotal) : newPaid;
    orders[idx].remainingBalance = Math.max(newTotal - orders[idx].amountPaid, 0);
    orders[idx].paymentMethod = method;
    orders[idx].status = computeStatus(orders[idx]);

    saveOrders(orders);
    closeModal();
    renderPaymentsView();
    showToast(`Payment saved for ${orders[idx].orderCode}!`);
  });
}

function openPaymentModal(orderId, defaultMethod) {
  const order = loadOrders().find((o) => o.id === orderId);
  if (!order) return;
  editingOrderId = orderId;

  const total = Number(order.totalAmount || 0);
  const paid = Number(order.amountPaid || 0);
  const rem = Math.max(total - paid, 0);

  document.getElementById("modalOrderTitle").textContent = `${order.orderCode} — ${order.clientName}`;
  document.getElementById("modalOrderSub").textContent = `Total: ${total > 0 ? formatInr(total) : "TBD"} • Paid: ${formatInr(paid)} • Remaining: ${total > 0 ? formatInr(rem) : "TBD"}`;
  document.getElementById("modalAddAmount").value = rem > 0 ? String(rem) : "0";
  document.getElementById("modalMethod").value = defaultMethod || "Google Pay";

  const totalWrap = document.getElementById("modalTotalWrap");
  totalWrap.hidden = total > 0;
  document.getElementById("modalTotalPrice").value = String(total);

  document.getElementById("paymentModal").hidden = false;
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
