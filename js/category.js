/* ==========================================================================
   Smiley Photography — Dedicated Category Gallery Page
   ========================================================================== */

const SHORTLIST_KEY = "smiley_photography_shortlist_v1";

const CATEGORY_META = {
  all: {
    eyebrow: "Complete Showcase",
    titleHtml: "All Selected <em>Frames</em>",
    desc: "Every curated candid, pre-wedding, wedding, maternity frame, and cinematic reel in one place.",
    pageTitle: "All Categories | Smiley Photography",
  },
  candid: {
    eyebrow: "Natural & Unscripted",
    titleHtml: "Candid <em>Moments</em>",
    desc: "Spontaneous smiles, real emotion, and timeless unposed storytelling.",
    pageTitle: "Candid Moments | Smiley Photography",
  },
  "pre-wedding": {
    eyebrow: "Couple Stories",
    titleHtml: "Pre-Wedding <em>Stories</em>",
    desc: "Golden-hour portraits and romantic outdoor frames crafted before the big day.",
    pageTitle: "Pre-Wedding Stories | Smiley Photography",
  },
  wedding: {
    eyebrow: "Sacred Celebrations",
    titleHtml: "Wedding <em>Highlights</em>",
    desc: "Rich rituals, heirloom details, and unforgettable ceremony moments.",
    pageTitle: "Wedding Highlights | Smiley Photography",
  },
  maternity: {
    eyebrow: "Soft Glow Portraits",
    titleHtml: "Maternity <em>Glow</em>",
    desc: "Serene, warm heirloom maternity portraits celebrating new beginnings.",
    pageTitle: "Maternity Glow | Smiley Photography",
  },
  reels: {
    eyebrow: "Motion & Cinema",
    titleHtml: "Cinematic <em>Reels</em>",
    desc: "Vertical 4K highlights and soulful wedding teasers graded for Instagram.",
    pageTitle: "Cinematic Reels | Smiley Photography",
  },
  fav: {
    eyebrow: "Your Saved Shortlist",
    titleHtml: "My <em>Favorites</em>",
    desc: "Every photo and reel you liked across categories, ready to attach to your booking.",
    pageTitle: "My Favorites | Smiley Photography",
  },
};

const ALL_FRAMES = [
  {
    category: "candid",
    categoryLabel: "Candid",
    title: "Candid Moment I",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/DdmTCYYksFz/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/DdmTCYYksFz/",
  },
  {
    category: "candid",
    categoryLabel: "Candid",
    title: "Candid Moment II",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/DX4qRotmHAi/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/DX4qRotmHAi/",
  },
  {
    category: "pre-wedding",
    categoryLabel: "Pre-Wedding",
    title: "Pre-Wedding Story I",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/DgNjhhmGLzC/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/DgNjhhmGLzC/",
  },
  {
    category: "pre-wedding",
    categoryLabel: "Pre-Wedding",
    title: "Pre-Wedding Story II",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/Dgu-9PgGPUI/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/Dgu-9PgGPUI/",
  },
  {
    category: "wedding",
    categoryLabel: "Wedding",
    title: "Wedding Feature I",
    isReel: true,
    reelFit: "pillarbox",
    embedUrl: "https://www.instagram.com/reel/DaIw_rCNwDU/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/reel/DaIw_rCNwDU/",
  },
  {
    category: "maternity",
    categoryLabel: "Maternity",
    title: "Maternity Glow I",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/DWjzjYJkjU_/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/DWjzjYJkjU_/",
  },
  {
    category: "maternity",
    categoryLabel: "Maternity",
    title: "Maternity Glow II",
    isReel: false,
    reelFit: "",
    embedUrl: "https://www.instagram.com/p/DT_Qyt9E9yd/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/p/DT_Qyt9E9yd/",
  },
  {
    category: "reels",
    categoryLabel: "Cinematic Reels",
    title: "Cinematic Reel I",
    isReel: true,
    reelFit: "portrait",
    embedUrl: "https://www.instagram.com/reel/DfXUdhBt8PU/embed/",
    igUrl: "https://www.instagram.com/smiley_photograph.y/reel/DfXUdhBt8PU/",
  },
  {
    category: "reels",
    categoryLabel: "Cinematic Reels",
    title: "Cinematic Reel II",
    isReel: true,
    reelFit: "landscape",
    embedUrl: "https://www.instagram.com/reel/DgrURSkO4EJ/embed/",
    igUrl: "https://www.instagram.com/prathipraj096/reel/DgrURSkO4EJ/",
  },
];

