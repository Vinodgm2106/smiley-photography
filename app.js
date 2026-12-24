/* ==========================================================================
   Smiley Photography — Interactive Portfolio & WhatsApp Booking Logic
   ========================================================================== */

const STUDIO_CONFIG = {
  brandName: "Smiley Photography",
  instagram: "@smiley_photograph.y",
  // Studio WhatsApp number (country code + 10 digits, no + or spaces)
  whatsappNumber: "917676342895",
  displayPhone: "+91 76763 42895",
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

/* ---------- Multi-Select Filterable Gallery ---------- */
const selectedCategories = new Set();
const savedInspirations = new Map();

function initGalleryFilter() {
  const buttons = Array.from(document.querySelectorAll(".filter-btn"));
  const allBtn = buttons.find((b) => b.dataset.filter === "all");
  const cards = Array.from(document.querySelectorAll(".gallery-card"));
  const countEl = document.getElementById("filterCount");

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
  syncInspirationUI();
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
}

/* ---------- Popup Modal (Opens Full Instagram Embed on Click) ---------- */
let visibleCards = [];
let currentIndex = 0;

function initLightbox() {
  const lightbox = document.getElementById("lightbox");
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

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "review-delete-btn";
    delBtn.textContent = "Delete";
    delBtn.setAttribute("aria-label", `Delete review by ${review.name}`);
    delBtn.addEventListener("click", () => {
      if (!window.confirm(`Delete this review by "${review.name}"?`)) return;
      const updated = loadSavedReviews().filter((item) => item.id !== review.id);
      saveReviews(updated);
      card.remove();
      showToast("Review deleted.");
    });

    footer.appendChild(info);
    footer.appendChild(delBtn);

    card.appendChild(starsDiv);
    card.appendChild(body);
    card.appendChild(footer);

    if (prepend) grid.prepend(card);
    else grid.appendChild(card);
  };

  const saved = loadSavedReviews();
  saved.forEach((item) => appendReviewCard(item, true));

  form.addEventListener("submit", (e) => {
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

/* ---------- WhatsApp Booking Composer ---------- */
function initBookingComposer() {
  const form = document.getElementById("bookingForm");
  const clientName = document.getElementById("clientName");
  const clientPhone = document.getElementById("clientPhone");
  const shootType = document.getElementById("shootType");
  const eventDate = document.getElementById("eventDate");
  const location = document.getElementById("location");
  const packageType = document.getElementById("packageType");
  const notes = document.getElementById("notes");
  const preview = document.getElementById("whatsappPreview");
  const copyBtn = document.getElementById("copyMsgBtn");
  const waDirectLink = document.getElementById("waDirectLink");

  // Default event date to +30 days
  const defaultDate = new Date(Date.now() + 30 * 86400000);
  defaultDate.setHours(0, 0, 0, 0);
  initCalendarPicker(defaultDate, eventDate);

  const buildMessage = () => {
    const lines = [
      `Hi ${STUDIO_CONFIG.brandName} (${STUDIO_CONFIG.instagram})!`,
      `I'd love to check availability for a shoot:`,
      ``,
      `• Name: ${clientName.value.trim() || "[Your Name]"}`,
      `• Phone: ${clientPhone && clientPhone.value.trim() ? clientPhone.value.trim() : "[Your Phone]"}`,
      `• Shoot Type: ${shootType.value}`,
      `• Event Date: ${eventDate.value || "[TBD]"}`,
      `• Location: ${location.value.trim() || "[City / Venue]"}`,
      `• Package: ${packageType.value}`,
    ];
    if (notes.value.trim()) {
      lines.push(`• Vision / Notes: ${notes.value.trim()}`);
    }
    if (savedInspirations.size > 0) {
      lines.push(``, `• Saved Inspirations (${savedInspirations.size}):`);
      savedInspirations.forEach((item) => {
        lines.push(`  - ${item.label}: ${item.url}`);
      });
    }
    lines.push(``, `Looking forward to hearing from you!`);
    return lines.join("\n");
  };

  const buildWhatsAppUrl = () =>
    `https://wa.me/${STUDIO_CONFIG.whatsappNumber}?text=${encodeURIComponent(buildMessage())}`;

  const refreshPreview = () => {
    preview.textContent = buildMessage();
    if (waDirectLink) {
      waDirectLink.href = buildWhatsAppUrl();
    }
  };

  document.addEventListener("inspirations:changed", refreshPreview);

  [clientName, clientPhone, shootType, eventDate, location, packageType, notes]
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

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(buildMessage());
      showToast("WhatsApp message copied!");
    } catch {
      showToast("Copy unavailable — select text manually.");
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const url = buildWhatsAppUrl();
    window.open(url, "_blank", "noopener,noreferrer");
    showToast(`Opening WhatsApp (${STUDIO_CONFIG.displayPhone})...`);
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
