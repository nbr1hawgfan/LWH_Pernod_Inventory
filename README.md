# Pernod Ricard Inventory (LWH)

PIN-protected inventory app for Pernod Ricard's Fort Smith plant, WMS customer code **HIRFO**, stored at 6th Street (WHSE41).
Live at https://nbr1hawgfan.github.io/LWH_Pernod_Inventory/ . **This repo is public: never put inventory, lots, PINs or keys in it.** All data comes from the server after sign-in.

## Pages
| Page | What it does |
|---|---|
| Home | Pallets on hand, where they came from and went (last 90 days), counts by type, brands on the floor, pallets by week, age |
| Ask | Plain questions, typed or spoken ("Hey Logistics"). No AI service: `brain.js` matches words it knows. Speak and Talk back use the browser |
| Inventory | Every pallet, search and filters, Excel export |
| Products | Items and lots, oldest first |
| Loads | In and out with carrier, trailer, seal and lots |
| Request a load | Plant picks pallets and a date; LWH confirms or suggests another date. Oldest pallets are listed to pull |
| Bays | Pallets per bay |
| Users | Admins: add people, roles, PINs, recent activity (includes every question asked) |

## Item types (front of the item number, `kindOf` in `brain.js`)
digits = finished cases, BTL = empty bottles, BCC = bottles in cartons, CAN = cans, CLO / SGCP = caps and corks, KDN = empty knocked-down cartons, FLM = film.
Brands come from words in the item description (`BRANDS`). Add a new brand there, with how people say it.

## How it fits together
| Piece | Where |
|---|---|
| This app | GitHub Pages |
| Sign-in, users | `customer-app-v3` edge function (shared with CFMOTO, Nissan, Carswell; unchanged) |
| Data, load requests | `pernod-app` edge function (`supabase/functions/pernod-app`) -> `pernod_app_data()` |
| Load requests | table `cust_load_requests` |
| In / out history | `cust_unit_events`, kept past the WMS export's 90 days (`features.unit_history`) |

Inventory follows the normal LWH Companion sync. The app checks for changes every 3 minutes while it is open.
Trailer and seal come from `load_details`, which only keeps recent loads.

## Changing it
Raise the version in `sw.js` with every change, then push to `main`. To use pernod.logisticswarehouse.net: add the DNS record and `CNAME` file, and add the address to `ALLOWED_ORIGINS` in `customer-app-v3`.

## Version
1.0.0 (2026-12-29): first version.