let activeCat = "all";
let currentList = [];
let currentIndex = 0;

function loadShortlist() {
  try {
    const raw = localStorage.getItem(SHORTLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Map(Array.isArray(parsed) ? parsed.map((i) => [i.url, i]) : []);
  } catch {
    return new Map();
  }
}

function saveShortlist(map) {
  try {
    localStorage.setItem(SHORTLIST_KEY, JSON.stringify(Array.from(map.values())));
  } catch {
    /* ignore storage errors */
  }
}

const savedMap = loadShortlist();

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  initMobileNav();

  const params = new URLSearchParams(window.location.search);
  const rawCat = (params.get("cat") || "all").toLowerCase();
  activeCat = CATEGORY_META[rawCat] ? rawCat : "all";
  const meta = CATEGORY_META[activeCat];

  document.title = meta.pageTitle;
  document.getElementById("catEyebrow").textContent = meta.eyebrow;
  document.getElementById("catTitle").innerHTML = meta.titleHtml;
  document.getElementById("catDesc").textContent = meta.desc;

  document.querySelectorAll("[data-cat-link]").forEach((a) => {
    a.classList.toggle("active", a.dataset.catLink === activeCat);
  });

  refreshCategoryView();
  initModal();

  // Stay synced on mobile Back (bfcache) or across browser tabs
  const syncFromStorage = () => {
    const fresh = loadShortlist();
    savedMap.clear();
    fresh.forEach((v, k) => savedMap.set(k, v));
    refreshCategoryView();
  };
  window.addEventListener("pageshow", syncFromStorage);
  window.addEventListener("storage", (e) => {
    if (e.key === SHORTLIST_KEY) syncFromStorage();
  });
});

function getValidFavCount() {
  return ALL_FRAMES.filter((f) => savedMap.has(f.igUrl)).length;
}

function refreshCategoryView() {
  if (activeCat === "all") {
    currentList = ALL_FRAMES;
  } else if (activeCat === "fav") {
    currentList = ALL_FRAMES.filter((f) => savedMap.has(f.igUrl));
  } else {
    currentList = ALL_FRAMES.filter((f) => f.category === activeCat);
  }

  document.getElementById("catCount").textContent = `Showing ${currentList.length} ${currentList.length === 1 ? "frame" : "frames"}`;
  const emptyEl = document.getElementById("favEmpty");
  if (emptyEl) emptyEl.hidden = currentList.length > 0;

  const bookBtn = document.getElementById("catBookBtn");
  if (bookBtn) {
    if (activeCat === "all" || activeCat === "fav") {
      bookBtn.href = "confirm-order.html";
      bookBtn.textContent = activeCat === "fav" ? "Confirm Saved Favorites →" : "Go to Confirm Orders →";
    } else {
      bookBtn.href = `confirm-order.html?cat=${encodeURIComponent(activeCat)}`;
      bookBtn.textContent = "Book This Category →";
    }
  }

  renderFrames(currentList);
  syncSavedBadge();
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

function renderFrames(frames) {
  const grid = document.getElementById("catGalleryGrid");
  grid.innerHTML = "";
  grid.classList.toggle("is-single", frames.length === 1);
  grid.classList.toggle("is-pair", frames.length === 2);

  frames.forEach((f, idx) => {
    const article = document.createElement("article");
    article.className = "gallery-card tile-card";
    article.dataset.category = f.category;
    article.dataset.isReel = String(f.isReel);
    if (f.reelFit) article.dataset.reelFit = f.reelFit;
    article.dataset.igUrl = f.igUrl;
    article.tabIndex = 0;
    article.setAttribute("role", "button");
    article.setAttribute("aria-label", `Open ${f.title} popup`);

    const vp = document.createElement("div");
    vp.className = "tile-viewport";
    const iframe = document.createElement("iframe");
    iframe.src = f.embedUrl;
    iframe.loading = "lazy";
    iframe.setAttribute("scrolling", "no");
    iframe.title = f.title;
    vp.appendChild(iframe);
    article.appendChild(vp);

    if (f.isReel) {
      const play = document.createElement("span");
      play.className = "tile-play";
      play.setAttribute("aria-hidden", "true");
      play.innerHTML = "&#9654;";
      article.appendChild(play);
    }

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "tile-save";
    saveBtn.setAttribute("aria-label", `Select ${f.title}`);
    saveBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSave(f);
    });
    article.appendChild(saveBtn);

    article.addEventListener("click", () => openModal(idx));
    article.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openModal(idx);
      }
    });

    grid.appendChild(article);
  });

  syncCardsState();
}

