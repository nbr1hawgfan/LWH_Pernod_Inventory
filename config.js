/* Settings for this app. No inventory lives in this repo: it all comes from the server after sign-in. */
window.APP_CONFIG = {
  customer: "HIRFO",
  auth: "https://tjivcqxnkftujceumdtx.supabase.co/functions/v1/customer-app-v3",   // PIN sign-in and users (shared)
  api: "https://tjivcqxnkftujceumdtx.supabase.co/functions/v1/pernod-app",          // this app's data and load requests
  weather: { lat: 35.3859, lon: -94.3985 }
};
