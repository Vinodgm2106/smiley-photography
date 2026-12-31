/* ==========================================================================
   Smiley Photography — Dedicated Confirm Orders Page Logic
   ========================================================================== */

const ORDER_CONFIG = {
  ordersStorageKey: "smiley_photography_orders_v1",
  shortlistStorageKey: "smiley_photography_shortlist_v1",
  packagePrices: {
    "Soft Glow Session (₹18,000+)": 18000,
    "Signature Story (₹45,000+)": 45000,
    "Royal Heritage (₹1,25,000+)": 125000,
    "Custom Quote": 0,
  },
};

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  initMobileNav();
  initOrderForm();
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
    const raw = localStorage.getItem(ORDER_CONFIG.ordersStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  try {
    localStorage.setItem(ORDER_CONFIG.ordersStorageKey, JSON.stringify(list));
  } catch {
    /* ignore storage quota issues */
  }
}

function loadShortlist() {
  try {
    const raw = localStorage.getItem(ORDER_CONFIG.shortlistStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function nextOrderCode(orders) {
  const year = new Date().getFullYear();
  const maxNum = orders.reduce((acc, item) => {
    const match = String(item.orderCode || "").match(/(\d+)$/);
    return match ? Math.max(acc, Number(match[1])) : acc;
  }, 0);
  return `SP-${year}-${String(maxNum + 1).padStart(3, "0")}`;
}

function formatInr(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

function formatIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function initOrderForm() {
  const form = document.getElementById("bookingForm");
  const clientName = document.getElementById("clientName");
  const clientPhone = document.getElementById("clientPhone");
  const shootType = document.getElementById("shootType");
  const eventDate = document.getElementById("eventDate");
  const location = document.getElementById("location");
  const packageType = document.getElementById("packageType");
  const advancePaid = document.getElementById("advancePaid");
  const paymentMethod = document.getElementById("paymentMethod");
  const notes = document.getElementById("notes");
  const confirmBox = document.getElementById("orderConfirmBox");
  const confirmTitle = document.getElementById("confirmOrderTitle");
  const confirmMeta = document.getElementById("confirmOrderMeta");
  const favCountEl = document.getElementById("orderFavCount");

  // Pre-fill shoot/package from URL query string (e.g., from Packages cards)
  const params = new URLSearchParams(window.location.search);
  const reqShoot = params.get("shoot");
  const reqPkg = params.get("package");
  if (reqShoot && Array.from(shootType.options).some((o) => o.value === reqShoot)) {
    shootType.value = reqShoot;
  }
  if (reqPkg && Array.from(packageType.options).some((o) => o.value === reqPkg)) {
    packageType.value = reqPkg;
  }

  const syncFavCount = () => {
    const list = loadShortlist();
    if (favCountEl) favCountEl.textContent = String(list.length);
  };
  syncFavCount();
  window.addEventListener("pageshow", syncFavCount);

  const defaultDate = new Date(Date.now() + 30 * 86400000);
  defaultDate.setHours(0, 0, 0, 0);
  initCalendarPicker(defaultDate, eventDate);

  const getAmounts = () => {
    const total = ORDER_CONFIG.packagePrices[packageType.value] ?? 0;
    const paidRaw = Math.max(0, Number(advancePaid.value) || 0);
    const paid = total > 0 ? Math.min(paidRaw, total) : paidRaw;
    const remaining = Math.max(total - paid, 0);
    return { total, paid, remaining };
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = clientName.value.trim();
    const phone = clientPhone.value.trim();
    if (!name || !phone) {
      showToast("Please enter your name and phone number.");
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const { total, paid, remaining } = getAmounts();
    const orders = loadOrders();
    // Use random suffix when saving remotely to prevent duplicate codes across concurrent customers
    const orderCode = window.createSmileySupabase && window.createSmileySupabase()
      ? `SP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
      : nextOrderCode(orders);
    const methodVal = paymentMethod.value;
    const status =
      paid > 0
        ? "Advance Paid"
        : "Pending";

    const inspirations = loadShortlist().map((i) => ({ label: i.label, url: i.url }));
    const newOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderCode,
      clientName: name,
      phone,
      shootType: shootType.value,
      eventDate: eventDate.value,
      location: location.value.trim() || "TBD",
      packageName: packageType.value,
      totalAmount: total,
      amountPaid: paid,
      remainingBalance: remaining,
      paymentMethod: paid > 0 && methodVal === "Pending" ? "UPI" : methodVal,
      status,
      notes: notes.value.trim(),
      inspirations,
      createdAt: new Date().toISOString(),
    };

    // 1. Save to Supabase PostgreSQL (if configured — strict RLS INSERT only)
    const sb = window.createSmileySupabase ? window.createSmileySupabase() : null;
    if (sb) {
      const { error } = await sb.from("orders").insert({
        order_code: newOrder.orderCode,
        client_name: newOrder.clientName,
        phone: newOrder.phone,
        shoot_type: newOrder.shootType,
        package_name: newOrder.packageName,
        event_date: newOrder.eventDate,
        location: newOrder.location,
        total_amount: newOrder.totalAmount,
        amount_paid: newOrder.amountPaid,
        payment_method: newOrder.paymentMethod,
        status: newOrder.status,
        notes: newOrder.notes,
        inspirations: newOrder.inspirations,
      });
      if (error) {
        if (submitBtn) submitBtn.disabled = false;
        showToast(`Could not submit order: ${error.message}`);
        return;
      }
    }

    // 2. Mirror to private Google Sheets webhook (if configured)
    if (window.sendToGoogleSheets) {
      await window.sendToGoogleSheets(newOrder);
    }

    // 3. Store personal receipt locally so customer can check their own order immediately
    orders.unshift(newOrder);
    saveOrders(orders);

    const trackLink = document.getElementById("trackOrderLink");
    const payLink = document.getElementById("payOrderLink");
    const codeEl = document.getElementById("confirmOrderCode");
    const phoneEl = document.getElementById("confirmOrderPhone");
    const copyIdBtn = document.getElementById("copyOrderIdBtn");
    const copyIdActionBtn = document.getElementById("copyOrderIdActionBtn");
    const copyBothBtn = document.getElementById("copyIdPhoneBtn");

    if (codeEl) codeEl.textContent = orderCode;
    if (phoneEl) phoneEl.textContent = phone;
    if (copyIdBtn) {
      copyIdBtn.onclick = () => copyText(orderCode, `Copied Order ID: ${orderCode}`);
    }
    if (copyIdActionBtn) {
      copyIdActionBtn.onclick = () => copyText(orderCode, `Copied Order ID: ${orderCode}`);
    }
    if (copyBothBtn) {
      copyBothBtn.onclick = () =>
        copyText(`Order ID: ${orderCode}\nPhone: ${phone}`, "Copied Order ID & Phone!");
    }
    if (trackLink) {
      trackLink.href = `track-order.html?order=${encodeURIComponent(orderCode)}&phone=${encodeURIComponent(phone)}`;
    }
    if (payLink) {
      payLink.href = remaining > 0
        ? `payments.html?order=${encodeURIComponent(orderCode)}&amount=${encodeURIComponent(remaining)}`
        : `payments.html?order=${encodeURIComponent(orderCode)}`;
    }

    confirmTitle.textContent = `Order Confirmed!`;
    confirmMeta.textContent = `${name} • Paid ${formatInr(paid)} • Remaining ${total > 0 ? formatInr(remaining) : "TBD"}`;
    confirmBox.hidden = false;
    confirmBox.scrollIntoView({ behavior: "smooth", block: "center" });

    clientName.value = "";
    clientPhone.value = "";
    location.value = "";
    advancePaid.value = "0";
    paymentMethod.value = "Pending";
    notes.value = "";
    if (submitBtn) submitBtn.disabled = false;
    showToast(`Order ${orderCode} confirmed!`);
  });
}

function initCalendarPicker(initialDate, hiddenInput) {
  const display = document.getElementById("eventDateDisplay");
  const toggleBtn = document.getElementById("dateToggleBtn");
  const popover = document.getElementById("calendarPopover");
  const monthLabel = document.getElementById("calMonthLabel");
  const daysGrid = document.getElementById("calDays");
  const prevBtn = document.getElementById("calPrev");
  const nextBtn = document.getElementById("calNext");
  const todayBtn = document.getElementById("calTodayBtn");
  const nextMonthBtn = document.getElementById("calNextMonthBtn");
  const closeBtn = document.getElementById("calCloseBtn");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let selectedDate = new Date(initialDate);
  let viewYear = selectedDate.getFullYear();
  let viewMonth = selectedDate.getMonth();

  const applyDate = (d) => {
    selectedDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    viewYear = selectedDate.getFullYear();
    viewMonth = selectedDate.getMonth();
    hiddenInput.value = formatIsoDate(selectedDate);
    display.value = selectedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    hiddenInput.dispatchEvent(new Event("change"));
  };

  const renderCalendar = () => {
    monthLabel.textContent = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
    daysGrid.innerHTML = "";
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (let i = 0; i < firstWeekday; i += 1) {
      daysGrid.appendChild(document.createElement("span"));
    }

    for (let day = 1; day <= totalDays; day += 1) {
      const cellDate = new Date(viewYear, viewMonth, day);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(day);
      if (cellDate < today) btn.disabled = true;
      if (cellDate.getTime() === today.getTime()) btn.classList.add("is-today");
      if (cellDate.getTime() === selectedDate.getTime()) btn.classList.add("is-selected");
      btn.addEventListener("click", () => {
        applyDate(cellDate);
        closePopover();
      });
      daysGrid.appendChild(btn);
    }
  };

  const openPopover = () => {
    renderCalendar();
    popover.hidden = false;
    display.setAttribute("aria-expanded", "true");
  };

  const closePopover = () => {
    popover.hidden = true;
    display.setAttribute("aria-expanded", "false");
  };

  const togglePopover = () => (popover.hidden ? openPopover() : closePopover());

  display.addEventListener("click", togglePopover);
  toggleBtn.addEventListener("click", togglePopover);
  prevBtn.addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });
  nextBtn.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });
  todayBtn.addEventListener("click", () => {
    applyDate(today);
    renderCalendar();
    closePopover();
  });
  nextMonthBtn.addEventListener("click", () => {
    applyDate(new Date(today.getFullYear(), today.getMonth() + 1, today.getDate()));
    renderCalendar();
    closePopover();
  });
  closeBtn.addEventListener("click", closePopover);
  document.addEventListener("click", (e) => {
    if (!popover.hidden && !e.target.closest(".date-field")) closePopover();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) closePopover();
  });

  applyDate(initialDate);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg);
  } catch {
    // Fallback for older mobile browsers / HTTP preview
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(okMsg);
    } catch {
      showToast("Select and copy manually.");
    }
    ta.remove();
  }
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
