/* own-data.js — вартість володіння авто (TCO): знецінення за кривою з калькулятора знецінення (середні дані ринку США: iSeeCars, LendingTree), пальне чи електрика з урахуванням одиниць (км і л/100 км чи милі й mpg), щорічні витрати з подорожчанням, відсотки кредиту (ануїтет), разові витрати; підсумок за період, на рік, на місяць і за одиницю відстані, вартість по роках; залежить від km-data.js (мова) */
(() => {
  const root = typeof window !== "undefined" ? window : globalThis, K = root.Km, L = K.L, IS_EN = L(false, true), DEC = IS_EN ? "." : ",", SEP = IS_EN ? "," : " ";

  // додатне число з рядка: кома чи крапка, пробіли як розділювач тисяч; порожнє → "", помилка → null
  function num(str) {
    const t = String(str == null ? "" : str).trim().replace(/[\s  ]/g, ""), s = IS_EN ? t.replace(/,/g, "") : t.replace(",", ".");
    if (!s) return "";
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const v = Number(s); return Number.isFinite(v) ? v : null;
  }

  // типи пального: liquid — рідке пальне (л чи галони), ev — електрика (кВт·год); dep — профіль знецінення
  const FUELS = [
    { k: "petrol", uk: "Бензин", en: "Petrol (gasoline)", ev: false, dep: "average" },
    { k: "diesel", uk: "Дизель", en: "Diesel", ev: false, dep: "average" },
    { k: "lpg", uk: "Газ (ГБО)", en: "LPG", ev: false, dep: "average" },
    { k: "hybrid", uk: "Гібрид", en: "Hybrid", ev: false, dep: "average" },
    { k: "ev", uk: "Електро", en: "Electric", ev: true, dep: "ev" }
  ];
  const fuelOf = (k) => FUELS.find((f) => f.k === k) || FUELS[0];

  // знецінення: частка вартості, що лишається за кожен рік віку (як у калькуляторі знецінення; після 10-го року — останнє значення)
  const PROFILES = {
    average: [0.8, 0.88, 0.9, 0.92, 0.93, 0.94, 0.945, 0.95, 0.955, 0.96],
    ev: [0.75, 0.82, 0.85, 0.87, 0.905, 0.92, 0.93, 0.94, 0.945, 0.95]
  };
  const keep = (prof, ageIdx) => { const p = PROFILES[prof] || PROFILES.average; return p[Math.min(ageIdx, p.length - 1)]; };
  // типова залишкова частка після years років для авто віком age на момент купівлі
  function typicalResale(fuelK, years, age) {
    const prof = fuelOf(fuelK).dep; let r = 1;
    for (let i = 0; i < years; i++) r *= keep(prof, (age || 0) + i);
    return r;
  }

  // одиниці: metric — км, л/100 км, кВт·год/100 км; us — милі, mpg (US), mi/kWh
  const UNITS = {
    metric: { dist: L("км", "km"), liq: L("л/100 км", "L/100 km"), ev: L("кВт·год/100 км", "kWh/100 km"), perLiq: L("за літр", "per litre"), perEv: L("за кВт·год", "per kWh") },
    us: { dist: L("милі", "mi"), liq: "mpg (US)", ev: "mi/kWh", perLiq: L("за галон (US)", "per US gallon"), perEv: L("за кВт·год", "per kWh") }
  };
  const distUnit = (u) => (u === "us" ? L("милю", "mile") : L("км", "km"));
  // вартість пального на одиницю відстані
  function fuelPerDist(unit, isEv, cons, price) {
    if (unit === "us") return price / cons; // ціна за галон / mpg чи ціна за кВт·год / mi/kWh
    return (cons / 100) * price; // л/100 км × ціна за літр, кВт·год/100 км × ціна за кВт·год
  }

  // відсотки за ануїтетним кредитом, сплачені в кожному з перших years років (borrowed — сума кредиту, rate — % річних, term — років)
  function loanInterestByYear(borrowed, ratePct, termY, years) {
    const out = new Array(years).fill(0);
    if (!(borrowed > 0) || !(termY > 0)) return out;
    const n = Math.round(termY * 12), r = ratePct / 100 / 12;
    const pmt = r > 0 ? (borrowed * r) / (1 - Math.pow(1 + r, -n)) : borrowed / n;
    let bal = borrowed;
    for (let m = 0; m < Math.min(n, years * 12); m++) {
      const i = bal * r; bal = bal + i - pmt; if (bal < 0) bal = 0;
      out[Math.floor(m / 12)] += i;
    }
    return out;
  }

  // статті витрат (порядок у легенді)
  const CATS = [
    { k: "dep", uk: "Знецінення", en: "Depreciation", c: "#534ab7" },
    { k: "fuel", uk: "Пальне чи електрика", en: "Fuel or electricity", c: "#d85a30" },
    { k: "ins", uk: "Страховка", en: "Insurance", c: "#378add" },
    { k: "srv", uk: "ТО й ремонт", en: "Service and repairs", c: "#1d9e75" },
    { k: "tyr", uk: "Шини", en: "Tyres", c: "#ba7517" },
    { k: "park", uk: "Паркування й мийка", en: "Parking and washing", c: "#d4537e" },
    { k: "tax", uk: "Податки й збори", en: "Taxes and fees", c: "#5f5e5a" },
    { k: "oth", uk: "Інше", en: "Other", c: "#888780" },
    { k: "int", uk: "Відсотки кредиту", en: "Loan interest", c: "#993c1d" },
    { k: "once", uk: "Разові витрати", en: "One-off costs", c: "#444441" }
  ];

  /* розрахунок: o = {price, years, dist (на рік), unit, fuel, cons, fprice, resalePct ("" — типова), age, yearly:{ins,srv,tyr,park,tax,oth}, once, down (%), rate, term, infl (% на рік)}
     повертає підсумки за статтями, по роках (витрати року, вартість авто, накопичено «якщо продати після року k») */
  function compute(o) {
    const N = o.years, f = fuelOf(o.fuel), infl = (o.infl || 0) / 100;
    const typ = typicalResale(f.k, N, o.age || 0), resale = o.resalePct === "" ? typ : o.resalePct / 100;
    // крива вартості: форма профілю, поправлена так, щоб наприкінці вийшла задана залишкова частка
    const corr = typ > 0 ? Math.pow(resale / typ, 1 / N) : 1;
    const value = [o.price]; let prof = 1;
    for (let k = 1; k <= N; k++) { prof *= keep(f.dep, (o.age || 0) + k - 1); value.push(o.price * prof * Math.pow(corr, k)); }
    const perDist = o.dist > 0 ? fuelPerDist(o.unit, f.ev, o.cons, o.fprice) : 0;
    const borrowed = o.term > 0 ? (o.price * Math.min(100, Math.max(0, 100 - (o.down === "" ? 0 : o.down)))) / 100 : 0;
    const interest = loanInterestByYear(borrowed, o.rate || 0, o.term || 0, N);
    const totals = {}; CATS.forEach((c) => { totals[c.k] = 0; });
    const rows = []; let cum = o.once || 0; totals.once = o.once || 0;
    for (let k = 1; k <= N; k++) {
      const g = Math.pow(1 + infl, k - 1);
      const y = { dep: value[k - 1] - value[k], fuel: o.dist * perDist * g, int: interest[k - 1] };
      ["ins", "srv", "tyr", "park", "tax", "oth"].forEach((key) => { y[key] = (o.yearly[key] || 0) * g; });
      const cash = y.fuel + y.ins + y.srv + y.tyr + y.park + y.tax + y.oth + y.int, all = cash + y.dep;
      Object.keys(y).forEach((key) => { totals[key] += y[key]; });
      cum += all;
      rows.push({ k, y, cash, all, value: value[k], cum });
    }
    const total = CATS.reduce((a, c) => a + totals[c.k], 0), distAll = o.dist * N;
    return { total, totals, rows, value, resale, typ, resaleTyp: o.resalePct === "", perYear: total / N, perMonth: total / (N * 12), perDist: distAll > 0 ? total / distAll : 0, fuelPerDist: perDist, borrowed, distAll };
  }

  // частки в десятих відсотка (сума рівно 1000) методом найбільших залишків
  function shares(vals) {
    const t = vals.reduce((a, b) => a + Math.max(0, b), 0); if (!(t > 0)) return vals.map(() => 0);
    const raw = vals.map((v) => (Math.max(0, v) * 1000) / t), base = raw.map(Math.floor); let left = 1000 - base.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { base[i]++; left--; } });
    return base;
  }

  // валюти: символ у сумах, підпис у списку, код прапорця (/assets/flags/код.png); ЄС поза єврозоною — злотий, крона, форинт, лей (Хорватія з 2023-го й Болгарія з 2026-го — у єврозоні)
  const SYMS = [
    ["₴", L("₴ гривня (UAH)", "₴ Ukrainian hryvnia (UAH)"), "ua"],
    ["$", L("$ долар США (USD)", "$ US dollar (USD)"), "us"],
    ["€", L("€ євро (EUR)", "€ euro (EUR)"), "eu"],
    ["£", L("£ фунт стерлінгів (GBP)", "£ pound sterling (GBP)"), "gb"],
    ["¥", L("¥ японська єна (JPY)", "¥ Japanese yen (JPY)"), "jp"],
    ["₹", L("₹ індійська рупія (INR)", "₹ Indian rupee (INR)"), "in"],
    ["zł", L("zł польський злотий (PLN)", "zł Polish zloty (PLN)"), "pl"],
    ["Kč", L("Kč чеська крона (CZK)", "Kč Czech koruna (CZK)"), "cz"],
    ["Ft", L("Ft угорський форинт (HUF)", "Ft Hungarian forint (HUF)"), "hu"],
    ["lei", L("lei румунський лей (RON)", "lei Romanian leu (RON)"), "ro"],
    ["DKK", L("DKK данська крона", "DKK Danish krone"), "dk"],
    ["SEK", L("SEK шведська крона", "SEK Swedish krona"), "se"],
    ["", L("без символу", "no symbol"), ""]
  ];
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, SEP);
  // гроші: цілі (великі суми) чи з двома знаками (за км)
  function money(v, sym, dec) {
    const neg = v < 0, a = Math.abs(v), d = dec || 0, fixed = a.toFixed(d), [w, fr] = fixed.split("."), s = grp(w) + (d ? DEC + fr : "");
    const pre = IS_EN && ["$", "€", "£", "¥", "₹", "C$", "A$", "₺"].includes(sym) ? sym : "", suf = !pre && sym ? " " + sym : "";
    return (neg ? "−" : "") + pre + s + suf;
  }
  // коротко для підписів діаграми: 791 тис. ₴, 1,2 млн ₴ / $791K
  const short = (v, sym) => {
    const a = Math.abs(v); let t;
    if (a >= 1e6) t = (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(".", DEC) + L(" млн", "M");
    else if (a >= 1e4) t = Math.round(v / 1e3) + L(" тис.", "K");
    else return money(v, sym);
    const pre = IS_EN && ["$", "€", "£", "¥", "₹", "C$", "A$", "₺"].includes(sym) ? sym : "";
    return pre + t + (!pre && sym ? " " + sym : "");
  };
  const pct1 = (tenths) => String(Math.floor(tenths / 10)) + (tenths % 10 ? DEC + (tenths % 10) : "") + " %";

  root.Own = { num, FUELS, fuelOf, PROFILES, typicalResale, UNITS, distUnit, fuelPerDist, loanInterestByYear, CATS, compute, shares, SYMS, money, short, pct1 };
})();
