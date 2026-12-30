# Pernod Ricard Inventory (LWH)

PIN-protected inventory app for Pernod Ricard's Fort Smith plant, WMS customer code **HIRFO**, stored at 6th Street (WHSE41).
Live at https://pernod.logisticswarehouse.net (GitHub Pages custom domain, DNS in Squarespace). **This repo is public: never put inventory, lots, PINs or keys in it.** All data comes from the server after sign-in.

## Pages
| Page | What it does |
|---|---|
| Home | Pallets on hand, where they came from and went (last 90 days), counts by type, brands on the floor, pallets by week, age |
| Ask | Plain questions, typed or spoken ("Hey Logistics"). No AI service: `brain.js` matches words it knows. Speak and Talk back use the browser |
| Inventory | Every pallet, search and filters, Excel export |
| Products | Items and lots, oldest first |
| Loads | In and out with carrier, trailer, seal and every pallet with its bay. Prints a packing list sorted by bay, item, lot or Control # |
| Calendar | Pallets in and out by day, requested loads due, loads for the day |
| Request a load | Plant picks pallets and a date; LWH confirms or suggests another date. Oldest pallets are listed to pull |
| Bays | Pallets per bay |
| Tools (`tools.html`) | The Warehouse Toolkit calculators, forklift inspection, trailer planner, plus a Spirits Calculator, Bottling Run Planner and Julian Date Converter (`tools/spirits.js`). No inventory on that page |
| Users | Admins: add people, roles, PINs, recent activity (includes every question asked) |

## Item types (front of the item number, `kindOf` in `brain.js`)
digits = finished cases, BTL = empty bottles, BCC = bottles in cartons, CAN = cans, CLO / SGCP = caps and corks, KDN = empty knocked-down cartons, FLM = film.
Brands come from words in the item description (`BRANDS`). Add a new brand there, with how people say it.

## How it fits together
| Piece | Where |
|---|---|
| This app | GitHub Pages |
| Sign-in, users | `pernod-app` passes these to `customer-app-v3` (shared with CFMOTO, Nissan, Carswell; unchanged) |
| Data, load requests | `pernod-app` edge function (`supabase/functions/pernod-app`) -> `pernod_app_data()` |
| Load requests | table `cust_load_requests` |
| In / out history | `cust_unit_events`, kept past the WMS export's 90 days (`features.unit_history`) |

Inventory follows the normal LWH Companion sync. The app checks for changes every 3 minutes while it is open.
Bays: the WMS export drops a pallet's bay when it ships, so `pernod_bays_refresh()` (every 10 minutes) keeps the last bay in `cust_pallet_bays`. Loads shipped before 2026-12-29 have no bay.
Trailer and seal come from `load_details`, which only keeps recent loads.

## Changing it
Raise the version in `sw.js` with every change, then push to `main`. A new web address has to be added to `ALLOWED` in `pernod-app`.

## Look
Colors sampled from Pernod Ricard USA's site: navy `#0C294E`, copper `#CD7F3C`, plus logo blues `#123F75` / `#76A8D3`. Blue = came in, copper = went to the plant. Fonts: Philosopher (closest open font to their headlines) and Noto Sans. Their logo is not used; add it only from a file they supply.

## Version
1.3.0 (2026-12-29): Clear and Refresh buttons; questions and searches clear after 3 minutes without a touch; Bottling Run and Julian Date tools.
1.2.0 (2026-12-29): matched to Pernod Ricard USA's site.
1.1.1 (2026-12-29): works at pernod.logisticswarehouse.net; all calls go through `pernod-app`.
1.1.0 (2026-12-29): every pallet on a load with its bay, printable packing list and pull list, Calendar, Warehouse Tools.
1.0.0 (2026-12-29): first version.
