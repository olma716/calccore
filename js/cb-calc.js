/* cb-calc.js — калькулятор кешбеку: «Мій кешбек» (категорії з відсотками й лімітами, загальний ліміт, обслуговування), «Порівняння карток» (2–3 картки на тих самих витратах), «Кешбек чи знижка» (одна покупка, ліміт, бали); спільна валюта з перерахунком за курсом НБУ; залежить від km-data.js і fl-data.js (валюти) */
PhysCalc.start(({ L }) => {
  const W = window.Fl, UI = window.PhysUI, IS_EN = L(false, true), DEF_CUR = IS_EN ? "USD" : "UAH";
  const COLS = ["#d85a30", "#534ab7", "#1d9e75", "#378add", "#ba7517", "#d4537e", "#5f5e5a", "#993c1d", "#888780", "#0f6e56"];
  const CARD_COL = ["#d85a30", "#534ab7", "#1d9e75"], CARDS = ["A", "B", "C"], CARD_N = (i) => L(["А", "Б", "В"][i], ["A", "B", "C"][i]);
  const NAMES = [L("Супермаркети", "Groceries"), L("Пальне", "Gas and fuel"), L("Кафе й ресторани", "Dining"), L("Усе інше", "Everything else")];
  const MAX_ROWS = 10;
  const newRows = (extra) => NAMES.map((n) => Object.assign({ n, s: "" }, extra));
  const DEF = {
    my: { myCap: "", myFee: "" },
    cmp: { cmpNA: "", cmpNB: "", cmpNC: "", cmpCapA: "", cmpCapB: "", cmpCapC: "", cmpFeeA: "", cmpFeeB: "", cmpFeeC: "" },
    deal: { dPrice: "", dDisc: "", dCb: "", dCap: "", dPt: "" }
  };
  const IDS = {}; Object.keys(DEF).forEach((k) => { IDS[k] = Object.keys(DEF[k]); });
  const S = {}; Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); });
  S.my.rows = newRows({ p: "", c: "" }); S.cmp.rows = newRows({ a: "", b: "", c: "" });
  let CUR = DEF_CUR;
  const CUR_ID = { my: "myCur", cmp: "cmpCur", deal: "dCur" };
  // податок на кешбек, спільний для всіх вкладок: за позицією ДПС кешбек від банку — дохід фізособи, банк утримує ПДФО 18 % і військовий збір 5 % (з 01.12.2024)
  const TAX_UA = 23, TAX = { mode: "none", rate: "" }, TAX_ID = { my: "myTax", cmp: "cmpTax", deal: "dTax" };
  const taxRate = () => { if (TAX.mode === "ua") return TAX_UA; if (TAX.mode !== "custom") return 0; const v = W.num(TAX.rate); return typeof v === "number" ? Math.min(100, v) : 0; };
  const shareTax = (p) => { if (TAX.mode === "ua") p.set("tax", "ua"); else if (TAX.mode === "custom") { const v = String(TAX.rate || "").replace(/[\s\u00a0]/g, ""); if (v) p.set("tax", v.slice(0, 8)); } };
  const applyTax = (qs) => { const v = qs.get("tax"); if (!v) return; if (v === "ua") { TAX.mode = "ua"; TAX.rate = ""; } else { TAX.mode = "custom"; TAX.rate = v.slice(0, 8); } };
  const taxErr = () => { if (TAX.mode !== "custom") return null; const v = W.num(TAX.rate); return v === null || (typeof v === "number" && v > 100) ? L("Ставка податку: число від 0 до 100.", "Tax rate: a number from 0 to 100.") : null; };

  // ----- поля -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '" id="' + id + 'L">' + label + "</label>" + inner + "</div>";
  const inp = (id, ph, max, mode) => '<input class="ph__input" id="' + id + '" type="text" inputmode="' + (mode || "decimal") + '" autocomplete="off" maxlength="' + (max || 16) + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong) => '<div class="ph__hintbox ph__mt12">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const fold = (key, title, inner, open) => '<details class="ph__details ph__fold" data-keep="' + key + '"' + (open ? " open" : "") + "><summary>" + title + '</summary><div class="ph__foldBody">' + inner + "</div></details>";
  // компактний вибір валюти: на кнопці прапорець + код, у списку повна назва
  const curSel = (id) => '<select class="ph__unit ph__unit--cur" id="' + id + '" aria-label="' + L("Валюта", "Currency") + '">' + W.CUR.map((c) => '<option value="' + c.code + '" data-flag="' + c.flag + '" data-short="' + c.code + '">' + c.sym + " " + c.name + " (" + c.code + ")</option>").join("") + "</select>";
  const curNote = '<div class="ph__hint own__curNote" id="curNote" aria-live="polite"></div>';
  const taxFields = (mk) => fld(TAX_ID[mk], L("Податок на кешбек", "Tax on cashback"), '<select class="ph__unit ph__unit--wide" id="' + TAX_ID[mk] + '" aria-label="' + L("Податок на кешбек", "Tax on cashback") + '">' + [["none", L("Без податку", "No tax")], ["ua", L("23 % — ПДФО 18 % і військовий збір 5 %", "23% — Ukrainian income tax 18% and military levy 5%")], ["custom", L("Своя ставка", "Custom rate")]].map(([v, t]) => '<option value="' + v + '">' + t + "</option>").join("") + "</select>") + fld(TAX_ID[mk] + "R", L("Ставка податку, %", "Tax rate, %"), inp(TAX_ID[mk] + "R", "0", 6));
  const escA = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const sym = () => W.curOf(CUR).sym, m0 = (v) => W.money(v, CUR, 0), m2 = (v) => W.money(v, CUR, Math.abs(v - Math.round(v)) < 0.005 ? 0 : 2);
  // рядки категорій у посиланні: поля через «~», рядки через «|» (з назви ці знаки прибираються), у числах прибираємо пробіли; кодує сам URLSearchParams
  const encRow = (vals) => vals.map((x, j) => (j === 0 ? String(x || "").replace(/[~|]/g, " ") : String(x || "").replace(/[\s ]/g, ""))).join("~");
  const decRow = (r) => r.split("~").map((x) => String(x || "").slice(0, 40));
  const pct = (v) => { const x = Math.round(v * 100) / 100, d = x % 1 === 0 ? 0 : Math.round(x * 10) / 10 === x ? 1 : 2; return W.fmt(x, d) + " %"; };

  // ----- пробіли між тисячами -----
  const NUMF = new Set(["myCap", "myFee", "cmpCapA", "cmpCapB", "cmpCapC", "cmpFeeA", "cmpFeeB", "cmpFeeC", "dPrice", "dCap"]);
  const GRP = IS_EN ? "," : " ";
  const sigCount = (str, upto) => { let n = 0; for (let i = 0; i < Math.min(upto, str.length); i++) if (/[0-9.,]/.test(str[i]) && !(IS_EN && str[i] === ",")) n++; return n; };
  function groupNum(raw) { const cleaned = String(raw).replace(IS_EN ? /[^\d.]/g : /[^\d.,]/g, ""), m = /[.,]/.exec(cleaned); let ip = m ? cleaned.slice(0, m.index) : cleaned; const fp = m ? cleaned.slice(m.index + 1).replace(/[^\d]/g, "") : ""; ip = ip.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, GRP); return ip + (m ? m[0] + fp : ""); }
  function fmtField(e, ev) {
    let v = e.value, pos = e.selectionStart == null ? v.length : e.selectionStart; const prev = e._cbPrev;
    if (ev && prev !== undefined && /^delete(Content)?(Backward|Forward)/.test(ev.inputType || "") && sigCount(v, v.length) === sigCount(prev, prev.length) && v.length < prev.length) { const back = /Backward/.test(ev.inputType); if (back && pos > 0) { v = v.slice(0, pos - 1) + v.slice(pos); pos -= 1; } else if (!back) { v = v.slice(0, pos) + v.slice(pos + 1); } }
    const want = sigCount(v, pos), out = groupNum(v);
    if (out !== e.value) { e.value = out; let n = 0, np = out.length; if (want === 0) np = 0; else for (let i = 0; i < out.length; i++) { if (/[0-9.,]/.test(out[i]) && !(IS_EN && out[i] === ",")) n++; if (n === want) { np = i + 1; break; } } try { e.setSelectionRange(np, np); } catch (x) { /* без виділення */ } }
    e._cbPrev = e.value;
  }
  const readS = (mk, el) => { IDS[mk].forEach((id) => { if (el(id)) S[mk][id] = el(id).value; }); };
  const RELABEL = {};
  const paint = (mk, el) => { IDS[mk].forEach((id) => { const e = el(id); if (!e) return; e.value = NUMF.has(id) ? groupNum(S[mk][id]) : S[mk][id]; if (NUMF.has(id)) e._cbPrev = e.value; }); const c = el(CUR_ID[mk]); if (c) c.value = CUR; const tx = el(TAX_ID[mk]); if (tx) { tx.value = TAX.mode; const rr = el(TAX_ID[mk] + "R"); if (rr) rr.value = TAX.rate; const w = el(TAX_ID[mk] + "RW"); if (w) w.style.display = TAX.mode === "custom" ? "" : "none"; } if (RELABEL[mk]) RELABEL[mk](); };
  function wire(mk, h) {
    IDS[mk].forEach((id) => { const e = h.el(id); if (!e) return; if (NUMF.has(id)) { e.maxLength = 18; e.addEventListener("input", (ev) => fmtField(e, ev)); } const f = () => { readS(mk, h.el); if (RELABEL[mk]) RELABEL[mk](); h.maybeCalc(); }; e.addEventListener("input", f); e.addEventListener("change", f); });
    const c = h.el(CUR_ID[mk]); if (c) c.addEventListener("change", () => setCurrency(c.value, mk, h));
    const tx = h.el(TAX_ID[mk]), tr = h.el(TAX_ID[mk] + "R");
    if (tx) tx.addEventListener("change", () => { TAX.mode = tx.value; const w = h.el(TAX_ID[mk] + "RW"); if (w) w.style.display = TAX.mode === "custom" ? "" : "none"; h.maybeCalc(); });
    if (tr) { tr.addEventListener("input", () => { TAX.rate = tr.value; h.maybeCalc(); }); tr.addEventListener("change", () => { TAX.rate = tr.value; h.maybeCalc(); }); }
  }
  // примітка про податок під результатом
  const taxNote = (esc, t) => (t > 0 ? box(esc, TAX.mode === "ua" ? L("За позицією ДПС кешбек від банку — це дохід: банк як податковий агент утримує з нього ПДФО 18 % і військовий збір 5 %. Якщо ваш банк податок не утримує або це «Національний кешбек» від держави, оберіть «Без податку».", "In Ukraine the tax service treats bank cashback as income: the bank withholds 18% income tax and a 5% military levy. If your cashback is not taxed, choose “No tax”.") : L("Кешбек зменшено на податок ", "The cashback is reduced by a tax of ") + pct(t) + ".", L("Податок.", "Tax.")) : "");

  // ----- валюта: одна на всі вкладки, суми перераховуються за курсом НБУ -----
  const conv = (v, f) => { const x = W.num(v); return typeof x === "number" ? W.toField(W.roundMoney(x * f)) : v; };
  function convertAll(f) {
    ["myCap", "myFee"].forEach((id) => { S.my[id] = conv(S.my[id], f); });
    S.my.rows.forEach((r) => { r.s = conv(r.s, f); r.c = conv(r.c, f); });
    ["cmpCapA", "cmpCapB", "cmpCapC", "cmpFeeA", "cmpFeeB", "cmpFeeC"].forEach((id) => { S.cmp[id] = conv(S.cmp[id], f); });
    S.cmp.rows.forEach((r) => { r.s = conv(r.s, f); });
    ["dPrice", "dCap", "dPt"].forEach((id) => { S.deal[id] = conv(S.deal[id], f); });
  }
  async function setCurrency(code, mk, h) {
    if (code === CUR) return;
    readS(mk, h.el);
    let f = W.factor(CUR, code);
    if (f === null) { await W.loadRates(); f = W.factor(CUR, code); }
    if (f !== null) convertAll(f);
    CUR = code; paint(mk, h.el); if (mk !== "deal") renderRows(mk, h);
    const n = h.el("curNote"); if (n) n.textContent = f === null ? L("Курс НБУ зараз недоступний: суми не перераховано, змінився лише підпис валюти.", "The NBU rate is unavailable right now: amounts were not converted, only the currency label changed.") : L("Суми перераховано за курсом НБУ.", "Amounts converted at the NBU rate.");
    h.maybeCalc();
  }
  W.loadRates();
  // приклад заповнюється в гривнях (у доларах в англійській версії) і перераховується у вибрану валюту
  const exampleIn = () => { const f = W.factor(DEF_CUR, CUR); if (CUR !== DEF_CUR && f !== null) convertAll(f); };

  // ----- рядки категорій (вкладки «Мій кешбек» і «Порівняння») -----
  const ROWF = { my: [["n", "text", 40], ["s", "money", 18], ["p", "pct", 6], ["c", "money", 18]], cmp: [["n", "text", 40], ["s", "money", 18], ["a", "pct", 6], ["b", "pct", 6], ["c", "pct", 6]] };
  function rowsHead(mk) {
    const cols = mk === "my" ? [L("Категорія", "Category"), L("Витрати на місяць", "Spend a month"), L("Кешбек, %", "Cashback, %"), L("Ліміт на місяць", "Cap a month")] : [L("Категорія", "Category"), L("Витрати на місяць", "Spend a month")].concat(CARDS.map((x, i) => L("Картка ", "Card ") + CARD_N(i) + ", %"));
    return '<div class="cb__row cb__row--' + mk + ' cb__head" aria-hidden="true">' + cols.map((t) => "<span>" + t + "</span>").join("") + "<span></span></div>";
  }
  function rowsHtml(mk) {
    const ph = (f) => ({ n: L("Назва", "Name"), s: L("Витрати", "Spend"), p: "%", c: mk === "my" ? L("Ліміт", "Cap") : L("% В", "% C"), a: L("% А", "% A"), b: L("% Б", "% B") }[f]);
    return S[mk].rows.map((r, i) => '<div class="cb__row cb__row--' + mk + '" data-i="' + i + '">' + ROWF[mk].map(([f, kind, max]) => '<input class="ph__input cb__in cb__in--' + f + '" data-f="' + f + '" type="text" inputmode="' + (kind === "text" ? "text" : "decimal") + '" autocomplete="off" maxlength="' + max + '" placeholder="' + escA(ph(f)) + '" aria-label="' + escA((r.n || ph("n")) + " — " + ph(f)) + '" value="' + escA(kind === "money" ? groupNum(r[f]) : r[f]) + '">').join("") + '<button type="button" class="cb__del" data-del="' + i + '" aria-label="' + L("Прибрати категорію", "Remove category") + '"' + (S[mk].rows.length <= 1 ? " disabled" : "") + ">×</button></div>").join("");
  }
  function renderRows(mk, h) {
    const box = h.el(mk + "Rows"); if (!box) return;
    box.innerHTML = rowsHead(mk) + rowsHtml(mk);
    const add = h.el(mk + "Add"); if (add) add.disabled = S[mk].rows.length >= MAX_ROWS;
  }
  function bindRows(mk, h) {
    const box = h.el(mk + "Rows"); if (!box || box._cbBound) return; box._cbBound = true;
    box.addEventListener("input", (e) => { const inp = e.target.closest("input[data-f]"); if (!inp) return; const row = inp.closest("[data-i]"), i = Number(row.dataset.i), f = inp.dataset.f, kind = ROWF[mk].find((x) => x[0] === f)[1]; if (kind === "money") fmtField(inp, e); S[mk].rows[i][f] = inp.value; h.maybeCalc(); });
    box.addEventListener("click", (e) => { const b = e.target.closest("button[data-del]"); if (!b || S[mk].rows.length <= 1) return; S[mk].rows.splice(Number(b.dataset.del), 1); renderRows(mk, h); h.maybeCalc(); });
    const add = h.el(mk + "Add"); if (add) add.addEventListener("click", () => { if (S[mk].rows.length >= MAX_ROWS) return; S[mk].rows.push(mk === "my" ? { n: "", s: "", p: "", c: "" } : { n: "", s: "", a: "", b: "", c: "" }); renderRows(mk, h); const last = h.el(mk + "Rows").querySelector(".cb__row[data-i]:last-child input"); if (last) last.focus(); });
  }
  const addBtn = (mk) => '<button type="button" class="ph__btn ph__btn--primary cb__add" id="' + mk + 'Add">+ ' + L("Додати категорію", "Add a category") + "</button>";

  // ----- перевірка чисел -----
  const val = (v, min, max, label, opt) => { const x = W.num(v); if (x === "") return opt ? { v: 0, empty: true } : { empty: true }; if (x === null || x < min || x > max) return { err: label + L(": число від ", ": a number from ") + W.fmt(min, 0) + L(" до ", " to ") + W.fmt(max, 0) + "." }; return { v: x }; };
  const rowName = (r, i) => String(r.n || "").trim() || L("Категорія ", "Category ") + (i + 1);
  // кешбек однієї картки на витратах: rows [{name, s, p, cap}], загальний ліміт → по категоріях і разом
  function cardMonth(rows, cap) {
    const items = rows.map((r) => { const raw = (r.s * r.p) / 100, got = r.cap > 0 ? Math.min(raw, r.cap) : raw; return Object.assign({}, r, { raw, got }); });
    let total = items.reduce((a, r) => a + r.got, 0); const rawTotal = items.reduce((a, r) => a + r.raw, 0), sum = total;
    if (cap > 0 && total > cap) { items.forEach((r) => { r.got = (r.got * cap) / sum; }); total = cap; }
    return { items, total, rawTotal, spend: items.reduce((a, r) => a + r.s, 0), cut: rawTotal - total };
  }

  // ====================== мій кешбек ======================
  const my = {
    key: "my", type: "custom", req: () => [], nameUk: "Мій кешбек", nameEn: "My cashback",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="cb__rows" id="myRows"></div>' + addBtn("my") +
        '<div class="ph__vars ph__mt12 cb__curRow">' + fld("myCur", L("Валюта", "Currency"), curSel("myCur")) + taxFields("my") + "</div>" + curNote +
        fold("cbMy", L("Загальний ліміт і обслуговування", "Overall cap and card fee"), '<div class="ph__vars">' + fld("myCap", L("Загальний ліміт кешбеку на місяць", "Overall cashback cap a month"), inp("myCap", L("немає", "none"))) + fld("myFee", L("Обслуговування картки на рік", "Card fee a year"), inp("myFee", "0")) + "</div>") +
        hint(L("Впишіть, скільки витрачаєте за місяць у кожній категорії і який кешбек дає ваша картка. Ліміт — найбільша сума кешбеку, яку банк нарахує за місяць у категорії; порожнє поле — без ліміту.", "Enter how much you spend a month in each category and the cashback your card gives. The cap is the most cashback the bank pays in a category a month; empty means no cap."));
      paint("my", el); renderRows("my", h); bindRows("my", h);
      RELABEL.my = () => { const s = sym(); const t = (id, a, b) => { const e = el(id + "L"); if (e) e.textContent = L(a, b) + ", " + s; }; t("myCap", "Загальний ліміт кешбеку на місяць", "Overall cashback cap a month"); t("myFee", "Обслуговування картки на рік", "Card fee a year"); };
      wire("my", h); RELABEL.my();
    },
    calc(h) {
      const { el, esc } = h; readS("my", el); const s = S.my, rows = [];
      for (let i = 0; i < s.rows.length; i++) {
        const r = s.rows[i], nm = rowName(r, i);
        const sp = val(r.s, 0, 1e9, nm + L(", витрати", ", spend"), true), p = val(r.p, 0, 100, nm + L(", кешбек %", ", cashback %"), true), c = val(r.c, 0, 1e9, nm + L(", ліміт", ", cap"), true);
        for (const x of [sp, p, c]) if (x.err) return { ok: false, msg: x.err };
        if (sp.v > 0 || p.v > 0) rows.push({ name: nm, s: sp.v, p: p.v, cap: c.v, i });
      }
      if (!rows.some((r) => r.s > 0 && r.p > 0)) return { ok: false, incomplete: true };
      const cap = val(s.myCap, 0, 1e9, L("Загальний ліміт", "Overall cap"), true), fee = val(s.myFee, 0, 1e9, L("Обслуговування", "Card fee"), true);
      for (const x of [cap, fee]) if (x.err) return { ok: false, msg: x.err };
      const te = taxErr(); if (te) return { ok: false, msg: te };
      const t = taxRate(), r = cardMonth(rows, cap.v), taxM = (r.total * t) / 100, netM = r.total - taxM, year = netM * 12, net = year - fee.v, eff = r.spend > 0 ? (netM / r.spend) * 100 : 0;
      const parts = r.items.filter((it) => it.got > 0.005).map((it) => ({ name: it.name, v: it.got, c: COLS[it.i % COLS.length] }));
      const sh = (() => { const t = parts.reduce((a, p) => a + p.v, 0); return parts.map((p) => (t > 0 ? (p.v / t) * 100 : 0)); })();
      const stack = '<div class="own__stack" role="img" aria-label="' + L("З яких категорій складається кешбек", "Where the cashback comes from") + '">' + parts.map((p, i) => '<span style="width:' + sh[i].toFixed(2) + "%;background:" + p.c + '" title="' + escA(p.name + " — " + m2(p.v)) + '"></span>').join("") + '</div><div class="own__lg">' + parts.map((p) => '<span><i style="background:' + p.c + '"></i>' + esc(p.name) + " " + esc(m2(p.v)) + "</span>").join("") + "</div>";
      const lst = UI.list([L("Категорія", "Category"), L("Витрати", "Spend"), L("Кешбек", "Cashback"), L("Реально", "Effective")], r.items.map((it) => ({ cells: [{ t: it.name, cls: "is-first" }, m0(it.s), m2(it.got) + (it.got + 0.005 < it.raw ? " " + L("(ліміт)", "(cap)") : ""), it.s > 0 ? pct((it.got / it.s) * 100) : "—"] })), { w: "minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1.1fr) minmax(0, .8fr)" });
      const tiles = [{ k: L("На рік", "A year") + (t > 0 ? L(" після податку", " after tax") : ""), v: m0(year) }, { k: L("У середньому від витрат", "Average of spending"), v: pct(eff) }];
      if (t > 0) tiles.push({ k: L("Податок на рік", "Tax a year"), v: m0(taxM * 12) });
      if (fee.v > 0) tiles.push({ k: L("За рік мінус обслуговування", "A year minus the fee"), v: m0(net) });
      if (r.cut > 0.005) tiles.push({ k: L("Втрачено через ліміти, на міс.", "Lost to caps, a month"), v: m2(r.cut) });
      const notes = [];
      if (r.cut > 0.005) notes.push(box(esc, L("Частину кешбеку «з'їдають» ліміти: без них за місяць було б ", "Caps eat part of the cashback: without them you would get ") + m2(r.rawTotal) + L(", а нараховано ", " a month, but you get ") + m2(r.total) + L(". Витрати понад ліміт вигідніше платити іншою карткою.", ". Spending above a cap is better put on another card."), L("Ліміт.", "Cap.")));
      if (fee.v > 0 && net < 0) notes.push(box(esc, L("Обслуговування картки дорожче за кешбек: за рік ви втрачаєте ", "The card fee costs more than the cashback: you lose ") + m0(-net) + L(".", " a year."), L("Увага.", "Note.")));
      if (t > 0) notes.push(taxNote(esc, t));
      notes.push(box(esc, L("Умови кешбеку в банках часто змінюються: перевірте відсотки, ліміти й категорії у своєму банку. Калькулятор рахує лише за тими цифрами, які ви ввели.", "Bank cashback terms change often: check the rates, caps and categories with your bank. The calculator works only with the figures you enter.")));
      const steps = [
        { t: L("По категоріях", "By category"), l: r.items.map((it) => it.name + ": " + m0(it.s) + " × " + pct(it.p) + " = " + m2(it.raw) + (it.got + 0.005 < it.raw ? L(" → ліміт ", " → cap ") + m2(it.got) : "")) },
        cap.v > 0 && r.rawTotal > cap.v ? { t: L("Загальний ліміт", "Overall cap"), l: [m2(r.items.reduce((a, it) => a + Math.min(it.raw, it.cap > 0 ? it.cap : it.raw), 0)) + " → " + m2(cap.v)] } : null,
        t > 0 ? { t: L("Податок", "Tax"), l: [m2(r.total) + " × " + pct(t) + " = " + m2(taxM), m2(r.total) + " − " + m2(taxM) + " = " + m2(netM)] } : null,
        { t: L("Разом", "Total"), l: [m2(netM) + L(" на місяць × 12 = ", " a month × 12 = ") + m0(year)].concat(fee.v > 0 ? [m0(year) + " − " + m0(fee.v) + " = " + m0(net)] : []).concat([m2(netM) + " / " + m0(r.spend) + " = " + pct(eff)]) }
      ].filter(Boolean);
      const copy = L("Кешбек на місяць: ", "Cashback a month: ") + m2(netM) + (t > 0 ? L(" (після податку ", " (after tax ") + pct(t) + ")" : "") + "\n" + L("На рік: ", "A year: ") + m0(year) + "\n" + r.items.map((it) => it.name + ": " + m2(it.got)).join("\n");
      return { ok: true, expr: L("витрати ", "spend ") + m0(r.spend) + L(" на місяць", " a month"), head: [L("кешбек на місяць", "cashback a month") + (t > 0 ? L(" після податку", " after tax") : ""), m2(netM)], headSub: (t > 0 ? L("до податку ", "before tax ") + m2(r.total) + " · " : "") + m0(year) + L(" на рік · у середньому ", " a year · average ") + pct(eff) + L(" від витрат", " of spending"), subRaw: true, afterHead: stack, tiles, extraHtml: '<div class="ph__sub">' + L("По категоріях", "By category") + (t > 0 ? L(" (до податку)", " (before tax)") : "") + "</div>" + lst + notes.join(""), steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.my = Object.assign({}, DEF.my, { rows: newRows({ p: "", c: "" }) }); paint("my", h.el); renderRows("my", h); },
    fill(h) {
      const v = IS_EN ? [["600", "3", ""], ["200", "3", ""], ["150", "4", "5"], ["500", "1.5", ""]] : [["8000", "2", ""], ["3000", "5", ""], ["2000", "10", "150"], ["7000", "1", ""]];
      S.my = Object.assign({}, DEF.my, { rows: NAMES.map((n, i) => ({ n, s: v[i][0], p: IS_EN ? v[i][1] : v[i][1].replace(".", ","), c: v[i][2] })) });
      exampleIn(); paint("my", h.el); renderRows("my", h);
    },
    share(p, h) { shareTax(p); readS("my", h.el); IDS.my.forEach((id) => { const v = String(S.my[id] || "").trim(); if (v) p.set(id, v.replace(/[\s ]/g, "")); }); p.set("rows", S.my.rows.map((r) => encRow([r.n, r.s, r.p, r.c])).join("|")); if (CUR !== DEF_CUR) p.set("cur", CUR); },
    apply(qs, h) { applyTax(qs); IDS.my.forEach((id) => { if (qs.has(id)) S.my[id] = qs.get(id).slice(0, 30); }); if (qs.has("rows")) S.my.rows = qs.get("rows").split("|").slice(0, MAX_ROWS).map((r) => { const [n, s, p, c] = decRow(r); return { n, s, p, c }; }); if (qs.has("cur") && W.CUR.some((c) => c.code === qs.get("cur"))) CUR = qs.get("cur"); paint("my", h.el); renderRows("my", h); }
  };

  // ====================== порівняння карток ======================
  const cmp = {
    key: "cmp", type: "custom", req: () => [], nameUk: "Порівняння карток", nameEn: "Compare cards",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="cb__rows cb__rows--cmp" id="cmpRows"></div>' + addBtn("cmp") +
        '<div class="ph__vars ph__mt12 cb__curRow">' + fld("cmpCur", L("Валюта", "Currency"), curSel("cmpCur")) + taxFields("cmp") + "</div>" + curNote +
        CARDS.map((c, i) => fold("cbCard" + c, L("Картка ", "Card ") + CARD_N(i) + ": " + L("назва, ліміт, обслуговування", "name, cap, fee"), '<div class="ph__vars">' + fld("cmpN" + c, L("Назва", "Name"), inp("cmpN" + c, L("Картка ", "Card ") + CARD_N(i), 30, "text"), true) + fld("cmpCap" + c, L("Ліміт кешбеку на місяць", "Cashback cap a month"), inp("cmpCap" + c, L("немає", "none"))) + fld("cmpFee" + c, L("Обслуговування на рік", "Fee a year"), inp("cmpFee" + c, "0")) + "</div>", i === 0)).join("") +
        hint(L("Впишіть витрати по категоріях і кешбек кожної картки у відсотках. Третя картка враховується, щойно ви вкажете для неї хоча б один відсоток. Калькулятор порахує кешбек за рік мінус обслуговування.", "Enter your spending by category and each card's cashback rate. The third card counts as soon as you enter at least one rate for it. The calculator works out the cashback a year minus the fee."));
      paint("cmp", el); renderRows("cmp", h); bindRows("cmp", h);
      RELABEL.cmp = () => { const s = sym(); CARDS.forEach((c) => { const a = el("cmpCap" + c + "L"), b = el("cmpFee" + c + "L"); if (a) a.textContent = L("Ліміт кешбеку на місяць, ", "Cashback cap a month, ") + s; if (b) b.textContent = L("Обслуговування на рік, ", "Fee a year, ") + s; }); };
      wire("cmp", h); RELABEL.cmp();
    },
    calc(h) {
      const { el, esc } = h; readS("cmp", el); const s = S.cmp, rows = [];
      for (let i = 0; i < s.rows.length; i++) {
        const r = s.rows[i], nm = rowName(r, i), sp = val(r.s, 0, 1e9, nm + L(", витрати", ", spend"), true); if (sp.err) return { ok: false, msg: sp.err };
        const ps = {}; for (const k of ["a", "b", "c"]) { const p = val(r[k], 0, 100, nm + ", " + L("картка ", "card ") + CARD_N(["a", "b", "c"].indexOf(k)), true); if (p.err) return { ok: false, msg: p.err }; ps[k] = p; }
        rows.push({ name: nm, s: sp.v, ps, i });
      }
      if (!rows.some((r) => r.s > 0)) return { ok: false, incomplete: true };
      const te = taxErr(); if (te) return { ok: false, msg: te };
      const t = taxRate(), keep = 1 - t / 100;
      const cards = [];
      for (let ci = 0; ci < 3; ci++) {
        const k = ["a", "b", "c"][ci], X = CARDS[ci];
        const any = rows.some((r) => !r.ps[k].empty);
        if (!any) { if (ci < 2) return { ok: false, incomplete: true }; continue; }
        const cap = val(s["cmpCap" + X], 0, 1e9, L("Ліміт картки ", "Card cap ") + CARD_N(ci), true), fee = val(s["cmpFee" + X], 0, 1e9, L("Обслуговування картки ", "Card fee ") + CARD_N(ci), true);
        for (const x of [cap, fee]) if (x.err) return { ok: false, msg: x.err };
        const r = cardMonth(rows.map((rw) => ({ name: rw.name, s: rw.s, p: rw.ps[k].v, cap: 0, i: rw.i })), cap.v);
        const name = String(s["cmpN" + X] || "").trim() || L("Картка ", "Card ") + CARD_N(ci);
        cards.push({ ci, name, col: CARD_COL[ci], r, year: r.total * 12, tax: r.total * 12 * (t / 100), fee: fee.v, net: r.total * 12 * keep - fee.v });
      }
      const best = cards.reduce((a, c) => (c.net > a.net ? c : a), cards[0]), worst = cards.reduce((a, c) => (c.net < a.net ? c : a), cards[0]), tie = Math.abs(best.net - worst.net) < 0.5;
      const cardsHtml = '<div class="own__cards">' + cards.map((c) => '<div class="own__card' + (c === best && !tie ? " own__card--win" : "") + '" style="--own-c:' + c.col + '"><div class="own__cardName">' + esc(c.name) + (c === best && !tie ? '<em class="own__win">' + L("вигідніша", "best") + "</em>" : "") + '</div><b class="own__cardSum">' + esc(m0(c.net)) + '</b><div class="own__cardSub">' + L("за рік", "a year") + (t > 0 ? L(" після податку", " after tax") : "") + (c.fee > 0 ? L(" і обслуговування", " and fee") : "") + "<br>" + esc(m2(c.r.total)) + L(" кешбеку на місяць", " cashback a month") + (t > 0 ? L(" до податку", " before tax") : "") + "</div>" + (c !== best && !tie ? '<div class="own__cardDiff">−' + esc(m0(best.net - c.net)) + "</div>" : "") + "</div>").join("") + "</div>";
      const lst = UI.list([L("Категорія", "Category")].concat(cards.map((c) => c.name)), rows.map((rw) => ({ cells: [{ t: rw.name, cls: "is-first" }].concat(cards.map((c) => { const it = c.r.items.find((x) => x.i === rw.i); return it ? m2(it.got) : "—"; })) })).concat([{ cells: [{ t: L("Разом на місяць", "Total a month"), cls: "is-first strong" }].concat(cards.map((c) => ({ t: m2(c.r.total), cls: "strong" }))) }, ...(t > 0 ? [{ cells: [{ t: L("Податок на рік", "Tax a year"), cls: "is-first" }].concat(cards.map((c) => "−" + m0(c.tax))) }] : []), { cells: [{ t: L("Обслуговування на рік", "Fee a year"), cls: "is-first" }].concat(cards.map((c) => (c.fee > 0 ? "−" + m0(c.fee) : "—"))) }, { cells: [{ t: L("Чистий кешбек за рік", "Net cashback a year"), cls: "is-first strong" }].concat(cards.map((c) => ({ t: m0(c.net), cls: "strong" }))) }]), { w: "minmax(0, 1.3fr)" + " minmax(0, 1fr)".repeat(cards.length) });
      const capped = cards.filter((c) => c.r.cut > 0.005);
      const notes = capped.length ? box(esc, capped.map((c) => c.name + L(": ліміт зрізає ", ": the cap cuts ") + m2(c.r.cut) + L(" на місяць", " a month")).join("; ") + L(". Витрати понад ліміт можна перенести на іншу картку.", ". Spending above the cap can go on another card."), L("Ліміт.", "Cap.")) : "";
      const steps = cards.map((c) => ({ t: c.name, l: [m2(c.r.total) + L(" на місяць × 12 = ", " a month × 12 = ") + m0(c.year) + (t > 0 ? " − " + pct(t) + " = " + m0(c.year * keep) : "") + (c.fee > 0 ? " − " + m0(c.fee) + " = " + m0(c.net) : "")], note: c.r.cut > 0.005 ? L("Без ліміту було б ", "Without the cap it would be ") + m2(c.r.rawTotal) + L(" на місяць.", " a month.") : "" }));
      const copy = cards.map((c) => c.name + ": " + m0(c.net) + L(" на рік", " a year")).join("\n") + (tie ? "" : "\n" + L("Вигідніша: ", "Best: ") + best.name);
      return { ok: true, expr: L("витрати ", "spend ") + m0(cards[0].r.spend) + L(" на місяць · ", " a month · ") + cards.length + L(" картки", " cards"), head: [tie ? L("картки однаково вигідні", "the cards are equal") : L("вигідніша: ", "best: ") + best.name, m0(best.net) + L(" на рік", " a year")], headSub: tie ? "" : L("на ", "") + m0(best.net - worst.net) + L(" більше за «", " more than “") + worst.name + L("» за рік", "” a year"), subRaw: true, afterHead: cardsHtml, tiles: [{ k: L("Різниця за рік", "Difference a year"), v: m0(best.net - worst.net) }, { k: L("Різниця на місяць", "Difference a month"), v: m2((best.net - worst.net) / 12) }], extraHtml: '<div class="ph__sub">' + L("Кешбек по категоріях на місяць", "Cashback by category a month") + (t > 0 ? L(" (до податку)", " (before tax)") : "") + "</div>" + lst + notes + taxNote(esc, t), steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.cmp = Object.assign({}, DEF.cmp, { rows: newRows({ a: "", b: "", c: "" }) }); paint("cmp", h.el); renderRows("cmp", h); },
    fill(h) {
      const v = IS_EN ? [["600", "3", "2", "3"], ["200", "3", "2", "3"], ["150", "4", "2", "5"], ["500", "1", "2", "1.5"]] : [["8000", "2", "2", "3"], ["3000", "5", "2", "3"], ["2000", "10", "2", "5"], ["7000", "1", "2", "1,5"]];
      S.cmp = Object.assign({}, DEF.cmp, { rows: NAMES.map((n, i) => ({ n, s: v[i][0], a: v[i][1], b: v[i][2], c: v[i][3] })) }, IS_EN ? { cmpNA: "Category card", cmpCapA: "25", cmpNB: "Flat 2%", cmpNC: "Premium", cmpFeeC: "95" } : { cmpNA: "Картка з категоріями", cmpCapA: "300", cmpNB: "Простий кешбек 2 %", cmpNC: "Преміум", cmpFeeC: "1200" });
      exampleIn(); paint("cmp", h.el); renderRows("cmp", h);
    },
    share(p, h) { shareTax(p); readS("cmp", h.el); IDS.cmp.forEach((id) => { const v = String(S.cmp[id] || "").trim(); if (v) p.set(id, NUMF.has(id) ? v.replace(/[\s ]/g, "") : v.slice(0, 30)); }); p.set("rows", S.cmp.rows.map((r) => encRow([r.n, r.s, r.a, r.b, r.c])).join("|")); if (CUR !== DEF_CUR) p.set("cur", CUR); },
    apply(qs, h) { applyTax(qs); IDS.cmp.forEach((id) => { if (qs.has(id)) S.cmp[id] = qs.get(id).slice(0, 30); }); if (qs.has("rows")) S.cmp.rows = qs.get("rows").split("|").slice(0, MAX_ROWS).map((r) => { const [n, s, a, b, c] = decRow(r); return { n, s, a, b, c }; }); if (qs.has("cur") && W.CUR.some((c) => c.code === qs.get("cur"))) CUR = qs.get("cur"); paint("cmp", h.el); renderRows("cmp", h); }
  };

  // ====================== кешбек чи знижка ======================
  const deal = {
    key: "deal", type: "custom", req: () => ["dPrice"], nameUk: "Кешбек чи знижка", nameEn: "Cashback or discount",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("dPrice", L("Ціна покупки", "Purchase price"), '<div class="cb__iu">' + inp("dPrice", L("30 000", "1,200")) + curSel("dCur") + "</div>") + fld("dDisc", L("Знижка, %", "Discount, %"), inp("dDisc", "5", 6)) + fld("dCb", L("Кешбек, %", "Cashback, %"), inp("dCb", "7", 6)) + taxFields("deal") + "</div>" + curNote +
        fold("cbDeal", L("Ліміт і кешбек балами", "Cap and cashback in points"), '<div class="ph__vars">' + fld("dCap", L("Ліміт кешбеку", "Cashback cap"), inp("dCap", L("немає", "none"))) + fld("dPt", L("Скільки коштує 1 бал", "What 1 point is worth"), inp("dPt", "1", 8)) + "</div>" + hint(L("Якщо кешбек нараховують балами, вкажіть, скільки грошей дає один бал. Порожнє поле — 1 бал = 1 одиниця валюти.", "If the cashback comes as points, enter what one point is worth. Empty means 1 point = 1 unit of currency."))) +
        hint(L("Порівняйте два варіанти однієї покупки: знижку одразу чи кешбек потім. Калькулятор також покаже, скільки вийде, якщо поєднати обидва: кешбек нараховується на ціну зі знижкою.", "Compare two options for one purchase: a discount now or cashback later. The calculator also shows what you get if you combine both: the cashback is paid on the discounted price."));
      paint("deal", el);
      RELABEL.deal = () => { const s = sym(); const a = el("dPriceL"), b = el("dCapL"), c = el("dPtL"); if (a) a.textContent = L("Ціна покупки, ", "Purchase price, ") + s; if (b) b.textContent = L("Ліміт кешбеку, ", "Cashback cap, ") + s; if (c) c.textContent = L("Скільки коштує 1 бал, ", "What 1 point is worth, ") + s; };
      wire("deal", h); RELABEL.deal();
    },
    calc(h) {
      const { el, esc } = h; readS("deal", el); const s = S.deal;
      const P = val(s.dPrice, 0.01, 1e9, L("Ціна", "Price")); if (P.err) return { ok: false, msg: P.err }; if (P.empty) return { ok: false, incomplete: true };
      const d = val(s.dDisc, 0, 100, L("Знижка", "Discount"), true), c = val(s.dCb, 0, 100, L("Кешбек", "Cashback"), true), cap = val(s.dCap, 0, 1e9, L("Ліміт", "Cap"), true), pt = val(s.dPt, 0, 1e6, L("Вартість бала", "Point value"), true);
      for (const x of [d, c, cap, pt]) if (x.err) return { ok: false, msg: x.err };
      if (d.empty && c.empty) return { ok: false, incomplete: true };
      const te = taxErr(); if (te) return { ok: false, msg: te };
      const t = taxRate(), keep = 1 - t / 100, ptv = pt.empty ? 1 : pt.v, cbGross = (base) => { const raw = (base * c.v) / 100; return (cap.v > 0 ? Math.min(raw, cap.v) : raw) * ptv; }, cbOf = (base) => cbGross(base) * keep;
      const saveD = (P.v * d.v) / 100, saveC = cbOf(P.v), payD = P.v - saveD, payC = P.v - saveC, both = saveD + cbOf(payD);
      const better = Math.abs(saveD - saveC) < 0.005 ? "eq" : saveD > saveC ? "d" : "c";
      const headTxt = better === "eq" ? L("однаково вигідно", "equally good") : better === "d" ? L("вигідніше: знижка", "better: the discount") : L("вигідніше: кешбек", "better: the cashback");
      const cards = '<div class="own__cards">' + [["d", L("Знижка ", "Discount ") + pct(d.v), saveD, payD, L("заплатите одразу", "you pay now")], ["c", L("Кешбек ", "Cashback ") + pct(c.v), saveC, payC, L("реальна ціна після кешбеку", "real price after cashback")]].map(([k, t, save, pay, sub], i) => '<div class="own__card' + (better === k ? " own__card--win" : "") + '" style="--own-c:' + CARD_COL[i] + '"><div class="own__cardName">' + esc(t) + (better === k ? '<em class="own__win">' + L("вигідніше", "better") + "</em>" : "") + '</div><b class="own__cardSum">−' + esc(m2(save)) + '</b><div class="own__cardSub">' + esc(m2(pay)) + " — " + sub + "</div></div>").join("") + "</div>";
      const tiles = [{ k: L("Різниця", "Difference"), v: m2(Math.abs(saveD - saveC)) }, { k: L("Знижка й кешбек разом", "Discount and cashback together"), v: "−" + m2(both) }, { k: L("Ціна з обома", "Price with both"), v: m2(P.v - both) }];
      const notes = [];
      if (cap.v > 0 && (P.v * c.v) / 100 > cap.v) notes.push(box(esc, L("Кешбек обмежено лімітом: без нього було б ", "The cashback is capped: without the cap it would be ") + m2(((P.v * c.v) / 100) * ptv) + L(", а нараховано ", ", but you get ") + m2(saveC) + ".", L("Ліміт.", "Cap.")));
      if (t > 0) notes.push(taxNote(esc, t) + box(esc, L("Знижка не оподатковується, а з кешбеку, за позицією ДПС, утримують податок, тому за однакового відсотка знижка вигідніша.", "A discount is not taxed, while cashback may be, so at the same rate the discount wins."), ""));
      notes.push(box(esc, L("Знижка — це гроші одразу, а кешбек приходить пізніше й інколи балами, які можна витратити лише в певному магазині. Тому за однакового відсотка знижка зазвичай краща.", "A discount is money now, while cashback comes later and sometimes as points you can spend only in one shop. So at the same rate a discount is usually better.")));
      const steps = [
        { t: L("Знижка", "Discount"), l: [m2(P.v) + " × " + pct(d.v) + " = " + m2(saveD) + " → " + m2(payD)] },
        { t: L("Кешбек", "Cashback"), l: [m2(P.v) + " × " + pct(c.v) + " = " + m2((P.v * c.v) / 100) + (cap.v > 0 && (P.v * c.v) / 100 > cap.v ? L(" → ліміт ", " → cap ") + m2(cap.v) : "") + (ptv !== 1 ? L(" балів × ", " points × ") + m2(ptv) + " = " + m2(cbGross(P.v)) : "")].concat(t > 0 ? [m2(cbGross(P.v)) + " − " + pct(t) + L(" податку = ", " tax = ") + m2(saveC)] : []) },
        { t: L("Разом", "Combined"), l: [m2(saveD) + " + " + m2(cbOf(payD)) + " = " + m2(both)], note: L("Кешбек нараховується на ціну вже зі знижкою", "The cashback is paid on the discounted price") + (t > 0 ? L(" і зменшується на податок.", " and reduced by the tax.") : ".") }
      ];
      const copy = headTxt + "\n" + L("Знижка: −", "Discount: −") + m2(saveD) + "\n" + L("Кешбек: −", "Cashback: −") + m2(saveC) + "\n" + L("Разом: −", "Together: −") + m2(both);
      return { ok: true, expr: m2(P.v) + " · " + L("знижка ", "discount ") + pct(d.v) + L(" чи кешбек ", " or cashback ") + pct(c.v), head: [headTxt, better === "eq" ? "−" + m2(saveD) : L("на ", "by ") + m2(Math.abs(saveD - saveC))], headSub: L("знижка −", "discount −") + m2(saveD) + L(" · кешбек −", " · cashback −") + m2(saveC), subRaw: true, afterHead: cards, tiles, extraHtml: notes.join(""), steps, note: "", resText: copy, copyText: copy };
    },
    reset(h) { S.deal = Object.assign({}, DEF.deal); paint("deal", h.el); },
    fill(h) { S.deal = Object.assign({}, DEF.deal, IS_EN ? { dPrice: "1200", dDisc: "5", dCb: "7", dCap: "50" } : { dPrice: "30000", dDisc: "5", dCb: "7", dCap: "1000" }); exampleIn(); paint("deal", h.el); },
    share(p, h) { shareTax(p); readS("deal", h.el); IDS.deal.forEach((id) => { const v = String(S.deal[id] || "").trim(); if (v) p.set(id, v.replace(/[\s ]/g, "")); }); if (CUR !== DEF_CUR) p.set("cur", CUR); },
    apply(qs, h) { applyTax(qs); IDS.deal.forEach((id) => { if (qs.has(id)) S.deal[id] = qs.get(id).slice(0, 30); }); if (qs.has("cur") && W.CUR.some((c) => c.code === qs.get("cur"))) CUR = qs.get("cur"); paint("deal", h.el); }
  };

  return { modes: [my, cmp, deal], exactNote: false, onReset() { S.my = Object.assign({}, DEF.my, { rows: newRows({ p: "", c: "" }) }); S.cmp = Object.assign({}, DEF.cmp, { rows: newRows({ a: "", b: "", c: "" }) }); S.deal = Object.assign({}, DEF.deal); } };
});
