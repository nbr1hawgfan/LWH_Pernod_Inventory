/* Sign-in, live data and the screens. The numbers come from brain.js. */
(function () {
  "use strict";
  const $ = (i) => document.getElementById(i), esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const { KINDS, BRANDS, PLANT, nf, pl, fd, add, sum, group, qtyText, ageText, up } = Brain;
  const short = (d) => fd(d, { month: "short", day: "numeric" });
  const C = window.APP_CONFIG, KEY = "custapp_" + C.customer, S = { token: null, name: "", role: "customer" }, isLwh = () => S.role !== "customer";
  let B = null, reqs = [];

  /* ---------- server ---------- */
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } }, clear() { try { localStorage.removeItem(KEY); } catch { /* fine */ } } };
  async function post(url, action, more) {
    let r; try { r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, token: S.token, ...more }) }); } catch { throw new Error("Can't reach the inventory server. Check your connection and try again."); }
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && d.error === "SESSION_EXPIRED") { signOut(true); throw new Error("SESSION_EXPIRED"); }
    if (!r.ok) throw new Error(d.error || "Something went wrong. Please try again.");
    return d;
  }
  const api = (action, more) => post(C.api, action, more), app = (action, more) => post(C.api, action, more);

  /* ---------- messages and dialogs ---------- */
  let tt; const toast = (m, ms) => { $("toast").textContent = m; $("toast").hidden = false; clearTimeout(tt); tt = setTimeout(() => ($("toast").hidden = true), ms || 4000); };
  const fail = (e) => { if (e && e.message !== "SESSION_EXPIRED") toast(e.message, 6000); };
  let onClose = null;
  function openModal(title, html, buttons, closed) {
    $("modalTitle").textContent = title; $("modalBody").innerHTML = html; $("modalFoot").innerHTML = ""; onClose = closed || null;
    buttons.forEach((b) => { const el = document.createElement("button"); el.className = "btn " + (b.cls || ""); el.textContent = b.label; el.onclick = b.onClick || closeModal; $("modalFoot").appendChild(el); });
    $("modal").hidden = false; const f = $("modalBody").querySelector("input,select,textarea") || $("modalFoot").lastChild; if (f) setTimeout(() => f.focus(), 30);
  }
  function closeModal() { $("modal").hidden = true; const f = onClose; onClose = null; if (f) f(); }
  const confirmBox = (title, html, ok, cls) => new Promise((res) => { let done = false; const end = (v) => { done = true; closeModal(); res(v); }; openModal(title, html, [{ label: "Go back", onClick: () => end(false) }, { label: ok, cls: cls || "primary", onClick: () => end(true) }], () => done || res(false)); });
  $("modal").onclick = (e) => { if (e.target === $("modal")) closeModal(); }; addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal").hidden) closeModal(); });
  const fmtStamp = (v) => (v ? new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
  window.App = { $, S, esc, fmtStamp, api, busy() {}, toast, fail, openModal, closeModal, confirmBox, signOut };

  /* ---------- drawings: our own plain shapes, not any brand's bottle or label ---------- */
  let gid = 0;
  function art(kind, c) {
    c = c || "#76A0CD"; const g = "a" + ++gid, lg = `<defs><linearGradient id="${g}"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0A0D12" stop-opacity=".38"/></linearGradient></defs>`;
    const S = 'stroke="#0A0D12" stroke-width="2" stroke-linejoin="round"', two = (d) => `<path d="${d}" fill="${c}"/><path d="${d}" fill="url(#${g})" ${S}/>`;
    const btl = (x, s) => `<g transform="translate(${x} ${100 - 100 * s}) scale(${s})">${two("M23 14h14v22c0 9 11 11 11 24v34c0 4-2 6-6 6H18c-4 0-6-2-6-6V60c0-13 11-15 11-24z")}<path d="M22 3h16v12H22z" fill="#0A0D12"/><path d="M12 64h36v22H12z" fill="#fff" ${S}/></g>`;
    const box = `<path d="M8 42l38-12 46 10-40 14z" fill="#E3C79F" ${S}/><path d="M8 42l44 12v44L8 84z" fill="#CFA873" ${S}/><path d="M52 54l40-14v42L52 98z" fill="#B58A55" ${S}/>`;
    const body = {
      bottle: btl(4, .82) + btl(38, 1), one: btl(20, 1),
      can: two("M26 16h48l5 8v66l-6 9H27l-6-9V24z") + `<path d="M26 16h48l5 8H21z" fill="#DDE5EC" ${S}/><path d="M21 48h58v26H21z" fill="#fff" ${S}/>`,
      cap: `<path d="M10 62c0-7 13-12 28-12s28 5 28 12v24c0 7-13 12-28 12S10 93 10 86z" fill="#DDE5EC"/><path d="M10 62v24c0 7 13 12 28 12s28-5 28-12V62" fill="url(#${g})" ${S}/><ellipse cx="38" cy="62" rx="28" ry="11" fill="#fff" ${S}/><path d="M60 26l26 6-5 34-24-6z" fill="#C99A62" ${S}/><path d="M56 14l36 8-3 14-36-8z" fill="#0A0D12"/>`,
      case: box + `<path d="M16 58l26 7v18l-26-7z" fill="#123F75"/>`,
      carton: `<path d="M8 50l44 12v38L8 87z" fill="#CFA873" ${S}/><path d="M52 62l40-14v37l-40 15z" fill="#B58A55" ${S}/><path d="M8 50l40-13 44 11-40 14z" fill="#7F5C33" ${S}/>` + [[22, 47], [38, 51], [54, 55], [40, 41], [56, 45], [72, 49]].map(([x, y]) => `<path d="M${x - 5} ${y}V${y - 20}c0-4 2-4 2-8v-6h6v6c0 4 2 4 2 8v20z" fill="#DCEBF7" ${S}/>`).join("") + `<path d="M8 50l44 12 40-14v8L52 71 8 58z" fill="#CFA873"/><path d="M8 50l44 12 40-14" fill="none" ${S}/>`,
      kd: `<path d="M6 84l44-15 44 13-44 17z" fill="#B58A55" ${S}/><path d="M6 75l44-15 44 13-44 17z" fill="#CFA873" ${S}/><path d="M6 66l44-15 44 13-44 17z" fill="#B58A55" ${S}/><path d="M6 57l44-15 44 13-44 17z" fill="#CFA873" ${S}/><path d="M6 48l44-15 44 13-44 17z" fill="#E3C79F" ${S}/><path d="M28 41l44 13M50 33v32" stroke="#0A0D12" stroke-width="1.5" fill="none"/>`,
      film: `<path d="M14 34h56v56H14z" fill="#DCEBF7"/><path d="M14 34h56v56H14z" fill="url(#${g})" ${S}/><ellipse cx="70" cy="62" rx="14" ry="28" fill="#fff" ${S}/><ellipse cx="70" cy="62" rx="5" ry="10" fill="#0A0D12"/>`
    }[kind];
    return `<svg viewBox="${kind === "one" ? "20 0 60 102" : "0 0 100 102"}" aria-hidden="true">${lg}${body}</svg>`;
  }
  const brandColor = (n) => (BRANDS.find((b) => b[0] === n) || [])[3];
  const table = (cols, rows) => `<thead><tr>${cols.map((c) => `<th class="${c.r ? "r" : ""}">${c.sort ? `<button data-sort="${c.sort}">${c.t}${c.dir || ""}</button>` : `<span>${c.t}</span>`}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v, i) => `<td class="${cols[i].r ? "r" : ""}" data-l="${esc(cols[i].l || cols[i].t)}">${v}</td>`).join("")}</tr>`).join("")}</tbody>`;
  const day = (d) => `<span style="white-space:nowrap">${fd(d)}</span>`;
  const unitQ = (r) => `${nf(r.q)} ${r.q === 1 ? KINDS[r.k].unit : KINDS[r.k].units}`;

  /* ---------- home ---------- */
  function home() {
    if (!B.inv.length) { $("h1").textContent = "Nothing is on hand right now"; }
    const wk = B.loads.filter((l) => l.t > add(B.day, -7)), inn = wk.filter((l) => !l.out), n = sum(inn, (l) => l.n);
    $("h1").textContent = `${nf(B.inv.length)} pallets at 6th Street, ${nf(n)} of them new in the last 7 days`;
    const lastOut = B.loads.find((l) => l.out);
    $("brief").textContent = `${pl(inn.length, "load")} came in since ${short(add(B.day, -6))}. ${lastOut ? `The last load to the plant was ${short(lastOut.t)}: ${pl(lastOut.n, "pallet")}, ${qtyText(lastOut.rows)}.` : ""}`;
    $("homeEg").innerHTML = ["How many cases of Avión do we have?", "What came in yesterday?", "What has been here more than a year?", "When did we last get Jameson bottles?"].map((q) => `<button class="link" data-ask="${esc(q)}">${esc(q)}</button>`).join("");
    $("kinds").innerHTML = Object.entries(KINDS).map(([k, K]) => { const a = B.inv.filter((r) => r.k === k); return `<button data-kind="${k}">${art(K.art, k === "cans" ? "#4C8FD0" : "#A9CBE6")}<strong>${K.name}</strong><span class="big">${nf(sum(a, (r) => r.q))}</span><span>${K.units} on ${pl(a.length, "pallet")}</span></button>`; }).join("");
    const by = [...group(B.inv, (r) => r.b)].sort((a, b) => (a[0] === "Other items") - (b[0] === "Other items") || b[1].length - a[1].length);
    $("shelf").innerHTML = by.map(([b, a]) => {
      const o = a.filter((r) => r.age > 365).length, y = a.length - o, ks = [...group(a, (r) => r.k)].sort((p, q) => q[1].length - p[1].length)[0][0];
      const blk = (m, c) => Array.from({ length: Math.ceil(m / 10) }, (_, i) => `<i class="${c}" style="width:${Math.max(3, Math.min(10, m - i * 10) * 1.5)}px"></i>`).join("");
      return `<button class="${a.length > 1000 ? "wide" : ""}" data-brand="${esc(b)}">${ks === "cases" || ks === "glass" ? art("one", brandColor(b)) : art(KINDS[ks].art, brandColor(b))}<span><h3>${esc(b)}</h3><p>${pl(a.length, "pallet")}${qtyText(a) ? ": " + qtyText(a) : ""}</p><span class="blk">${blk(y, "")}${blk(o, "y")}</span></span></button>`;
    }).join("");
    const end = add(B.day, 6 - new Date(B.day + "T12:00:00").getDay()), W = Array.from({ length: 13 }, (_, i) => { const b = add(end, -7 * (12 - i)), a = add(b, -6), l = B.loads.filter((x) => x.t >= a && x.t <= b); return { a, b, i: sum(l.filter((x) => !x.out), (x) => x.n), o: sum(l.filter((x) => x.out), (x) => x.n) }; }), mx = Math.max(...W.map((w) => w.i));
    const H = (v) => (v ? Math.max(3, (v / mx) * 145) : 0);
    $("weeks").innerHTML = W.map((w) => `<button data-week="${w.a}|${w.b}" aria-label="Week of ${short(w.a)}: ${w.i} in, ${w.o} out"><span>${w.i || ""}<i style="height:${H(w.i)}px"></i></span><em>${short(w.a)}</em><span><i style="height:${Math.min(48, H(w.o))}px"></i>${w.o || ""}</span></button>`).join("");
    const A = [["Under 30 days", 0, 30], ["1 to 6 months", 30, 180], ["6 to 12 months", 180, 365.5], ["1 to 2 years", 365.5, 730], ["Over 2 years", 730, 1e5]].map(([t, a, b]) => [t, B.inv.filter((r) => r.age >= a && r.age < b).length, a, b]), am = Math.max(...A.map((x) => x[1]));
    $("ages").innerHTML = A.map(([t, n], i) => `<button data-age="${["0-30", "30-180", "180-365", "366-730", "730-99999"][i]}"><span>${t}</span><i style="width:${(n / am) * 100}%"></i><b>${nf(n)}</b></button>`).join("");
    flow();
  }

  /* Where pallets came from and went, last 90 days. Band thickness is pallets. */
  function flow() {
    const box = $("flow"), w = box.clientWidth; if (!w) return;
    const from = add(B.day, -89) > B.first ? add(B.day, -89) : B.first, near = B.loads.filter((l) => l.t >= from); if (!near.some((l) => !l.out)) { box.innerHTML = ""; return; }
    const ins = [...group(near.filter((l) => !l.out), (l) => l.from)].map(([k, a]) => [k, sum(a, (l) => l.n), a.length, k]).sort((a, b) => b[1] - a[1]), outs = near.filter((l) => l.out), on = sum(outs, (l) => l.n), ti = sum(ins, (x) => x[1]);
    const cap = `since ${short(from)}`, S = (s, z, x, y, a, b) => `<text x="${x}" y="${y}" font-size="${z}" ${a ? `text-anchor="${a}"` : ""} ${b ? 'font-weight="700"' : ""}>${esc(s)}</text>`;
    if (w < 720) { const lane = (t, n, l, q) => `<button data-loads="${esc(q)}"><b>${esc(t)}</b><span>${pl(n, "pallet")}, ${pl(l, "load")}</span><i style="width:${(n / Math.max(on, ins[0][1])) * 100}%${q === "out" ? ";background:var(--cop)" : ""}"></i></button>`; box.innerHTML = `<div class="lanes"><h3>Came in ${cap}</h3>${ins.map((x) => lane(x[0], x[1], x[2], x[3])).join("")}<h3>Went out</h3>${lane(PLANT, on, outs.length, "out")}</div>`; return; }
    const k = 190 / Math.max(ti, 1), hs = ins.map((x) => Math.max(48, x[1] * k)), h = 44 + sum(hs, (x) => x) + 10 * (ins.length - 1) + 8, cx = w * .56, bw = 190; let top = 40, y0 = h / 2 - (ti * k) / 2, s = "";
    const lx = Math.min(250, w * .27);
    ins.forEach(([t, n, l, q], i) => { const th = Math.max(4, n * k), c = top + hs[i] / 2, a = c - th / 2, m = (lx + cx) / 2; s += `<g class="hit" data-loads="${esc(q)}"><path d="M${lx} ${a}C${m} ${a} ${m} ${y0} ${cx} ${y0}V${y0 + th}C${m} ${y0 + th} ${m} ${a + th} ${lx} ${a + th}z" fill="#76A0CD"/>${S(t, 17, 0, c - 2, "", 1)}${S(`${pl(n, "pallet")}, ${pl(l, "load")}`, 15, 0, c + 18)}</g>`; y0 += th; top += hs[i] + 10; });
    const th = on * k, oy = h / 2 - th / 2, ox = cx + bw, ex = w - Math.min(170, w * .17);
    s += `<g class="hit" data-loads="out"><path d="M${ox} ${oy}H${ex - 26}V${oy - 14}L${ex} ${h / 2}L${ex - 26} ${oy + th + 14}V${oy + th}H${ox}z" fill="#CD7F3C"/>${S(PLANT, 17, w, h / 2 - 12, "end", 1)}${S(pl(on, "pallet"), 15, w, h / 2 + 10, "end")}${S(pl(outs.length, "load"), 15, w, h / 2 + 30, "end")}</g>`;
    /* the building */
    const by = h / 2 - 118, bh = 236; s += `<path d="M${cx} ${by + 26}L${cx + bw / 2} ${by}L${cx + bw} ${by + 26}V${by + bh}H${cx}z" fill="#081C36"/>${[0, 1, 2].map((i) => `<path d="M${cx + 16 + i * 55} ${by + bh - 52}h48v52h-48z" fill="#2F3B4A"/><path d="M${cx + 16 + i * 55} ${by + bh - 39}h48M${cx + 16 + i * 55} ${by + bh - 26}h48M${cx + 16 + i * 55} ${by + bh - 13}h48" stroke="#0A0D12" stroke-width="2"/>`).join("")}${S("6th Street", 18, cx + bw / 2, by + 58, "middle", 1)}<text x="${cx + bw / 2}" y="${by + 112}" font-size="50" font-weight="600" text-anchor="middle" style="font-family:var(--d)">${nf(B.inv.length)}</text>${S("pallets on hand", 16, cx + bw / 2, by + 138, "middle")}`;
    s += S(`Came in ${cap}`, 16, 0, 18, "", 1) + S("Went out", 16, w, 18, "end", 1);
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="Pallets in by source and out to the plant">${s}</svg>`;
  }

  /* ---------- ask ---------- */
  function examples() {
    const busiest = (f) => ([...group(B.inv, f)].sort((a, b) => b[1].length - a[1].length)[0] || [""])[0], tr = B.loads.find((l) => l.trailer) || {}, br = (k) => busiest((r) => (r.k === k ? r.b : "")) || "", old = [...group(B.inv, (r) => r.b)].sort((a, b) => a[1].length - b[1].length).find((x) => x[1].length > 20);
    const EG = { "On hand": ["How many empty bottles do we have?", "How many Malibu cartons do we have?", "How many KD cartons do we have?"], "Find it": [`Where is lot ${busiest((r) => r.lot)}?`, `What is in bay ${busiest((r) => r.bay).replace("XLR", "")}?`, old ? `Where is ${old[0]}?` : "Where are the caps?"], "Loads": ["How many loads came in this week?", "What went to the plant last month?", "Which carriers came in this month?"], "By number": [`Trailer ${tr.trailer || ""}`, `Seal ${(B.loads.find((l) => l.seal) || {}).seal || ""}`, `Load ${tr.ref || ""}`], "Age": ["What is our oldest Goslings?", "What has been here more than 2 years?"] };
    $("tryit").innerHTML = Object.entries(EG).map(([t, a]) => `<div><h3>${t}</h3>${a.map((q) => `<button data-ask="${esc(q)}">${esc(q)}</button>`).join("")}</div>`).join("");
  }
  let keep = [];
  function ask(q, how) {
    q = q.trim(); if (!q || !B) return null; const a = Brain.ask(q, B); dispatchEvent(new Event("wheel")); app("note", { kind: a.none ? "miss" : how || "ask", what: q }).catch(() => {}); if (how !== "voice" && window.Voice) window.Voice.off(); keep = [a]; $("askQ").value = q;
    const mx = a.bars ? Math.max(...a.bars.map((b) => b[1])) : 1;
    $("answers").innerHTML = `<article class="ans"><div class="top"><p class="q">${esc(q)}</p><button class="btn" data-clr>Clear</button></div>${a.big ? `<p class="big">${esc(a.big)}</p>` : ""}<p class="say">${esc(a.say)}</p>${a.more ? `<p class="m">${esc(a.more)}</p>` : ""}${a.bars && a.bars.length > 1 ? `<div class="bars">${a.bars.map((b) => `<div><span>${esc(b[0])}</span><i style="width:${(b[1] / mx) * 100}%"></i><b>${nf(b[1])}</b></div>`).join("")}</div>` : ""}${a.loads && a.loads.length ? `<div style="margin-top:24px">${a.loads.slice(0, 8).map((l) => loadRow(l)).join("")}${a.loads.length > 8 ? `<p class="sum" style="margin-top:12px">And ${a.loads.length - 8} more on the Loads page.</p>` : ""}</div>` : ""}${a.inv && a.inv.length ? `<div class="row" style="margin-top:20px"><button class="btn p" id="seeInv">See ${a.inv.length === 1 ? "this pallet" : `these ${nf(a.inv.length)} pallets`}</button></div>` : ""}${a.read ? `<p class="rd">${esc(a.read)}</p>` : ""}</article>`;
    go("ask"); return a;
  }
  function clearAsk() { keep = []; $("answers").innerHTML = ""; $("askQ").value = $("homeQ").value = ""; if (window.Voice) window.Voice.off(); }
  window.Hub = { ask: (q) => ask(q, "voice") };

  /* ---------- inventory ---------- */
  const F = { q: "", k: "", a: "", set: null, sort: "rec", dir: -1, p: 0 }; let shown = [];
  $("fk").innerHTML = `<option value="">All types</option>` + Object.entries(KINDS).map(([k, K]) => `<option value="${k}">${K.name}</option>`).join("");
  const norm = (s) => up(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const index = () => B.inv.forEach((r) => (r.hay = norm([r.i, r.d, r.b, r.lot, r.bay, r.id, r.ref, r.rc, r.from, KINDS[r.k].name].join(" "))));
  function inventory() {
    const t = norm(F.q).split(/[\s,]+/).filter(Boolean), [lo, hi] = F.a ? F.a.split("-").map(Number) : [0, 1e6];
    let a = (F.set || B.inv).filter((r) => (!F.k || r.k === F.k) && r.age >= lo && r.age <= hi && t.every((x) => r.hay.includes(x)));
    a = a.slice().sort((x, y) => { const p = x[F.sort], q = y[F.sort]; return (p < q ? -1 : p > q ? 1 : x.id - y.id) * F.dir; }); shown = a;
    const pages = Math.max(1, Math.ceil(a.length / 50)); F.p = Math.min(F.p, pages - 1);
    $("invSum").textContent = `${pl(a.length, "pallet")}${qtyText(a) ? ": " + qtyText(a) : ""}${F.set ? " (from your question)" : ""}`;
    const c = (t, s, r) => ({ t, l: t, sort: s, r, dir: F.sort === s ? (F.dir > 0 ? " \u2191" : " \u2193") : "" });
    $("invT").innerHTML = table([c("Item", "i"), c("Description", "d"), c("Lot", "lot"), c("Quantity", "q", 1), c("Bay", "bay"), c("Received", "rec"), c("Days here", "age", 1), c("Control #", "id"), c("Reference", "ref")], a.slice(F.p * 50, F.p * 50 + 50).map((r) => [esc(r.i), `<b>${esc(r.d)}</b>`, esc(r.lot), unitQ(r), esc(r.bay), day(r.rec), nf(r.age), r.id, esc(r.ref)]));
    $("pg").textContent = `Page ${F.p + 1} of ${pages}`; $("prev").disabled = !F.p; $("next").disabled = F.p >= pages - 1;
  }
  const setInv = (o) => { Object.assign(F, { q: "", k: "", a: "", set: null, p: 0 }, o); $("q").value = F.q; $("fk").value = F.k; $("fa").value = F.a; inventory(); go("inventory"); };
  function excel() {
    if (!window.XLSX) return toast("The Excel tool is still loading. Try again in a moment.");
    const ws = XLSX.utils.aoa_to_sheet([["Item", "Description", "Brand", "Type", "Lot", "Quantity", "Unit", "Bay", "Received", "Days here", "Control #", "Reference"], ...shown.map((r) => [r.i, r.d, r.b, KINDS[r.k].name, r.lot, r.q, KINDS[r.k].units, r.bay, new Date(r.rec + "T00:00:00"), r.age, r.id, r.ref])], { dateNF: "mm/dd/yyyy" });
    ws["!cols"] = [15, 44, 18, 19, 13, 12, 11, 11, 12, 10, 11, 22].map((wch) => ({ wch })); ws["!autofilter"] = { ref: ws["!ref"] };
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Inventory"); XLSX.writeFile(wb, `Pernod Ricard Inventory ${B.day}.xlsx`);
  }
  const copy = async (s, b) => { const was = b.textContent; try { await navigator.clipboard.writeText(s); b.textContent = "Copied"; } catch (e) { b.textContent = "Copy was blocked"; } setTimeout(() => (b.textContent = was), 2000); };

  /* ---------- products ---------- */
  let pb = "";
  function products() {
    const names = [...group(B.inv, (r) => r.b)].sort((a, b) => b[1].length - a[1].length).map((x) => x[0]);
    $("brandChips").innerHTML = ["", ...names].map((n) => `<button class="${n === pb ? "on" : ""}" data-pb="${esc(n)}">${esc(n || "All")}</button>`).join("");
    $("prods").innerHTML = [...group(B.inv.filter((r) => !pb || r.b === pb), (r) => r.i)].sort((a, b) => b[1].length - a[1].length).map(([i, a]) => { const r = a[0], old = a.reduce((m, x) => (x.rec < m ? x.rec : m), "9"); return `<details class="prod" data-item="${esc(i)}"><summary>${r.k === "cases" ? art("one", brandColor(r.b)) : art(KINDS[r.k].art, brandColor(r.b))}<span><b>${esc(r.d)}</b><small>${esc(i)}, ${esc(r.b)}</small></span><span>${pl(a.length, "pallet")}</span><span>${qtyText(a)}</span><span>Since ${fd(old, { month: "short", year: "numeric" })}</span></summary><div class="in2"></div></details>`; }).join("");
  }
  function lots(d) {
    const i = d.dataset.item, a = B.inv.filter((r) => r.i === i), g = [...group(a, (r) => r.lot)].map(([l, r]) => ({ l, r, a: r.reduce((m, x) => (x.rec < m ? x.rec : m), "9") })).sort((x, y) => (x.a < y.a ? -1 : 1));
    d.lastElementChild.innerHTML = `<div class="scroll"><table class="stack">${table([{ t: "Lot" }, { t: "Pallets", r: 1 }, { t: "Quantity", r: 1 }, { t: "First received" }, { t: "Here for" }, { t: "Bays" }], g.map((x) => [`<b>${esc(x.l || "None")}</b>`, nf(x.r.length), qtyText(x.r), day(x.a), ageText(x.r.reduce((m, y) => Math.max(m, y.age), 0)), esc([...new Set(x.r.map((y) => y.bay))].sort().join(", "))]))}</table></div><div class="row" style="margin-top:14px"><button class="btn p" data-req="${esc(i)}">Request this product</button><button class="btn" data-inv="${esc(i)}">See the pallets</button></div>`;
  }

  /* ---------- loads ---------- */
  const L = { a: "", b: "", dir: "", from: "", q: "", say: "" };
  const loadRow = (l) => { const m = [...new Set(l.rows.map((r) => r.d))]; return `<details class="ld" data-rc="${l.rc}"><summary><b>${short(l.t)}</b><span class="dir ${l.out ? "o" : ""}">${l.out ? "Out" : "In"}</span><span>${esc(l.out ? "To " + l.to : "From " + l.from)}</span><span>${esc(m.slice(0, 2).join(", "))}${m.length > 2 ? ` and ${m.length - 2} more` : ""}</span><b>${pl(l.n, "pallet")}</b></summary><div class="in2"></div></details>`; };
  /* every pallet on a load, with its bay; the same rows feed the screen, the packing list and Excel */
  const SORT = { bay: ["Bay", (r) => (r.bay || "~") + "|" + r.i + "|" + r.lot], item: ["Item and lot", (r) => r.i + "|" + r.lot + "|" + r.bay], lot: ["Lot", (r) => r.lot + "|" + r.i + "|" + r.bay], id: ["Control #", (r) => String(r.id).padStart(12, "0")] };
  let sortBy = "bay";
  const sorted = (rows) => rows.slice().sort((x, y) => { const p = SORT[sortBy][1](x), q = SORT[sortBy][1](y); return p < q ? -1 : p > q ? 1 : x.id - y.id; });
  const bayWord = (l) => (l.out ? "Pulled from bay" : "Bay"), bayOf = (r) => r.bay || "Not recorded";
  const carrier = (l) => (l.car === "LWH" ? "Logistics Warehouse" : l.car);
  function loadDet(d) {
    const l = B.loads.find((x) => String(x.rc) === d.dataset.rc), f = [["Date", fd(l.t)], ["Reference", l.ref], ["Carrier", carrier(l)], ["Trailer", l.trailer], ["Seal", l.seal], ["Receipt", l.rc], ["Total", `${pl(l.n, "pallet")}${qtyText(l.rows) ? ", " + qtyText(l.rows) : ""}`]].filter((x) => x[1]);
    d.lastElementChild.innerHTML = `<dl>${f.map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join("")}</dl><div class="bar"><button class="btn p" data-pk="${l.rc}">Print packing list</button><button class="btn" data-px="${l.rc}">Export to Excel</button><label>Sort by <select class="in" data-ps>${Object.entries(SORT).map(([k, v]) => `<option value="${k}" ${k === sortBy ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label></div><div class="scroll"><table class="stack">${table([{ t: bayWord(l) }, { t: "Control #" }, { t: "Item" }, { t: "Description" }, { t: "Lot" }, { t: "Quantity", r: 1 }], sorted(l.rows).map((r) => [`<b>${esc(bayOf(r))}</b>`, r.id, esc(r.i), esc(r.d), esc(r.lot), unitQ(r)]))}</table></div>`;
  }
  const bySum = (rows) => [...group(rows, (r) => r.i + "|" + r.lot).values()].sort((a, b) => (a[0].i + a[0].lot < b[0].i + b[0].lot ? -1 : 1));
  function printOut(title, html) {
    const a = $("printArea"), old = document.title; a.innerHTML = html; document.title = title;
    const done = () => { removeEventListener("afterprint", done); document.title = old; a.innerHTML = ""; }; addEventListener("afterprint", done); setTimeout(() => print(), 60);
  }
  const pTable = (bay, rows) => `<table><thead><tr><th class="bk"></th><th>${bay}</th><th>Control #</th><th>Item</th><th>Description</th><th>Lot</th><th class="r">Quantity</th></tr></thead><tbody>${rows.map((r) => `<tr><td></td><td class="bay">${esc(r.bay || "")}</td><td>${r.id}</td><td>${esc(r.i)}</td><td>${esc(r.d)}</td><td>${esc(r.lot)}</td><td class="r">${unitQ(r)}</td></tr>`).join("")}<tr class="tot"><td colspan="6">${pl(rows.length, "pallet")}</td><td class="r">${qtyText(rows).replace(/, | and /g, "<br>")}</td></tr></tbody></table>`;
  const pSum = (rows) => { const g = bySum(rows); return g.length < 2 ? "" : `<div class="keep"><h2>By item and lot</h2><table><thead><tr><th>Item</th><th>Description</th><th>Lot</th><th class="r">Pallets</th><th class="r">Quantity</th></tr></thead><tbody>${g.map((a) => `<tr><td>${esc(a[0].i)}</td><td>${esc(a[0].d)}</td><td>${esc(a[0].lot)}</td><td class="r">${a.length}</td><td class="r">${qtyText(a)}</td></tr>`).join("")}</tbody></table></div>`; };
  function packing(rc) {
    const l = B.loads.find((x) => String(x.rc) === String(rc)), c = (t, v) => `<td><b>${t}</b>${esc(v || "Not recorded")}</td>`;
    printOut(`Packing list ${l.ref || l.rc}`, `<div class="ph"><div><h1>Packing list</h1>Pernod Ricard, stored at Logistics Warehouse, Inc.</div><div><strong>${esc(l.ref || l.rc)}</strong><br>${fd(l.t)}, ${l.out ? "outbound" : "inbound"}</div></div>
      <table class="info"><tr>${c("Carrier", carrier(l))}${c("Trailer", l.trailer)}${c("Seal", l.seal)}${c("Receipt", String(l.rc))}${c("From", l.from)}${c("To", l.to)}</tr></table>${pTable(l.out ? "From bay" : "Bay", sorted(l.rows))}${pSum(l.rows)}<div class="sg"><span>Checked by</span><span>Date and time</span></div>`);
  }
  function packXl(rc) {
    if (!window.XLSX) return toast("The Excel tool is still loading. Try again in a moment.");
    const l = B.loads.find((x) => String(x.rc) === String(rc)), h = [["Packing list", l.ref || l.rc], ["Date", fd(l.t)], ["Direction", l.out ? "Outbound" : "Inbound"], ["From", l.from], ["To", l.to], ["Carrier", carrier(l)], ["Trailer", l.trailer], ["Seal", l.seal], ["Receipt", l.rc], []];
    const ws = XLSX.utils.aoa_to_sheet([...h, [bayWord(l), "Control #", "Item", "Description", "Lot", "Quantity", "Unit"], ...sorted(l.rows).map((r) => [r.bay, r.id, r.i, r.d, r.lot, r.q, KINDS[r.k].units])]); ws["!cols"] = [16, 22, 16, 44, 14, 12, 12].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "Packing list"); XLSX.writeFile(wb, `Packing List ${String(l.ref || l.rc).replace(/[^\w.-]+/g, " ").trim()}.xlsx`);
  }
  document.addEventListener("change", (e) => { if (!e.target.matches("[data-ps]")) return; sortBy = e.target.value; document.querySelectorAll("details.ld").forEach((d) => { if (d.lastElementChild.innerHTML) loadDet(d); }); });

  /* ---------- calendar: what moved, and when ---------- */
  const CAL = { mo: 0, sel: "", q: "", dir: "" };
  const ym = (d) => +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1;
  function calendar() {
    const t = norm(CAL.q).split(/\s+/).filter(Boolean), hit = (l) => l.rows.filter((r) => t.every((x) => norm([r.i, r.d, r.b, r.lot, l.ref, l.trailer].join(" ")).includes(x)));
    const all = B.loads.filter((l) => !CAL.dir || l.out === (CAL.dir === "O")).map((l) => ({ l, n: hit(l).length })).filter((x) => x.n), by = group(all, (x) => x.l.t), due = group(reqs.filter((r) => ["requested", "proposed", "confirmed"].includes(r.status)), (r) => r.need_date);
    const now = ym(B.day), last = Math.max(now, ...[...due.keys()].map(ym)), first = ym(B.first); CAL.mo = Math.min(last, Math.max(Math.min(first + 2, last), CAL.mo || now));
    if (!by.has(CAL.sel) && !due.has(CAL.sel)) CAL.sel = all.length ? all[0].l.t : "";
    $("calDir").innerHTML = [["", "In and out"], ["I", "In only"], ["O", "Out only"]].map(([k, n]) => `<button data-cd="${k}" class="${k === CAL.dir ? "on" : ""}">${n}</button>`).join("");
    $("mPrev").disabled = CAL.mo - 2 <= first; $("mNext").disabled = CAL.mo >= last;
    $("months").innerHTML = [2, 1, 0].map((k) => {
      const m = CAL.mo - k, y = Math.floor(m / 12), mm = m % 12, pre = `${y}-${String(mm + 1).padStart(2, "0")}-`, len = new Date(y, mm + 1, 0).getDate(), mine = all.filter((x) => x.l.t.startsWith(pre)), sm = (o) => sum(mine.filter((x) => x.l.out === o), (x) => x.n);
      let h = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => `<div class="d">${x}</div>`).join("") + "<div></div>".repeat(new Date(y, mm, 1).getDay());
      for (let i = 1; i <= len; i++) {
        const s = pre + String(i).padStart(2, "0"), a = by.get(s) || [], I = sum(a.filter((x) => !x.l.out), (x) => x.n), O = sum(a.filter((x) => x.l.out), (x) => x.n), q = due.has(s), w = s === B.day ? "now" : "";
        h += I || O || q ? `<button data-cal="${s}" class="${w} ${s === CAL.sel ? "sel" : ""}" aria-label="${fd(s, { weekday: "long", month: "long", day: "numeric" })}: ${I} in, ${O} out${q ? ", requested load due" : ""}"><span>${i}</span>${I ? `<b>${I}</b>` : ""}${O ? `<b class="o">${O}</b>` : ""}${q ? '<b class="q">Due</b>' : ""}</button>` : `<div class="x ${w}"><span>${i}</span></div>`;
      }
      return `<div><h3>${new Date(y, mm, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}<span>${mine.length ? `${nf(sm(false))} in, ${nf(sm(true))} out` : ""}</span></h3><div class="cal">${h}</div></div>`;
    }).join("");
    const a = by.get(CAL.sel) || [], d = due.get(CAL.sel) || [];
    $("dayBox").innerHTML = !CAL.sel ? `<p class="sum">Nothing matches since ${fd(B.first)}.</p>` : `<h2 style="margin-bottom:6px">${fd(CAL.sel, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h2><p class="sum">${a.length ? `${pl(a.length, "load")}, ${pl(sum(a, (x) => x.n), CAL.q ? "matching pallet" : "pallet")}. Select a load for its pallets and packing list.` : ""}</p>${d.map((r) => `<p class="sum">Request #${r.id} is due: ${pl(sum(r.lines, (x) => x.n), "pallet")}, ${ST[r.status].toLowerCase()}. <a href="#request" style="color:var(--navy)">See requests</a></p>`).join("")}${a.map((x) => loadRow(x.l)).join("")}`;
  }
  function loads() {
    const t = norm(L.q).split(/\s+/).filter(Boolean), a = B.loads.filter((l) => (!L.a || (l.t >= L.a && l.t <= L.b)) && (!L.dir || l.out === (L.dir === "O")) && (!L.from || l.from === L.from) && t.every((x) => norm([l.ref, l.rc, l.from, l.to, l.car, l.trailer, l.seal, ...l.rows.flatMap((r) => [r.i, r.d, r.lot, r.b])].join(" ")).includes(x)));
    const ch = [["All dates", !L.a, "all"], ["Last 7 days", L.a === add(B.day, -6) && L.b === B.day, "7"], ["Last 30 days", L.a === add(B.day, -29) && L.b === B.day, "30"], ["In and out", !L.dir, "dir"], ["In only", L.dir === "I", "dirI"], ["Out only", L.dir === "O", "dirO"]];
    $("loadChips").innerHTML = ch.map((c) => `<button class="${c[1] ? "on" : ""}" data-lc="${c[2]}">${c[0]}</button>`).join("") + (L.from ? `<button class="on" data-lc="from">From ${esc(L.from)}, clear</button>` : "") + (L.say ? `<button class="on" data-lc="all">${esc(L.say)}, clear</button>` : "");
    const p = (o) => sum(a.filter((l) => l.out === o), (l) => l.n);
    $("loadSum").textContent = `${pl(a.length, "load")}: ${nf(p(false))} pallets in, ${nf(p(true))} out`;
    $("loadList").innerHTML = a.map(loadRow).join("") || "<p>No loads match. Clear a filter to see more.</p>"; $("loadsNote").textContent = `Loads from ${fd(B.first)} on. Select one for every pallet and a packing list.`;
  }
  const setLoads = (o) => { Object.assign(L, { a: "", b: "", dir: "", from: "", q: "", say: "" }, o); $("lq").value = L.q; loads(); go("loads"); };

  /* ---------- request a load ---------- */
  let byItem = new Map(), R = [];
  function items() {
    byItem = group(B.inv, (r) => r.i); byItem.forEach((a) => a.sort((x, y) => (x.rec < y.rec ? -1 : x.rec > y.rec ? 1 : x.id - y.id))); R = R.filter((x) => byItem.has(x.i)); R.forEach((x) => (x.n = Math.min(x.n, byItem.get(x.i).length)));
    const was = $("rItem").value; $("rItem").innerHTML = Object.entries(KINDS).map(([k, K]) => `<optgroup label="${K.name}">${[...byItem].filter(([, a]) => a[0].k === k).sort((x, y) => y[1].length - x[1].length).map(([i, a]) => `<option value="${esc(i)}">${esc(a[0].d)} (${esc(i)})</option>`).join("")}</optgroup>`).join(""); if (byItem.has(was)) $("rItem").value = was;
  }
  { const d = new Date(); d.setDate(d.getDate() + 1); while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1); $("rDate").value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  const have = () => { const a = byItem.get($("rItem").value); if (!a) return; $("rHave").textContent = `${pl(a.length, "pallet")} on hand, ${qtyText(a)}. Oldest received ${fd(a[0].rec)}.`; };
  const pulls = () => R.flatMap((x) => [...group(byItem.get(x.i).slice(0, x.n), (r) => r.bay + "|" + r.lot).values()].map((a) => ({ r: a[0], a })));
  function request() {
    have(); $("rSend").disabled = !R.length;
    $("rLines").innerHTML = R.map((x, k) => { const a = byItem.get(x.i); return `<div class="ln"><div><b>${esc(a[0].d)}</b><p>${pl(x.n, "pallet")}, ${qtyText(a.slice(0, x.n))}</p></div><div class="step"><button data-st="${k}|-1" aria-label="One less">\u2212</button><input id="ln${k}" data-ln="${k}" inputmode="numeric" aria-label="Pallets" value="${x.n}"><button data-st="${k}|1" aria-label="One more">+</button></div></div>`; }).join("") || "<p>Nothing on this load yet.</p>";
    const part = R.map((x) => ({ x, r: byItem.get(x.i)[0], f: x.n / B.cap[byItem.get(x.i)[0].k] })), f = sum(part, (p) => p.f), n = sum(R, (x) => x.n), pc = Math.round(f * 100);
    $("truckSay").textContent = !n ? "The trailer is empty" : f <= 1.001 ? `${pl(n, "pallet")}, trailer about ${Math.min(100, pc)}% full` : `${pl(n, "pallet")}, about ${Math.ceil(f - .001)} trailers`;
    let x = 14; const col = ["#123F75", "#76A0CD", "#0A0D12", "#4C7DB3", "#A9CBE6", "#2F3B4A"], W = 470, sc = Math.max(1, f);
    $("truck").innerHTML = `<svg viewBox="0 0 620 190" role="img" aria-label="Trailer about ${pc}% full"><path d="M8 18h${W + 12}v118H8z" fill="#fff" stroke="#0A0D12" stroke-width="4"/>${part.map((p, k) => { const w = (p.f / sc) * W, s = `<path d="M${x} 24h${Math.max(0, w - 3)}v106h${-Math.max(0, w - 3)}z" fill="${col[k % 6]}"/>${w > 46 ? `<text x="${x + w / 2 - 1}" y="87" text-anchor="middle" font-size="30" font-weight="700" fill="${[1, 4].includes(k % 6) ? "#0A0D12" : "#fff"}" font-family="Philosopher,Arial">${p.x.n}</text>` : ""}`; x += w; return s; }).join("")}<path d="M492 60h52l28 34v46h-80z" fill="#0A0D12"/><path d="M540 68l20 26h-20z" fill="#76A0CD"/><path d="M8 140h564v10H8z" fill="#0A0D12"/>${[52, 100, 440, 512, 552].map((c) => `<circle cx="${c}" cy="160" r="19" fill="#0A0D12"/><circle cx="${c}" cy="160" r="8" fill="#B9C6D6"/>`).join("")}</svg>`;
    $("truckNote").textContent = `Estimated from the fullest past loads: ${B.cap.cases} pallets of finished cases, ${B.cap.glass} of empty bottles, ${B.cap.cartons} of bottles in cartons, ${B.cap.cans} of cans. Weight is not checked.`;
    $("pull").innerHTML = table([{ t: "Bay" }, { t: "Product" }, { t: "Lot" }, { t: "Pallets", r: 1 }, { t: "Received" }], pulls().map(({ r, a }) => [`<b>${esc(r.bay)}</b>`, esc(r.d), esc(r.lot), nf(a.length), day(r.rec)]));
  }
  const setN = (k, n) => { const m = byItem.get(R[k].i).length; n = Math.min(m, Math.max(0, n | 0)); if (n) R[k].n = n; else R.splice(k, 1); request(); };
  const addReq = (i) => { const e = R.find((x) => x.i === i), a = byItem.get(i); if (!e) R.push({ i, n: Math.min(a.length, 5) }); request(); };

  /* ---------- bays ---------- */
  let bb = "", bs = "";
  const bayList = () => { $("bayB").innerHTML = `<option value="">All brands</option>` + [...group(B.inv, (r) => r.b)].sort((a, b) => b[1].length - a[1].length).map(([b]) => `<option>${esc(b)}</option>`).join(""); $("bayB").value = bb; };
  function bays() {
    const g = [...group(B.inv, (r) => r.bay)].sort((a, b) => (a[0] < b[0] ? -1 : 1)), mine = (a) => a.filter((r) => !bb || r.b === bb).length;
    $("bayNote").textContent = `${g.filter(([, a]) => mine(a)).length} bays hold ${bb || "your product"}. Darker means more pallets.`;
    $("bays").innerHTML = g.map(([b, a]) => { const n = mine(a); return `<button data-bay="${esc(b)}" class="${n ? (n < 8 ? "l1" : n < 18 ? "l2" : "") : "off"} ${b === bs ? "sel" : ""}" aria-label="${esc(b)}, ${n} pallets">${esc(b === "CORK ROOM" ? "Cork" : b.replace("XLR", ""))}<b>${n || "\u2013"}</b></button>`; }).join("");
    const a = B.inv.filter((r) => r.bay === bs);
    $("bayDet").innerHTML = bs ? `<h2 style="margin-bottom:14px">${esc(bs)}: ${pl(a.length, "pallet")}</h2><div class="scroll"><table class="stack">${table([{ t: "Item" }, { t: "Description" }, { t: "Lot" }, { t: "Pallets", r: 1 }, { t: "Quantity", r: 1 }, { t: "First received" }], [...group(a, (r) => r.i + "|" + r.lot).values()].map((x) => [esc(x[0].i), `<b>${esc(x[0].d)}</b>`, esc(x[0].lot), nf(x.length), qtyText(x), fd(x.reduce((m, y) => (y.rec < m ? y.rec : m), "9"))]))}</table></div>` : "";
  }

  /* ---------- pages and clicks ---------- */
  const PG = ["home", "ask", "inventory", "products", "loads", "calendar", "request", "bays", "users"];
  function show() { if (!B) return; const p = PG.includes(location.hash.slice(1)) && (location.hash !== "#users" || S.role === "admin") ? location.hash.slice(1) : "home"; if (p === "users") window.Users.show(); PG.forEach((x) => ($("p-" + x).hidden = x !== p)); document.querySelectorAll("nav a").forEach((a) => { const on = a.hash === "#" + p; a.classList.toggle("on", on); if (on) { a.setAttribute("aria-current", "page"); const n = a.parentElement; n.scrollLeft = a.offsetLeft - n.offsetLeft - 60; } else a.removeAttribute("aria-current"); }); scrollTo(0, 0); if (p === "home") flow(); }
  const go = (p) => { if (location.hash === "#" + p) show(); else location.hash = p; };
  addEventListener("hashchange", show);
  $("homeAsk").onsubmit = (e) => { e.preventDefault(); ask($("homeQ").value); }; $("askForm").onsubmit = (e) => { e.preventDefault(); ask($("askQ").value); };
  $("q").oninput = (e) => { F.q = e.target.value; F.p = 0; inventory(); }; $("fk").onchange = (e) => { F.k = e.target.value; F.p = 0; inventory(); }; $("fa").onchange = (e) => { F.a = e.target.value; F.p = 0; inventory(); };
  $("clr").onclick = () => setInv({}); $("prev").onclick = () => { F.p--; inventory(); }; $("next").onclick = () => { F.p++; inventory(); };
  $("csv").onclick = excel;
  $("lClr").onclick = () => setLoads({}); $("cClr").onclick = () => { Object.assign(CAL, { q: "", dir: "", mo: 0, sel: "" }); $("cq").value = ""; calendar(); };
  $("refresh").onclick = async () => { await load(); if (B) toast("Inventory is up to date."); };
  /* 3 minutes without a touch: the last question and searches clear, ready for the next person. A load being built stays. */
  const IDLE = 3 * 60000; let touched = Date.now(); ["pointerdown", "keydown", "wheel", "touchmove"].forEach((k) => addEventListener(k, () => (touched = Date.now()), { passive: true }));
  setInterval(() => {
    if (!B || Date.now() - touched < IDLE || !$("voiceBar").hidden || !$("modal").hidden) return; touched = Date.now();
    if (keep.length || $("askQ").value || $("homeQ").value) clearAsk();
    if (F.q || F.k || F.a || F.set) { Object.assign(F, { q: "", k: "", a: "", set: null, p: 0 }); $("q").value = $("fk").value = $("fa").value = ""; inventory(); }
    if (L.q || L.a || L.dir || L.from) { Object.assign(L, { a: "", b: "", dir: "", from: "", q: "", say: "" }); $("lq").value = ""; loads(); }
    if (CAL.q || CAL.dir) $("cClr").onclick();
  }, 5000);
  $("lq").oninput = (e) => { L.q = e.target.value; loads(); }; $("rItem").onchange = have; $("rAdd").onclick = () => addReq($("rItem").value); $("bayB").onchange = (e) => { bb = e.target.value; bays(); };
  $("rLines").onchange = (e) => { if (e.target.dataset.ln) setN(+e.target.dataset.ln, +e.target.value); };
  $("rPrint").onclick = () => { if (!R.length) return toast("Add a product to the load first."); const rows = R.flatMap((x) => byItem.get(x.i).slice(0, x.n)).sort((x, y) => (x.bay < y.bay ? -1 : x.bay > y.bay ? 1 : x.id - y.id)); printOut("Pull list", `<div class="ph"><div><h1>Pull list</h1>Pernod Ricard, stored at Logistics Warehouse, Inc.</div><div><strong>Needed ${$("rDate").value ? fd($("rDate").value) : "date open"}</strong><br>Oldest pallets first, in bay order</div></div>${$("rNote").value ? `<p>Note: ${esc($("rNote").value)}</p>` : ""}${pTable("Bay", rows)}${pSum(rows)}<div class="sg"><span>Pulled by</span><span>Date and time</span></div>`); };
  $("cq").oninput = (e) => { CAL.q = e.target.value; CAL.mo = 0; CAL.sel = ""; calendar(); if (CAL.sel) { if (ym(B.day) - ym(CAL.sel) > 2) { CAL.mo = ym(CAL.sel); calendar(); } } };
  $("mPrev").onclick = () => { CAL.mo--; calendar(); }; $("mNext").onclick = () => { CAL.mo++; calendar(); };
  $("rCopy").onclick = (e) => copy(`Load request to the ${PLANT}\nNeeded: ${$("rDate").value ? fd($("rDate").value) : "date open"}${$("rNote").value ? "\nNote: " + $("rNote").value : ""}\n\n${R.map((x) => { const a = byItem.get(x.i); return `${x.n} pallets  ${a[0].d} (${x.i}), ${qtyText(a.slice(0, x.n))}`; }).join("\n")}\n\nPull, oldest first:\n${pulls().map(({ r, a }) => `${r.bay}  lot ${r.lot}  ${pl(a.length, "pallet")}  ${r.d}`).join("\n")}`, e.target);
  document.addEventListener("toggle", (e) => { const d = e.target; if (!d.open || d.lastElementChild.innerHTML) return; if (d.matches(".prod")) lots(d); if (d.matches(".ld")) loadDet(d); }, true);
  document.addEventListener("click", (e) => {
    const t = e.target.closest("button,[data-loads]"); if (!t) return; const d = t.dataset;
    if (d.ask) ask(d.ask); else if ("clr" in d) { clearAsk(); scrollTo(0, 0); } else if (t.id === "seeInv") setInv({ set: keep[0].inv });
    else if (d.pk) packing(d.pk); else if (d.px) packXl(d.px); else if ("cd" in d) { CAL.dir = d.cd; calendar(); } else if (d.cal) { CAL.sel = d.cal; calendar(); $("dayBox").scrollIntoView({ block: "nearest" }); }
    else if (d.kind) setInv({ k: d.kind }); else if (d.brand) { pb = d.brand; products(); go("products"); } else if ("pb" in d) { pb = d.pb; products(); }
    else if (d.age) setInv({ a: d.age }); else if (d.week) { const [a, b] = d.week.split("|"); setLoads({ a, b, say: `Week of ${short(a)}` }); }
    else if (d.loads) setLoads(d.loads === "out" ? { dir: "O" } : { dir: "I", from: d.loads });
    else if (d.sort) { F.dir = F.sort === d.sort ? -F.dir : 1; F.sort = d.sort; inventory(); }
    else if (d.req) { addReq(d.req); go("request"); } else if (d.inv) setInv({ q: d.inv });
    else if (d.lc) { const c = d.lc; if (c === "all") L.a = L.b = L.say = ""; else if (c === "7" || c === "30") { L.a = add(B.day, 1 - c); L.b = B.day; L.say = ""; } else if (c === "from") L.from = ""; else { L.dir = c.slice(3); if (L.dir === "O") L.from = ""; } loads(); }
    else if (d.st) { const [k, n] = d.st.split("|").map(Number); setN(k, R[k].n + n); } else if (d.bay) { bs = d.bay; bays(); $("bayDet").scrollIntoView({ block: "nearest" }); }
  });
  const tick = () => ($("clock").textContent = new Date().toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })); tick(); setInterval(tick, 20000);

  /* ---------- load requests ---------- */
  const ST = { requested: "Waiting to be confirmed", proposed: "New date suggested", confirmed: "Confirmed", done: "Delivered", cancelled: "Cancelled" };
  function requests() {
    const open = reqs.filter((r) => ["requested", "proposed", "confirmed"].includes(r.status)).sort((x, y) => (x.need_date < y.need_date ? -1 : 1)), old = reqs.filter((r) => !open.includes(r)), lwh = isLwh();
    const need = reqs.filter((r) => r.status === (lwh ? "requested" : "proposed")).length; document.querySelector('nav a[href="#request"]').innerHTML = `Request a load${need ? `<i>${need}</i>` : ""}`;
    const row = (r) => { const b = [], n = sum(r.lines, (l) => l.n), add = (t, a, c) => b.push(`<button class="btn small ${c || ""}" data-ra="${a}" data-id="${r.id}">${t}</button>`);
      if (lwh && r.status !== "done" && r.status !== "cancelled") { if (r.status !== "confirmed") add("Confirm", "confirm", "p"); add("Suggest another date", "propose"); if (r.status === "confirmed") add("Mark delivered", "done", "p"); }
      if (!lwh && r.status === "proposed") add(`Accept ${short(r.proposed_date)}`, "accept", "p"); if (open.includes(r)) add("Cancel", "cancel");
      return `<div class="rq"><div><b>#${r.id}, ${fd(r.need_date, { weekday: "short", month: "short", day: "numeric" })}</b> <em class="${r.status === "confirmed" || r.status === "done" ? "w" : ""}">${ST[r.status]}${r.status === "proposed" ? ": " + short(r.proposed_date) : ""}</em><p style="margin-top:8px"><strong>${pl(n, "pallet")}:</strong> ${r.lines.map((l) => `${l.n} ${esc(l.d || l.i)}`).join(", ")}</p>${r.note ? `<p>Note: ${esc(r.note)}</p>` : ""}${r.lwh_note ? `<p>Logistics Warehouse: ${esc(r.lwh_note)}</p>` : ""}<p style="font-size:15px">Asked by ${esc(r.created_by)}, ${fmtStamp(r.created_at)}</p></div><div class="row">${b.join("")}</div></div>`; };
    $("reqs").innerHTML = (open.map(row).join("") || "<p>No open requests.</p>") + (old.length ? `<h3 style="margin:28px 0 12px">Last 60 days</h3>${old.map(row).join("")}` : "");
  }
  let sending = false;
  $("rSend").onclick = async () => {
    if (sending || !R.length) return; sending = true; $("rSend").disabled = true;
    try { const r = await app("req_save", { need_date: $("rDate").value, note: $("rNote").value, lines: R }); R = []; $("rNote").value = ""; toast(`Request #${r.id} is in. Logistics Warehouse will confirm the date.`, 6000); await load(); $("reqs").scrollIntoView({ block: "center" }); }
    catch (e) { fail(e); } finally { sending = false; request(); }
  };
  $("reqs").onclick = (e) => {
    const b = e.target.closest("[data-ra]"); if (!b) return; const a = b.dataset.ra, id = +b.dataset.id, r = reqs.find((x) => x.id === id);
    const T = { confirm: ["Confirm this load?", "Confirm"], propose: ["Suggest another date", "Send"], accept: [`Accept ${short(r.proposed_date || r.need_date)}?`, "Accept"], done: ["Mark it delivered?", "Mark delivered"], cancel: ["Cancel this request?", "Cancel request"] }[a];
    const run = async () => { const more = { id, act: a, date: $("raD") && $("raD").value, note: $("raN") && $("raN").value }; try { await app("req_act", more); closeModal(); toast("Saved."); await load(); } catch (x) { $("raM").textContent = x.message; } };
    openModal(T[0], `<p>#${id}, ${pl(sum(r.lines, (l) => l.n), "pallet")} for ${fd(r.need_date)}</p>${a === "propose" ? `<div class="field"><label for="raD">New date</label><input id="raD" type="date" value="${esc(r.need_date)}"></div>` : ""}${isLwh() && a !== "done" ? `<div class="field"><label for="raN">Note to the plant (optional)</label><input id="raN" type="text" autocomplete="off" maxlength="400"></div>` : ""}<p id="raM" class="msg" role="alert"></p>`, [{ label: "Go back" }, { label: T[1], cls: a === "cancel" ? "danger" : "primary", onClick: run }]);
  };

  /* ---------- live data ---------- */
  let last = "", busyL = false, at = 0;
  async function load(quiet) {
    if (busyL) return; busyL = true;
    try {
      const token = S.token, d = await app("data"); if (token !== S.token) return; at = Date.now(); S.role = d.role; reqs = d.requests; delete d.requests; const sig = JSON.stringify(d);
      const st = fmtStamp(d.synced); $("foot").textContent = `Stored by Logistics Warehouse, Inc., Fort Smith, Arkansas. Inventory as of ${st}.`;
      requests(); if (sig === last) { if (B && !document.querySelector("#dayBox details[open]")) calendar(); return; } last = sig;
      const typing = quiet && document.activeElement && /^(rItem|bayB|fk|fa|rDate|ln\d+)$/.test(document.activeElement.id); if (typing) { last = ""; return; }   // don't pull a list out from under someone
      const opened = [...document.querySelectorAll("details[open]")].map((x) => x.dataset.rc || x.dataset.item);
      B = Brain.build(d); index(); if (F.set) { const ids = new Set(F.set.map((r) => r.id)); F.set = B.inv.filter((r) => ids.has(r.id)); }
      items(); bayList(); examples(); home(); inventory(); products(); loads(); request(); bays(); calendar();
      document.querySelectorAll("#prods details, #loadList details, #dayBox details").forEach((x) => { if (opened.includes(x.dataset.rc || x.dataset.item)) x.open = true; });
    } catch (e) { if (!quiet || !B) { if (!B && e.message !== "SESSION_EXPIRED") $("h1").textContent = "The inventory did not load. Refresh the page to try again."; fail(e); } }
    finally { busyL = false; }
  }
  setInterval(() => { if (S.token && !document.hidden && Date.now() - at > 3 * 60000) load(true); }, 30000);
  document.addEventListener("visibilitychange", () => { if (S.token && !document.hidden && Date.now() - at > 60000) load(true); });

  /* ---------- sign in and out ---------- */
  async function open() {
    $("login").hidden = true; $("app").hidden = false; $("userName").textContent = S.name; $("usersTab").hidden = S.role !== "admin";
    await load(); if (B) show();
  }
  $("loginForm").onsubmit = async (e) => {
    e.preventDefault(); const pin = $("pin").value.trim(), b = $("loginBtn"); $("loginMsg").textContent = ""; if (!/^\d{6,8}$/.test(pin)) { $("loginMsg").textContent = "Your PIN is 6 digits."; return; }
    b.disabled = true; b.textContent = "Signing in";
    try { const r = await api("login", { customer: C.customer, pin }); Object.assign(S, { token: r.token, name: r.name, role: r.role || "customer" }); store.set({ token: S.token, name: S.name, role: S.role }); $("pin").value = ""; await open(); }
    catch (x) { $("loginMsg").textContent = x.message; } finally { b.disabled = false; b.textContent = "Sign in"; }
  };
  function signOut(expired) {
    if (S.token && !expired) api("logout").catch(() => {});
    S.token = null; B = null; reqs = []; last = ""; R = []; keep = []; F.set = null; store.clear(); $("answers").innerHTML = ""; $("app").hidden = true; $("login").hidden = false; $("modal").hidden = true;
    $("loginMsg").textContent = expired ? "Your session ended. Sign in again to continue." : ""; $("pin").focus();
  }
  $("logoutBtn").onclick = () => signOut(false);
  $("loginArt").innerHTML = [["one", "#2F6B45"], ["bottle", "#A9CBE6"], ["carton"], ["can", "#4C8FD0"], ["one", "#A4622B"], ["case"]].map(([k, c]) => art(k, c)).join("");

  /* Browsers drop saved sign-in names into search boxes, which hides rows. They skip read-only boxes. */
  document.querySelectorAll("[data-nofill]").forEach((el) => { const lock = () => { if (!el.value) el.readOnly = true; }, un = () => (el.readOnly = false); lock(); el.addEventListener("pointerdown", un); el.addEventListener("focus", un); el.addEventListener("blur", lock); });

  const WX = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Cloudy", 45: "Fog", 48: "Fog", 51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow", 80: "Showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers", 95: "Thunderstorms", 96: "Thunderstorms", 99: "Thunderstorms" };
  async function weather() {
    try {
      const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${C.weather.lat}&longitude=${C.weather.lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=America%2FChicago&forecast_days=1`)).json();
      $("wx").textContent = `${Math.round(w.current.temperature_2m)}\u00b0 ${WX[w.current.weather_code] || ""}, high ${Math.round(w.daily.temperature_2m_max[0])}\u00b0 low ${Math.round(w.daily.temperature_2m_min[0])}\u00b0`;
    } catch { /* nice to have */ }
  }
  weather(); setInterval(weather, 30 * 60000);

  let lw = 0; const ro = new ResizeObserver(() => { const w = $("flow").clientWidth; if (B && w && w !== lw) { lw = w; flow(); } }); ro.observe($("flow"));
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const saved = store.get();
  addEventListener("DOMContentLoaded", () => { if (saved && saved.token) { Object.assign(S, saved); open(); } else { $("login").hidden = false; } });
})();
