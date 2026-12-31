/* ==========================================================================
   Smiley Photography — Customer-Safe Payments Page (No Admin Data Exposed)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  initMobileNav();
  initPaymentControls();
});

function initMobileNav() {
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  if (!toggle || !links) return;
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
}

function initPaymentControls() {
  const cfg = window.SMILEY_CONFIG || {};
  const upiId = cfg.upiId || "vinodgm2002-1@okicici";
  const brandName = cfg.brandName || "Smiley Photography";

  const upiText = document.getElementById("studioUpiText");
  if (upiText) upiText.textContent = upiId;

  const orderInput = document.getElementById("payOrderCode");
  const amtInput = document.getElementById("payAmountInput");

  const params = new URLSearchParams(window.location.search);
  if (params.get("order") && orderInput) orderInput.value = params.get("order");
  if (params.get("amount") && amtInput && Number(params.get("amount")) > 0) {
    amtInput.value = params.get("amount");
  }

  const updateUpiLinks = () => {
    const amount = Math.max(0, Number(amtInput.value) || 0);
    const orderCode = (orderInput.value || "").trim().toUpperCase();
    const qs = new URLSearchParams({
      pa: upiId,
      pn: brandName,
      cu: "INR",
      tn: orderCode ? `Smiley Order ${orderCode}` : "Smiley Photography Booking",
    });
    if (amount > 0) qs.set("am", String(amount));
    const href = `upi://pay?${qs.toString()}`;
    document.querySelectorAll(".upi-launch-btn").forEach((btn) => {
      btn.href = href;
    });
  };

  document.getElementById("copyUpiBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      showToast("UPI ID copied!");
    } catch {
      showToast("Copy unavailable — copy manually.");
    }
  });

  orderInput.addEventListener("input", updateUpiLinks);
  amtInput.addEventListener("input", updateUpiLinks);
  updateUpiLinks();
}

function showToast(text) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
