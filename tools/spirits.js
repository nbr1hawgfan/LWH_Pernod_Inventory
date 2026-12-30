/* Spirits Calculator: bottles, liters, 9-liter cases, US gallons and proof gallons. */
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
})();
