/* own-calc.js — калькулятор вартості володіння авто (валюти й курс НБУ — з fl-data.js): вкладка «Одне авто» (підсумок, смуга витрат за статтями, таблиця по роках) і «Порівняння» (2–3 авто: картки з переможцем, накопичена вартість по роках, статті); залежить від km-data.js і own-data.js */
PhysCalc.start(({ L }) => {
  const O = window.Own, W = window.Fl, UI = window.PhysUI, IS_EN = L(false, true);
  const DEF_SYM = IS_EN ? "USD" : "UAH", DEF_UNIT = IS_EN ? "us" : "metric";
  const cn = (c) => L(c.uk, c.en);
  const CAR = ["A", "B", "C"], CAR_COL = ["#d85a30", "#534ab7", "#1d9e75"];
  const carF = (x) => ["Name", "Fuel", "Price", "Cons", "Fp", "Res", "Ins", "Srv", "Oth"].map((f) => "c" + x + f);
  const DEF = {
    one: { oPrice: "", oYears: "5", oKm: "", oFuel: "petrol", oCons: "", oFp: "", oRes: "", oAge: "0", oIns: "", oSrv: "", oTyr: "", oPark: "", oTax: "", oOth: "", oOnce: "", oDown: "", oRate: "", oTerm: "", oInf: "0", oUnit: DEF_UNIT, oCur: DEF_SYM },
    cmp: Object.assign({ cYears: "5", cKm: "", cInf: "0", cUnit: DEF_UNIT, cCur: DEF_SYM }, ...CAR.map((x) => Object.fromEntries(carF(x).map((id) => [id, id.endsWith("Fuel") ? "petrol" : ""]))))
  };
  const IDS = { one: Object.keys(DEF.one), cmp: Object.keys(DEF.cmp) };
  const S = {}; Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); });
  const codeOf = (v) => { const c = W.CUR.find((x) => x.code === v) || W.CUR.find((x) => x.sym === v); return c ? c.code : DEF_SYM; };
  const symOf = (v) => W.curOf(codeOf(v)).sym;
  // грошові поля обох вкладок: при зміні валюти перераховуються за курсом НБУ
  const MONEY = { one: ["oPrice", "oFp", "oIns", "oSrv", "oTyr", "oPark", "oTax", "oOth", "oOnce"], cmp: [].concat(...CAR.map((x) => ["c" + x + "Price", "c" + x + "Fp", "c" + x + "Ins", "c" + x + "Srv", "c" + x + "Oth"])) };
  const CUR_ID = { one: "oCur", cmp: "cCur" };
  let CUR = DEF_SYM;
  const convertAll = (f) => Object.keys(MONEY).forEach((k) => MONEY[k].forEach((id) => { const v = O.num(S[k][id]); if (typeof v === "number") S[k][id] = W.toField(W.roundMoney(v * f)); }));
  W.loadRates();

  // ----- поля -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '" id="' + id + 'L">' + label + "</label>" + inner + "</div>";
  const sel = (id, opts) => '<select class="ph__unit ph__unit--wide" id="' + id + '" aria-label="' + id + '">' + opts.map(([v, t]) => '<option value="' + v + '">' + t + "</option>").join("") + "</select>";
  const inp = (id, ph, max, mode) => '<input class="ph__input" id="' + id + '" type="text" inputmode="' + (mode || "decimal") + '" autocomplete="off" maxlength="' + (max || 14) + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong) => '<div class="ph__hintbox ph__mt12">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const fold = (key, title, inner, open) => '<details class="ph__details ph__fold" data-keep="' + key + '"' + (open ? " open" : "") + "><summary>" + title + '</summary><div class="ph__foldBody">' + inner + "</div></details>";
  const fuelSel = (id) => sel(id, O.FUELS.map((f) => [f.k, cn(f)]));
  const unitSel = (id) => sel(id, [["metric", L("км, л/100 км, кВт·год/100 км", "km, L/100 km, kWh/100 km")], ["us", L("милі, mpg (US), mi/kWh", "miles, mpg (US), mi/kWh")]]);
  const curSel = (id) => '<select class="ph__unit ph__unit--wide" id="' + id + '" aria-label="' + L("Валюта", "Currency") + '">' + W.CUR.map((c) => '<option value="' + c.code + '" data-flag="' + c.flag + '">' + c.sym + " " + c.name + " (" + c.code + ")</option>").join("") + "</select>";
  const curNote = '<div class="ph__hint own__curNote" id="curNote" aria-live="polite"></div>';
  const yearsW = (n) => (IS_EN ? n + (n === 1 ? " year" : " years") : n + " " + (n % 10 === 1 && n % 100 !== 11 ? "рік" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "роки" : "років"));
  const forYears = (n) => (IS_EN ? "over " + yearsW(n) : "за " + yearsW(n));

  // суми й пробіг: пробіли між тисячами під час введення (1 000, 10 000); відсотки й витрату не групуємо
  const NUMF = new Set(["oPrice", "oKm", "oIns", "oSrv", "oTyr", "oPark", "oTax", "oOth", "oOnce", "cKm"].concat(...CAR.map((x) => ["c" + x + "Price", "c" + x + "Ins", "c" + x + "Srv", "c" + x + "Oth"])));
  const GRP = IS_EN ? "," : " ";
  const sigCount = (str, upto) => { let n = 0; for (let i = 0; i < Math.min(upto, str.length); i++) if (/[0-9.,]/.test(str[i]) && !(IS_EN && str[i] === ",")) n++; return n; };
  function groupNum(raw) {
    const cleaned = String(raw).replace(IS_EN ? /[^\d.]/g : /[^\d.,]/g, ""), m = /[.,]/.exec(cleaned);
    let ip = m ? cleaned.slice(0, m.index) : cleaned; const fp = m ? cleaned.slice(m.index + 1).replace(/[^\d]/g, "") : "";
    ip = ip.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, GRP);
    return ip + (m ? m[0] + fp : "");
  }
  function fmtField(e, ev) {
    let v = e.value, pos = e.selectionStart == null ? v.length : e.selectionStart;
    const prev = e._owPrev;
    if (ev && prev !== undefined && /^delete(Content)?(Backward|Forward)/.test(ev.inputType || "") && sigCount(v, v.length) === sigCount(prev, prev.length) && v.length < prev.length) {
      const back = /Backward/.test(ev.inputType);
      if (back && pos > 0) { v = v.slice(0, pos - 1) + v.slice(pos); pos -= 1; } else if (!back) { v = v.slice(0, pos) + v.slice(pos + 1); }
    }
    const want = sigCount(v, pos), out = groupNum(v);
    if (out !== e.value) {
      e.value = out; let n = 0, np = out.length;
      if (want === 0) np = 0; else for (let i = 0; i < out.length; i++) { if (/[0-9.,]/.test(out[i]) && !(IS_EN && out[i] === ",")) n++; if (n === want) { np = i + 1; break; } }
      try { e.setSelectionRange(np, np); } catch (x) { /* поле без виділення */ }
    }
    e._owPrev = e.value;
  }
  const readS = (mk, el) => { IDS[mk].forEach((id) => { if (el(id)) S[mk][id] = el(id).value; }); };
  const RELABEL = {};
  const paint = (mk, el) => { IDS[mk].forEach((id) => { const e = el(id); if (!e) return; e.value = NUMF.has(id) ? groupNum(S[mk][id]) : S[mk][id]; if (NUMF.has(id)) e._owPrev = e.value; }); if (RELABEL[mk]) RELABEL[mk](); };
  function wire(mk, h, after) {
    IDS[mk].forEach((id) => { const e = h.el(id); if (!e || id === CUR_ID[mk]) return; if (NUMF.has(id)) { e.maxLength = 20; e.addEventListener("input", (ev) => fmtField(e, ev)); } const f = () => { readS(mk, h.el); if (after) after(); h.maybeCalc(); }; e.addEventListener("input", f); e.addEventListener("change", f); });
  }
  async function setCurrency(code, mk, h) {
    code = codeOf(code); if (code === CUR) return;
    readS(mk, h.el);
    let f = W.factor(CUR, code);
    if (f === null) { await W.loadRates(); f = W.factor(CUR, code); }
    if (f !== null) convertAll(f);
    CUR = code; S.one.oCur = code; S.cmp.cCur = code; paint(mk, h.el);
    const n = h.el("curNote"); if (n) n.textContent = f === null ? L("Курс НБУ зараз недоступний: суми не перераховано, змінився лише підпис валюти.", "The NBU rate is unavailable right now: amounts were not converted, only the currency label changed.") : L("Суми перераховано за курсом НБУ.", "Amounts converted at the NBU rate.");
    h.maybeCalc();
  }
  const wireCur = (mk, h) => { const c = h.el(CUR_ID[mk]); if (c) c.addEventListener("change", () => setCurrency(c.value, mk, h)); };
  // приклад заповнюється в гривнях (у доларах в англійській версії) і перераховується у вибрану валюту
  const exampleIn = (mk) => { S.one.oCur = S.cmp.cCur = CUR; const f = W.factor(DEF_SYM, CUR); if (CUR !== DEF_SYM && f !== null) MONEY[mk].forEach((id) => { const v = O.num(S[mk][id]); if (typeof v === "number") S[mk][id] = W.toField(W.roundMoney(v * f)); }); };
  const shareOf = (mk) => (p, h) => { readS(mk, h.el); IDS[mk].forEach((id) => { const v = String(S[mk][id] || "").trim(); if (v && v !== DEF[mk][id]) p.set(id, v.replace(/[\s ]/g, "").slice(0, 60)); }); };
  const applyOf = (mk) => (qs, h) => { IDS[mk].forEach((id) => { if (qs.has(id)) S[mk][id] = qs.get(id).slice(0, 60); }); CUR = codeOf(S[mk][CUR_ID[mk]]); S.one.oCur = S.cmp.cCur = CUR; paint(mk, h.el); };

  // підписи одиниць залежно від пального, одиниць і валюти
  const U = (unit) => O.UNITS[unit] || O.UNITS.metric;
  const consLabel = (unit, fuel) => L("Витрата, ", "Consumption, ") + (O.fuelOf(fuel).ev ? U(unit).ev : U(unit).liq);
  const priceLabel = (unit, fuel, sym) => (O.fuelOf(fuel).ev ? L("Ціна електрики", "Electricity price") : L("Ціна пального", "Fuel price")) + ", " + (sym ? sym + " " : "") + (O.fuelOf(fuel).ev ? U(unit).perEv : U(unit).perLiq);
  const kmLabel = (unit) => L("Пробіг на рік, ", "Distance per year, ") + U(unit).dist;
  const consPh = (unit, fuel) => (O.fuelOf(fuel).ev ? (unit === "us" ? "3.5" : L("17", "17")) : unit === "us" ? "30" : L("7,5", "7.5"));
  const setText = (el, id, t) => { const e = el(id); if (e) e.textContent = t; };
  const pctTyp = (fuel, years, age) => Math.round(O.typicalResale(fuel, years, age) * 100);

  // перевірка чисел
  const want = (s, id, min, max, label, int) => {
    const v = O.num(s[id]);
    if (v === "") return { empty: true, v: 0 };
    if (v === null || v < min || v > max || (int && !Number.isInteger(v))) return { err: label + L(": число від ", ": a number from ") + O.money(min, "") + L(" до ", " to ") + O.money(max, "") + "." };
    return { v };
  };
  const consMax = (unit, ev) => (unit === "us" ? (ev ? 10 : 200) : ev ? 80 : 40);

  // смуга витрат і легенда
  function stackHtml(esc, parts, total) {
    const sh = O.shares(parts.map((p) => p.v));
    const seg = parts.map((p, i) => (sh[i] > 0 ? '<span style="width:' + sh[i] / 10 + "%;background:" + p.c + '" title="' + esc(p.name + " — " + O.pct1(sh[i])) + '"></span>' : "")).join("");
    const lg = parts.map((p, i) => (sh[i] > 0 ? '<span><i style="background:' + p.c + '"></i>' + esc(p.name) + " " + O.pct1(sh[i]) + "</span>" : "")).join("");
    return '<div class="own__stack" role="img" aria-label="' + L("Частки витрат за статтями", "Cost shares by item") + '">' + seg + '</div><div class="own__lg">' + lg + "</div>";
  }
  const barCell = (tenths, max) => '<div class="own__bar"><b class="own__track"><i style="width:' + Math.max(2, Math.round((tenths / (max || 1000)) * 100)) + '%"></i></b><span>' + O.pct1(tenths) + "</span></div>";

  // ====================== одне авто ======================
  const one = {
    key: "one", type: "custom", req: () => ["oPrice", "oKm", "oCons", "oFp"], nameUk: "Одне авто", nameEn: "One car",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' +
        fld("oPrice", L("Ціна авто", "Car price"), inp("oPrice", L("600 000", "30,000"), 20)) + fld("oYears", L("Скільки років володіти (1–15)", "Years of ownership (1–15)"), inp("oYears", "5", 2, "numeric")) +
        fld("oKm", kmLabel(S.one.oUnit), inp("oKm", L("15 000", "12,000"), 20)) + fld("oFuel", L("Тип авто", "Car type"), fuelSel("oFuel")) +
        fld("oCons", consLabel(S.one.oUnit, S.one.oFuel), inp("oCons", consPh(S.one.oUnit, S.one.oFuel), 6)) + fld("oFp", priceLabel(S.one.oUnit, S.one.oFuel, symOf(CUR)), inp("oFp", L("58", "3.40"), 8)) + fld("oCur", L("Валюта", "Currency"), curSel("oCur")) + fld("oUnit", L("Одиниці", "Units"), unitSel("oUnit")) + "</div>" + curNote +
        fold("owYear", L("Щорічні витрати", "Yearly costs"), '<div class="ph__vars">' + fld("oIns", L("Страховка на рік", "Insurance per year"), inp("oIns", "0", 20)) + fld("oSrv", L("ТО й ремонт на рік", "Service and repairs per year"), inp("oSrv", "0", 20)) + fld("oTyr", L("Шини на рік", "Tyres per year"), inp("oTyr", "0", 20)) + fld("oPark", L("Паркування й мийка на рік", "Parking and washing per year"), inp("oPark", "0", 20)) + fld("oTax", L("Податки й збори на рік", "Taxes and fees per year"), inp("oTax", "0", 20)) + fld("oOth", L("Інше на рік", "Other per year"), inp("oOth", "0", 20)) + "</div>", true) +
        fold("owDep", L("Знецінення", "Depreciation"), '<div class="ph__vars">' + fld("oRes", L("Ціна продажу наприкінці, % від ціни", "Resale value at the end, % of the price"), inp("oRes", String(pctTyp(S.one.oFuel, 5, 0)), 6)) + fld("oAge", L("Вік авто при купівлі, років", "Car age at purchase, years"), inp("oAge", "0", 2, "numeric")) + "</div>" + hint(L("Якщо поле порожнє, береться типова залишкова вартість за середніми даними ринку (як у калькуляторі знецінення): для нового бензинового авто через 5 років близько 54 % ціни, для електромобіля близько 41 %. Для вживаного авто вкажіть його вік.", "If the field is empty, a typical resale value from average market data is used (as in the depreciation calculator): about 54% of the price after 5 years for a new petrol car and about 41% for an electric one. For a used car enter its age."))) +
        fold("owLoan", L("Кредит (необов'язково)", "Loan (optional)"), '<div class="ph__vars">' + fld("oDown", L("Перший внесок, %", "Down payment, %"), inp("oDown", "20", 5)) + fld("oRate", L("Ставка, % річних", "Interest rate, % a year"), inp("oRate", "12", 5)) + fld("oTerm", L("Строк кредиту, років", "Loan term, years"), inp("oTerm", "5", 4)) + "</div>" + hint(L("Рахуються лише відсотки, сплачені за роки володіння: тіло кредиту — це частина ціни авто, а не окрема витрата.", "Only the interest paid during the years of ownership counts: the loan principal is part of the car price, not an extra cost."))) +
        fold("owMore", L("Разові витрати й подорожчання", "One-off costs and cost growth"), '<div class="ph__vars">' + fld("oOnce", L("Разові витрати (оформлення, реєстрація, доставка)", "One-off costs (paperwork, registration, delivery)"), inp("oOnce", "0", 20)) + fld("oInf", L("Подорожчання витрат, % на рік", "Cost growth, % a year"), inp("oInf", "0", 5)) + "</div>") +
        hint(L("Повна вартість володіння — це втрата вартості авто плюс усе, що ви за ці роки витратите на нього: пальне, страховку, ТО, шини, паркування, податки й відсотки кредиту. Порожні поля вважаються нулем.", "The total cost of ownership is the value the car loses plus everything you spend on it over these years: fuel, insurance, service, tyres, parking, taxes and loan interest. Empty fields count as zero."));
      paint("one", el);
      const relabel = () => { const s = S.one; setText(el, "oKmL", kmLabel(s.oUnit)); setText(el, "oConsL", consLabel(s.oUnit, s.oFuel)); setText(el, "oFpL", priceLabel(s.oUnit, s.oFuel, symOf(CUR))); el("oCons").placeholder = consPh(s.oUnit, s.oFuel); const yrs = O.num(s.oYears), age = O.num(s.oAge); el("oRes").placeholder = String(pctTyp(s.oFuel, yrs >= 1 && yrs <= 15 ? Math.round(yrs) : 5, age >= 0 && age <= 30 ? Math.round(age) : 0)); };
      S.one.oCur = CUR; RELABEL.one = relabel; wire("one", h, relabel); wireCur("one", h); paint("one", el);
    },
    calc(h) {
      const { el, esc } = h; readS("one", el); const s = S.one, sy = symOf(CUR), unit = s.oUnit === "us" ? "us" : "metric", f = O.fuelOf(s.oFuel), m = (v) => O.money(v, sy), m2 = (v) => O.money(v, sy, 2);
      if (!String(s.oPrice).trim() || !String(s.oKm).trim() || !String(s.oCons).trim() || !String(s.oFp).trim()) return { ok: false, incomplete: true };
      const chk = [
        ["oPrice", 1, 1e9, L("Ціна авто", "Car price")], ["oYears", 1, 15, L("Років володіння", "Years of ownership"), true], ["oKm", 1, 300000, L("Пробіг на рік", "Distance per year")],
        ["oCons", 0.01, consMax(unit, f.ev), L("Витрата", "Consumption")], ["oFp", 0, 1e6, L("Ціна пального", "Fuel price")], ["oRes", 0, 100, L("Ціна продажу", "Resale value")], ["oAge", 0, 30, L("Вік авто", "Car age"), true],
        ["oIns", 0, 1e9, L("Страховка", "Insurance")], ["oSrv", 0, 1e9, L("ТО й ремонт", "Service")], ["oTyr", 0, 1e9, L("Шини", "Tyres")], ["oPark", 0, 1e9, L("Паркування", "Parking")], ["oTax", 0, 1e9, L("Податки", "Taxes")], ["oOth", 0, 1e9, L("Інше", "Other")],
        ["oOnce", 0, 1e9, L("Разові витрати", "One-off costs")], ["oDown", 0, 100, L("Перший внесок", "Down payment")], ["oRate", 0, 100, L("Ставка", "Interest rate")], ["oTerm", 0, 30, L("Строк кредиту", "Loan term")], ["oInf", 0, 50, L("Подорожчання", "Cost growth")]
      ], v = {};
      for (const [id, mn, mx, lb, int] of chk) { const r = want(s, id, mn, mx, lb, int); if (r.err) return { ok: false, msg: r.err }; v[id] = r; }
      if (v.oYears.empty) v.oYears.v = 5;
      const r = O.compute({ price: v.oPrice.v, years: v.oYears.v, dist: v.oKm.v, unit, fuel: f.k, cons: v.oCons.v, fprice: v.oFp.v, resalePct: v.oRes.empty ? "" : v.oRes.v, age: v.oAge.v, yearly: { ins: v.oIns.v, srv: v.oSrv.v, tyr: v.oTyr.v, park: v.oPark.v, tax: v.oTax.v, oth: v.oOth.v }, once: v.oOnce.v, down: v.oDown.empty ? "" : v.oDown.v, rate: v.oRate.v, term: v.oTerm.v, infl: v.oInf.v });
      const N = v.oYears.v, du = O.distUnit(unit);
      const parts = O.CATS.map((c) => ({ k: c.k, name: cn(c), c: c.c, v: r.totals[c.k] })).filter((p) => p.v > 0.5);
      const sorted = parts.slice().sort((a, b) => b.v - a.v), sh = O.shares(sorted.map((p) => p.v));
      const catList = UI.list([L("Стаття", "Item"), L("Сума", "Amount"), L("Частка", "Share")], sorted.map((p, i) => ({ cells: [{ t: p.name, cls: "is-first" }, m(p.v), { h: barCell(sh[i], sh[0]) }] })), { w: "minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.2fr)" });
      const yearList = UI.list([L("Рік", "Year"), L("Витрати за рік", "Cost of the year"), L("Вартість авто", "Car value"), L("Накопичено", "Running total")], r.rows.map((row) => ({ cells: [{ t: String(row.k), cls: "is-first" }, m(row.all), m(row.value), { t: m(row.cum + 0), cls: row.k === N ? "strong" : "" }] })), { w: "minmax(0, .5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)" });
      const notes = [];
      if (r.resaleTyp) notes.push(box(esc, L("Ціну продажу не вказано, тому взято типову: ", "No resale value was entered, so a typical one is used: ") + Math.round(r.resale * 100) + L(" % ціни через ", "% of the price after ") + yearsW(N) + L(" за середніми даними ринку США (iSeeCars, LendingTree). Реальна залежить від моделі, пробігу, стану й місцевого ринку: якщо знаєте ціни на схожі авто, вкажіть свою в розділі «Знецінення».", " from average US market data (iSeeCars, LendingTree). The real value depends on the model, mileage, condition and local market: if you know prices of similar cars, enter yours under “Depreciation”."), L("Оцінка.", "Estimate.")));
      notes.push(box(esc, L("Калькулятор не знає ваших цін: страховку, ТО, податки й ціну пального вводите ви. Результат — це оцінка, а не точний прогноз: ціни на пальне й ремонт змінюються, а поломки трапляються неочікувано.", "The calculator does not know your prices: you enter the insurance, service, taxes and fuel price. The result is an estimate, not an exact forecast: fuel and repair prices change and breakdowns come unexpectedly.")));
      const yearlySum = v.oIns.v + v.oSrv.v + v.oTyr.v + v.oPark.v + v.oTax.v + v.oOth.v;
      const consTxt = String(v.oCons.v).replace(".", L(",", ".")) + " " + (f.ev ? U(unit).ev : U(unit).liq);
      const steps = [
        { t: L("Знецінення", "Depreciation"), l: [m(v.oPrice.v) + " − " + m(r.value[N]) + " = " + m(r.totals.dep)], note: L("Через ", "After ") + yearsW(N) + L(" авто коштуватиме ", " the car will be worth ") + Math.round(r.resale * 100) + L(" % ціни", "% of the price") + (r.resaleTyp ? L(" (типова оцінка).", " (typical estimate).") : ".") },
        { t: cn(O.CATS[1]), l: [O.money(v.oKm.v, "") + " " + U(unit).dist + " × " + consTxt + " × " + m2(v.oFp.v) + " → " + m2(r.fuelPerDist) + L(" за ", " per ") + du, m2(r.fuelPerDist) + " × " + O.money(r.distAll, "") + " " + U(unit).dist + " = " + m(r.totals.fuel)], note: v.oInf.v ? L("З подорожчанням ", "With a growth of ") + v.oInf.v + L(" % на рік.", "% a year.") : "" },
        { t: L("Щорічні витрати", "Yearly costs"), l: [m(yearlySum) + " × " + yearsW(N) + " = " + m(r.totals.ins + r.totals.srv + r.totals.tyr + r.totals.park + r.totals.tax + r.totals.oth)], note: v.oInf.v ? L("З подорожчанням ", "With a growth of ") + v.oInf.v + L(" % на рік.", "% a year.") : "" },
        r.borrowed > 0 ? { t: L("Відсотки кредиту", "Loan interest"), l: [L("кредит ", "loan ") + m(r.borrowed) + ", " + v.oRate.v + L(" % річних, ", "% a year, ") + yearsW(v.oTerm.v) + " → " + m(r.totals.int)], note: v.oTerm.v > N ? L("Враховано відсотки лише за роки володіння.", "Only the interest for the years of ownership is counted.") : "" } : null,
        { t: L("Разом", "Total"), l: [m(r.total) + " / " + yearsW(N) + " = " + m(r.perYear) + L(" на рік", " a year"), m(r.total) + " / " + (N * 12) + L(" міс. = ", " months = ") + m(r.perMonth), m(r.total) + " / " + O.money(r.distAll, "") + " " + U(unit).dist + " = " + m2(r.perDist) + L(" за ", " per ") + du] }
      ].filter(Boolean);
      const copy = L("Вартість володіння ", "Cost of ownership ") + forYears(N) + ": " + m(r.total) + "\n" + sorted.map((p) => p.name + ": " + m(p.v)).join("\n") + "\n" + L("На рік: ", "Per year: ") + m(r.perYear) + "\n" + L("На місяць: ", "Per month: ") + m(r.perMonth) + "\n" + L("За ", "Per ") + du + ": " + m2(r.perDist);
      return {
        ok: true, expr: m(v.oPrice.v) + " · " + yearsW(N) + " · " + O.money(v.oKm.v, "") + " " + U(unit).dist + L(" на рік", " a year"),
        head: [L("вартість володіння ", "cost of ownership ") + forYears(N), m(r.total)], headSub: "≈ " + m(r.perMonth) + L(" на місяць · ", " a month · ") + m2(r.perDist) + L(" за ", " per ") + du, subRaw: true,
        afterHead: stackHtml(esc, parts, r.total),
        tiles: [{ k: L("На рік", "Per year"), v: m(r.perYear) }, { k: L("На місяць", "Per month"), v: m(r.perMonth) }, { k: L("За 1 ", "Per ") + du, v: m2(r.perDist) }],
        extraHtml: '<div class="ph__sub">' + L("Куди йдуть гроші", "Where the money goes") + "</div>" + catList + '<div class="ph__sub">' + L("По роках", "By year") + "</div>" + yearList + notes.join(""),
        steps, note: "", resText: copy, copyText: copy
      };
    },
    reset(h) { S.one = Object.assign({}, DEF.one, { oCur: CUR }); paint("one", h.el); },
    fill(h) { S.one = Object.assign({}, DEF.one, IS_EN ? { oPrice: "30000", oKm: "12000", oCons: "30", oFp: "3.40", oIns: "1800", oSrv: "900", oTyr: "250", oPark: "600" } : { oPrice: "600000", oKm: "15000", oCons: "7.5", oFp: "58", oIns: "12000", oSrv: "15000", oTyr: "6000", oPark: "6000" }); if (!IS_EN) S.one.oCons = "7,5"; exampleIn("one"); paint("one", h.el); },
    share: shareOf("one"), apply: applyOf("one")
  };

  // ====================== порівняння ======================
  const carBlock = (x, i) => {
    const s = S.cmp;
    return '<div class="ph__vars">' + fld("c" + x + "Name", L("Назва", "Name"), inp("c" + x + "Name", L("Авто ", "Car ") + L(["А", "Б", "В"][i], x), 30, "text")) + fld("c" + x + "Fuel", L("Тип авто", "Car type"), fuelSel("c" + x + "Fuel")) +
      fld("c" + x + "Price", L("Ціна авто", "Car price"), inp("c" + x + "Price", "0", 20)) + fld("c" + x + "Res", L("Ціна продажу наприкінці, %", "Resale at the end, %"), inp("c" + x + "Res", String(pctTyp(s["c" + x + "Fuel"], 5, 0)), 6)) +
      fld("c" + x + "Cons", consLabel(s.cUnit, s["c" + x + "Fuel"]), inp("c" + x + "Cons", consPh(s.cUnit, s["c" + x + "Fuel"]), 6)) + fld("c" + x + "Fp", priceLabel(s.cUnit, s["c" + x + "Fuel"], symOf(CUR)), inp("c" + x + "Fp", "0", 8)) +
      fld("c" + x + "Ins", L("Страховка на рік", "Insurance per year"), inp("c" + x + "Ins", "0", 20)) + fld("c" + x + "Srv", L("ТО й ремонт на рік", "Service per year"), inp("c" + x + "Srv", "0", 20)) +
      fld("c" + x + "Oth", L("Інше на рік (шини, паркування, податки)", "Other per year (tyres, parking, taxes)"), inp("c" + x + "Oth", "0", 20), true) + "</div>";
  };
  const carName = (s, x, i) => String(s["c" + x + "Name"] || "").trim() || L("Авто ", "Car ") + L(["А", "Б", "В"][i], x);

  function lineChart(esc, cars, N, sy) {
    const W = 460, H = 250, pr = 14, pt = 14, pb = 30;
    const max = Math.max(...cars.map((c) => c.r.rows[N - 1].cum)) * 1.06 || 1;
    // ліве поле під найдовший підпис осі (≈ 7 px на знак при шрифті 12), щоб підписи не обрізались
    const labels = [0, 1, 2, 3, 4].map((g) => O.short((max / 1.06) * (g / 4), sy)), pl = Math.max(40, Math.ceil(Math.max(...labels.map((t) => t.length)) * 7) + 14);
    const X = (k) => (N === 1 ? pl + (W - pl - pr) / 2 : pl + ((k - 1) * (W - pl - pr)) / (N - 1)), Y = (v) => pt + (H - pt - pb) * (1 - v / max);
    let svg = '<svg class="own__chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + L("Накопичена вартість володіння по роках", "Running cost of ownership by year") + '">';
    for (let g = 0; g <= 4; g++) { const v = (max / 1.06) * (g / 4), y = Y(v); svg += '<line x1="' + pl + '" y1="' + y.toFixed(1) + '" x2="' + (W - pr) + '" y2="' + y.toFixed(1) + '" stroke="#e3e9f6"/><text x="' + (pl - 8) + '" y="' + (y + 4).toFixed(1) + '" font-size="12" fill="#6b7280" text-anchor="end">' + esc(O.short(v, sy)) + "</text>"; }
    const step = Math.ceil(N / 8);
    for (let k = 1; k <= N; k++) if ((N - k) % step === 0) svg += '<text x="' + X(k).toFixed(1) + '" y="' + (H - 10) + '" font-size="12" fill="#6b7280" text-anchor="middle">' + k + L(" р", " y") + "</text>";
    cars.forEach((c) => {
      const pts = c.r.rows.map((row) => X(row.k).toFixed(1) + "," + Y(row.cum).toFixed(1));
      if (N > 1) svg += '<polyline fill="none" stroke="' + c.col + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" points="' + pts.join(" ") + '"/>';
      c.r.rows.forEach((row) => { svg += '<circle cx="' + X(row.k).toFixed(1) + '" cy="' + Y(row.cum).toFixed(1) + '" r="3.5" fill="#fff" stroke="' + c.col + '" stroke-width="2"><title>' + esc(c.name + ", " + row.k + L(" р.: ", " y: ") + O.money(row.cum, sy)) + "</title></circle>"; });
    });
    return svg + '</svg><div class="own__lg">' + cars.map((c) => '<span><i style="background:' + c.col + '"></i>' + esc(c.name) + "</span>").join("") + "</div>";
  }
  // хто найдешевший у кожному році й коли це змінюється
  function leaderText(cars, N) {
    const lead = []; for (let k = 1; k <= N; k++) { let b = cars[0]; cars.forEach((c) => { if (c.r.rows[k - 1].cum < b.r.rows[k - 1].cum) b = c; }); lead.push(b); }
    const seg = []; lead.forEach((c, i) => { if (!seg.length || seg[seg.length - 1].c !== c) seg.push({ c, from: i + 1, to: i + 1 }); else seg[seg.length - 1].to = i + 1; });
    if (seg.length === 1) return seg[0].c.name + L(" найдешевше в кожному році: його вигідно мати хоч рік, хоч ", " is the cheapest in every year, whether you keep it for one year or ") + yearsW(N) + ".";
    return seg.map((g, i) => (i === 0 ? L("Якщо продати авто ", "If you sell within ") + (g.to === 1 ? L("після першого року", "the first year") : L("протягом ", "") + (IS_EN ? yearsW(g.to) : g.to + " " + (g.to % 10 === 1 && g.to % 100 !== 11 ? "року" : "років"))) + L(", найдешевше ", ", the cheapest is ") + g.c.name : L("; з ", "; from year ") + g.from + L("-го року — ", " on — ") + g.c.name)).join("") + L(". Дорожче на старті авто окуповується з часом.", ". The car that costs more at the start pays off over time.");
  }

  const cmp = {
    key: "cmp", type: "custom", req: () => ["cKm", "cAPrice", "cACons", "cAFp", "cBPrice", "cBCons", "cBFp"], nameUk: "Порівняння", nameEn: "Comparison",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("cYears", L("Скільки років володіти (1–15)", "Years of ownership (1–15)"), inp("cYears", "5", 2, "numeric")) + fld("cKm", kmLabel(S.cmp.cUnit), inp("cKm", L("15 000", "12,000"), 20)) + fld("cCur", L("Валюта", "Currency"), curSel("cCur")) + fld("cUnit", L("Одиниці", "Units"), unitSel("cUnit")) + "</div>" + curNote +
        CAR.map((x, i) => fold("owCar" + x, L("Авто ", "Car ") + L(["А", "Б", "В"][i], x) + (i === 2 ? L(" (необов'язково)", " (optional)") : ""), carBlock(x, i), i < 2)).join("") +
        fold("owCmpMore", L("Подорожчання витрат", "Cost growth"), '<div class="ph__vars">' + fld("cInf", L("Подорожчання витрат, % на рік", "Cost growth, % a year"), inp("cInf", "0", 5)) + "</div>") +
        hint(L("Пробіг і роки спільні для всіх авто. Третє авто додається, щойно ви вкажете його ціну. Якщо ціну продажу не вказано, береться типова за середніми даними ринку.", "The distance and years are shared by all cars. The third car is added as soon as you enter its price. If no resale value is entered, a typical one from average market data is used."));
      paint("cmp", el);
      const relabel = () => { const s = S.cmp, yrs = O.num(s.cYears), N = yrs >= 1 && yrs <= 15 ? Math.round(yrs) : 5; setText(el, "cKmL", kmLabel(s.cUnit)); CAR.forEach((x) => { const fu = s["c" + x + "Fuel"]; setText(el, "c" + x + "ConsL", consLabel(s.cUnit, fu)); setText(el, "c" + x + "FpL", priceLabel(s.cUnit, fu, symOf(CUR))); el("c" + x + "Cons").placeholder = consPh(s.cUnit, fu); el("c" + x + "Res").placeholder = String(pctTyp(fu, N, 0)); }); };
      S.cmp.cCur = CUR; RELABEL.cmp = relabel; wire("cmp", h, relabel); wireCur("cmp", h); paint("cmp", el);
    },
    calc(h) {
      const { el, esc } = h; readS("cmp", el); const s = S.cmp, sy = symOf(CUR), unit = s.cUnit === "us" ? "us" : "metric", m = (v) => O.money(v, sy), m2 = (v) => O.money(v, sy, 2), du = O.distUnit(unit);
      const filled = (id) => String(s[id] || "").trim() !== "";
      if (!filled("cKm") || !["A", "B"].every((x) => filled("c" + x + "Price") && filled("c" + x + "Cons") && filled("c" + x + "Fp"))) return { ok: false, incomplete: true };
      const yr = want(s, "cYears", 1, 15, L("Років володіння", "Years of ownership"), true); if (yr.err) return { ok: false, msg: yr.err };
      const km = want(s, "cKm", 1, 300000, L("Пробіг на рік", "Distance per year")); if (km.err) return { ok: false, msg: km.err };
      const inf = want(s, "cInf", 0, 50, L("Подорожчання", "Cost growth")); if (inf.err) return { ok: false, msg: inf.err };
      const N = yr.empty ? 5 : yr.v, cars = [];
      for (let i = 0; i < 3; i++) {
        const x = CAR[i], nm = carName(s, x, i), f = O.fuelOf(s["c" + x + "Fuel"]);
        if (i === 2 && !filled("cCPrice")) continue;
        if (i === 2 && (!filled("cCCons") || !filled("cCFp"))) return { ok: false, msg: nm + L(": вкажіть витрату й ціну пального або приберіть ціну авто.", ": enter the consumption and fuel price or clear the car price.") };
        const g = {};
        for (const [k, mn, mx, lb] of [["Price", 1, 1e9, L("ціна авто", "car price")], ["Cons", 0.01, consMax(unit, f.ev), L("витрата", "consumption")], ["Fp", 0, 1e6, L("ціна пального", "fuel price")], ["Res", 0, 100, L("ціна продажу", "resale value")], ["Ins", 0, 1e9, L("страховка", "insurance")], ["Srv", 0, 1e9, L("ТО", "service")], ["Oth", 0, 1e9, L("інше", "other")]]) {
          const r = want(s, "c" + x + k, mn, mx, nm + ", " + lb); if (r.err) return { ok: false, msg: r.err }; g[k] = r;
        }
        const r = O.compute({ price: g.Price.v, years: N, dist: km.v, unit, fuel: f.k, cons: g.Cons.v, fprice: g.Fp.v, resalePct: g.Res.empty ? "" : g.Res.v, age: 0, yearly: { ins: g.Ins.v, srv: g.Srv.v, tyr: 0, park: 0, tax: 0, oth: g.Oth.v }, once: 0, down: "", rate: 0, term: 0, infl: inf.v });
        cars.push({ x, i, name: nm, f, r, col: CAR_COL[i], price: g.Price.v });
      }
      const best = cars.reduce((a, c) => (c.r.total < a.r.total ? c : a), cars[0]), worst = cars.reduce((a, c) => (c.r.total > a.r.total ? c : a), cars[0]);
      const tie = cars.every((c) => Math.abs(c.r.total - best.r.total) < 0.5);
      const cards = '<div class="own__cards">' + cars.map((c) => '<div class="own__card' + (c === best && !tie ? " own__card--win" : "") + '" style="--own-c:' + c.col + '"><div class="own__cardName"><i></i>' + esc(c.name) + (c === best && !tie ? '<em class="own__win">' + L("найдешевше", "cheapest") + "</em>" : "") + '</div><b class="own__cardSum">' + esc(m(c.r.total)) + '</b><div class="own__cardSub">' + esc(m(c.r.perMonth)) + L(" на місяць", " a month") + "<br>" + esc(m2(c.r.perDist)) + L(" за ", " per ") + du + "</div>" + (c !== best && !tie ? '<div class="own__cardDiff">+' + esc(m(c.r.total - best.r.total)) + "</div>" : "") + "</div>").join("") + "</div>";
      const catKeys = ["dep", "fuel", "ins", "srv", "oth"];
      const catRows = catKeys.map((k) => ({ cells: [{ t: cn(O.CATS.find((c) => c.k === k)), cls: "is-first" }].concat(cars.map((c) => m(c.r.totals[k]))) })).concat([{ cells: [{ t: L("Разом", "Total"), cls: "is-first strong" }].concat(cars.map((c) => ({ t: m(c.r.total), cls: "strong" }))) }, { cells: [{ t: L("За 1 ", "Per ") + du, cls: "is-first" }].concat(cars.map((c) => m2(c.r.perDist))) }]);
      const catList = UI.list([L("Стаття", "Item")].concat(cars.map((c) => c.name)), catRows, { w: "minmax(0, 1.3fr)" + " minmax(0, 1fr)".repeat(cars.length) });
      const typNote = cars.some((c) => c.r.resaleTyp) ? box(esc, L("Для авто без вказаної ціни продажу взято типову залишкову вартість за середніми даними ринку США: ", "For cars without an entered resale value a typical one from average US market data is used: ") + cars.filter((c) => c.r.resaleTyp).map((c) => c.name + " — " + Math.round(c.r.resale * 100) + " %").join(", ") + L(". Вживане авто зазвичай дешевшає повільніше, тому для нього краще вказати свою цифру.", ". A used car usually loses value more slowly, so it is better to enter your own figure for it."), L("Оцінка.", "Estimate.")) : "";
      const steps = cars.map((c) => ({ t: c.name, l: [L("знецінення ", "depreciation ") + m(c.r.totals.dep) + " + " + L("пальне ", "fuel ") + m(c.r.totals.fuel) + " + " + L("щорічні ", "yearly ") + m(c.r.totals.ins + c.r.totals.srv + c.r.totals.oth) + " = " + m(c.r.total)], note: L("Залишкова вартість ", "Resale value ") + Math.round(c.r.resale * 100) + " %" + (c.r.resaleTyp ? L(" (типова)", " (typical)") : "") }));
      const copy = cars.map((c) => c.name + ": " + m(c.r.total) + " (" + m2(c.r.perDist) + L(" за ", " per ") + du + ")").join("\n") + (tie ? "" : "\n" + L("Найдешевше: ", "Cheapest: ") + best.name);
      return {
        ok: true, expr: cars.length + L(" авто · ", " cars · ") + yearsW(N) + " · " + O.money(km.v, "") + " " + U(unit).dist + L(" на рік", " a year"),
        head: [tie ? L("вартість однакова ", "the same cost ") + forYears(N) : L("найдешевше ", "cheapest ") + forYears(N) + ": " + best.name, m(best.r.total)], headSub: tie ? "" : L("дешевше за «", "cheaper than “") + worst.name + L("» на ", "” by ") + m(worst.r.total - best.r.total), subRaw: true,
        afterHead: cards,
        tiles: [{ k: L("Різниця за ", "Difference over ") + yearsW(N), v: m(worst.r.total - best.r.total) }, { k: L("Різниця на місяць", "Difference a month"), v: m((worst.r.total - best.r.total) / (N * 12)) }],
        extraHtml: '<div class="ph__sub">' + L("Скільки коштує, якщо продати після року…", "What it costs if you sell after year…") + "</div>" + lineChart(esc, cars, N, sy) + box(esc, leaderText(cars, N)) + '<div class="ph__sub">' + L("За статтями", "By item") + "</div>" + catList + typNote,
        steps, note: "", resText: copy, copyText: copy
      };
    },
    reset(h) { S.cmp = Object.assign({}, DEF.cmp, { cCur: CUR }); paint("cmp", h.el); },
    fill(h) {
      S.cmp = Object.assign({}, DEF.cmp, IS_EN
        ? { cYears: "6", cKm: "16000", cAName: "New petrol", cAPrice: "30000", cACons: "30", cAFp: "4.20", cAIns: "1800", cASrv: "800", cAOth: "900", cBName: "Used petrol", cBPrice: "18000", cBCons: "24", cBFp: "4.20", cBRes: "50", cBIns: "1400", cBSrv: "2000", cBOth: "900", cCName: "Hybrid", cCFuel: "hybrid", cCPrice: "31000", cCCons: "50", cCFp: "4.20", cCIns: "2000", cCSrv: "700", cCOth: "900" }
        : { cYears: "6", cKm: "18000", cAName: "Нове бензинове", cAPrice: "600000", cACons: "7,5", cAFp: "58", cAIns: "12000", cASrv: "15000", cAOth: "12000", cBName: "Вживане бензинове", cBPrice: "380000", cBCons: "8,5", cBFp: "58", cBRes: "55", cBIns: "9000", cBSrv: "25000", cBOth: "12000", cCName: "Гібрид", cCFuel: "hybrid", cCPrice: "680000", cCCons: "4,8", cCFp: "58", cCIns: "14000", cCSrv: "12000", cCOth: "12000" });
      exampleIn("cmp");
      paint("cmp", h.el);
    },
    share: shareOf("cmp"), apply: applyOf("cmp")
  };

  return { modes: [one, cmp], exactNote: false, onReset() { Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); }); } };
});
