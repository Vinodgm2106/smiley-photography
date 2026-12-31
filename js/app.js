/* ==========================================================================
   Smiley Photography — Interactive Portfolio & WhatsApp Booking Logic
   ========================================================================== */

const STUDIO_CONFIG = {
  brandName: "Smiley Photography",
  instagram: "@smiley_photograph.y",
  whatsappNumber: "917676342895",
  displayPhone: "+91 76763 42895",
  upiId: "7676342895@ybl",
  ordersStorageKey: "smiley_photography_orders_v1",
  packagePrices: {
    "Soft Glow Session (₹18,000+)": 18000,
    "Signature Story (₹45,000+)": 45000,
    "Royal Heritage (₹1,25,000+)": 125000,
    "Custom Quote": 0,
  },
};

document.addEventListener("DOMContentLoaded", () => {
  initYear();
  initNavbar();
  initReveal();
  initCounters();
  initGalleryFilter();
  initInspirationPicker();
  initLightbox();
  initReviews();
  initBookingComposer();
});

function initYear() {
  const el = document.getElementById("year");
  if (el) el.textContent = String(new Date().getFullYear());
}

/* ---------- Navbar & Mobile Menu ---------- */
function initNavbar() {
  const navbar = document.getElementById("navbar");
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");

  const onScroll = () => {
    navbar.classList.toggle("scrolled", window.scrollY > 36);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const isOpen = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });
    links.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }
}

/* ---------- Scroll Reveal ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );

  items.forEach((el) => observer.observe(el));
}

/* ---------- Animated Counters ---------- */
function initCounters() {
  const counters = document.querySelectorAll(".stat-num[data-target]");
  counters.forEach((el) => {
    const target = Number(el.dataset.target || 0);
    let current = 0;
    const step = Math.max(1, Math.ceil(target / 40));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        el.textContent = String(target);
        clearInterval(timer);
      } else {
        el.textContent = String(current);
      }
    }, 28);
  });
}

/* ---------- Multi-Select Filterable Gallery & Persisted Shortlist ---------- */
const SHORTLIST_KEY = "smiley_photography_shortlist_v1";
const selectedCategories = new Set();

function loadShortlistMap() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Map(Array.isArray(parsed) ? parsed.map((i) => [i.url, i]) : []);
  } catch {
    return new Map();
  }
}

function persistShortlistMap(map) {
  try {
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(Array.from(map.values())));
  } catch {
    /* ignore storage quota issues */
  }
}

const savedInspirations = loadShortlistMap();

function initGalleryFilter() {
  const buttons = Array.from(document.querySelectorAll(".filter-btn"));
  const allBtn = buttons.find((b) => b.dataset.filter === "all");
  const cards = Array.from(document.querySelectorAll(".gallery-card"));
  const countEl = document.getElementById("filterCount");
  if (!buttons.length) return;

  const applyFilter = () => {
    const showAll = selectedCategories.size === 0;
    if (allBtn) {
      allBtn.classList.toggle("active", showAll);
      allBtn.setAttribute("aria-pressed", String(showAll));
    }

    let shown = 0;
    cards.forEach((card) => {
      const visible = showAll || selectedCategories.has(card.dataset.category);
      card.classList.toggle("is-hidden", !visible);
      if (visible) shown += 1;
    });

    if (countEl) {
      countEl.textContent = `Showing ${shown} of ${cards.length} posts`;
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      if (filter === "all") {
        selectedCategories.clear();
        buttons.forEach((b) => {
          const isAll = b.dataset.filter === "all";
          b.classList.toggle("active", isAll);
          b.setAttribute("aria-pressed", String(isAll));
        });
      } else {
        if (selectedCategories.has(filter)) {
          selectedCategories.delete(filter);
          btn.classList.remove("active");
          btn.setAttribute("aria-pressed", "false");
        } else {
          selectedCategories.add(filter);
          btn.classList.add("active");
          btn.setAttribute("aria-pressed", "true");
        }
      }
      applyFilter();
    });
  });

  applyFilter();
}

