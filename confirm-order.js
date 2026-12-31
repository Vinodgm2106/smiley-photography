/* ==========================================================================
   Smiley Photography — Dedicated Confirm Orders Page (Multi-Category Dropdown)
   ========================================================================== */

const DEFAULT_CATEGORY_PRICES = {
  "Candid": 20000,
  "Pre-Wedding": 45000,
  "Wedding": 125000,
  "Maternity": 18000,
  "Cinematic Reels": 25000,
};

function cfg() {
  return window.SMILEY_CONFIG || {};
}

function getCategoryPrices() {
  return cfg().shootCategoryPrices || DEFAULT_CATEGORY_PRICES;
}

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
    const key = cfg().localReceiptsKey || "smiley_photography_orders_v1";
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  try {
    const key = cfg().localReceiptsKey || "smiley_photography_orders_v1";
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* ignore storage quota issues */
  }
}

function loadShortlist() {
  try {
    const key = cfg().shortlistStorageKey || "smiley_photography_shortlist_v1";
    const raw = localStorage.getItem(key);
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

function normalizeCategoryName(raw) {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "candid") return "Candid";
  if (val === "pre-wedding" || val === "prewedding") return "Pre-Wedding";
  if (val === "wedding") return "Wedding";
  if (val === "maternity") return "Maternity";
  if (val === "reels" || val === "cinematic" || val === "cinematic reels") return "Cinematic Reels";
  return "";
}

function initOrderForm() {
  const form = document.getElementById("bookingForm");
  const clientName = document.getElementById("clientName");
  const clientPhone = document.getElementById("clientPhone");
  const shootCheckboxes = Array.from(document.querySelectorAll('input[name="shootTypes"]'));
  const eventDate = document.getElementById("eventDate");
  const location = document.getElementById("location");
  const advancePaid = document.getElementById("advancePaid");
  const paymentMethod = document.getElementById("paymentMethod");
  const notes = document.getElementById("notes");
  const confirmBox = document.getElementById("orderConfirmBox");
  const confirmTitle = document.getElementById("confirmOrderTitle");
  const confirmMeta = document.getElementById("confirmOrderMeta");
  const favCountEl = document.getElementById("orderFavCount");
  const ddField = document.getElementById("shootDropdownField");
  const ddTrigger = document.getElementById("shootDropdownTrigger");
  const ddText = document.getElementById("shootDropdownText");
  const ddMenu = document.getElementById("shootTypeGroup");
  const abRows = document.getElementById("abRows");
  const abTotalVal = document.getElementById("abTotalValue");
  const abRemVal = document.getElementById("abRemainingValue");

  if (!form || !ddTrigger || !ddMenu) return;

  const getSelectedCategories = () =>
    shootCheckboxes.filter((cb) => cb.checked).map((cb) => cb.value);

  const setDropdownOpen = (isOpen) => {
    ddMenu.hidden = !isOpen;
    ddTrigger.setAttribute("aria-expanded", String(isOpen));
  };

  ddTrigger.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDropdownOpen(ddMenu.hidden);
  });

  ddMenu.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  document.addEventListener("click", (e) => {
    if (!ddMenu.hidden && ddField && !ddField.contains(e.target)) {
      setDropdownOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !ddMenu.hidden) {
      setDropdownOpen(false);
    }
  });

  const syncDropdownDisplay = () => {
    const catPrices = getCategoryPrices();
    const chosen = getSelectedCategories();
    shootCheckboxes.forEach((cb) => {
      const opt = cb.closest(".multi-dd-option");
      if (opt) opt.classList.toggle("active", cb.checked);
    });
    if (chosen.length === 0) {
      ddText.textContent = "Select shoot types...";
      ddText.classList.add("is-placeholder");
    } else {
      const sum = chosen.reduce((acc, c) => acc + Number(catPrices[c] || 0), 0);
      ddText.textContent = `${chosen.join(", ")} — ${formatInr(sum)}`;
      ddText.classList.remove("is-placeholder");
    }
  };

  const applyInitialSelections = () => {
    const favs = loadShortlist();
    if (favCountEl) favCountEl.textContent = String(favs.length);

    const autoCats = new Set();
    favs.forEach((item) => {
      const normalized = normalizeCategoryName(item.category);
      if (normalized) autoCats.add(normalized);
    });

    const params = new URLSearchParams(window.location.search);
    const reqShoot = params.get("shoot") || params.get("cat");
    if (reqShoot) {
      reqShoot.split(",").forEach((part) => {
        const normalized = normalizeCategoryName(part);
        if (normalized) autoCats.add(normalized);
      });
    }

    if (autoCats.size === 0) {
      autoCats.add("Candid");
    }

    shootCheckboxes.forEach((cb) => {
      cb.checked = autoCats.has(cb.value);
    });
    syncDropdownDisplay();
  };

  const getAmounts = () => {
    const selectedCats = getSelectedCategories();
    const catPrices = getCategoryPrices();
    let total = 0;
    const breakdownItems = [];

    selectedCats.forEach((cat) => {
      const p = Number(catPrices[cat] || 0);
      total += p;
      breakdownItems.push({ label: cat, amount: p });
    });

    const paidRaw = Math.max(0, Number(advancePaid.value) || 0);
    const paid = total > 0 ? Math.min(paidRaw, total) : paidRaw;
    const remaining = Math.max(total - paid, 0);
    if (advancePaid) {
      advancePaid.max = total > 0 ? String(total) : "";
    }
    return { selectedCats, total, paid, remaining, paidClamped: total > 0 && paidRaw > total, breakdownItems };
  };

  const refreshBreakdown = () => {
    syncDropdownDisplay();
    const { selectedCats, total, paid, remaining, paidClamped, breakdownItems } = getAmounts();
    abRows.innerHTML = "";

    if (selectedCats.length === 0) {
      const warn = document.createElement("div");
      warn.className = "ab-row ab-warn";
      warn.textContent = "Open the dropdown above and select at least 1 shoot type.";
      abRows.appendChild(warn);
    } else {
      breakdownItems.forEach((item) => {
        const row = document.createElement("div");
        row.className = "ab-row";
        const lbl = document.createElement("span");
        lbl.textContent = item.label;
        const val = document.createElement("span");
        val.textContent = formatInr(item.amount);
        row.append(lbl, val);
        abRows.appendChild(row);
      });
      if (paid > 0) {
        const advRow = document.createElement("div");
        advRow.className = "ab-row ab-paid";
        const aLbl = document.createElement("span");
        aLbl.textContent = paidClamped ? "Advance Paid (capped at total)" : "Advance Paid";
        const aVal = document.createElement("span");
        aVal.textContent = `−${formatInr(paid)}`;
        advRow.append(aLbl, aVal);
        abRows.appendChild(advRow);
      }
    }

    abTotalVal.textContent = formatInr(total);
    abRemVal.textContent = formatInr(remaining);
  };

  applyInitialSelections();
  refreshBreakdown();

  window.addEventListener("pageshow", (e) => {
    // Only re-sync when restored from mobile Back/Forward cache (bfcache)
    if (e.persisted) {
      applyInitialSelections();
      refreshBreakdown();
    }
  });

  shootCheckboxes.forEach((cb) => cb.addEventListener("change", refreshBreakdown));
  advancePaid.addEventListener("input", refreshBreakdown);

  const defaultDate = new Date(Date.now() + 30 * 86400000);
  defaultDate.setHours(0, 0, 0, 0);
  initCalendarPicker(defaultDate, eventDate);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setDropdownOpen(false);
    const name = clientName.value.trim();
    const phone = clientPhone.value.trim();
    const { selectedCats, total, paid, remaining } = getAmounts();

    if (!name || !phone) {
      showToast("Please enter your name and phone number.");
      return;
    }
    if (name.length < 2) {
      clientName.focus();
      showToast("Please enter your full name (at least 2 letters).");
      return;
    }
    if (phone.replace(/\D/g, "").length < 10) {
      clientPhone.focus();
      showToast("Please enter a valid 10-digit phone number.");
      return;
    }
    if (selectedCats.length === 0) {
      setDropdownOpen(true);
      showToast("Please select at least one shoot category.");
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    const shootTypeLabel = selectedCats.join(", ");
    const pkgDisplay =
      selectedCats.length > 1
        ? `Multi-Category Bundle (${selectedCats.length} categories)`
        : `${selectedCats[0]} Package`;

    const orders = loadOrders();
    const orderCode =
      window.createSmileySupabase && window.createSmileySupabase()
        ? `SP-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 90000))}`
        : nextOrderCode(orders);
    const methodVal = paymentMethod.value;
    const status = paid > 0 ? "Advance Paid" : "Pending";

    const inspirations = loadShortlist().map((i) => ({
      label: i.label,
      url: i.url,
      category: i.category,
    }));

    const newOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      orderCode,
      clientName: name,
      phone,
      shootType: shootTypeLabel,
      shootTypes: selectedCats,
      eventDate: eventDate.value,
      location: location.value.trim() || "TBD",
      packageName: pkgDisplay,
      totalAmount: total,
      amountPaid: paid,
      remainingBalance: remaining,
      paymentMethod: paid > 0 && methodVal === "Pending" ? "UPI" : methodVal,
      status,
      notes: notes.value.trim(),
      inspirations,
      createdAt: new Date().toISOString(),
    };

    const sb = window.createSmileySupabase ? window.createSmileySupabase() : null;
    if (sb) {
      const { error } = await sb.from("orders").insert({
        order_code: newOrder.orderCode,
        client_name: newOrder.clientName,
        phone: newOrder.phone,
        shoot_type: newOrder.shootType,
        shoot_types: newOrder.shootTypes,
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

    if (window.sendToGoogleSheets) {
      await window.sendToGoogleSheets(newOrder);
    }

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
    if (copyIdBtn) copyIdBtn.onclick = () => copyText(orderCode, `Copied Order ID: ${orderCode}`);
    if (copyIdActionBtn) copyIdActionBtn.onclick = () => copyText(orderCode, `Copied Order ID: ${orderCode}`);
    if (copyBothBtn) {
      copyBothBtn.onclick = () =>
        copyText(`Order ID: ${orderCode}\nPhone: ${phone}`, "Copied Order ID & Phone!");
    }
    if (trackLink) {
      trackLink.href = `track-order.html?order=${encodeURIComponent(orderCode)}&phone=${encodeURIComponent(phone)}`;
    }
    if (payLink) {
      payLink.href =
        remaining > 0
          ? `payments.html?order=${encodeURIComponent(orderCode)}&amount=${encodeURIComponent(remaining)}`
          : `payments.html?order=${encodeURIComponent(orderCode)}`;
    }

    confirmTitle.textContent = "Order Confirmed!";
    confirmMeta.textContent = `${shootTypeLabel} • Total ${formatInr(total)} • Paid ${formatInr(paid)} • Remaining ${formatInr(remaining)}`;
    confirmBox.hidden = false;
    confirmBox.scrollIntoView({ behavior: "smooth", block: "center" });

    clientName.value = "";
    clientPhone.value = "";
    location.value = "";
    advancePaid.value = "0";
    paymentMethod.value = "Pending";
    notes.value = "";
    if (submitBtn) submitBtn.disabled = false;
    refreshBreakdown();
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
