/* ==========================================================================
   Smiley Photography — Shared Public Configuration
   NOTE: Only put your Supabase *anon public key* here (NEVER service_role).
   Row Level Security (backend-setup/supabase_schema.sql) prevents customers
   from reading, editing, or deleting anyone else's orders.
   ========================================================================== */

window.SMILEY_CONFIG = {
  brandName: "Smiley Photography",
  instagram: "@smiley_photograph.y",
  whatsappNumber: "917676342895",
  displayPhone: "+91 76763 42895",
  // Studio verified UPI ID
  upiId: "vinodgm2002-1@okicici",

  // Live Supabase project (publishable key is safe for public clients; RLS enforces security)
  supabaseUrl: "https://ogekaviziqpjvacozzyz.supabase.co",
  supabaseAnonKey: "sb_publishable_lXCmpykHrRNqU5usMP2dUw_RCZnjux_",

  // Paste your private Google Apps Script Web App URL (optional parallel backup)
  googleSheetsWebhookUrl: "",

  // Shared browser storage keys (used for My Favorites + local receipt lookup)
  shortlistStorageKey: "smiley_photography_shortlist_v1",
  localReceiptsKey: "smiley_photography_orders_v1",
  localReviewsKey: "smiley_photography_reviews_v1",

  packagePrices: {
    "Selected Categories Total (Auto)": -1,
    "Soft Glow Session (₹18,000+)": 18000,
    "Signature Story (₹45,000+)": 45000,
    "Royal Heritage (₹1,25,000+)": 125000,
    "Custom Quote": 0,
  },

  // Base price per shoot category (auto-summed when multiple categories are selected)
  shootCategoryPrices: {
    "Candid": 20000,
    "Pre-Wedding": 45000,
    "Wedding": 125000,
    "Maternity": 18000,
    "Cinematic Reels": 25000,
  },
};

window.createSmileySupabase = function createSmileySupabase() {
  const cfg = window.SMILEY_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !window.supabase) return null;
  if (!window._smileySupabaseClient) {
    window._smileySupabaseClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  }
  return window._smileySupabaseClient;
};

window.sendToGoogleSheets = async function sendToGoogleSheets(payload) {
  const url = (window.SMILEY_CONFIG && window.SMILEY_CONFIG.googleSheetsWebhookUrl) || "";
  if (!url) return false;
  try {
    // text/plain + no-cors works reliably with Google Apps Script Web App endpoints
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return true;
  } catch {
    return false;
  }
};