/* ---------- Multi-Select Inspiration Shortlist ---------- */
function syncInspirationUI() {
  const cards = Array.from(document.querySelectorAll(".gallery-card"));
  const pill = document.getElementById("shortlistJumpBtn");
  const countSpan = document.getElementById("shortlistCount");

  cards.forEach((card) => {
    const active = savedInspirations.has(card.dataset.igUrl);
    card.classList.toggle("is-selected", active);
    const btn = card.querySelector(".tile-save");
    if (btn) {
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
      btn.innerHTML = active ? "&#10003;" : "&#9825;";
    }
  });

  const n = savedInspirations.size;
  const favBadgeHome = document.getElementById("favBadgeHome");
  if (favBadgeHome) favBadgeHome.textContent = String(n);
  if (countSpan) countSpan.textContent = String(n);
  if (pill) pill.hidden = n === 0;
  document.dispatchEvent(new CustomEvent("inspirations:changed"));
}

function toggleInspiration(card) {
  const url = card.dataset.igUrl;
  const label = `${card.dataset.categoryLabel}: ${card.dataset.title}`;
  if (savedInspirations.has(url)) {
    savedInspirations.delete(url);
  } else {
    savedInspirations.set(url, { label, url, category: card.dataset.categoryLabel });
    showToast(`Saved "${card.dataset.title}"`);
  }
  persistShortlistMap(savedInspirations);
  syncInspirationUI();

  // Keep My Favorites badge fresh on mobile bfcache Back navigation and across tabs
  const refreshFromStorage = () => {
    const fresh = loadShortlistMap();
    savedInspirations.clear();
    fresh.forEach((v, k) => savedInspirations.set(k, v));
    syncInspirationUI();
  };
  window.addEventListener("pageshow", refreshFromStorage);
  window.addEventListener("storage", (e) => {
    if (e.key === SHORTLIST_KEY) refreshFromStorage();
  });
}

function initInspirationPicker() {
  const cards = Array.from(document.querySelectorAll(".gallery-card"));
  const pill = document.getElementById("shortlistJumpBtn");

  cards.forEach((card) => {
    const btn = card.querySelector(".tile-save");
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInspiration(card);
    });
  });

  if (pill) {
    pill.addEventListener("click", () => {
      document.getElementById("book").scrollIntoView({ behavior: "smooth" });
    });
  }

  syncInspirationUI();

  // Keep My Favorites badge fresh on mobile bfcache Back navigation and across tabs
  const refreshFromStorage = () => {
    const fresh = loadShortlistMap();
    savedInspirations.clear();
    fresh.forEach((v, k) => savedInspirations.set(k, v));
    syncInspirationUI();
  };
  window.addEventListener("pageshow", refreshFromStorage);
  window.addEventListener("storage", (e) => {
    if (e.key === SHORTLIST_KEY) refreshFromStorage();
  });
}

/* ---------- Popup Modal (Opens Full Instagram Embed on Click) ---------- */
let visibleCards = [];
let currentIndex = 0;

function initLightbox() {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;
  const lbIframe = document.getElementById("lbIframe");
  const lbTag = document.getElementById("lbTag");
  const lbSaveBtn = document.getElementById("lbSaveBtn");
  const lbClose = document.getElementById("lbClose");
  const lbPrev = document.getElementById("lbPrev");
  const lbNext = document.getElementById("lbNext");
  const lbBookBtn = document.getElementById("lbBookBtn");
  const lbIgLink = document.getElementById("lbIgLink");
  const allCards = Array.from(document.querySelectorAll(".gallery-card"));

  const syncModalSaveBtn = (card) => {
    if (!lbSaveBtn || !card) return;
    const saved = savedInspirations.has(card.dataset.igUrl);
    lbSaveBtn.innerHTML = saved ? "&#10003; Selected" : "&#9825; Select";
  };

  const renderSlide = (idx) => {
    const card = visibleCards[idx];
    if (!card) return;
    const panel = lightbox.querySelector(".popup-panel");
    if (panel) {
      panel.classList.toggle("is-reel", card.dataset.isReel === "true");
    }
    lbIframe.src = card.dataset.embedUrl || "about:blank";
    lbTag.textContent = card.dataset.categoryLabel || "Portfolio";
    if (lbIgLink) {
      lbIgLink.href = card.dataset.igUrl || `https://www.instagram.com/${STUDIO_CONFIG.instagram.replace(/^@/, "")}/`;
    }
    syncModalSaveBtn(card);
  };

  const openLightbox = (card) => {
    visibleCards = allCards.filter((c) => !c.classList.contains("is-hidden"));
    currentIndex = Math.max(0, visibleCards.indexOf(card));
    renderSlide(currentIndex);
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  };

  const closeLightbox = () => {
    lightbox.hidden = true;
    lbIframe.src = "about:blank";
    document.body.style.overflow = "";
  };

  const step = (delta) => {
    if (!visibleCards.length) return;
    currentIndex = (currentIndex + delta + visibleCards.length) % visibleCards.length;
    renderSlide(currentIndex);
  };

  allCards.forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".tile-save")) return;
      openLightbox(card);
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(card);
      }
    });
  });

  if (lbSaveBtn) {
    lbSaveBtn.addEventListener("click", () => {
      const card = visibleCards[currentIndex];
      if (!card) return;
      toggleInspiration(card);
      syncModalSaveBtn(card);
    });
  }

  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => step(-1));
  lbNext.addEventListener("click", () => step(1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });

  lbBookBtn.addEventListener("click", () => {
    const card = visibleCards[currentIndex];
    const shootType = document.getElementById("shootType");
    const notes = document.getElementById("notes");
    if (card && shootType) {
      const cat = card.dataset.categoryLabel;
      const valid = Array.from(shootType.options).some((opt) => opt.value === cat);
      if (valid) shootType.value = cat;
      if (!savedInspirations.has(card.dataset.igUrl)) {
        toggleInspiration(card);
      }
      notes.value = `Loved the "${card.dataset.title}" style from your Instagram!`;
      notes.dispatchEvent(new Event("input"));
    }
    closeLightbox();
    document.getElementById("book").scrollIntoView({ behavior: "smooth" });
  });
}

