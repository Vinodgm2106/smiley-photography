/* ==========================================================================
   Smiley Photography — Customer Order Lookup (Strict Order ID + Phone Match)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  initMobileNav();

  const params = new URLSearchParams(window.location.search);
  const preCode = params.get("order");
  const prePhone = params.get("phone");
  if (preCode) document.getElementById("trackOrderCode").value = preCode.trim().toUpperCase();
  if (prePhone) document.getElementById("trackPhone").value = prePhone.trim();

  renderRecentLocalOrders();

  if (preCode && prePhone) {
    lookupOrder(normalizeOrderCode(preCode), prePhone.trim());
  }

  const form = document.getElementById("trackForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const orderCode = normalizeOrderCode(document.getElementById("trackOrderCode").value);
    const phone = document.getElementById("trackPhone").value.trim();
    if (!orderCode || !phone) return;
    await lookupOrder(orderCode, phone);
  });
});

function normalizeOrderCode(value) {
  return String(value || "").toUpperCase().replace(/\s+/g, "").trim();
}

function renderRecentLocalOrders() {
  const box = document.getElementById("recentOrdersBox");
  const list = document.getElementById("recentOrdersList");
  if (!box || !list) return;
  const receipts = loadLocalReceipts();
  if (!receipts.length) {
    box.hidden = true;
    return;
  }
  list.innerHTML = "";
  receipts.slice(0, 5).forEach((o) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recent-order-chip";
    btn.textContent = `${o.orderCode} • ${o.shootType} (${formatDate(o.eventDate)})`;
    btn.addEventListener("click", () => {
      document.getElementById("trackOrderCode").value = o.orderCode;
      document.getElementById("trackPhone").value = o.phone;
      lookupOrder(normalizeOrderCode(o.orderCode), o.phone);
    });
    list.appendChild(btn);
  });
  box.hidden = false;
}

function initMobileNav() {
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function normalizePhone10(value) {
  return String(value || "").replace(/\D/g, "").slice(-10);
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

function statusClass(status) {
  if (status === "Paid in Full" || status === "Completed") return "status-paid";
  if (status === "Advance Paid" || status === "Confirmed") return "status-partial";
  return "status-pending";
}

function loadLocalReceipts() {
  try {
    const key = window.SMILEY_CONFIG.localReceiptsKey;
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function lookupOrder(orderCode, phone) {
  const resultEl = document.getElementById("trackResult");
  const notFoundEl = document.getElementById("trackNotFound");
  resultEl.hidden = true;
  notFoundEl.hidden = true;

  let order = null;
  const sb = window.createSmileySupabase ? window.createSmileySupabase() : null;

  if (sb) {
    try {
      const { data, error } = await sb.rpc("track_order", {
        p_order_code: orderCode,
        p_phone: phone,
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        const row = data[0];
        order = {
          orderCode: row.order_code,
          clientName: row.client_name,
          shootType: row.shoot_type,
          packageName: row.package_name,
          eventDate: row.event_date,
          location: row.location,
          totalAmount: Number(row.total_amount || 0),
          amountPaid: Number(row.amount_paid || 0),
          remainingBalance: Number(row.remaining_balance || 0),
          paymentMethod: row.payment_method,
          status: row.status,
        };
      }
    } catch {
      /* fallback to local receipt lookup on same device */
    }
  }

  // Fallback to this customer's own receipt stored on their browser
  if (!order) {
    const tail = normalizePhone10(phone);
    order = loadLocalReceipts().find(
      (o) =>
        normalizeOrderCode(o.orderCode) === orderCode &&
        normalizePhone10(o.phone) === tail
    );
  }

  if (!order) {
    const msgEl = document.getElementById("trackNotFoundText");
    if (msgEl) {
      msgEl.innerHTML = sb
        ? 'Double-check your Order ID and phone number, or call Smiley Photography at <a href="tel:+917676342895" class="inline-gold-link">+91 76763 42895</a>.'
        : 'Orders booked on a different device (PC vs phone) will sync automatically once Supabase is connected. Call <a href="tel:+917676342895" class="inline-gold-link">+91 76763 42895</a> for instant confirmation.';
    }
    notFoundEl.hidden = false;
    return;
  }

  const total = Number(order.totalAmount || 0);
  const paid = Number(order.amountPaid || 0);
  const rem = Math.max(total - paid, 0);

  document.getElementById("resCode").textContent = order.orderCode;
  document.getElementById("resName").textContent = order.clientName;
  document.getElementById("resShoot").textContent = order.shootType;
  document.getElementById("resDate").textContent = formatDate(order.eventDate);
  document.getElementById("resLocation").textContent = order.location || "TBD";
  document.getElementById("resPackage").textContent = order.packageName || "-";
  document.getElementById("resMethod").textContent = order.paymentMethod || "Pending";
  document.getElementById("resTotal").textContent = total > 0 ? formatInr(total) : "TBD";
  document.getElementById("resPaid").textContent = formatInr(paid);
  document.getElementById("resRem").textContent = total > 0 ? formatInr(rem) : "TBD";

  const statusPill = document.getElementById("resStatus");
  statusPill.textContent = order.status || "Pending";
  statusPill.className = `status-pill ${statusClass(order.status)}`;

  const payBtn = document.getElementById("resPayBtn");
  if (rem > 0) {
    payBtn.href = `payments.html?order=${encodeURIComponent(order.orderCode)}&amount=${encodeURIComponent(rem)}`;
    payBtn.hidden = false;
  } else {
    payBtn.hidden = total > 0;
    payBtn.href = `payments.html?order=${encodeURIComponent(order.orderCode)}`;
  }

  resultEl.hidden = false;
}
