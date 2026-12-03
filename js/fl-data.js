/* fl-data.js — калькулятор пального: одиниці відстані, витрати й ціни (усе всередині в км, л/100 км, ціна за літр), бензин/дизель, газ, гібрид, плагін-гібрид, електро з втратами при зарядці, бак і батарея, валюти з курсом НБУ (перерахунок сум); залежить від km-data.js (мова) */
(() => {
  const root = typeof window !== "undefined" ? window : globalThis, K = root.Km, L = K.L, IS_EN = L(false, true), DEC = IS_EN ? "." : ",", SEP = IS_EN ? "," : " ";

  // додатне число з рядка: кома чи крапка, пробіли між тисячами; порожнє → "", помилка → null
  function num(str) {
    const t = String(str == null ? "" : str).trim().replace(/[\s  ]/g, ""), s = IS_EN ? t.replace(/,/g, "") : t.replace(",", ".");
    if (!s) return "";
    if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
    const v = Number(s); return Number.isFinite(v) ? v : null;
  }

  // ---------------- одиниці
  const KM_PER_MI = 1.609344, L_PER_GAL_US = 3.785411784, L_PER_GAL_UK = 4.54609;
  const DIST = { km: { k: 1, uk: "км", en: "km", one: L("км", "km") }, mi: { k: KM_PER_MI, uk: "милі", en: "mi", one: L("милю", "mile") } };
  // витрата рідкого пального → л/100 км
  const CONS = {
    l100km: { uk: "л/100 км", en: "L/100 km", to: (v) => v, ph: "7,5", phEn: "7.5" },
    kml: { uk: "км/л", en: "km/L", to: (v) => 100 / v, ph: "13", phEn: "13" },
    mpgus: { uk: "mpg (США)", en: "mpg (US)", to: (v) => 235.214583 / v, ph: "31", phEn: "31" },
    mpguk: { uk: "mpg (Брит.)", en: "mpg (UK)", to: (v) => 282.480936 / v, ph: "37", phEn: "37" }
  };
  // витрата електрики → кВт·год/100 км
  const ECONS = {
    k100km: { uk: "кВт·год/100 км", en: "kWh/100 km", to: (v) => v, ph: "17", phEn: "17" },
    mikwh: { uk: "милі/кВт·год", en: "mi/kWh", to: (v) => 100 / (v * KM_PER_MI), ph: "3,6", phEn: "3.6" }
  };
  // ціна пального → за літр
  const PRICE = { l: { uk: "за літр", en: "per litre", to: (v) => v }, galus: { uk: "за галон (США)", en: "per US gallon", to: (v) => v / L_PER_GAL_US }, galuk: { uk: "за галон (Брит.)", en: "per UK gallon", to: (v) => v / L_PER_GAL_UK } };
  const lbl = (o) => (IS_EN ? o.en : o.uk);

  // типи авто: liq — рідке пальне, ev — електрика, phev — обидва з часткою електропробігу
  const TYPES = [
    { k: "ice", uk: "Бензин / дизель", en: "Petrol / diesel", liq: true },
    { k: "lpg", uk: "Газ (ГБО)", en: "LPG", liq: true },
    { k: "hev", uk: "Гібрид", en: "Hybrid", liq: true },
    { k: "phev", uk: "Плагін-гібрид (PHEV)", en: "Plug-in hybrid (PHEV)", liq: true, ev: true },
    { k: "ev", uk: "Електро", en: "Electric", ev: true }
  ];
  const typeOf = (k) => TYPES.find((t) => t.k === k) || TYPES[0];


  // ---------------- валюти (курс НБУ: гривень за 1 одиницю)
  const CUR = [
    ["UAH", "₴", "ua", "гривня", "Ukrainian hryvnia"], ["USD", "$", "us", "долар США", "US dollar"], ["EUR", "€", "eu", "євро", "euro"], ["GBP", "£", "gb", "фунт стерлінгів", "pound sterling"],
    ["JPY", "¥", "jp", "японська єна", "Japanese yen"], ["INR", "₹", "in", "індійська рупія", "Indian rupee"], ["PLN", "zł", "pl", "польський злотий", "Polish zloty"], ["CZK", "Kč", "cz", "чеська крона", "Czech koruna"],
    ["HUF", "Ft", "hu", "угорський форинт", "Hungarian forint"], ["RON", "lei", "ro", "румунський лей", "Romanian leu"], ["DKK", "DKK", "dk", "данська крона", "Danish krone"], ["SEK", "SEK", "se", "шведська крона", "Swedish krona"],
    ["CHF", "CHF", "ch", "швейцарський франк", "Swiss franc"], ["CAD", "C$", "ca", "канадський долар", "Canadian dollar"], ["AUD", "A$", "au", "австралійський долар", "Australian dollar"], ["TRY", "₺", "tr", "турецька ліра", "Turkish lira"]
  ].map(([code, sym, flag, uk, en]) => ({ code, sym, flag, name: L(uk, en) }));
  const curOf = (code) => CUR.find((c) => c.code === code) || CUR[0];
  const RATES_KEY = "fuel_nbu_rates_v1", rates = { UAH: 1 };
  let ratesP = null;
  function loadRates() {
    if (ratesP) return ratesP;
    ratesP = (async () => {
      try { const c = JSON.parse(localStorage.getItem(RATES_KEY) || "null"); if (c && c.map && Date.now() - c.t < 6 * 3600 * 1000) { Object.assign(rates, c.map); return true; } } catch (e) { /* без сховища */ }
      try {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
        const res = await fetch("https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json", { signal: ctl.signal }); clearTimeout(timer);
        if (!res.ok) throw new Error("http " + res.status);
        const map = {}; (await res.json()).forEach((r) => { if (CUR.some((c) => c.code === r.cc) && Number(r.rate) > 0) map[r.cc] = Number(r.rate); });
        Object.assign(rates, map);
        try { localStorage.setItem(RATES_KEY, JSON.stringify({ t: Date.now(), map })); } catch (e) { /* без сховища */ }
        return true;
      } catch (e) { ratesP = null; return false; }
    })();
    return ratesP;
  }
  const hasRate = (code) => code === "UAH" || rates[code] > 0;
  // множник перерахунку сум із валюти a у валюту b (null — курсу немає)
  const factor = (a, b) => (a === b ? 1 : hasRate(a) && hasRate(b) ? rates[a] / rates[b] : null);
  const roundMoney = (v) => (v >= 100 ? Math.round(v) : Math.round(v * 100) / 100);

  // ---------------- гроші й числа
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, SEP);
  function fmt(v, d) { const neg = v < 0, a = Math.abs(v), [w, fr] = a.toFixed(d || 0).split("."); return (neg ? "−" : "") + grp(w) + (d ? DEC + fr : ""); }
  function money(v, code, d) {
    const c = curOf(code), s = fmt(v, d === undefined ? 2 : d), pre = IS_EN && ["$", "€", "£", "¥", "₹", "C$", "A$", "₺"].includes(c.sym);
    return pre ? (s.startsWith("−") ? "−" + c.sym + s.slice(1) : c.sym + s) : s + " " + c.sym;
  }
  const toField = (v) => String(v).replace(".", DEC); // число в поле вводу

  // ---------------- розрахунки
  // енергія й вартість на distKm: o = {type, cons (л/100 км), price (за л), econs (кВт·год/100 км), eprice, loss %, share % (PHEV), tank л, battery кВт·год}
  function trip(distKm, o) {
    const t = typeOf(o.type), share = t.k === "phev" ? Math.min(100, Math.max(0, o.share || 0)) / 100 : t.ev ? 1 : 0;
    const dEv = distKm * share, dLiq = distKm - dEv;
    const liters = t.liq ? (dLiq * o.cons) / 100 : 0, fuelCost = liters * (o.price || 0);
    const lossK = 1 + (o.loss || 0) / 100, kwh = t.ev ? (dEv * o.econs) / 100 : 0, kwhGrid = kwh * lossK, elecCost = kwhGrid * (o.eprice || 0);
    const cost = fuelCost + elecCost, perKm = distKm > 0 ? cost / distKm : 0;
    const tankRange = t.liq && o.tank > 0 && o.cons > 0 ? (o.tank * 100) / o.cons : 0, tankCost = t.liq && o.tank > 0 ? o.tank * (o.price || 0) : 0;
    const batRange = t.ev && o.battery > 0 && o.econs > 0 ? (o.battery * 100) / o.econs : 0, batCost = t.ev && o.battery > 0 ? o.battery * lossK * (o.eprice || 0) : 0;
    return { t, share, dEv, dLiq, liters, fuelCost, kwh, kwhGrid, elecCost, cost, perKm, per100: perKm * 100, tankRange, tankCost, batRange, batCost, refuels: tankRange > 0 ? dLiq / tankRange : 0 };
  }
  // фактична витрата за повним баком: літри (чи кВт·год) на пройдену відстань
  function actual(amount, distKm) { return distKm > 0 ? (amount * 100) / distKm : 0; }
  const fromL100 = { kml: (l) => 100 / l, mpgus: (l) => 235.214583 / l, mpguk: (l) => 282.480936 / l, l100mi: (l) => l * KM_PER_MI };

  root.Fl = { num, DIST, CONS, ECONS, PRICE, lbl, TYPES, typeOf, CUR, curOf, loadRates, hasRate, factor, rates, roundMoney, fmt, money, toField, trip, actual, fromL100, KM_PER_MI, L_PER_GAL_US, L_PER_GAL_UK };
})();
