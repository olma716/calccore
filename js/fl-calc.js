/* fl-calc.js — калькулятор пального: «Поїздка» (вартість, на людину, бак, туди й назад, платні дороги), «Порівняння» (2–3 авто на маршруті й за рік), «Бюджет» (на скільки вистачить грошей), «Фактична витрата» (л/100 км за повним баком); спільна валюта з перерахунком за курсом НБУ; залежить від km-data.js і fl-data.js */
PhysCalc.start(({ L }) => {
  const F = window.Fl, UI = window.PhysUI, IS_EN = L(false, true);
  const U0 = IS_EN ? { d: "mi", c: "mpgus", p: "galus", e: "mikwh" } : { d: "km", c: "l100km", p: "l", e: "k100km" };
  const CAR = ["A", "B", "C"], CAR_COL = ["#d85a30", "#534ab7", "#1d9e75"], CAR_N = (i) => L(["А", "Б", "В"][i], ["A", "B", "C"][i]);
  const carIds = (x) => ["Name", "Type", "Cons", "ConsU", "Fp", "FpU", "Ec", "EcU", "Ep", "Loss", "Share"].map((f) => "c" + x + f);
  const DEF = {
    trip: { tDist: "", tDistU: U0.d, tRt: false, tType: "ice", tCons: "", tConsU: U0.c, tFp: "", tFpU: U0.p, tEc: "", tEcU: U0.e, tEp: "", tLoss: "10", tShare: "50", tPeople: "1", tToll: "", tPark: "", tTank: "", tBat: "" },
    cmp: Object.assign({ cDist: "", cDistU: U0.d, cRt: false, cYear: "" }, ...CAR.map((x, i) => ({ ["c" + x + "Name"]: "", ["c" + x + "Type"]: i === 1 ? "ev" : i === 2 ? "phev" : "ice", ["c" + x + "Cons"]: "", ["c" + x + "ConsU"]: U0.c, ["c" + x + "Fp"]: "", ["c" + x + "FpU"]: U0.p, ["c" + x + "Ec"]: "", ["c" + x + "EcU"]: U0.e, ["c" + x + "Ep"]: "", ["c" + x + "Loss"]: "10", ["c" + x + "Share"]: "50" }))),
    bud: { bSum: "", bType: "ice", bCons: "", bConsU: U0.c, bFp: "", bFpU: U0.p, bEc: "", bEcU: U0.e, bEp: "", bLoss: "10", bShare: "50", bTrip: "", bDistU: U0.d },
    act: { aKind: "liq", aAmt: "", aDist: "", aDistU: U0.d, aPaid: "" }
  };
  const IDS = {}; Object.keys(DEF).forEach((k) => { IDS[k] = Object.keys(DEF[k]).filter((id) => typeof DEF[k][id] !== "boolean"); });
  const TOGS = { trip: ["tRt"], cmp: ["cRt"], bud: [], act: [] };
  const S = { cur: IS_EN ? "USD" : "UAH" }; Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); });
  // грошові поля всіх вкладок: перераховуються за курсом НБУ при зміні валюти
  const MONEY = { trip: ["tFp", "tEp", "tToll", "tPark"], cmp: [].concat(...CAR.map((x) => ["c" + x + "Fp", "c" + x + "Ep"])), bud: ["bSum", "bFp", "bEp"], act: ["aPaid"] };
  const CUR_ID = { trip: "tCur", cmp: "cCur", bud: "bCur", act: "aCur" };
  F.loadRates();

  // ----- поля -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '" id="' + id + 'L">' + label + "</label>" + inner + "</div>";
  const selO = (id, opts, wide, aria) => '<select class="ph__unit' + (wide ? " ph__unit--wide" : "") + '" id="' + id + '" aria-label="' + (aria || id) + '">' + opts.map(([v, t, fl]) => '<option value="' + v + '"' + (fl ? ' data-flag="' + fl + '"' : "") + ">" + t + "</option>").join("") + "</select>";
  const inp = (id, ph, max, mode) => '<input class="ph__input" id="' + id + '" type="text" inputmode="' + (mode || "decimal") + '" autocomplete="off" maxlength="' + (max || 12) + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const iu = (inner, unit) => '<div class="fl__iu">' + inner + unit + "</div>";
  const hint = (t, id) => '<div class="ph__hint ph__mt12"' + (id ? ' id="' + id + '"' : "") + ">" + t + "</div>";
  const box = (esc, t, strong) => '<div class="ph__hintbox ph__mt12">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const fold = (key, title, inner, open, id) => '<details class="ph__details ph__fold" data-keep="' + key + '"' + (id ? ' id="' + id + '"' : "") + (open ? " open" : "") + "><summary>" + title + '</summary><div class="ph__foldBody">' + inner + "</div></details>";
  const tog = (k, t, on) => '<div class="ph__togs fl__togs"><button type="button" class="ph__tog" data-k="' + k + '" aria-pressed="' + (on ? "true" : "false") + '"><i class="ph__togBox" aria-hidden="true"></i><span>' + t + "</span></button></div>";
  const opts = (o) => Object.keys(o).map((k) => [k, F.lbl(o[k])]);
  const distSel = (id) => selO(id, opts(F.DIST), false, L("Одиниця відстані", "Distance unit"));
  const consSel = (id) => selO(id, opts(F.CONS), false, L("Одиниця витрати", "Consumption unit"));
  const ecSel = (id) => selO(id, opts(F.ECONS), false, L("Одиниця витрати", "Consumption unit"));
  const priceSel = (id) => selO(id, opts(F.PRICE), false, L("Одиниця ціни", "Price unit"));
  const typeSel = (id) => selO(id, F.TYPES.map((t) => [t.k, F.lbl(t)]), true, L("Тип авто", "Car type"));
  const curSel = (id) => selO(id, F.CUR.map((c) => [c.code, c.sym + " " + c.name + " (" + c.code + ")", c.flag]), true, L("Валюта", "Currency"));
  const sym = () => F.curOf(S.cur).sym;
  const m2 = (v) => F.money(v, S.cur, 2), m0 = (v) => F.money(v, S.cur, 0);
  const dl = (u) => F.lbl(F.DIST[u] || F.DIST.km), dOne = (u) => (F.DIST[u] || F.DIST.km).one, dk = (u) => (F.DIST[u] || F.DIST.km).k;
  const n1 = (v, d) => F.fmt(v, d === undefined ? 1 : d);
  const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);

  // ----- пробіли між тисячами в сумах і відстанях -----
  const NUMF = new Set(["tDist", "tToll", "tPark", "cDist", "cYear", "bSum", "bTrip", "aDist", "aPaid"]);
  const GRP = IS_EN ? "," : " ";
  const sigCount = (str, upto) => { let n = 0; for (let i = 0; i < Math.min(upto, str.length); i++) if (/[0-9.,]/.test(str[i]) && !(IS_EN && str[i] === ",")) n++; return n; };
  function groupNum(raw) { const cleaned = String(raw).replace(IS_EN ? /[^\d.]/g : /[^\d.,]/g, ""), m = /[.,]/.exec(cleaned); let ip = m ? cleaned.slice(0, m.index) : cleaned; const fp = m ? cleaned.slice(m.index + 1).replace(/[^\d]/g, "") : ""; ip = ip.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, GRP); return ip + (m ? m[0] + fp : ""); }
  function fmtField(e, ev) {
    let v = e.value, pos = e.selectionStart == null ? v.length : e.selectionStart; const prev = e._flPrev;
    if (ev && prev !== undefined && /^delete(Content)?(Backward|Forward)/.test(ev.inputType || "") && sigCount(v, v.length) === sigCount(prev, prev.length) && v.length < prev.length) { const back = /Backward/.test(ev.inputType); if (back && pos > 0) { v = v.slice(0, pos - 1) + v.slice(pos); pos -= 1; } else if (!back) { v = v.slice(0, pos) + v.slice(pos + 1); } }
    const want = sigCount(v, pos), out = groupNum(v);
    if (out !== e.value) { e.value = out; let n = 0, np = out.length; if (want === 0) np = 0; else for (let i = 0; i < out.length; i++) { if (/[0-9.,]/.test(out[i]) && !(IS_EN && out[i] === ",")) n++; if (n === want) { np = i + 1; break; } } try { e.setSelectionRange(np, np); } catch (x) { /* без виділення */ } }
    e._flPrev = e.value;
  }
  const readS = (mk, el) => { IDS[mk].forEach((id) => { if (el(id)) S[mk][id] = el(id).value; }); };
  const RELABEL = {};
  const paint = (mk, el) => {
    IDS[mk].forEach((id) => { const e = el(id); if (!e) return; e.value = NUMF.has(id) ? groupNum(S[mk][id]) : S[mk][id]; if (NUMF.has(id)) e._flPrev = e.value; });
    const c = el(CUR_ID[mk]); if (c) c.value = S.cur;
    document.querySelectorAll("#phBody button.ph__tog").forEach((b) => b.setAttribute("aria-pressed", S[mk][b.dataset.k] ? "true" : "false"));
    if (RELABEL[mk]) RELABEL[mk]();
  };
  function wire(mk, body, h) {
    IDS[mk].forEach((id) => { const e = h.el(id); if (!e) return; if (NUMF.has(id)) { e.maxLength = 16; e.addEventListener("input", (ev) => fmtField(e, ev)); } const f = () => { readS(mk, h.el); if (RELABEL[mk]) RELABEL[mk](); h.maybeCalc(); }; e.addEventListener("input", f); e.addEventListener("change", f); });
    if (!body._flTog) { body._flTog = true; body.addEventListener("click", (e) => { const b = e.target.closest("button.ph__tog"); if (!b || !body._flMk) return; const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); S[body._flMk][b.dataset.k] = on; if (RELABEL[body._flMk]) RELABEL[body._flMk](); body._flH.maybeCalc(); }); }
    body._flMk = mk; body._flH = h;
    F.loadRates().then(() => { if (body._flMk === mk && RELABEL[mk]) RELABEL[mk](); });
    const c = h.el(CUR_ID[mk]); if (c) c.addEventListener("change", () => setCurrency(c.value, mk, h));
  }
  // зміна валюти: усі суми на всіх вкладках перераховуються за курсом НБУ
  async function setCurrency(code, mk, h) {
    if (code === S.cur) return;
    let f = F.factor(S.cur, code);
    if (f === null) { await F.loadRates(); f = F.factor(S.cur, code); }
    readS(mk, h.el);
    if (f !== null) Object.keys(MONEY).forEach((k) => MONEY[k].forEach((id) => { const v = F.num(S[k][id]); if (typeof v === "number") S[k][id] = F.toField(F.roundMoney(v * f)); }));
    S.cur = code; paint(mk, h.el);
    const note = h.el("curNote"); if (note) note.textContent = f === null ? L("Курс НБУ зараз недоступний: суми не перераховано, змінився лише підпис валюти.", "The NBU rate is unavailable right now: amounts were not converted, only the currency label changed.") : f === 1 ? "" : L("Суми перераховано за курсом НБУ.", "Amounts converted at the NBU rate.");
    h.maybeCalc();
  }
  const shareOf = (mk) => (p, h) => { readS(mk, h.el); IDS[mk].forEach((id) => { const v = String(S[mk][id] || "").trim(); if (v && v !== DEF[mk][id]) p.set(id, v.replace(/[\s ]/g, "").slice(0, 40)); }); TOGS[mk].forEach((k) => { if (S[mk][k]) p.set(k, "1"); }); if (S.cur !== (IS_EN ? "USD" : "UAH")) p.set("cur", S.cur); };
  const applyOf = (mk) => (qs, h) => { IDS[mk].forEach((id) => { if (qs.has(id)) S[mk][id] = qs.get(id).slice(0, 40); }); TOGS[mk].forEach((k) => { S[mk][k] = qs.get(k) === "1"; }); if (qs.has("cur") && F.CUR.some((c) => c.code === qs.get("cur"))) S.cur = qs.get("cur"); paint(mk, h.el); };

  // підписи й видимість полів за типом авто
  const show = (el, id, on) => { const w = el(id + "W"); if (w) w.style.display = on ? "" : "none"; };
  // зірочка обов'язкового поля (.ph__star від рушія) лишається в мітці після зміни тексту
  const setText = (el, id, t) => { const e = el(id); if (!e) return; const st = e.querySelector(".ph__star"); e.textContent = t; if (st) e.appendChild(st); };
  const consPh = (u) => L((F.CONS[u] || F.CONS.l100km).ph, (F.CONS[u] || F.CONS.l100km).phEn), ecPh = (u) => L((F.ECONS[u] || F.ECONS.k100km).ph, (F.ECONS[u] || F.ECONS.k100km).phEn);

  // зчитування параметрів авто з полів (префікс p: «t», «b» чи «cA»…) → для F.trip; помилка → {err}
  const want = (s, id, min, max, label, opt) => { const v = F.num(s[id]); if (v === "") return opt ? { v: 0, empty: true } : { empty: true }; if (v === null || v < min || v > max) return { err: label + L(": число від ", ": a number from ") + F.fmt(min, min < 1 ? 2 : 0) + L(" до ", " to ") + F.fmt(max, 0) + "." }; return { v }; };
  function carParams(s, p, nm) {
    const t = F.typeOf(s[p + "Type"]), o = { type: t.k }, pre = nm ? nm + ": " : "";
    if (t.liq) {
      const c = want(s, p + "Cons", 0.1, 500, pre + L("витрата пального", "fuel consumption")); if (c.err) return c; if (c.empty) return { incomplete: true };
      const pr = want(s, p + "Fp", 0, 1e7, pre + L("ціна пального", "fuel price")); if (pr.err) return pr; if (pr.empty) return { incomplete: true };
      o.cons = (F.CONS[s[p + "ConsU"]] || F.CONS.l100km).to(c.v); o.price = (F.PRICE[s[p + "FpU"]] || F.PRICE.l).to(pr.v);
      if (!(o.cons > 0 && o.cons < 1000)) return { err: pre + L("перевірте витрату пального.", "check the fuel consumption.") };
    }
    if (t.ev) {
      const c = want(s, p + "Ec", 0.1, 500, pre + L("витрата електрики", "electricity consumption")); if (c.err) return c; if (c.empty) return { incomplete: true };
      const pr = want(s, p + "Ep", 0, 1e6, pre + L("ціна електрики", "electricity price")); if (pr.err) return pr; if (pr.empty) return { incomplete: true };
      const ls = want(s, p + "Loss", 0, 50, pre + L("втрати при зарядці", "charging losses"), true); if (ls.err) return ls;
      o.econs = (F.ECONS[s[p + "EcU"]] || F.ECONS.k100km).to(c.v); o.eprice = pr.v; o.loss = ls.v;
    }
    if (t.k === "phev") { const sh = want(s, p + "Share", 0, 100, pre + L("частка електропробігу", "electric share"), true); if (sh.err) return sh; o.share = sh.v; }
    return { o };
  }
  // поля авто (пальне, електрика, частка) для вкладок «Поїздка» й «Бюджет» і кожного авто в «Порівнянні»
  const typeFld = (p, full) => fld(p + "Type", L("Тип авто", "Car type"), typeSel(p + "Type"), full);
  const carFields = (p, noType) => (noType ? "" : typeFld(p, true)) +
    fld(p + "Cons", L("Витрата пального", "Fuel consumption"), iu(inp(p + "Cons", "7,5", 8), consSel(p + "ConsU"))) +
    fld(p + "Fp", L("Ціна пального", "Fuel price"), iu(inp(p + "Fp", "0", 10), priceSel(p + "FpU"))) +
    fld(p + "Ec", L("Витрата електрики", "Electricity consumption"), iu(inp(p + "Ec", "17", 8), ecSel(p + "EcU"))) +
    fld(p + "Ep", L("Ціна електрики, за кВт·год", "Electricity price, per kWh"), inp(p + "Ep", "0", 10)) +
    fld(p + "Loss", L("Втрати при зарядці, %", "Charging losses, %"), inp(p + "Loss", "10", 5)) +
    fld(p + "Share", L("Частка електропробігу, %", "Electric share of distance, %"), inp(p + "Share", "50", 5));
  function carRelabel(el, s, p, mk) {
    const t = F.typeOf(s[p + "Type"]);
    ["Cons", "Fp"].forEach((f) => show(el, p + f, t.liq)); ["Ec", "Ep", "Loss"].forEach((f) => show(el, p + f, t.ev)); show(el, p + "Share", t.k === "phev");
    const ci = el(p + "Cons"); if (ci) ci.placeholder = consPh(s[p + "ConsU"]); const ei = el(p + "Ec"); if (ei) ei.placeholder = ecPh(s[p + "EcU"]);
    setText(el, p + "FpL", L("Ціна пального, ", "Fuel price, ") + sym()); setText(el, p + "EpL", L("Ціна електрики, ", "Electricity price, ") + sym() + L(" за кВт·год", " per kWh"));
  }
  const curFld = (mk) => fld(CUR_ID[mk], L("Валюта", "Currency"), curSel(CUR_ID[mk])) ;
  const curRow = (mk, togHtml) => '<div class="ph__vars ph__mt12 fl__curRow">' + curFld(mk) + '<div class="ph__var fl__rtVar">' + togHtml + "</div></div>";
  const curHint = () => '<div class="ph__hint fl__curNote" id="curNote" aria-live="polite"></div>';
  const energyTxt = (r) => (r.t.liq ? n1(r.liters, 2) + L(" л", " L") : "") + (r.t.liq && r.t.ev ? " + " : "") + (r.t.ev ? n1(r.kwhGrid, 1) + L(" кВт·год", " kWh") : "");

  // ====================== поїздка ======================
  const trip = {
    key: "trip", type: "custom", req: () => ["tDist"].concat(F.typeOf(S.trip.tType).liq ? ["tCons", "tFp"] : []).concat(F.typeOf(S.trip.tType).ev ? ["tEc", "tEp"] : []), nameUk: "Поїздка", nameEn: "Trip",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("tDist", L("Відстань маршруту", "Route distance"), iu(inp("tDist", L("500", "300"), 16), distSel("tDistU"))) + typeFld("t", false) + "</div>" +
        '<div class="ph__vars ph__mt12">' + carFields("t", true) + "</div>" + curRow("trip", tog("tRt", L("Туди й назад (відстань і платні дороги × 2)", "Round trip (distance and tolls × 2)"), S.trip.tRt)) + curHint() +
        fold("flTrip", L("Пасажири, платні дороги, бак", "Passengers, tolls, tank"), '<div class="ph__vars">' + fld("tPeople", L("Людей в авто", "People in the car"), inp("tPeople", "1", 2, "numeric")) + fld("tToll", L("Платні дороги (в один бік)", "Tolls (one way)"), inp("tToll", "0", 16)) + fld("tPark", L("Паркінг та інше", "Parking and other"), inp("tPark", "0", 16)) + fld("tTank", L("Обʼєм бака, л", "Tank size, L"), inp("tTank", "50", 6)) + fld("tBat", L("Ємність батареї, кВт·год", "Battery capacity, kWh"), inp("tBat", "60", 6)) + "</div>");
      paint("trip", el);
      RELABEL.trip = () => { const s = S.trip, t = F.typeOf(s.tType); carRelabel(el, s, "t", "trip"); show(el, "tTank", t.liq); show(el, "tBat", t.ev); setText(el, "tTollL", L("Платні дороги (в один бік), ", "Tolls (one way), ") + sym()); setText(el, "tParkL", L("Паркінг та інше, ", "Parking and other, ") + sym()); };
      wire("trip", body, h); RELABEL.trip();
    },
    calc(h) {
      const { el, esc } = h; readS("trip", el); const s = S.trip;
      const d = want(s, "tDist", 0.1, 1e6, L("Відстань", "Distance")); if (d.err) return { ok: false, msg: d.err }; if (d.empty) return { ok: false, incomplete: true };
      const cp = carParams(s, "t"); if (cp.err) return { ok: false, msg: cp.err }; if (cp.incomplete) return { ok: false, incomplete: true };
      const ppl = want(s, "tPeople", 1, 99, L("Людей в авто", "People in the car"), true); if (ppl.err || (ppl.v && !Number.isInteger(ppl.v))) return { ok: false, msg: ppl.err || L("Людей в авто: ціле число від 1 до 99.", "People in the car: a whole number from 1 to 99.") };
      const toll = want(s, "tToll", 0, 1e8, L("Платні дороги", "Tolls"), true), park = want(s, "tPark", 0, 1e8, L("Паркінг", "Parking"), true), tank = want(s, "tTank", 0, 1000, L("Обʼєм бака", "Tank size"), true), bat = want(s, "tBat", 0, 1000, L("Ємність батареї", "Battery capacity"), true);
      for (const r of [toll, park, tank, bat]) if (r.err) return { ok: false, msg: r.err };
      const u = s.tDistU, k = dk(u), mult = s.tRt ? 2 : 1, distU = d.v * mult, distKm = distU * k;
      const r = F.trip(distKm, Object.assign(cp.o, { tank: tank.v, battery: bat.v }));
      const tolls = toll.v * mult, extra = tolls + park.v, total = r.cost + extra, people = ppl.v || 1, perU = r.perKm * k;
      const tiles = [{ k: r.t.liq && r.t.ev ? L("Пальне й електрика", "Fuel and electricity") : r.t.ev ? L("Електрика з втратами", "Electricity with losses") : L("Пального", "Fuel"), v: energyTxt(r) }, { k: L("За 1 ", "Per ") + dOne(u), v: m2(perU) }, { k: L("На 100 ", "Per 100 ") + dl(u), v: m2(perU * 100) }];
      if (people > 1) tiles.push({ k: L("На людину (" + people + ")", "Per person (" + people + ")"), v: m2(total / people) });
      if (r.tankRange > 0) tiles.push({ k: L("Повний бак: запас ходу", "Full tank: range"), v: n1(r.tankRange / k, 0) + " " + dl(u) }, { k: L("Повний бак коштує", "A full tank costs"), v: m2(r.tankCost) });
      if (r.batRange > 0) tiles.push({ k: L("Повна батарея: запас ходу", "Full battery: range"), v: n1(r.batRange / k, 0) + " " + dl(u) });
      const parts = [[L("пальне", "fuel"), r.fuelCost], [L("електрика", "electricity"), r.elecCost], [L("платні дороги", "tolls"), tolls], [L("паркінг та інше", "parking and other"), park.v]].filter((p) => p[1] > 0);
      const consTxt = r.t.liq ? n1(r.liters * 100 / Math.max(r.dLiq, 1e-9), 2) + L(" л/100 км", " L/100 km") : "";
      const steps = [
        { t: L("Відстань", "Distance"), l: [F.fmt(d.v, 1) + " " + dl(u) + (s.tRt ? " × 2 = " + F.fmt(distU, 1) + " " + dl(u) : "") + (u !== "km" ? " = " + F.fmt(distKm, 1) + L(" км", " km") : "")] },
        r.t.liq ? { t: L("Пальне", "Fuel"), l: [F.fmt(r.dLiq, 1) + L(" км × ", " km × ") + consTxt + " = " + n1(r.liters, 2) + L(" л", " L"), n1(r.liters, 2) + L(" л × ", " L × ") + m2(r.fuelCost / Math.max(r.liters, 1e-9)) + L(" за л = ", " per L = ") + m2(r.fuelCost)], note: r.t.k === "phev" ? L("На пальному — ", "On fuel — ") + Math.round(100 - r.share * 100) + L(" % відстані.", "% of the distance.") : "" } : null,
        r.t.ev ? { t: L("Електрика", "Electricity"), l: [F.fmt(r.dEv, 1) + L(" км × ", " km × ") + n1(cp.o.econs, 1) + L(" кВт·год/100 км = ", " kWh/100 km = ") + n1(r.kwh, 1) + L(" кВт·год", " kWh"), n1(r.kwh, 1) + " × (1 + " + n1(cp.o.loss, 0) + " %) × " + m2(cp.o.eprice) + " = " + m2(r.elecCost)], note: L("Втрати при зарядці: з розетки береться більше енергії, ніж потрапляє в батарею.", "Charging losses: more energy is drawn from the socket than reaches the battery.") } : null,
        { t: L("Разом", "Total"), l: [parts.map((p) => m2(p[1])).join(" + ") + " = " + m2(total)].concat(people > 1 ? [m2(total) + " / " + people + " = " + m2(total / people) + L(" на людину", " per person")] : []) }
      ].filter(Boolean);
      const copy = L("Вартість поїздки: ", "Trip cost: ") + m2(total) + "\n" + parts.map((p) => p[0] + ": " + m2(p[1])).join("\n") + "\n" + L("За 1 ", "Per ") + dOne(u) + ": " + m2(perU) + (people > 1 ? "\n" + L("На людину: ", "Per person: ") + m2(total / people) : "");
      return { ok: true, expr: F.fmt(distU, 1) + " " + dl(u) + (s.tRt ? L(" туди й назад", " round trip") : "") + " · " + F.lbl(r.t), head: [L("вартість поїздки", "trip cost"), m2(total)], headSub: parts.length > 1 ? parts.map((p) => p[0] + " " + m2(p[1])).join(" + ") : m2(perU) + L(" за ", " per ") + dOne(u), subRaw: true, tiles, extraHtml: "", steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.trip = Object.assign({}, DEF.trip); paint("trip", h.el); },
    fill(h) { S.trip = Object.assign({}, DEF.trip, IS_EN ? { tDist: "300", tCons: "31", tFp: "3.40", tPeople: "2", tToll: "8", tTank: "14" } : { tDist: "511", tRt: true, tCons: "7,5", tFp: "89", tPeople: "3", tToll: "", tPark: "200", tTank: "50" }); if (S.cur !== (IS_EN ? "USD" : "UAH")) { const f = F.factor(IS_EN ? "USD" : "UAH", S.cur); if (f !== null) MONEY.trip.forEach((id) => { const v = F.num(S.trip[id]); if (typeof v === "number") S.trip[id] = F.toField(F.roundMoney(v * f)); }); } paint("trip", h.el); },
    share: shareOf("trip"), apply: applyOf("trip")
  };

  // ====================== порівняння ======================
  const cmp = {
    key: "cmp", type: "custom", req: () => ["cDist"], nameUk: "Порівняння", nameEn: "Comparison",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("cDist", L("Відстань маршруту", "Route distance"), iu(inp("cDist", L("500", "300"), 16), distSel("cDistU"))) + fld("cYear", L("Пробіг на рік", "Distance per year"), inp("cYear", L("15 000", "12,000"), 16)) + "</div>" +
        CAR.map((xx, i) => fold("flCar" + xx, L("Авто ", "Car ") + CAR_N(i) + (i === 2 ? L(" (необов'язково)", " (optional)") : ""), '<div class="ph__vars">' + fld("c" + xx + "Name", L("Назва", "Name"), inp("c" + xx + "Name", L("Авто ", "Car ") + CAR_N(i), 30, "text")) + carFields("c" + xx) + "</div>", i < 2)).join("") +
        curRow("cmp", tog("cRt", L("Туди й назад", "Round trip"), S.cmp.cRt)) + curHint() +
        hint(L("Пробіг на рік потрібен для різниці за місяць і рік; якщо порожньо, береться 15 000 км. Третє авто враховується, щойно ви вкажете його витрату й ціну.", "The yearly distance gives the difference per month and year; if empty, 15,000 km is used. The third car counts as soon as you enter its consumption and price."));
      paint("cmp", el);
      RELABEL.cmp = () => { const s = S.cmp; CAR.forEach((xx) => carRelabel(el, s, "c" + xx, "cmp")); setText(el, "cYearL", L("Пробіг на рік, ", "Distance per year, ") + dl(s.cDistU)); };
      wire("cmp", body, h); RELABEL.cmp();
    },
    calc(h) {
      const { el, esc } = h; readS("cmp", el); const s = S.cmp;
      const d = want(s, "cDist", 0.1, 1e6, L("Відстань", "Distance")); if (d.err) return { ok: false, msg: d.err }; if (d.empty) return { ok: false, incomplete: true };
      const yr = want(s, "cYear", 1, 1e6, L("Пробіг на рік", "Distance per year"), true); if (yr.err) return { ok: false, msg: yr.err };
      const u = s.cDistU, k = dk(u), distU = d.v * (s.cRt ? 2 : 1), distKm = distU * k, yearKm = yr.empty ? 15000 : yr.v * k;
      const cars = [];
      for (let i = 0; i < 3; i++) {
        const xx = CAR[i], p = "c" + xx, nm = String(s[p + "Name"] || "").trim() || L("Авто ", "Car ") + CAR_N(i);
        const cp = carParams(s, p, nm);
        if (cp.err) return { ok: false, msg: cp.err };
        if (cp.incomplete) { if (i < 2) return { ok: false, incomplete: true }; continue; }
        const r = F.trip(distKm, cp.o), ry = F.trip(yearKm, cp.o);
        cars.push({ i, name: nm, col: CAR_COL[i], r, year: ry.cost });
      }
      const best = cars.reduce((a, c) => (c.r.cost < a.r.cost ? c : a), cars[0]), worst = cars.reduce((a, c) => (c.r.cost > a.r.cost ? c : a), cars[0]);
      const tie = Math.abs(worst.r.cost - best.r.cost) < 0.005, perU = (c) => c.r.perKm * k;
      const cards = '<div class="own__cards">' + cars.map((c) => '<div class="own__card' + (c === best && !tie ? " own__card--win" : "") + '" style="--own-c:' + c.col + '"><div class="own__cardName">' + esc(c.name) + (c === best && !tie ? '<em class="own__win">' + L("найдешевше", "cheapest") + "</em>" : "") + '</div><b class="own__cardSum">' + esc(m2(c.r.cost)) + '</b><div class="own__cardSub">' + esc(m2(perU(c) * 100)) + L(" на 100 ", " per 100 ") + dl(u) + "<br>" + esc(m0(c.year)) + L(" на рік", " a year") + "</div>" + (c !== best && !tie ? '<div class="own__cardDiff">+' + esc(m2(c.r.cost - best.r.cost)) + "</div>" : "") + "</div>").join("") + "</div>";
      const maxY = Math.max(...cars.map((c) => c.year)) || 1;
      const bars = '<div class="fl__bars">' + cars.map((c) => '<div class="fl__barRow"><span class="fl__barName">' + esc(c.name) + '</span><b class="fl__barTrack"><i style="width:' + Math.max(2, (c.year / maxY) * 100).toFixed(1) + "%;background:" + c.col + '"></i></b><span class="fl__barVal">' + esc(m0(c.year)) + "</span></div>").join("") + "</div>";
      const rows = [[L("За поїздку", "Per trip"), (c) => m2(c.r.cost)], [L("На 100 ", "Per 100 ") + dl(u), (c) => m2(perU(c) * 100)], [L("За 1 ", "Per ") + dOne(u), (c) => m2(perU(c))], [L("Енергія на поїздку", "Energy per trip"), (c) => energyTxt(c.r)], [L("На місяць", "Per month"), (c) => m0(c.year / 12)], [L("На рік", "Per year"), (c) => m0(c.year)]];
      const lst = UI.list([L("Показник", "Measure")].concat(cars.map((c) => c.name)), rows.map(([t, f]) => ({ cells: [{ t, cls: "is-first" }].concat(cars.map((c) => f(c))) })), { w: "minmax(0, 1.3fr)" + " minmax(0, 1fr)".repeat(cars.length) });
      const yearTxt = F.fmt(yearKm / k, 0) + " " + dl(u);
      const steps = cars.map((c) => ({ t: c.name, l: [F.lbl(c.r.t) + ": " + energyTxt(c.r) + " → " + m2(c.r.cost) + L(" за поїздку", " per trip"), m2(c.r.perKm) + L(" за км × ", " per km × ") + F.fmt(yearKm, 0) + L(" км = ", " km = ") + m0(c.year) + L(" на рік", " a year")] }));
      const copy = cars.map((c) => c.name + ": " + m2(c.r.cost) + " (" + m0(c.year) + L(" на рік)", " a year)")).join("\n") + (tie ? "" : "\n" + L("Найдешевше: ", "Cheapest: ") + best.name);
      return {
        ok: true, expr: F.fmt(distU, 1) + " " + dl(u) + (s.cRt ? L(" туди й назад", " round trip") : "") + " · " + cars.length + L(" авто", " cars"),
        head: [tie ? L("вартість однакова", "the cost is the same") : L("найдешевше: ", "cheapest: ") + best.name, m2(best.r.cost)], headSub: tie ? "" : L("дешевше за «", "cheaper than “") + worst.name + L("» на ", "” by ") + m2(worst.r.cost - best.r.cost) + L(" за поїздку", " per trip"), subRaw: true,
        afterHead: cards,
        tiles: [{ k: L("Різниця за поїздку", "Difference per trip"), v: m2(worst.r.cost - best.r.cost) }, { k: L("Різниця на місяць", "Difference a month"), v: m0((worst.year - best.year) / 12) }, { k: L("Різниця за рік (", "Difference a year (") + yearTxt + ")", v: m0(worst.year - best.year) }],
        extraHtml: '<div class="ph__sub">' + L("Витрати на пальне за рік (", "Fuel cost per year (") + esc(yearTxt) + ")</div>" + bars + '<div class="ph__sub">' + L("Порівняння", "Comparison") + "</div>" + lst,
        steps, note: "", resText: copy, copyText: copy
      };
    },
    reset(h) { S.cmp = Object.assign({}, DEF.cmp); paint("cmp", h.el); },
    fill(h) {
      S.cmp = Object.assign({}, DEF.cmp, IS_EN
        ? { cDist: "300", cYear: "12000", cAName: "Petrol", cACons: "31", cAFp: "3.40", cBName: "Electric", cBEc: "3.6", cBEp: "0.17", cCName: "Plug-in hybrid", cCCons: "45", cCFp: "3.40", cCEc: "3", cCEp: "0.17", cCShare: "50" }
        : { cDist: "511", cYear: "15000", cAName: "Бензин", cACons: "7,5", cAFp: "89", cBName: "Електро", cBEc: "17", cBEp: "4,32", cCName: "Плагін-гібрид", cCCons: "5,5", cCFp: "89", cCEc: "19", cCEp: "4,32", cCShare: "50" });
      if (S.cur !== (IS_EN ? "USD" : "UAH")) { const f = F.factor(IS_EN ? "USD" : "UAH", S.cur); if (f !== null) MONEY.cmp.forEach((id) => { const v = F.num(S.cmp[id]); if (typeof v === "number") S.cmp[id] = F.toField(F.roundMoney(v * f)); }); }
      paint("cmp", h.el);
    },
    share: shareOf("cmp"), apply: applyOf("cmp")
  };

  // ====================== бюджет ======================
  const bud = {
    key: "bud", type: "custom", req: () => ["bSum"].concat(F.typeOf(S.bud.bType).liq ? ["bCons", "bFp"] : []).concat(F.typeOf(S.bud.bType).ev ? ["bEc", "bEp"] : []), nameUk: "Бюджет", nameEn: "Budget",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("bSum", L("Бюджет на пальне", "Fuel budget"), inp("bSum", L("2 000", "100"), 16)) + curFld("bud") + carFields("b") + fld("bTrip", L("Відстань однієї поїздки (необов'язково)", "One trip distance (optional)"), iu(inp("bTrip", L("25", "15"), 16), distSel("bDistU")), true) + "</div>" + curHint() +
        hint(L("Калькулятор покаже, скільки кілометрів ви проїдете за ці гроші з вашою витратою й ціною, а якщо вказати відстань поїздки — скільки таких поїздок вийде.", "The calculator shows how far you can drive for this money at your consumption and price and, if you enter a trip distance, how many such trips it covers."));
      paint("bud", el);
      RELABEL.bud = () => { const s = S.bud; carRelabel(el, s, "b", "bud"); setText(el, "bSumL", L("Бюджет на пальне, ", "Fuel budget, ") + sym()); };
      wire("bud", body, h); RELABEL.bud();
    },
    calc(h) {
      const { el } = h; readS("bud", el); const s = S.bud;
      const b = want(s, "bSum", 0.01, 1e9, L("Бюджет", "Budget")); if (b.err) return { ok: false, msg: b.err }; if (b.empty) return { ok: false, incomplete: true };
      const cp = carParams(s, "b"); if (cp.err) return { ok: false, msg: cp.err }; if (cp.incomplete) return { ok: false, incomplete: true };
      const tr = want(s, "bTrip", 0.1, 1e6, L("Відстань поїздки", "Trip distance"), true); if (tr.err) return { ok: false, msg: tr.err };
      const u = s.bDistU, k = dk(u), r100 = F.trip(100, cp.o);
      if (!(r100.cost > 0)) return { ok: false, msg: L("Ціна пального чи електрики дорівнює нулю: бюджет не обмежує відстань.", "The fuel or electricity price is zero: the budget does not limit the distance.") };
      const km = (b.v / r100.cost) * 100, r = F.trip(km, cp.o), trips = tr.v > 0 ? km / (tr.v * k) : 0;
      const tiles = [{ k: r.t.liq && r.t.ev ? L("Пальне й електрика", "Fuel and electricity") : r.t.ev ? L("Електрики з втратами", "Electricity with losses") : L("Пального", "Fuel"), v: energyTxt(r) }, { k: L("Вартість 1 ", "Cost per ") + dOne(u), v: m2(r.perKm * k) }];
      if (trips > 0) tiles.push({ k: L("Поїздок по ", "Trips of ") + F.fmt(tr.v, 1) + " " + dl(u), v: F.fmt(Math.floor(trips + 1e-9), 0) });
      const steps = [{ t: L("Вартість 100 км", "Cost of 100 km"), l: [m2(r100.cost)] }, { t: L("Відстань", "Distance"), l: [m2(b.v) + " / " + m2(r100.cost) + " × 100 = " + F.fmt(km, 0) + L(" км", " km") + (u !== "km" ? " = " + F.fmt(km / k, 0) + " " + dl(u) : "")] }].concat(trips > 0 ? [{ t: L("Поїздок", "Trips"), l: [F.fmt(km / k, 1) + " / " + F.fmt(tr.v, 1) + " = " + F.fmt(trips, 1)] }] : []);
      const copy = L("За ", "For ") + m2(b.v) + ": ≈ " + F.fmt(km / k, 0) + " " + dl(u) + ", " + energyTxt(r);
      return { ok: true, expr: m2(b.v) + " · " + F.lbl(r.t), head: [L("вистачить приблизно на", "covers about"), F.fmt(km / k, 0) + " " + dl(u)], headSub: energyTxt(r) + L(" за ", " for ") + m2(b.v), subRaw: true, tiles, extraHtml: "", steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.bud = Object.assign({}, DEF.bud); paint("bud", h.el); },
    fill(h) { S.bud = Object.assign({}, DEF.bud, IS_EN ? { bSum: "100", bCons: "31", bFp: "3.40", bTrip: "15" } : { bSum: "2000", bCons: "7,5", bFp: "89", bTrip: "25" }); paint("bud", h.el); },
    share: shareOf("bud"), apply: applyOf("bud")
  };

  // ====================== фактична витрата ======================
  const act = {
    key: "act", type: "custom", req: () => ["aAmt", "aDist"], nameUk: "Фактична витрата", nameEn: "Actual consumption",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("aKind", L("Що заправляли", "What you filled"), selO("aKind", [["liq", L("Пальне, літри", "Fuel, litres")], ["galus", L("Пальне, галони (США)", "Fuel, US gallons")], ["ev", L("Електрика, кВт·год", "Electricity, kWh")]], true, L("Що заправляли", "What you filled")), true) +
        fld("aAmt", L("Скільки заправили до повного", "How much you filled to full"), inp("aAmt", L("42,5", "11.2"), 8)) + fld("aDist", L("Проїхали від минулої повної заправки", "Driven since the last full fill"), iu(inp("aDist", L("580", "360"), 16), distSel("aDistU"))) +
        fld("aPaid", L("Сплачено (необов'язково)", "Paid (optional)"), inp("aPaid", "0", 16)) + curFld("act") + "</div>" + curHint() +
        hint(L("Найточніший спосіб: заправте повний бак, обнуліть лічильник пробігу, а на наступній заправці знову залийте до повного. Скільки залили — стільки й витратили на пройдені кілометри.", "The most accurate way: fill the tank to full, reset the trip meter, and at the next stop fill to full again. What you put in is what you used for the distance driven."));
      paint("act", el);
      RELABEL.act = () => { const s = S.act; setText(el, "aPaidL", L("Сплачено (необов'язково), ", "Paid (optional), ") + sym()); setText(el, "aAmtL", s.aKind === "ev" ? L("Скільки зарядили, кВт·год", "How much you charged, kWh") : s.aKind === "galus" ? L("Скільки заправили до повного, галонів", "How much you filled to full, gallons") : L("Скільки заправили до повного, л", "How much you filled to full, L")); };
      wire("act", body, h); RELABEL.act();
    },
    calc(h) {
      const { el } = h; readS("act", el); const s = S.act;
      const a = want(s, "aAmt", 0.01, 1e5, L("Скільки заправили", "Amount filled")); if (a.err) return { ok: false, msg: a.err };
      const d = want(s, "aDist", 0.1, 1e6, L("Пройдена відстань", "Distance driven")); if (d.err) return { ok: false, msg: d.err };
      if (a.empty || d.empty) return { ok: false, incomplete: true };
      const pd = want(s, "aPaid", 0, 1e9, L("Сплачено", "Paid"), true); if (pd.err) return { ok: false, msg: pd.err };
      const u = s.aDistU, k = dk(u), km = d.v * k, ev = s.aKind === "ev", litres = s.aKind === "galus" ? a.v * F.L_PER_GAL_US : a.v;
      const per100 = F.actual(ev ? a.v : litres, km);
      const tiles = ev ? [{ k: L("милі на кВт·год", "mi per kWh"), v: F.fmt(100 / (per100 * F.KM_PER_MI), 2) }, { k: L("кВт·год на 100 миль", "kWh per 100 mi"), v: F.fmt(per100 * F.KM_PER_MI, 1) }]
        : [{ k: L("км на літр", "km per litre"), v: F.fmt(F.fromL100.kml(per100), 2) }, { k: "mpg (US)", v: F.fmt(F.fromL100.mpgus(per100), 1) }, { k: "mpg (UK)", v: F.fmt(F.fromL100.mpguk(per100), 1) }];
      if (pd.v > 0) tiles.push({ k: L("Вартість 1 ", "Cost per ") + dOne(u), v: m2(pd.v / d.v) }, { k: ev ? L("Ціна кВт·год", "Price per kWh") : L("Ціна літра", "Price per litre"), v: m2(pd.v / (ev ? a.v : litres)) });
      const unitTxt = ev ? L(" кВт·год/100 км", " kWh/100 km") : L(" л/100 км", " L/100 km");
      const steps = [{ t: L("Витрата", "Consumption"), l: [F.fmt(ev ? a.v : litres, 2) + (ev ? L(" кВт·год", " kWh") : L(" л", " L")) + " / " + F.fmt(km, 1) + L(" км × 100 = ", " km × 100 = ") + F.fmt(per100, 2) + unitTxt], note: s.aKind === "galus" ? F.fmt(a.v, 2) + L(" галона × 3,785 = ", " gal × 3.785 = ") + F.fmt(litres, 2) + L(" л.", " L.") : "" }].concat(pd.v > 0 ? [{ t: L("Вартість", "Cost"), l: [m2(pd.v) + " / " + F.fmt(d.v, 1) + " " + dl(u) + " = " + m2(pd.v / d.v) + L(" за ", " per ") + dOne(u)] }] : []);
      // у милях чи галонах головне число — mpg (чи mi/kWh), а л/100 км — у плитках
      const us = s.aKind === "galus" || u === "mi";
      if (us) tiles.unshift(ev ? { k: L("кВт·год на 100 км", "kWh per 100 km"), v: F.fmt(per100, 2) } : { k: L("л на 100 км", "L per 100 km"), v: F.fmt(per100, 2) });
      const headVal = us ? (ev ? F.fmt(100 / (per100 * F.KM_PER_MI), 2) + " mi/kWh" : F.fmt(F.fromL100.mpgus(per100), 1) + " mpg (US)") : F.fmt(per100, 2) + unitTxt;
      if (us) tiles.splice(tiles.findIndex((t) => t.k === "mpg (US)" || t.k === L("милі на кВт·год", "mi per kWh")), 1);
      const copy = L("Фактична витрата: ", "Actual consumption: ") + headVal + (us ? " (" + F.fmt(per100, 2) + unitTxt + ")" : "");
      return { ok: true, expr: F.fmt(ev ? a.v : litres, 2) + (ev ? L(" кВт·год", " kWh") : L(" л", " L")) + " · " + F.fmt(d.v, 1) + " " + dl(u), head: [L("фактична витрата", "actual consumption"), headVal], headSub: pd.v > 0 ? m2(pd.v / d.v) + L(" за ", " per ") + dOne(u) : "", subRaw: true, tiles, extraHtml: "", steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.act = Object.assign({}, DEF.act); paint("act", h.el); },
    fill(h) { S.act = Object.assign({}, DEF.act, IS_EN ? { aKind: "galus", aAmt: "11.2", aDist: "360", aPaid: "38" } : { aAmt: "42,5", aDist: "580", aPaid: "3783" }); paint("act", h.el); },
    share: shareOf("act"), apply: applyOf("act")
  };

  return { modes: [trip, cmp, bud, act], exactNote: false, reqNoteEnd: true, onReset() { Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); }); } };
});
