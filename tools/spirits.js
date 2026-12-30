/* Bottling tools: Spirits Calculator, Bottling Run Planner, Julian Date Converter. */
(function () {
  "use strict";
  const $ = (i) => document.getElementById(i), num = (i) => { const v = parseFloat(String($(i).value).replace(/,/g, "")); return v > 0 ? v : 0; };
  const f = (n, d) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
  function calc() {
    const other = $("spSize").value === "0"; $("spOtherBox").hidden = !other;
    const ml = other ? num("spOther") : Number($("spSize").value), per = num("spPer"), cases = num("spCases"), pal = num("spPal"), b = per * cases, L = (b * ml) / 1000, gal = L / 3.785411784;
    const out = [["9-liter cases", f(L / 9, 1)], ["Bottles", f(b, 0)], ["Liters", f(L, 1)], ["US gallons", f(gal, 1)], ["Proof gallons", f((gal * num("spProof")) / 100, 1)]]; if (pal) out.push(["Pallets", f(Math.ceil(cases / pal), 0)]);
    $("spOut").innerHTML = out.map(([t, v]) => `<div><b>${v}</b>${t}</div>`).join("");
  }
  ["spSize", "spOther", "spPer", "spProof", "spCases", "spPal"].forEach((i) => $(i).addEventListener("input", calc)); $("spSize").addEventListener("change", calc); calc();

  /* Bottling Run: only full cases count; packaging is rounded up */
  function run() {
    const ml = num("btMl"), per = Math.floor(num("btPer")), pal = num("btPal"), bpm = num("btBpm"), eff = Math.min(100, num("btEff")), left = num("btGal") * 3785.411784 * (1 - Math.min(100, num("btLoss")) / 100);
    const cases = ml && per ? Math.floor(left / ml / per + 1e-9) : 0, b = cases * per, x = 1 + num("btExtra") / 100, up = (n) => Math.ceil(n - 1e-9), out = [["Bottles filled", f(b, 0)], ["Full cases", f(cases, 0)], ["Pallets", pal ? f(up(cases / pal), 0) : "-"], ["Empty bottles to stage", f(up(b * x), 0)], ["Caps or corks to stage", f(up(b * x), 0)], ["Cartons to stage", f(up(cases * x), 0)]];
    if (bpm && eff) { const m = Math.round(b / (bpm * eff / 100)); out.push(["Time on the line", `${Math.floor(m / 60)} h ${m % 60} min`]); }
    $("btOut").innerHTML = out.map(([t, v]) => `<div><b>${v}</b>${t}</div>`).join("");
  }
  ["btGal", "btMl", "btPer", "btPal", "btLoss", "btExtra", "btBpm", "btEff"].forEach((i) => $(i).addEventListener("input", run)); run();

  /* Julian dates */
  const doy = (y, m, d) => Math.round((Date.UTC(y, m, d) - Date.UTC(y, 0, 0)) / 864e5), len = (y) => doy(y, 11, 31), p3 = (n) => String(n).padStart(3, "0");
  function julian() {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec($("juDate").value); $("juOut").innerHTML = "";
    if (m && +m[1] > 1899) { const y = m[1], n = p3(doy(+y, m[2] - 1, +m[3])); $("juOut").innerHTML = [["YDDD", y[3] + n], ["YYDDD", y.slice(2) + n], ["YYYYDDD", y + n], ["Days left in the year", len(+y) - n]].map(([t, v]) => `<div><b>${v}</b>${t}</div>`).join(""); }
    const c = $("juCode").value.replace(/\D/g, ""), t = new Date(), ty = t.getFullYear(), td = doy(ty, t.getMonth(), t.getDate()), n = +c.slice(-3); let y = 0;
    if (c.length === 7) y = +c.slice(0, 4); else if (c.length === 5) y = 2000 + +c.slice(0, 2); else if (c.length === 4) { y = ty - (ty % 10) + +c[0]; if (y > ty || (y === ty && n > td)) y -= 10; }
    $("juBack").textContent = !c ? "" : !y ? "Enter 4, 5 or 7 digits." : n < 1 || n > len(y) ? `${y} has no day ${n}.` : `${c} is ${new Date(y, 0, n).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`;
  }
  { const t = new Date(); $("juDate").value = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
  $("juDate").addEventListener("input", julian); $("juCode").addEventListener("input", julian); julian();
})();