/* ---------- Client Reviews & Comment Composer ---------- */
const REVIEWS_STORAGE_KEY = "smiley_photography_reviews_v1";

function initReviews() {
  const form = document.getElementById("reviewForm");
  const grid = document.getElementById("reviewsGrid");
  const nameInput = document.getElementById("reviewName");
  const typeSelect = document.getElementById("reviewType");
  const textInput = document.getElementById("reviewText");
  const starButtons = Array.from(document.querySelectorAll("#starPicker .star-btn"));
  const toggleBtn = document.getElementById("shareExpToggle");
  const toggleLabel = document.getElementById("shareExpLabel");
  const shareBody = document.getElementById("shareExpBody");
  if (!form || !grid) return;

  const setOpen = (isOpen) => {
    if (!shareBody || !toggleBtn) return;
    shareBody.hidden = !isOpen;
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    if (toggleLabel) {
      toggleLabel.textContent = isOpen ? "Hide Form ×" : "Write a Review +";
    }
    if (isOpen && nameInput) {
      setTimeout(() => nameInput.focus(), 80);
    }
  };

  if (toggleBtn && shareBody) {
    toggleBtn.addEventListener("click", () => {
      setOpen(shareBody.hidden);
    });
  }

  let currentRating = 5;

  const paintStars = (rating) => {
    starButtons.forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.rating) <= rating);
    });
  };

  starButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentRating = Number(btn.dataset.rating || 5);
      paintStars(currentRating);
    });
  });

  const loadSavedReviews = () => {
    try {
      const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      let changed = false;
      const normalized = parsed.map((item, idx) => {
        if (!item.id) {
          changed = true;
          return { ...item, id: `rev_${Date.now()}_${idx}` };
        }
        return item;
      });
      if (changed) saveReviews(normalized);
      return normalized;
    } catch {
      return [];
    }
  };

  const saveReviews = (items) => {
    try {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore storage quota issues */
    }
  };

  const appendReviewCard = (review, prepend = true) => {
    const card = document.createElement("blockquote");
    card.className = "quote-card reveal visible";
    card.dataset.reviewId = review.id;

    const starsDiv = document.createElement("div");
    starsDiv.className = "stars";
    starsDiv.setAttribute("aria-label", `${review.rating} out of 5 stars`);
    starsDiv.textContent = "★".repeat(review.rating) + "☆".repeat(Math.max(0, 5 - review.rating));

    const body = document.createElement("p");
    body.textContent = `“${review.comment}”`;

    const footer = document.createElement("footer");
    const info = document.createElement("div");
    const author = document.createElement("strong");
    author.textContent = review.name;
    const meta = document.createElement("span");
    meta.textContent = `${review.shootType} • ${review.dateLabel}`;
    info.appendChild(author);
    info.appendChild(meta);

    footer.appendChild(info);

    card.appendChild(starsDiv);
    card.appendChild(body);
    card.appendChild(footer);

    if (prepend) grid.prepend(card);
    else grid.appendChild(card);
  };

  // Load approved public reviews from Supabase if configured
  const sb = window.createSmileySupabase ? window.createSmileySupabase() : null;
  if (sb) {
    sb.from("reviews")
      .select("id,name,shoot_type,rating,comment,created_at")
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!error && Array.isArray(data) && data.length > 0) {
          grid.innerHTML = "";
          data.forEach((r) => {
            appendReviewCard(
              {
                id: r.id,
                name: r.name,
                shootType: r.shoot_type,
                rating: Number(r.rating || 5),
                comment: r.comment,
                dateLabel: new Date(r.created_at).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                }),
              },
              false
            );
          });
        }
      });
  } else {
    const saved = loadSavedReviews();
    saved.forEach((item) => appendReviewCard(item, true));
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const comment = textInput.value.trim();
    if (!name || !comment) return;

    const entry = {
      id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      shootType: typeSelect.value,
      rating: currentRating,
      comment,
      dateLabel: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    if (sb) {
      const { error } = await sb.from("reviews").insert({
        name: entry.name,
        shoot_type: entry.shootType,
        rating: entry.rating,
        comment: entry.comment,
        is_approved: false,
      });
      if (error) {
        showToast(`Could not submit review: ${error.message}`);
        return;
      }
      form.reset();
      currentRating = 5;
      paintStars(currentRating);
      setOpen(false);
      showToast("Thank you! Your review was submitted for approval.");
      return;
    }

    const existing = loadSavedReviews();
    existing.push(entry);
    saveReviews(existing);
    appendReviewCard(entry, true);

    form.reset();
    currentRating = 5;
    paintStars(currentRating);
    setOpen(false);
    showToast("Thank you! Your review has been added above.");
    const reviewsSection = document.getElementById("testimonials");
    if (reviewsSection) {
      reviewsSection.scrollIntoView({ behavior: "smooth" });
    }
  });
}