function toggleSave(frame) {
  if (savedMap.has(frame.igUrl)) {
    savedMap.delete(frame.igUrl);
    showToast(`Removed "${frame.title}"`);
  } else {
    savedMap.set(frame.igUrl, {
      label: `${frame.categoryLabel}: ${frame.title}`,
      url: frame.igUrl,
      category: frame.categoryLabel,
    });
    showToast(`Saved "${frame.title}" for your order`);
  }
  saveShortlist(savedMap);
  if (activeCat === "fav") {
    refreshCategoryView();
  } else {
    syncCardsState();
    syncSavedBadge();
  }
}

function syncCardsState() {
  document.querySelectorAll("#catGalleryGrid .tile-card").forEach((card) => {
    const active = savedMap.has(card.dataset.igUrl);
    card.classList.toggle("is-selected", active);
    const btn = card.querySelector(".tile-save");
    if (btn) {
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
      btn.innerHTML = active ? "&#10003;" : "&#9825;";
    }
  });
}

function syncSavedBadge() {
  const pill = document.getElementById("catSavedLink");
  const count = document.getElementById("catSavedCount");
  const favBadge = document.getElementById("favBadgeCat");
  const favCount = getValidFavCount();
  if (count) count.textContent = String(favCount);
  if (favBadge) favBadge.textContent = String(favCount);
  if (pill) pill.hidden = favCount === 0;
}

function initModal() {
  const modal = document.getElementById("lightbox");
  const closeBtn = document.getElementById("lbClose");
  const prevBtn = document.getElementById("lbPrev");
  const nextBtn = document.getElementById("lbNext");
  const saveBtn = document.getElementById("lbSaveBtn");

  const close = () => {
    modal.hidden = true;
    document.getElementById("lbIframe").src = "about:blank";
    document.body.style.overflow = "";
  };

  closeBtn.addEventListener("click", close);
  prevBtn.addEventListener("click", () => step(-1));
  nextBtn.addEventListener("click", () => step(1));
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  saveBtn.addEventListener("click", () => {
    const frame = currentList[currentIndex];
    if (!frame) return;
    toggleSave(frame);
    if (activeCat === "fav") {
      if (currentList.length === 0) {
        close();
      } else {
        currentIndex = Math.min(currentIndex, currentList.length - 1);
        openModal(currentIndex);
      }
    } else {
      syncModalSave(frame);
    }
  });
}

function syncModalSave(frame) {
  const saveBtn = document.getElementById("lbSaveBtn");
  saveBtn.innerHTML = savedMap.has(frame.igUrl) ? "&#10003; Selected" : "&#9825; Select";
}

function openModal(idx) {
  currentIndex = idx;
  const frame = currentList[currentIndex];
  if (!frame) return;
  document.getElementById("lbPanel").classList.toggle("is-reel", frame.isReel);
  document.getElementById("lbIframe").src = frame.embedUrl;
  document.getElementById("lbTag").textContent = frame.categoryLabel;
  document.getElementById("lbIgLink").href = frame.igUrl;
  const lbBook = document.getElementById("lbBookLink");
  if (lbBook) lbBook.href = `confirm-order.html?shoot=${encodeURIComponent(frame.categoryLabel)}`;
  syncModalSave(frame);
  document.getElementById("lightbox").hidden = false;
  document.body.style.overflow = "hidden";
}

function step(delta) {
  if (!currentList.length) return;
  currentIndex = (currentIndex + delta + currentList.length) % currentList.length;
  openModal(currentIndex);
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
