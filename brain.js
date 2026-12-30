/* Numbers behind every page, and the Ask answers. No screen code and no AI here:
   a question is matched to words this file knows and answered from the data.
   Every answer says how the question was read, so a misread is easy to spot. */
(function (root) {
  "use strict";
  const up = (s) => String(s == null ? "" : s).trim().toUpperCase();
  const D = (s) => new Date(s + "T12:00:00");
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return iso(d); };
  const days = (a, b) => Math.round((D(b) - D(a)) / 864e5);
  const nf = (n) => Number(n || 0).toLocaleString("en-US");
  const pl = (n, w, ws) => `${nf(n)} ${Number(n) === 1 ? w : ws || w + "s"}`;
  const fd = (s, o) => D(s).toLocaleDateString("en-US", o || { month: "short", day: "numeric", year: "numeric" });
  const sum = (a, f) => a.reduce((n, x) => n + Number(f(x) || 0), 0);
  const group = (a, f) => { const m = new Map(); a.forEach((x) => { const k = f(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }); return m; };

  /* What an item is, from the front of its item number */
  const KINDS = {
    cases:    { name: "Finished cases",        unit: "case",    units: "cases",    art: "case",   re: /\b(finished|cases?|spirits?|full goods)\b/ },
    glass:    { name: "Empty bottles",         unit: "bottle",  units: "bottles",  art: "bottle", re: /\b(empty bottles?|bottles?|glass|minis?|miniatures?)\b/ },
    cartons:  { name: "Bottles in cartons",    unit: "carton",  units: "cartons",  art: "carton", re: /\b(cartons?|boxed)\b/ },
    cans:     { name: "Cans",                  unit: "can",     units: "cans",     art: "can",    re: /\bcans?\b/ },
    caps:     { name: "Caps and corks",        unit: "closure", units: "closures", art: "cap",    re: /\b(caps?|corks?|closures?|lids?)\b/ },
    kd:       { name: "Empty KD cartons",      unit: "KD carton", units: "KD cartons", art: "kd", re: /\b(kds?|k d|katy|knock\w*|flat cartons?|empty (cartons?|box(es)?)|box|boxes|dividers?|partitions?|wrappers?)\b/ },
    film:     { name: "Film sleeves",          unit: "sleeve",  units: "sleeves",  art: "film",   re: /\b(film|sleeves?)\b/ }
  };
  const kindOf = (i) => /^BTL/.test(i) ? "glass" : /^BCC/.test(i) ? "cartons" : /^CAN/.test(i) ? "cans" : /^(CLO|SGCP)/.test(i) ? "caps" : /^\d/.test(i) ? "cases" : /^FLM/.test(i) ? "film" : "kd";

  /* Brand, from the item description. [name, in the description, in a question, color] */
  const BRANDS = [
    ["Avión", /AVION/, /\b(avi[oó]n|avian|avions|a v on)\b/, "#C9D4DB"],
    ["Malibu", /\bMALI\b|MALIBU/, /\bmalibu\b|\bmali\b/, "#E9EEF1"],
    ["Absolut", /\bABS|ABSOLUT/, /\babsolut(e|ely)?\b/, "#A9CBE6"],
    ["Jameson", /JAMESON/, /\bjam(eson|ison|ieson)\b/, "#2F6B45"],
    ["Goslings", /GOSL/, /\bgos(ling|lin|len)'?s?\b/, "#1C1C1C"],
    ["Seagram's", /SEAGRAM|SGVDK|SVDK|SG VDK|TE SG/, /\b(sea ?gram|seagrim)'?s?\b/, "#D8D2BE"],
    ["Ojo de Tigre", /^ODT/, /\bojo\b|\btigre\b|\bodt\b|\bme[zs]cal\b/, "#B9C7B0"],
    ["Method and Madness", /METHOD|^M&M/, /\bmethod\b|\bmadness\b/, "#8A5A32"],
    ["Mary Dowling", /DWLNG|DOWLNG/, /\bdowling\b|\bmary\b/, "#A4622B"],
    ["Jefferson's", /JEFF/, /\bjeff?erson'?s?\b|\bjeff\b/, "#9A5B2C"],
    ["J.P. Wiser's", /WISER/, /\bj\.? ?p\.? wi[sz]er'?s?\b|\bwiser'?s\b/, "#B07A3C"],
    ["Hiram Walker", /HIRAM/, /\bhiram walker\b(?!\s*(&|and))/, "#6E3B52"],
    ["Aberlour", /ABERLOUR/, /\baberlour\b/, "#7C3F1E"],
    ["Malfy", /MALFY/, /\bmalf(y|i|ie)\b/, "#D9C35A"],
    ["Ramazzotti", /RAMAZ/, /\bramazzotti\b/, "#3B2A24"]];
  const brandOf = (d) => (BRANDS.find((b) => b[1].test(up(d))) || ["Other items"])[0];

  const PLANT = "Fort Smith plant";
  const who = (s) => {
    const u = up(s);
    if (!u || u === "UNKNOWN") return "Shipper not recorded";
    if (u === "PERNOD RICARD") return PLANT;
    if (/SOUTHERN|SGWS/.test(u)) return "Southern Glazer's";
    if (/RNDC|REPUBLIC/.test(u)) return "Republic National";
    if (/HIRAM WALKER/.test(u)) return "Hiram Walker & Sons";
    if (/KYFI/.test(u)) return "KYFI Incorporated";
    if (/CROWN/.test(u)) return "Crown Cork & Seal";
    return String(s).toLowerCase().replace(/(^|[\s,&%-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  };

  function build(raw) {
    const day = raw.day;
    const names = raw.names, it = new Map();
    const item = (i) => { let v = it.get(i); if (!v) { const d = names[i] || i, k = kindOf(i); it.set(i, (v = { i, d: d === i ? "No description yet" : d, k, b: brandOf(d) })); } return v; };
    const inv = raw.inv.map((r) => { const m = item(r[1]); return { id: r[0], i: r[1], d: m.d, k: m.k, b: m.b, lot: r[2], q: Number(r[3]), bay: r[4], rec: r[5], rc: r[6], ref: r[7], from: who(r[8]), age: days(r[5], day) }; });
    const tx = raw.tx.map((r) => { const m = item(r[3]); return { t: r[0], out: r[1] === "O", id: r[2], i: r[3], d: m.d, k: m.k, b: m.b, lot: r[4], q: Number(r[5]), rc: r[6], ref: r[7], made: r[8] || "", bay: r[9] || "" }; });
    const loads = [...group(tx, (x) => x.rc)].map(([rc, a]) => {
      const l = raw.loads[rc] || [], out = a[0].out;
      return { rc, t: a[0].t, out, ref: a[0].ref, rows: a, n: a.length, from: out ? "6th Street" : who(l[0]), to: out ? PLANT : "6th Street", car: l[2] || "", trailer: l[3] || "", seal: l[4] || "" };
    }).sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : b.rc - a.rc));
    /* pallets per truck: the most this app has seen on one load of that kind */
    const cap = {}; Object.keys(KINDS).forEach((k) => { const m = Math.max(0, ...loads.filter((l) => l.rows.every((r) => r.k === k)).map((l) => l.n)); cap[k] = m >= 20 ? m : 26; });
    return { day, synced: raw.synced, inv, tx, loads, item, items: it, cap, first: tx.reduce((m, x) => (x.t < m ? x.t : m), day) };
  }

  /* "12,300 bottles and 4 cases": pieces are never added across kinds */
  const qty = (a) => [...group(a, (r) => r.k)].sort((x, y) => y[1].length - x[1].length).map(([k, r]) => { const n = sum(r, (x) => x.q), K = KINDS[k]; return pl(n, K.unit, K.units); });
  const qtyText = (a) => { const q = qty(a); return q.length < 2 ? q.join("") : q.length > 3 ? "" : q.slice(0, -1).join(", ") + " and " + q[q.length - 1]; };
  const ageText = (n) => (n < 60 ? pl(n, "day") : n < 730 ? `${Math.floor(n / 30.44)} months` : `${(n / 365.25).toFixed(1)} years`);

  /* ---------- reading a question ---------- */
  const MON = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const WD = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  function dates(q, B) {
    const t = B.day, range = (a, b, say) => ({ a, b, say });
    let m;
    if (/\btoday\b/.test(q)) return range(t, t, fd(t));
    if (/\byesterday\b/.test(q)) return range(add(t, -1), add(t, -1), fd(add(t, -1)));
    if ((m = q.match(/\b(?:last|past|previous)\s+(\d+)\s+(day|week|month)s?\b/))) { const n = m[1] * { day: 1, week: 7, month: 30 }[m[2]]; return range(add(t, 1 - n), t, `${fd(add(t, 1 - n))} to ${fd(t)}`); }
    const sun = add(t, -D(t).getDay());
    if (/\bthis week\b/.test(q)) return range(sun, t, `this week, ${fd(sun)} to ${fd(t)}`);
    if (/\blast week\b/.test(q)) return range(add(sun, -7), add(sun, -1), `last week, ${fd(add(sun, -7))} to ${fd(add(sun, -1))}`);
    if (/\bthis month\b/.test(q)) return range(t.slice(0, 8) + "01", t, `this month, ${fd(t.slice(0, 8) + "01")} to ${fd(t)}`);
    if (/\blast month\b/.test(q)) { const e = add(t.slice(0, 8) + "01", -1); return range(e.slice(0, 8) + "01", e, D(e).toLocaleDateString("en-US", { month: "long", year: "numeric" })); }
    const mon = "(" + MON.map((x) => x.slice(0, 3) + "(?:" + x.slice(3) + ")?").join("|").replace("sep(?:tember)?", "sept?(?:ember)?") + ")";
    const yr = (mo, d, y) => { let Y = y ? Number(y) : Number(t.slice(0, 4)); let s = `${Y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`; if (!y && s > t) s = `${Y - 1}${s.slice(4)}`; return s; };
    const since = /\b(since|after|from)\b/.test(q);
    if ((m = q.match(new RegExp("\\b" + mon + "\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(20\\d\\d))?\\b"))) && m[2] >= 1 && m[2] <= 31) { const s = yr(MON.findIndex((x) => x.startsWith(m[1].slice(0, 3))) + 1, m[2], m[3]); return since ? range(s, t, `${fd(s)} to ${fd(t)}`) : range(s, s, fd(s)); }
    if ((m = q.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)) && m[1] <= 12) { const s = yr(m[1], m[2], m[3] && (m[3].length === 2 ? "20" + m[3] : m[3])); return since ? range(s, t, `${fd(s)} to ${fd(t)}`) : range(s, s, fd(s)); }
    if ((m = q.match(new RegExp("\\b" + mon + "\\b(?:\\s+(20\\d\\d))?"))) && !(m[1] === "may" && !/\bin may\b/.test(q))) { const mo = MON.findIndex((x) => x.startsWith(m[1].slice(0, 3))) + 1, a = yr(mo, 1, m[2]), z = D(a); z.setMonth(z.getMonth() + 1); z.setDate(0); return since ? range(a, t, `${fd(a)} to ${fd(t)}`) : range(a, iso(z), z.toLocaleDateString("en-US", { month: "long", year: "numeric" })); }
    const w = WD.findIndex((x) => new RegExp("\\b" + x + "\\b").test(q));
    if (w >= 0) { const back = (D(t).getDay() - w + 7) % 7, s = add(t, -back); return range(s, s, fd(s, { weekday: "long", month: "short", day: "numeric" })); }
    return null;
  }

  function ids(raw, B) {
    /* spoken numbers arrive in pieces ("lot 061 42") and without the zero in front */
    raw = String(raw).replace(/\b(lot|trailer|seal|load|reference|receipt|pallet|item|container)(?: number)?\s+((?:[a-z]\s*)?\d[\d\s-]*\d)\b/gi, (m, a, n) => a + " " + n.replace(/\s+/g, "")).replace(/\b(lat|lott)(?=\s+\w*\d)/gi, "lot").replace(/\bbay (?:number )?(\d{1,3})\b/gi, (m, n) => "bay XLR" + n.padStart(3, "0"));
    const loose = /\blot\b/i.test(raw) ? new Map([...B.inv, ...B.tx].map((r) => [up(r.lot).replace(/^0+/, ""), up(r.lot)])) : new Map();
    const words = raw.split(/[\s,;?!]+/).map((w) => up(w).replace(/^[#(]+|[.)]+$/g, "")).filter((w) => w.length > 2 && /\d/.test(w));
    const all = up(raw), hit = [];
    for (const w of words) {
      const bay = "XLR" + (w.match(/^(?:XLR-?)?(\d{1,3})$/) || ["", "x"])[1].padStart(3, "0");
      if (B.inv.some((r) => r.i === w) || B.tx.some((r) => r.i === w)) hit.push({ t: "item", v: w });
      else if ((/^XLR/.test(w) || /\bBAY\b/.test(all)) && B.inv.some((r) => r.bay === bay)) hit.push({ t: "bay", v: bay });
      else if (B.inv.some((r) => up(r.lot) === w) || B.tx.some((r) => up(r.lot) === w)) hit.push({ t: "lot", v: w });
      else if (loose.has(w.replace(/^0+/, ""))) hit.push({ t: "lot", v: loose.get(w.replace(/^0+/, "")) });
      else if (B.loads.some((l) => up(l.trailer) === w && /TRAILER|CONTAINER|TRUCK/.test(all)) || (w.length > 4 && B.loads.some((l) => up(l.trailer) === w))) hit.push({ t: "trailer", v: w });
      else if (B.loads.some((l) => up(l.seal) === w)) hit.push({ t: "seal", v: w });
      else if (B.loads.some((l) => up(l.ref).replace(/^TRANSFER /, "") === w || String(l.rc) === w)) hit.push({ t: "ref", v: w });
      else if (B.inv.some((r) => String(r.id) === w) || B.tx.some((r) => String(r.id) === w)) hit.push({ t: "pallet", v: w });
      else if (B.inv.some((r) => up(r.ref).replace(/^TRANSFER /, "") === w)) hit.push({ t: "invref", v: w });
    }
    return hit;
  }

  function ask(raw, B) {
    const q = String(raw).toLowerCase().replace(/[\u2018\u2019]/g, "'"), hit = ids(raw, B), when = dates(q, B);
    const brand = BRANDS.find((b) => b[2].test(q)), id = hit[0], has = (re) => re.test(q);
    let kind = KINDS.kd.re.test(q) ? "kd" : Object.keys(KINDS).find((k) => k !== "glass" && KINDS[k].re.test(q)) || (KINDS.glass.re.test(q) ? "glass" : "");
    const inn = has(/\b(received?|receiv\w*|came in|come in|arriv\w*|inbound|incoming|deliver\w*|unload\w*|get|got)\b/), out = has(/\b(ship\w*|went (back|out)|go (back|out)|sent|outbound|left|return\w*|pulled|leave)\b/) || (has(/\bto the plant\b/) && !inn);
    const old = has(/\b(old(er|est)?|aging|age|longest|sitting|been here|over a year|slow)\b/), where = has(/\b(where|bays?|located|location)\b/), lastly = has(/\b(last|latest|most recent)\b/) && !when;
    const trucks = has(/\b(trucks?|loads?|trailers?|containers?|truckloads?)\b/), whoCar = has(/\bcarriers?\b/), lots = has(/\blots?\b/) && !(id && id.t === "lot");
    const R = [];
    if (brand) R.push(brand[0]); if (kind) R.push(KINDS[kind].name.toLowerCase());
    let pick = (r) => (!brand || r.b === brand[0]) && (!kind || r.k === kind);
    /* "Malibu bottles": their glass sits in cartons, so say what is there instead of answering zero */
    if (brand && kind && !B.inv.some(pick) && !B.tx.some(pick)) { kind = ""; R.pop(); }
    if (id && (id.t === "item" || id.t === "lot")) { const p0 = pick; pick = (r) => p0(r) && up(id.t === "item" ? r.i : r.lot) === id.v; R.push(`${id.t} ${id.v}`); }
    const read = (x) => "Read as: " + [...R, x].filter(Boolean).join(", ") + ".";
    const name = R.length ? R.join(" ") : "everything";

    if (id && ["trailer", "seal", "ref"].includes(id.t)) {
      const l = B.loads.filter((l) => (id.t === "trailer" ? up(l.trailer) : id.t === "seal" ? up(l.seal) : up(l.ref).replace(/^TRANSFER /, "")) === id.v || (id.t === "ref" && String(l.rc) === id.v));
      const p = sum(l, (x) => x.n);
      return { big: nf(p), say: `${p === 1 ? "pallet" : "pallets"} on ${l.length === 1 ? `one load, ${l[0].out ? "sent to the " + PLANT : "received from " + l[0].from} ${fd(l[0].t)}` : pl(l.length, "load")}`, more: qtyText(l.flatMap((x) => x.rows)), loads: l, read: `Read as: ${id.t === "ref" ? "load" : id.t} ${id.v}.` };
    }
    if (id && id.t === "bay") { const a = B.inv.filter((r) => r.bay === id.v); return { big: nf(a.length), say: `pallets in bay ${id.v}`, more: qtyText(a), inv: a, read: `Read as: bay ${id.v}.` }; }
    if (id && id.t === "invref") { const a = B.inv.filter((r) => up(r.ref).replace(/^TRANSFER /, "") === id.v); return { big: nf(a.length), say: `pallets on hand from ${a[0].ref}, received ${fd(a[0].rec)}`, more: qtyText(a), inv: a, read: `Read as: reference ${id.v}.` }; }
    if (id && id.t === "pallet") {
      const r = B.inv.find((x) => String(x.id) === id.v), o = B.tx.find((x) => String(x.id) === id.v);
      return r ? { big: r.bay, say: `is where pallet ${id.v} is. ${r.d}, lot ${r.lot}, received ${fd(r.rec)}`, more: qtyText([r]), inv: [r], read: `Read as: Control # ${id.v}.` }
        : { big: fd(o.t, { month: "short", day: "numeric" }), say: `is when pallet ${id.v} ${o.out ? "went to the " + PLANT : "came in"}. ${o.d}, lot ${o.lot}`, more: qtyText([o]), loads: B.loads.filter((l) => l.rc === o.rc), read: `Read as: Control # ${id.v}.` };
    }

    if ((inn || out || trucks || whoCar || (when && !old)) && !(where && !when)) {
      const dir = out && !inn ? "O" : inn && !out ? "I" : "";
      let l = B.loads.filter((x) => (!dir || x.out === (dir === "O")) && x.rows.some(pick));
      const word = dir === "O" ? "sent to the plant" : dir === "I" ? "received" : "in and out";
      if (lastly && l.length) { const x = l[0], rows = x.rows.filter(pick); return { big: fd(x.t, { month: "short", day: "numeric" }), say: `was the latest load ${x.out ? "to the " + PLANT : "in from " + x.from}${R.length ? " with " + name : ""}: ${pl(rows.length, "pallet")}`, more: qtyText(rows), loads: l.filter((y) => y.t === x.t), read: read("latest load, " + word) }; }
      const w = when || { a: B.first, b: B.day, say: `${fd(B.first)} to ${fd(B.day)}, all this app holds` };
      l = l.filter((x) => x.t >= w.a && x.t <= w.b);
      const rows = l.flatMap((x) => x.rows.filter(pick)), warn = w.a < B.first ? ` Load history here starts ${fd(B.first)}.` : "";
      if (!l.length) return { big: "0", say: `loads ${word}${R.length ? " with " + name : ""} for ${w.say}`, more: "", read: read(`${word}, ${w.say}`) + warn };
      if (whoCar) return { big: nf(new Set(l.map((x) => x.car).filter(Boolean)).size), say: "carriers on these loads", bars: [...group(l, (x) => x.car || "Not recorded")].map(([k, a]) => [k, a.length, "load"]).sort((a, b) => b[1] - a[1]), loads: l, read: read(`${word}, ${w.say}`) + warn };
      if (!dir) { const i = l.filter((x) => !x.out), o = l.filter((x) => x.out), n = (z) => sum(z, (x) => x.rows.filter(pick).length); return { big: nf(l.length), say: `${l.length === 1 ? "load" : "loads"}: ${n(i)} pallets in on ${i.length}, ${n(o)} out on ${o.length}`, more: "", loads: l, read: read(`in and out, ${w.say}`) + warn }; }
      return trucks ? { big: nf(l.length), say: `${l.length === 1 ? "load" : "loads"} ${word}, ${pl(rows.length, "pallet")}`, more: qtyText(rows), loads: l, read: read(`${word}, ${w.say}`) + warn }
        : lead({ big: nf(rows.length), say: `${rows.length === 1 ? "pallet" : "pallets"} ${word} on ${pl(l.length, "load")}`, more: qtyText(rows), loads: l, read: read(`${word}, ${w.say}`) + warn }, rows, q);
    }

    const a = B.inv.filter(pick);
    if (!R.length && !old && !lots && !where && !has(/\b(how many|how much|on hand|total|pallets?|inventory|stock|everything|have|brands?|items?|products?)\b/))
      return { big: "", say: "I could not match that to your inventory or loads.", more: "Try a brand, a lot, an item number, a trailer, a date, or one of the examples.", read: "", none: true };
    if (!a.length) return { big: "0", say: `pallets of ${name} on hand`, more: "", loads: B.loads.filter((x) => x.rows.some(pick)), read: read("on hand") };
    if (old) {
      const m = q.match(/\b(\d+)\s*(day|month|year)s?\b/), n = m ? m[1] * { day: 1, month: 30.44, year: 365 }[m[2]] : has(/\ba year\b/) ? 365 : 0;
      const s = a.slice().sort((x, y) => (x.rec < y.rec ? -1 : x.rec > y.rec ? 1 : x.id - y.id));
      if (n) { const o = s.filter((r) => r.age > n); return { big: nf(o.length), say: `pallets here more than ${m ? m[0] : "a year"}, of ${nf(a.length)} on hand`, more: "", bars: brandBars(o), inv: o, read: read(`on hand more than ${m ? m[0] : "a year"}`) }; }
      return { big: ageText(s[0].age), say: `is how long the oldest pallet has been here: ${s[0].d}, lot ${s[0].lot}, bay ${s[0].bay}`, more: `Received ${fd(s[0].rec)}`, inv: s, read: read("on hand, oldest first") };
    }
    if (lots) { const g = [...group(a, (r) => r.lot)]; return { big: nf(g.length), say: `lots of ${name} on hand, ${pl(a.length, "pallet")}`, more: qtyText(a), bars: g.map(([k, r]) => [k || "No lot", r.length, "pallet"]).sort((x, y) => y[1] - x[1]).slice(0, 12), inv: a, read: read("lots on hand") }; }
    if (where) { const g = [...group(a, (r) => r.bay)].sort((x, y) => (x[0] < y[0] ? -1 : 1)); return { big: nf(g.length), say: `${g.length === 1 ? "bay holds" : "bays hold"} ${name}, ${pl(a.length, "pallet")}`, more: g.slice(0, 40).map(([k, r]) => `${k} (${r.length})`).join(", ") + (g.length > 40 ? `, and ${g.length - 40} more` : ""), inv: a, read: read("where it is") }; }
    return lead({ big: nf(a.length), say: `${a.length === 1 ? "pallet" : "pallets"} of ${name} on hand`, more: qtyText(a), bars: R.length ? itemBars(a) : brandBars(a), inv: a, read: read("on hand") }, a, q);
  }
  /* "How many cases ...": lead with pieces when that is what was asked and there is one kind to count */
  function lead(x, rows, q) {
    const ks = [...new Set(rows.map((r) => r.k))]; if (ks.length !== 1) return x;
    const K = KINDS[ks[0]]; if (/\bpallets?\b/.test(q) || !new RegExp("\\bhow many\\b.*\\b(" + K.unit + "|" + K.units + "|caps?|corks?|" + (ks[0] === "kd" ? "cartons?|boxes|kds?" : "caps?") + ")\\b").test(q)) return x;
    const on = x.say.match(/^pallets? of (.*) on hand$/), nm = on && on[1].replace(new RegExp("\\s*" + K.name + "$", "i"), "");
    return { ...x, big: nf(sum(rows, (r) => r.q)), say: on ? `${K.units}${nm ? " of " + nm : ""} on hand, on ${pl(rows.length, "pallet")}` : `${K.units} on ${x.big} ${x.say}`, more: "" };
  }
  const itemBars = (a) => [...group(a, (r) => r.i)].map(([i, r]) => [`${r[0].d}`, r.length, "pallet"]).sort((x, y) => y[1] - x[1]).slice(0, 10);
  const brandBars = (a) => [...group(a, (r) => r.b)].map(([b, r]) => [b, r.length, "pallet"]).sort((x, y) => y[1] - x[1]).slice(0, 10);

  root.Brain = { build, ask, KINDS, BRANDS, PLANT, nf, pl, fd, add, days, sum, group, qty, qtyText, ageText, up };
})(typeof window === "undefined" ? globalThis : window);