/* ---------- Order Booking Composer (Saves to Order Bookings Page) ---------- */
function loadOrders() {
  try {
    const raw = localStorage.getItem(STUDIO_CONFIG.ordersStorageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders(list) {
  try {
    localStorage.setItem(STUDIO_CONFIG.ordersStorageKey, JSON.stringify(list));
  } catch {
    /* ignore storage quota issues */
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

function initBookingComposer() {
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
  const preview = document.getElementById("whatsappPreview");
  const copyBtn = document.getElementById("copyMsgBtn");
  const confirmBox = document.getElementById("orderConfirmBox");
  const confirmTitle = document.getElementById("confirmOrderTitle");
  const confirmMeta = document.getElementById("confirmOrderMeta");

  if (!form || !eventDate) return;

  // Default event date to +30 days
  const defaultDate = new Date(Date.now() + 30 * 86400000);
  defaultDate.setHours(0, 0, 0, 0);
  initCalendarPicker(defaultDate, eventDate);

  const getAmounts = () => {
    const total = STUDIO_CONFIG.packagePrices[packageType.value] ?? 0;
    const paidRaw = Math.max(0, Number(advancePaid ? advancePaid.value : 0) || 0);
    const paid = total > 0 ? Math.min(paidRaw, total) : paidRaw;
    const remaining = Math.max(total - paid, 0);
    return { total, paid, remaining };
  };

  const buildSummary = () => {
    const { total, paid, remaining } = getAmounts();
    const lines = [
      `Smiley Photography — Order Summary`,
      `• Client: ${clientName.value.trim() || "[Your Name]"}`,
      `• Phone: ${clientPhone && clientPhone.value.trim() ? clientPhone.value.trim() : "[Your Phone]"}`,
      `• Shoot Type: ${shootType.value}`,
      `• Event Date: ${eventDate.value || "[TBD]"}`,
      `• Location: ${location.value.trim() || "[City / Venue]"}`,
      `• Package: ${packageType.value}`,
      `• Total Amount: ${total > 0 ? formatInr(total) : "To be quoted"}`,
      `• Advance Paid: ${formatInr(paid)} (${paymentMethod ? paymentMethod.value : "Pending"})`,
      `• Remaining Balance: ${total > 0 ? formatInr(remaining) : "TBD"}`,
    ];
    if (notes.value.trim()) {
      lines.push(`• Notes: ${notes.value.trim()}`);
    }
    if (savedInspirations.size > 0) {
      lines.push(``, `• Saved Inspirations (${savedInspirations.size}):`);
      savedInspirations.forEach((item) => {
        lines.push(`  - ${item.label}`);
      });
    }
    return lines.join("\n");
  };

  const refreshPreview = () => {
    if (preview) preview.textContent = buildSummary();
  };

  document.addEventListener("inspirations:changed", refreshPreview);

  [clientName, clientPhone, shootType, eventDate, location, packageType, advancePaid, paymentMethod, notes]
    .filter(Boolean)
    .forEach((el) => {
      el.addEventListener("input", refreshPreview);
      el.addEventListener("change", refreshPreview);
    });

  // Wire Package "Select" buttons
  document.querySelectorAll(".select-package").forEach((btn) => {
    btn.addEventListener("click", () => {
      shootType.value = btn.dataset.shoot || "Wedding";
      packageType.value = btn.dataset.package || "Signature Story (₹45,000+)";
      refreshPreview();
      document.getElementById("book").scrollIntoView({ behavior: "smooth" });
      showToast(`Selected ${btn.dataset.package}`);
    });
  });

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildSummary());
        showToast("Order summary copied!");
      } catch {
        showToast("Copy unavailable — select text manually.");
      }
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = clientName.value.trim();
    const phone = clientPhone ? clientPhone.value.trim() : "";
    if (!name || !phone) {
      showToast("Please enter your name and phone number.");
      return;
    }

    const { total, paid, remaining } = getAmounts();
    const orders = loadOrders();
    const orderCode = nextOrderCode(orders);
    const methodVal = paymentMethod ? paymentMethod.value : "Pending";
    const status =
      total > 0 && remaining === 0
        ? "Paid in Full"
        : paid > 0
        ? "Advance Paid"
        : "Pending";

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
      inspirations: Array.from(savedInspirations.values()).map((i) => ({ label: i.label, url: i.url })),
      createdAt: new Date().toISOString(),
    };

    orders.unshift(newOrder);
    saveOrders(orders);

    if (confirmBox && confirmTitle && confirmMeta) {
      confirmTitle.textContent = `Order Confirmed — ${orderCode}`;
      confirmMeta.textContent = `${name} • ${shootType.value} on ${eventDate.value} • Paid ${formatInr(paid)} • Remaining ${total > 0 ? formatInr(remaining) : "TBD"}`;
      confirmBox.hidden = false;
      confirmBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    clientName.value = "";
    if (clientPhone) clientPhone.value = "";
    location.value = "";
    if (advancePaid) advancePaid.value = "0";
    if (paymentMethod) paymentMethod.value = "Pending";
    notes.value = "";
    refreshPreview();
    showToast(`Order ${orderCode} confirmed!`);
  });

  refreshPreview();
}

/* ---------- Custom Interactive Calendar Picker ---------- */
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

  if (!display || !popover || !daysGrid) {
    hiddenInput.value = formatIsoDate(initialDate);
    return;
  }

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
      const spacer = document.createElement("span");
      daysGrid.appendChild(spacer);
    }

    for (let day = 1; day <= totalDays; day += 1) {
      const cellDate = new Date(viewYear, viewMonth, day);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(day);

      if (cellDate < today) {
        btn.disabled = true;
      }
      if (cellDate.getTime() === today.getTime()) {
        btn.classList.add("is-today");
      }
      if (cellDate.getTime() === selectedDate.getTime()) {
        btn.classList.add("is-selected");
      }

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

  const togglePopover = () => {
    if (popover.hidden) openPopover();
    else closePopover();
  };

  display.addEventListener("click", togglePopover);
  if (toggleBtn) toggleBtn.addEventListener("click", togglePopover);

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
    const plusOne = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
    applyDate(plusOne);
    renderCalendar();
    closePopover();
  });

  closeBtn.addEventListener("click", closePopover);

  document.addEventListener("click", (e) => {
    if (!popover.hidden && !e.target.closest(".date-field")) {
      closePopover();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !popover.hidden) {
      closePopover();
    }
  });

  applyDate(initialDate);
}

function formatIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
