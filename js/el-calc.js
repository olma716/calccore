/* el-calc.js — калькулятор витрати електроенергії: «Прилади» (список приладів: потужність × години × дні або кВт·год на рік з етикетки), «За лічильником» (одна чи дві зони, порівняння з однозонним, окупність лічильника), «Заміна приладу» (економія й окупність), «Зарядна станція» (скільки пропрацює навантаження від батареї); спільні тариф і валюта (fl-data.js, курс НБУ) */
PhysCalc.start(({ L }) => {
  const W = window.Fl, UI = window.PhysUI, IS_EN = L(false, true), DEF_CUR = IS_EN ? "USD" : "UAH";
  const COLS = ["#d85a30", "#534ab7", "#1d9e75", "#378add", "#ba7517", "#d4537e", "#5f5e5a", "#993c1d", "#888780", "#0f6e56"];
  const MAX_ROWS = 20;
  // типові прилади для швидкого додавання: потужність лише орієнтовна (уточнюється за паспортом чи етикеткою)
  const AP = [
    ["fr", "Холодильник", "Fridge", "250", "y", "", "", "1"],
    ["kt", "Чайник", "Kettle", "2000", "w", "0.25", "30", "1"],
    ["wh", "Бойлер", "Water heater", "2000", "w", "2", "30", "1"],
    ["ac", "Кондиціонер", "Air conditioner", "1000", "w", "6", "30", "1"],
    ["ht", "Обігрівач", "Space heater", "1500", "w", "5", "30", "1"],
    ["wm", "Пральна машина", "Washing machine", "800", "w", "1", "12", "1"],
    ["dw", "Посудомийна машина", "Dishwasher", "1000", "w", "1", "20", "1"],
    ["mw", "Мікрохвильовка", "Microwave", "1000", "w", "0.2", "30", "1"],
    ["st", "Електроплита", "Electric stove", "1500", "w", "1", "30", "1"],
    ["tv", "Телевізор", "TV", "100", "w", "4", "30", "1"],
    ["lp", "Ноутбук", "Laptop", "60", "w", "6", "30", "1"],
    ["pc", "Комп'ютер", "Desktop PC", "300", "w", "4", "30", "1"],
    ["rt", "Роутер", "Router", "10", "w", "24", "30", "1"],
    ["led", "LED-лампа", "LED bulb", "10", "w", "5", "30", "5"],
    ["ir", "Праска", "Iron", "2000", "w", "0.3", "8", "1"],
    ["vc", "Пилосос", "Vacuum cleaner", "1500", "w", "0.3", "8", "1"]
  ];
  const BT = [["rt", "Роутер", "Router", "10"], ["sl", "Starlink", "Starlink", "75"], ["lp", "Ноутбук", "Laptop", "60"], ["ph", "Заряджання телефона", "Phone charging", "15"], ["led", "LED-лампа", "LED bulb", "10"], ["tv", "Телевізор", "TV", "100"], ["bl", "Газовий котел (насос)", "Gas boiler (pump)", "100"], ["fr", "Холодильник (у середньому)", "Fridge (on average)", "100"]];
  const nm = (a) => L(a[1], a[2]);
  const DEF = {
    ap: {},
    mt: { mtZ: "1", mtP1: "", mtC1: "", mtP2: "", mtC2: "", mtKd: "1", mtKn: "0.5", mtNs: "", mtM: "" },
    rp: { rpO: "", rpOu: "w", rpN: "", rpNu: "w", rpH: "", rpD: "", rpQ: "", rpPr: "" },
    bt: { btC: "", btCu: "wh", btV: "3.7", btE: "85", btMax: "" }
  };
  const IDS = {}; Object.keys(DEF).forEach((k) => { IDS[k] = Object.keys(DEF[k]); });
  const S = {}; Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); });
  const emptyAp = () => ({ n: "", p: "", u: "w", h: "", d: "", q: "" }), emptyBt = () => ({ n: "", p: "", q: "" });
  S.ap.rows = [emptyAp(), emptyAp()]; S.bt.rows = [emptyBt()];
  let CUR = DEF_CUR, TAR = "";
  const CUR_ID = { ap: "apCur", mt: "mtCur", rp: "rpCur", bt: "btCur" }, TAR_ID = { ap: "apT", mt: "mtT", rp: "rpT", bt: "btT" };
  const NUMF = new Set(["mtM", "rpPr"]);

  // ----- поля -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '" id="' + id + 'L">' + label + "</label>" + inner + "</div>";
  const inp = (id, ph, max, mode) => '<input class="ph__input" id="' + id + '" type="text" inputmode="' + (mode || "decimal") + '" autocomplete="off" maxlength="' + (max || 16) + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const sel = (id, opts, wide) => '<select class="ph__unit' + (wide ? " ph__unit--wide" : "") + '" id="' + id + '" aria-label="' + id + '">' + opts.map(([v, t]) => '<option value="' + v + '">' + t + "</option>").join("") + "</select>";
  const iu = (a, b) => '<div class="el__iu">' + a + b + "</div>";
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong) => '<div class="ph__hintbox ph__mt12">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const fold = (key, title, inner, open) => '<details class="ph__details ph__fold" data-keep="' + key + '"' + (open ? " open" : "") + "><summary>" + title + '</summary><div class="ph__foldBody">' + inner + "</div></details>";
  const curSel = (id) => '<select class="ph__unit ph__unit--cur" id="' + id + '" aria-label="' + L("Валюта", "Currency") + '">' + W.CUR.map((c) => '<option value="' + c.code + '" data-flag="' + c.flag + '" data-short="' + c.code + '">' + c.sym + " " + c.name + " (" + c.code + ")</option>").join("") + "</select>";
  const curNote = '<div class="ph__hint own__curNote" id="curNote" aria-live="polite"></div>';
  const escA = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const sym = () => W.curOf(CUR).sym, m0 = (v) => W.money(v, CUR, 0), m2 = (v) => W.money(v, CUR, Math.abs(v - Math.round(v)) < 0.005 ? 0 : 2);
  const dec = (s) => (IS_EN ? s : String(s).replace(".", ","));
  const kwh = (v) => W.fmt(v, v >= 100 ? 0 : v >= 10 ? 1 : 2) + L(" кВт·год", " kWh");
  const pct = (v) => W.fmt(v, v >= 10 || v === 0 ? 0 : 1) + " %";
  const hm = (hrs) => { if (!isFinite(hrs)) return "∞"; const t = Math.round(hrs * 60), h = Math.floor(t / 60), m = t % 60; return h >= 48 ? W.fmt(Math.round(hrs), 0) + L(" год", " h") + " (" + W.fmt(hrs / 24, 1) + L(" доби", " days") + ")" : (h ? h + L(" год", " h") : "") + (h && m ? " " : "") + (m || !h ? m + L(" хв", " min") : ""); };
  const months = (m) => (m < 1 ? L("менше місяця", "under a month") : m < 24 ? W.fmt(m, m < 10 ? 1 : 0) + L(" міс.", " months") : W.fmt(m / 12, 1) + L(" року", " years"));
  // рядки в посиланні: поля через «~», рядки через «|»
  const encRow = (vals) => vals.map((x, j) => (j === 0 ? String(x || "").replace(/[~|]/g, " ") : String(x || "").replace(/[\s ]/g, ""))).join("~");
  const decRow = (r) => r.split("~").map((x) => String(x || "").slice(0, 40));

  // ----- тисячі з пробілами для грошових полів -----
  const GRP = IS_EN ? "," : " ";
  const groupNum = (raw) => { const cleaned = String(raw).replace(IS_EN ? /[^\d.]/g : /[^\d.,]/g, ""), m = /[.,]/.exec(cleaned); let ip = m ? cleaned.slice(0, m.index) : cleaned; const fp = m ? cleaned.slice(m.index + 1).replace(/[^\d]/g, "") : ""; ip = ip.replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, GRP); return ip + (m ? m[0] + fp : ""); };
  const fmtField = (e) => { const out = groupNum(e.value); if (out !== e.value) { const tail = e.value.length - (e.selectionStart == null ? e.value.length : e.selectionStart); e.value = out; const p = Math.max(0, out.length - tail); try { e.setSelectionRange(p, p); } catch (x) { /* */ } } };

  const readS = (mk, el) => { IDS[mk].forEach((id) => { if (el(id)) S[mk][id] = el(id).value; }); const t = el(TAR_ID[mk]); if (t) TAR = t.value; };
  const RELABEL = {}, VIS = {};
  const paint = (mk, el) => { IDS[mk].forEach((id) => { const e = el(id); if (e) e.value = NUMF.has(id) ? groupNum(S[mk][id]) : dec(S[mk][id]); }); const c = el(CUR_ID[mk]); if (c) c.value = CUR; const t = el(TAR_ID[mk]); if (t) t.value = dec(TAR); if (RELABEL[mk]) RELABEL[mk](); if (VIS[mk]) VIS[mk](); };
  function wire(mk, h) {
    IDS[mk].forEach((id) => { const e = h.el(id); if (!e) return; const f = () => { if (NUMF.has(id)) fmtField(e); readS(mk, h.el); if (VIS[mk]) VIS[mk](); h.maybeCalc(); }; e.addEventListener("input", f); e.addEventListener("change", f); });
    const t = h.el(TAR_ID[mk]); if (t) t.addEventListener("input", () => { TAR = t.value; h.maybeCalc(); });
    const c = h.el(CUR_ID[mk]); if (c) c.addEventListener("change", () => setCurrency(c.value, mk, h));
  }
  const tarLabel = () => L("Тариф за 1 кВт·год, ", "Price per kWh, ") + sym();
  const tarHint = L("Тариф для населення України — 4,32 грн за 1 кВт·год (діє з 1 червня 2024 року, станом на грудень 2026). Для будинків з електроопаленням з жовтня по квітень діє 2,64 грн у межах 2 000 кВт·год на місяць. Свій тариф дивіться в рахунку постачальника.", "Enter the price per kWh from your electricity bill. If your plan has several rates, use the average or the one you pay most of the time.");
  const curTar = (mk) => '<div class="ph__vars ph__mt12 el__curRow">' + fld(CUR_ID[mk], L("Валюта", "Currency"), curSel(CUR_ID[mk])) + fld(TAR_ID[mk], tarLabel(), inp(TAR_ID[mk], L("напр. 4,32", "e.g. 0.17"), 10)) + "</div>" + curNote;
  const relTar = (el, mk) => { const e = el(TAR_ID[mk] + "L"); if (e) e.textContent = tarLabel(); };

  // ----- валюта: одна на всі вкладки, грошові поля перераховуються за курсом НБУ -----
  const conv = (v, f) => { const x = W.num(v); return typeof x === "number" ? W.toField(x * f >= 10 ? W.roundMoney(x * f) : Math.round(x * f * 10000) / 10000) : v; };
  function convertAll(f) { TAR = conv(TAR, f); S.mt.mtM = conv(S.mt.mtM, f); S.rp.rpPr = conv(S.rp.rpPr, f); }
  async function setCurrency(code, mk, h) {
    if (code === CUR) return;
    readS(mk, h.el);
    let f = W.factor(CUR, code);
    if (f === null) { await W.loadRates(); f = W.factor(CUR, code); }
    if (f !== null) convertAll(f);
    CUR = code; paint(mk, h.el);
    const n = h.el("curNote"); if (n) n.textContent = f === null ? L("Курс НБУ зараз недоступний: суми не перераховано, змінився лише підпис валюти.", "The NBU rate is unavailable right now: amounts were not converted, only the currency label changed.") : L("Тариф і суми перераховано за курсом НБУ.", "The price and amounts were converted at the NBU rate.");
    h.maybeCalc();
  }
  W.loadRates();
  const exampleIn = () => { const f = W.factor(DEF_CUR, CUR); if (CUR !== DEF_CUR && f !== null) convertAll(f); };

  // ----- перевірка чисел -----
  const val = (v, min, max, label, opt) => { const x = W.num(v); if (x === "") return opt ? { v: 0, empty: true } : { empty: true }; if (x === null || x < min || x > max) return { err: label + L(": число від ", ": a number from ") + W.fmt(min, min % 1 ? 1 : 0) + L(" до ", " to ") + W.fmt(max, 0) + "." }; return { v: x }; };
  const tariff = () => { const t = val(TAR, 0, 1e6, L("Тариф", "Price per kWh"), true); return t; };

  // ----- рядки приладів (вкладки «Прилади» й «Зарядна станція») -----
  const UOPT = [["w", L("Вт", "W")], ["kw", L("кВт", "kW")], ["y", L("кВт·год/рік", "kWh/yr")]];
  const RF = { ap: [["n", "text", 40], ["p", "num", 9], ["u", "unit"], ["h", "num", 5], ["d", "num", 3], ["q", "num", 4]], bt: [["n", "text", 40], ["p", "num", 7], ["q", "num", 4]] };
  const PH = { n: L("Прилад", "Appliance"), p: L("Потужність", "Power"), h: L("год", "h"), d: "30", q: "1" };
  // підпис над кожним числовим полем рядка (заголовок таблиці не потрібен: на телефоні рядок займає кілька ліній)
  const CAP = (mk, f, yr) => (mk === "ap" ? { p: yr ? L("Споживання", "Consumption") : L("Потужність", "Power"), u: L("Одиниці", "Units"), h: L("Год/день", "Hours/day"), d: L("Днів/міс.", "Days/mo"), q: L("Штук", "Qty") } : { p: L("Потужність, Вт", "Power, W"), q: L("Штук", "Qty") })[f];
  function rowsHtml(mk) {
    return S[mk].rows.map((r, i) => {
      const yr = mk === "ap" && r.u === "y";
      const wrap = (f, inner) => '<label class="el__f el__f--' + f + '"><span class="el__fl">' + CAP(mk, f, yr) + "</span>" + inner + "</label>";
      return '<div class="el__row el__row--' + mk + '" data-i="' + i + '">' + RF[mk].map(([f, kind, max]) => {
        if (kind === "unit") return wrap("u", '<select class="ph__input el__u" data-f="u">' + UOPT.map(([v, t]) => '<option value="' + v + '"' + (r.u === v ? " selected" : "") + ">" + t + "</option>").join("") + "</select>");
        const off = yr && (f === "h" || f === "d");
        const el = '<input class="ph__input el__in el__in--' + f + '" data-f="' + f + '" type="text" inputmode="' + (kind === "text" ? "text" : "decimal") + '" autocomplete="off" maxlength="' + max + '" placeholder="' + escA(off ? "—" : f === "p" && yr ? L("кВт·год", "kWh") : PH[f]) + '"' + (f === "n" ? ' aria-label="' + escA(L("Назва приладу", "Appliance name")) + '"' : "") + ' value="' + escA(off ? "" : f === "n" ? r[f] : dec(r[f])) + '"' + (off ? " disabled" : "") + ">";
        return f === "n" ? el : wrap(f, el);
      }).join("") + '<button type="button" class="cb__del el__del" data-del="' + i + '" aria-label="' + L("Прибрати прилад", "Remove appliance") + '"' + (S[mk].rows.length <= 1 ? " disabled" : "") + ">×</button></div>";
    }).join("");
  }
  function renderRows(mk, h) { const b = h.el(mk + "Rows"); if (!b) return; b.innerHTML = rowsHtml(mk); const add = h.el(mk + "Add"); if (add) add.disabled = S[mk].rows.length >= MAX_ROWS; }
  function bindRows(mk, h) {
    const b = h.el(mk + "Rows"); if (!b || b._elBound) return; b._elBound = true;
    const upd = (e) => { const x = e.target.closest("[data-f]"); if (!x) return; const i = Number(x.closest("[data-i]").dataset.i), f = x.dataset.f; S[mk].rows[i][f] = x.value; if (f === "u") renderRows(mk, h); h.maybeCalc(); };
    b.addEventListener("input", upd); b.addEventListener("change", (e) => { if (e.target.dataset.f === "u") upd(e); });
    b.addEventListener("click", (e) => { const d = e.target.closest("button[data-del]"); if (!d || S[mk].rows.length <= 1) return; S[mk].rows.splice(Number(d.dataset.del), 1); renderRows(mk, h); h.maybeCalc(); });
    const add = h.el(mk + "Add"); if (add) add.addEventListener("click", () => { if (S[mk].rows.length >= MAX_ROWS) return; S[mk].rows.push(mk === "ap" ? emptyAp() : emptyBt()); renderRows(mk, h); const last = h.el(mk + "Rows").querySelector(".el__row[data-i]:last-child input"); if (last) last.focus(); });
    const ch = h.el(mk + "Chips"); if (ch) ch.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-k]"); if (!btn) return;
      const a = (mk === "ap" ? AP : BT).find((x) => x[0] === btn.dataset.k); if (!a) return;
      const row = mk === "ap" ? { n: nm(a), p: a[3], u: a[4], h: a[5], d: a[6], q: a[7] } : { n: nm(a), p: a[3], q: "1" };
      const empty = S[mk].rows.findIndex((r) => !String(r.n || "").trim() && !String(r.p || "").trim());
      if (empty >= 0) S[mk].rows[empty] = row; else if (S[mk].rows.length < MAX_ROWS) S[mk].rows.push(row); else return;
      renderRows(mk, h); h.maybeCalc(); setQk(mk, h, false);
    });
    const qb = h.el(mk + "QkBtn"); if (qb) {
      qb.addEventListener("click", (e) => { e.stopPropagation(); setQk(mk, h, qb.getAttribute("aria-expanded") !== "true"); });
      if (!qkDoc) { qkDoc = true;
        document.addEventListener("click", (e) => { if (!e.target.closest || !e.target.closest(".el__qk")) ["ap", "bt"].forEach((k) => setQk(k, h, false)); });
        document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; ["ap", "bt"].forEach((k) => { const b = h.el(k + "QkBtn"); if (b && b.getAttribute("aria-expanded") === "true") { setQk(k, h, false); b.focus(); } }); });
      }
    }
  }
  let qkDoc = false;
  function setQk(mk, h, open) { const qb = h.el(mk + "QkBtn"), ls = h.el(mk + "Chips"); if (!qb || !ls) return; qb.setAttribute("aria-expanded", open ? "true" : "false"); ls.hidden = !open; }
  const addBtn = (mk) => '<button type="button" class="ph__btn ph__btn--primary el__add" id="' + mk + 'Add">+ ' + L("Додати прилад", "Add an appliance") + "</button>";
  // типові прилади — список, що розкривається кнопкою поруч із «Додати прилад»
  const qn = (v) => { const g = (sep) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, sep); return L(g(" ").replace(".", ","), g(",")); };
  const qHint = (mk, a) => mk === "ap" && a[4] === "y" ? qn(a[3]) + " " + L("кВт·год/рік", "kWh/yr") : qn(a[3]) + " " + L("Вт", "W") + (mk === "ap" && a[5] ? " · " + qn(a[5]) + " " + L("год/день", "h/day") : "") + (mk === "ap" && Number(a[7]) > 1 ? " · ×" + a[7] : "");
  const chips = (mk) => '<div class="el__qk"><button type="button" class="ph__btn el__qkBtn" id="' + mk + 'QkBtn" aria-expanded="false" aria-controls="' + mk + 'Chips">' + L("Вибрати прилад", "Choose an appliance") + '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<div class="el__qkList" id="' + mk + 'Chips" hidden>' + (mk === "ap" ? AP : BT).map((a) => '<button type="button" class="el__qkItem" data-k="' + a[0] + '"><span>' + nm(a) + "</span><small>" + qHint(mk, a) + "</small></button>").join("") + "</div></div>";
  const addBar = (mk) => '<div class="el__addBar">' + addBtn(mk) + chips(mk) + "</div>";
  const rowName = (r, i) => String(r.n || "").trim() || L("Прилад ", "Appliance ") + (i + 1);
  const stackHtml = (esc, parts, aria) => { const t = parts.reduce((a, p) => a + p.v, 0); return '<div class="own__stack" role="img" aria-label="' + escA(aria) + '">' + parts.map((p) => '<span style="width:' + (t > 0 ? (p.v / t) * 100 : 0).toFixed(2) + "%;background:" + p.c + '" title="' + escA(p.name) + '"></span>').join("") + '</div><div class="own__lg">' + parts.map((p) => '<span><i style="background:' + p.c + '"></i>' + esc(p.name) + " " + esc(p.lab) + "</span>").join("") + "</div>"; };

  // ====================== 1. Прилади ======================
  const ap = {
    key: "ap", type: "custom", req: () => [], nameUk: "Прилади", nameEn: "Appliances",
    build(body, x, h) {
      body.innerHTML = '<div class="el__rows" id="apRows"></div>' + addBar("ap") + curTar("ap") +
        hint(L("Потужність є в паспорті чи на наклейці приладу. Для холодильника, морозильника чи бойлера точніше взяти споживання з енергетичної етикетки, у кВт·год на рік. 15 хвилин — це 0,25 години; порожнє «Днів на міс.» — 30 днів. Потужність у швидких кнопках лише орієнтовна: виправте її на свою.", "Power is in the manual or on the label of the appliance. For a fridge, freezer or water heater it is more accurate to take the consumption from the energy label, in kWh a year. 15 minutes is 0.25 hours; empty “Days a month” means 30. The power in the quick buttons is only typical: change it to yours.")) + hint(tarHint);
      paint("ap", h.el); renderRows("ap", h); bindRows("ap", h); wire("ap", h);
      RELABEL.ap = () => relTar(h.el, "ap");
    },
    calc(h) {
      const { el, esc } = h; readS("ap", el); const items = [];
      for (let i = 0; i < S.ap.rows.length; i++) {
        const r = S.ap.rows[i], n = rowName(r, i), yr = r.u === "y";
        if (!String(r.p || "").trim()) continue;
        const p = val(r.p, 0, yr ? 1e6 : r.u === "kw" ? 1000 : 1e6, n + (yr ? L(", кВт·год на рік", ", kWh a year") : L(", потужність", ", power")));
        if (p.err) return { ok: false, msg: p.err };
        const q = val(r.q, 1, 1000, n + L(", штук", ", qty"), true); if (q.err) return { ok: false, msg: q.err };
        const qty = q.empty ? 1 : q.v;
        let month, line;
        if (yr) { month = (p.v / 12) * qty; line = n + ": " + W.fmt(p.v, 0) + L(" кВт·год/рік ÷ 12", " kWh/yr ÷ 12") + (qty > 1 ? " × " + qty : "") + " = " + kwh(month); }
        else {
          const hr = val(r.h, 0, 24, n + L(", годин на день", ", hours a day")); if (hr.err) return { ok: false, msg: hr.err }; if (hr.empty) return { ok: false, msg: n + L(": вкажіть, скільки годин на день працює прилад.", ": enter how many hours a day it runs.") };
          const d = val(r.d, 0, 31, n + L(", днів на місяць", ", days a month"), true); if (d.err) return { ok: false, msg: d.err };
          const days = d.empty ? 30 : d.v, kw = r.u === "kw" ? p.v : p.v / 1000;
          month = kw * hr.v * days * qty;
          line = n + ": " + W.fmt(kw, kw < 0.1 ? 3 : 2) + L(" кВт × ", " kW × ") + W.fmt(hr.v, 2) + L(" год × ", " h × ") + days + L(" дн.", " days") + (qty > 1 ? " × " + qty : "") + " = " + kwh(month);
        }
        items.push({ name: n, month, line, i });
      }
      if (!items.length) return { ok: false, incomplete: true };
      const t = tariff(); if (t.err) return { ok: false, msg: t.err };
      const tar = t.empty ? null : t.v, total = items.reduce((a, it) => a + it.month, 0), year = total * 12, day = year / 365;
      const sorted = items.slice().sort((a, b) => b.month - a.month);
      const parts = sorted.filter((it) => it.month > 0).map((it) => ({ name: it.name, v: it.month, c: COLS[it.i % COLS.length], lab: pct(total > 0 ? (it.month / total) * 100 : 0) }));
      const money = tar !== null;
      const lst = UI.list([L("Прилад", "Appliance"), L("кВт·год/міс.", "kWh/month")].concat(money ? [L("На місяць", "A month")] : []).concat([L("Частка", "Share")]), sorted.map((it) => ({ cells: [{ t: it.name, cls: "is-first" }, W.fmt(it.month, it.month >= 10 ? 1 : 2)].concat(money ? [m2(it.month * tar)] : []).concat([pct(total > 0 ? (it.month / total) * 100 : 0)]) })), { w: money ? "minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, .7fr)" : "minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, .7fr)" });
      const tiles = [{ k: L("За місяць", "A month"), v: kwh(total) }, { k: L("За рік", "A year"), v: kwh(year) }, { k: L("У середньому за день", "Per day on average"), v: kwh(day) }];
      if (money) tiles.push({ k: L("На рік", "A year"), v: m0(year * tar) });
      const steps = [{ t: L("Споживання приладів за місяць", "Monthly use of each appliance"), l: items.map((it) => it.line) }, { t: L("Разом", "Total"), l: [kwh(total) + L(" на місяць × 12 = ", " a month × 12 = ") + kwh(year)].concat(money ? [kwh(total) + " × " + m2(tar) + " = " + m2(total * tar) + L(" на місяць", " a month")] : []) }];
      const top = sorted[0], notes = [];
      if (sorted.length > 1 && top.month / total >= 0.4) notes.push(box(esc, L("«" + top.name + "» споживає " + pct((top.month / total) * 100) + " усієї енергії: економити варто передусім на ньому.", "“" + top.name + "” uses " + pct((top.month / total) * 100) + " of all the energy: it is the first place to save."), L("Найбільший споживач.", "Biggest user.")));
      if (!money) notes.push(box(esc, L("Вкажіть тариф, щоб побачити вартість.", "Enter the price per kWh to see the cost.")));
      notes.push(box(esc, L("Розрахунок за паспортною потужністю — це верхня оцінка: холодильник, кондиціонер, обігрівач чи бойлер працюють циклами й більшу частину часу беруть менше. Точніше — за лічильником або з енергетичної етикетки.", "A calculation by rated power is an upper estimate: a fridge, air conditioner, heater or water heater work in cycles and draw less most of the time. A meter reading or the energy label is more accurate.")));
      const copy = L("Споживання: ", "Use: ") + kwh(total) + L(" на місяць", " a month") + (money ? ", " + m2(total * tar) : "") + "\n" + sorted.map((it) => it.name + ": " + kwh(it.month) + (money ? " — " + m2(it.month * tar) : "")).join("\n");
      return { ok: true, expr: items.length + L(" прил.", " appliances") + (money ? " · " + m2(tar) + L("/кВт·год", "/kWh") : ""), head: money ? [L("на місяць", "a month"), m2(total * tar)] : [L("на місяць", "a month"), kwh(total)], headSub: money ? kwh(total) + L(" на місяць · ", " a month · ") + m0(year * tar) + L(" на рік", " a year") : kwh(year) + L(" на рік", " a year"), subRaw: true, afterHead: stackHtml(esc, parts, L("Хто скільки споживає", "Who uses how much")), tiles, extraHtml: '<div class="ph__sub">' + L("По приладах", "By appliance") + "</div>" + lst + notes.join(""), steps, note: "", copyText: copy };
    },
    reset(h) { S.ap.rows = [emptyAp(), emptyAp()]; paint("ap", h.el); renderRows("ap", h); },
    fill(h) {
      const pick = ["fr", "kt", "wh", "tv", "lp", "rt", "led"];
      S.ap.rows = pick.map((k) => { const a = AP.find((x) => x[0] === k); return { n: nm(a), p: a[3], u: a[4], h: a[5], d: a[6], q: a[7] }; });
      TAR = IS_EN ? "0.17" : "4.32"; exampleIn(); paint("ap", h.el); renderRows("ap", h);
    },
    share(p, h) { readS("ap", h.el); p.set("rows", S.ap.rows.map((r) => encRow([r.n, r.p, r.u, r.h, r.d, r.q])).join("|")); shareCT(p); },
    apply(qs, h) { if (qs.has("rows")) S.ap.rows = qs.get("rows").split("|").slice(0, MAX_ROWS).map((r) => { const [n, p, u, hh, d, q] = decRow(r); return { n, p, u: ["w", "kw", "y"].includes(u) ? u : "w", h: hh, d, q }; }); applyCT(qs); paint("ap", h.el); renderRows("ap", h); }
  };
  const shareCT = (p) => { const t = String(TAR || "").replace(/[\s ]/g, ""); if (t) p.set("t", t); if (CUR !== DEF_CUR) p.set("cur", CUR); };
  const applyCT = (qs) => { if (qs.has("t")) TAR = qs.get("t").slice(0, 10); if (qs.has("cur") && W.CUR.some((c) => c.code === qs.get("cur"))) CUR = qs.get("cur"); };

  // ====================== 2. За лічильником ======================
  // різниця показників; якщо поточні менші — лічильник «перекрутився» через нуль (99999 → 00012)
  const diff = (prev, cur, name) => {
    const a = val(prev, 0, 1e9, name + L(", попередні", ", previous")), b = val(cur, 0, 1e9, name + L(", поточні", ", current"));
    if (a.err) return a; if (b.err) return b; if (a.empty || b.empty) return { empty: true };
    if (b.v >= a.v) return { v: b.v - a.v };
    const digits = String(Math.floor(a.v)).length, top = Math.pow(10, digits);
    return { v: top - a.v + b.v, roll: true, top };
  };
  const mt = {
    key: "mt", type: "custom", req: (h) => (h && h.el && h.el("mtZ") && h.el("mtZ").value === "2" ? ["mtP1", "mtC1", "mtP2", "mtC2"] : ["mtP1", "mtC1"]), nameUk: "За лічильником", nameEn: "Meter reading",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("mtZ", L("Лічильник", "Meter"), sel("mtZ", [["1", L("Однозонний", "Single rate")], ["2", L("Двозонний (день / ніч)", "Two rates (day / night)")]], true), true) +
        fld("mtP1", L("Попередні показники", "Previous reading"), inp("mtP1", "12 345", 12)) + fld("mtC1", L("Поточні показники", "Current reading"), inp("mtC1", "12 560", 12)) +
        fld("mtP2", L("Ніч: попередні показники", "Night: previous reading"), inp("mtP2", "6 120", 12)) + fld("mtC2", L("Ніч: поточні показники", "Night: current reading"), inp("mtC2", "6 230", 12)) +
        fld("mtNs", L("Скільки споживаєте вночі (23:00–07:00), %", "Share used at night (11 pm – 7 am), %"), inp("mtNs", L("напр. 30", "e.g. 30"), 5), true) + "</div>" + curTar("mt") +
        fold("elMt", L("Коефіцієнти зон і вартість лічильника", "Rate factors and meter price"), '<div class="ph__vars">' + fld("mtKd", L("Коефіцієнт удень", "Day factor"), inp("mtKd", "1", 5)) + fld("mtKn", L("Коефіцієнт уночі", "Night factor"), inp("mtKn", "0,5", 5)) + fld("mtM", L("Двозонний лічильник із встановленням", "Two-rate meter with installation"), inp("mtM", L("напр. 4 999", "e.g. 200"), 12), true) + "</div>" + hint(L("В Україні для двозонного обліку вночі (з 23:00 до 07:00) діє коефіцієнт 0,5, удень — 1. Ціну лічильника з установкою можна дізнатися в обленерго; тоді калькулятор покаже, за скільки місяців він окупиться.", "In Ukraine a two-rate meter has a 0.5 factor at night (11 pm – 7 am) and 1 in the day. Enter the meter price to see how many months it takes to pay off."))) +
        hint(tarHint);
      VIS.mt = () => { const two = el("mtZ").value === "2"; el("mtP1L").textContent = two ? L("День: попередні показники", "Day: previous reading") : L("Попередні показники", "Previous reading"); el("mtC1L").textContent = two ? L("День: поточні показники", "Day: current reading") : L("Поточні показники", "Current reading"); ["mtP2W", "mtC2W"].forEach((id) => (el(id).style.display = two ? "" : "none")); el("mtNsW").style.display = two ? "none" : ""; };
      RELABEL.mt = () => { relTar(el, "mt"); const e = el("mtML"); if (e) e.textContent = L("Двозонний лічильник із встановленням, ", "Two-rate meter with installation, ") + sym(); };
      paint("mt", el); wire("mt", h);
    },
    calc(h) {
      const { el, esc } = h; readS("mt", el); const s = S.mt, two = s.mtZ === "2";
      const d1 = diff(s.mtP1, s.mtC1, two ? L("День", "Day") : L("Показники", "Reading")); if (d1.err) return { ok: false, msg: d1.err }; if (d1.empty) return { ok: false, incomplete: true };
      let d2 = { v: 0 }; if (two) { d2 = diff(s.mtP2, s.mtC2, L("Ніч", "Night")); if (d2.err) return { ok: false, msg: d2.err }; if (d2.empty) return { ok: false, incomplete: true }; }
      const t = tariff(); if (t.err) return { ok: false, msg: t.err };
      const kd = val(s.mtKd, 0, 5, L("Коефіцієнт удень", "Day factor"), true), kn = val(s.mtKn, 0, 5, L("Коефіцієнт уночі", "Night factor"), true), ns = val(s.mtNs, 0, 100, L("Частка вночі", "Night share"), true), mp = val(s.mtM, 0, 1e9, L("Ціна лічильника", "Meter price"), true);
      for (const v of [kd, kn, ns, mp]) if (v.err) return { ok: false, msg: v.err };
      const KD = kd.empty ? 1 : kd.v, KN = kn.empty ? 0.5 : kn.v, tar = t.empty ? null : t.v, money = tar !== null;
      const total = d1.v + d2.v, notes = [], tiles = [], steps = [];
      [d1, d2].forEach((d) => { if (d.roll) notes.push(box(esc, L("Поточні показники менші за попередні, тож лічильник, найімовірніше, пройшов через нуль: до " + W.fmt(d.top, 0) + " і знову з початку. Якщо це не так, перевірте цифри.", "The current reading is lower than the previous one, so the meter most likely rolled over past " + W.fmt(d.top, 0) + ". If not, check the numbers."), L("Перехід через нуль.", "Rollover."))); });
      if (total > 5000) notes.push(box(esc, L("Понад 5 000 кВт·год за період — це дуже багато для квартири. Перевірте, чи правильно введено показники.", "More than 5,000 kWh in the period is a lot for a home. Check the readings."), L("Перевірте.", "Check.")));
      let head, headSub, copy;
      if (!two) {
        steps.push({ t: L("Спожито", "Used"), l: [W.fmt(Number(W.num(s.mtC1)), 0) + " − " + W.fmt(Number(W.num(s.mtP1)), 0) + (d1.roll ? L(" (через нуль)", " (rolled over)") : "") + " = " + kwh(total)] });
        if (money) steps.push({ t: L("До сплати", "To pay"), l: [kwh(total) + " × " + m2(tar) + " = " + m2(total * tar)] });
        tiles.push({ k: L("Спожито", "Used"), v: kwh(total) });
        if (money) tiles.push({ k: L("Тариф", "Price"), v: m2(tar) + L("/кВт·год", "/kWh") });
        if (money && !ns.empty) {
          const night = (total * ns.v) / 100, dayK = total - night, twoCost = (dayK * KD + night * KN) * tar, save = total * tar - twoCost;
          tiles.push({ k: L("З двозонним було б", "With a two-rate meter"), v: m2(twoCost) });
          steps.push({ t: L("Якби лічильник був двозонний", "With a two-rate meter"), l: [L("день: ", "day: ") + kwh(dayK) + " × " + m2(tar) + " × " + W.fmt(KD, 2) + L(", ніч: ", ", night: ") + kwh(night) + " × " + m2(tar) + " × " + W.fmt(KN, 2) + " = " + m2(twoCost)] });
          if (save > 0.005) { notes.push(box(esc, L("З двозонним лічильником ви б платили на " + m2(save) + " менше за такий самий період." + (mp.v > 0 ? " Лічильник за " + m0(mp.v) + " окупився б приблизно за " + months(mp.v / save) + ", якщо період — місяць." : ""), "With a two-rate meter you would pay " + m2(save) + " less for the same period." + (mp.v > 0 ? " A meter at " + m0(mp.v) + " would pay off in about " + months(mp.v / save) + " if the period is a month." : "")), L("Двозонний тариф.", "Two rates."))); if (mp.v > 0) tiles.push({ k: L("Окупність лічильника", "Meter payback"), v: months(mp.v / save) }); }
          else notes.push(box(esc, L("За таких коефіцієнтів двозонний облік не дає економії.", "With these factors a two-rate meter saves nothing.")));
        }
        head = money ? [L("до сплати", "to pay"), m2(total * tar)] : [L("спожито", "used"), kwh(total)];
        headSub = money ? kwh(total) + " × " + m2(tar) : L("вкажіть тариф, щоб побачити суму", "enter the price to see the amount");
        copy = L("Спожито: ", "Used: ") + kwh(total) + (money ? "\n" + L("До сплати: ", "To pay: ") + m2(total * tar) : "");
      } else {
        const dayC = money ? d1.v * tar * KD : 0, nightC = money ? d2.v * tar * KN : 0, cost = dayC + nightC, single = money ? total * tar : 0, save = single - cost;
        steps.push({ t: L("Спожито", "Used"), l: [L("день: ", "day: ") + kwh(d1.v) + (d1.roll ? L(" (через нуль)", " (rolled over)") : ""), L("ніч: ", "night: ") + kwh(d2.v) + (d2.roll ? L(" (через нуль)", " (rolled over)") : ""), L("разом: ", "total: ") + kwh(total)] });
        if (money) steps.push({ t: L("До сплати", "To pay"), l: [L("день: ", "day: ") + kwh(d1.v) + " × " + m2(tar) + " × " + W.fmt(KD, 2) + " = " + m2(dayC), L("ніч: ", "night: ") + kwh(d2.v) + " × " + m2(tar) + " × " + W.fmt(KN, 2) + " = " + m2(nightC), L("разом: ", "total: ") + m2(cost)] }, { t: L("За однозонним тарифом", "At a single rate"), l: [kwh(total) + " × " + m2(tar) + " = " + m2(single)] });
        tiles.push({ k: L("Спожито", "Used"), v: kwh(total) }, { k: L("Уночі", "At night"), v: pct(total > 0 ? (d2.v / total) * 100 : 0) });
        if (money) { tiles.push({ k: L("Удень", "Day"), v: m2(dayC) }, { k: L("Уночі", "Night"), v: m2(nightC) }); if (Math.abs(save) > 0.005) tiles.push({ k: save > 0 ? L("Економія проти однозонного", "Saved vs a single rate") : L("Переплата проти однозонного", "Extra vs a single rate"), v: m2(Math.abs(save)) }); if (mp.v > 0 && save > 0.005) tiles.push({ k: L("Окупність лічильника", "Meter payback"), v: months(mp.v / save) }); }
        if (money && save < -0.005) notes.push(box(esc, L("За цих коефіцієнтів двозонний облік дорожчий за однозонний.", "With these factors the two-rate meter costs more than a single rate.")));
        head = money ? [L("до сплати", "to pay"), m2(cost)] : [L("спожито", "used"), kwh(total)];
        headSub = money ? (save > 0.005 ? L("за однозонним було б ", "a single rate would be ") + m2(single) : kwh(total)) : L("вкажіть тариф, щоб побачити суму", "enter the price to see the amount");
        copy = L("Спожито: ", "Used: ") + kwh(total) + L(" (ніч ", " (night ") + kwh(d2.v) + ")" + (money ? "\n" + L("До сплати: ", "To pay: ") + m2(cost) + (save > 0.005 ? "\n" + L("Економія: ", "Saved: ") + m2(save) : "") : "");
      }
      const stack = two && total > 0 ? stackHtml(esc, [{ name: L("День", "Day"), v: d1.v, c: "#ba7517", lab: kwh(d1.v) }, { name: L("Ніч", "Night"), v: d2.v, c: "#534ab7", lab: kwh(d2.v) }].filter((p) => p.v > 0), L("День і ніч", "Day and night")) : "";
      return { ok: true, expr: two ? L("двозонний лічильник", "two-rate meter") : L("однозонний лічильник", "single-rate meter"), head, headSub, subRaw: true, afterHead: stack, tiles, extraHtml: notes.join(""), steps, note: "", copyText: copy };
    },
    reset(h) { S.mt = Object.assign({}, DEF.mt); paint("mt", h.el); },
    fill(h) { S.mt = Object.assign({}, DEF.mt, { mtZ: "2", mtP1: "12345", mtC1: "12560", mtP2: "6120", mtC2: "6230", mtM: IS_EN ? "" : "4999" }); TAR = IS_EN ? "0.17" : "4.32"; exampleIn(); paint("mt", h.el); },
    share(p, h) { readS("mt", h.el); IDS.mt.forEach((id) => { const v = String(S.mt[id] || "").replace(/[\s ]/g, ""); if (v && v !== String(DEF.mt[id])) p.set(id, v.slice(0, 16)); }); shareCT(p); },
    apply(qs, h) { IDS.mt.forEach((id) => { if (qs.has(id)) S.mt[id] = qs.get(id).slice(0, 16); }); if (!["1", "2"].includes(S.mt.mtZ)) S.mt.mtZ = "1"; applyCT(qs); paint("mt", h.el); }
  };

  // ====================== 3. Заміна приладу ======================
  const PU = [["w", L("Вт", "W")], ["y", L("кВт·год/рік", "kWh/yr")]];
  const rp = {
    key: "rp", type: "custom", req: (h) => { const y = h && h.el && h.el("rpOu") && h.el("rpOu").value === "y" && h.el("rpNu").value === "y"; return y ? ["rpO", "rpN"] : ["rpO", "rpN", "rpH"]; }, nameUk: "Заміна приладу", nameEn: "Replace an appliance",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("rpO", L("Старий прилад: споживання", "Old appliance: consumption"), iu(inp("rpO", "60", 9), sel("rpOu", PU))) + fld("rpN", L("Новий прилад: споживання", "New appliance: consumption"), iu(inp("rpN", "8", 9), sel("rpNu", PU))) +
        fld("rpH", L("Годин на день", "Hours a day"), inp("rpH", "5", 5)) + fld("rpD", L("Днів на місяць", "Days a month"), inp("rpD", "30", 3)) + fld("rpQ", L("Скільки штук", "How many"), inp("rpQ", "1", 4)) + fld("rpPr", L("Ціна нового (за всі)", "Price of the new one (all)"), inp("rpPr", L("напр. 600", "e.g. 30"), 12)) + "</div>" + curTar("rp") +
        hint(L("Наприклад, лампа розжарювання 60 Вт проти LED-лампи 8 Вт, або старий холодильник 450 кВт·год на рік проти нового 200 кВт·год. Якщо обидва вказано в кВт·год на рік, години й дні не потрібні.", "For example, a 60 W incandescent bulb against an 8 W LED bulb, or an old fridge at 450 kWh a year against a new one at 200 kWh. If both are in kWh a year, hours and days are not needed.")) + hint(tarHint);
      VIS.rp = () => { const y = el("rpOu").value === "y" && el("rpNu").value === "y"; ["rpHW", "rpDW"].forEach((id) => (el(id).style.display = y ? "none" : "")); };
      RELABEL.rp = () => { relTar(el, "rp"); const e = el("rpPrL"); if (e) e.textContent = L("Ціна нового (за всі), ", "Price of the new one (all), ") + sym(); };
      paint("rp", el); wire("rp", h);
    },
    calc(h) {
      const { el, esc } = h; readS("rp", el); const s = S.rp;
      const o = val(s.rpO, 0, 1e6, L("Старий прилад", "Old appliance")), n = val(s.rpN, 0, 1e6, L("Новий прилад", "New appliance"));
      for (const v of [o, n]) if (v.err) return { ok: false, msg: v.err }; if (o.empty || n.empty) return { ok: false, incomplete: true };
      const both = s.rpOu === "y" && s.rpNu === "y";
      const hr = val(s.rpH, 0, 24, L("Годин на день", "Hours a day"), both), d = val(s.rpD, 0, 31, L("Днів на місяць", "Days a month"), true), q = val(s.rpQ, 1, 1000, L("Скільки штук", "How many"), true), pr = val(s.rpPr, 0, 1e9, L("Ціна", "Price"), true), t = tariff();
      for (const v of [hr, d, q, pr, t]) if (v.err) return { ok: false, msg: v.err }; if (!both && hr.empty) return { ok: false, incomplete: true };
      const days = d.empty ? 30 : d.v, qty = q.empty ? 1 : q.v, tar = t.empty ? null : t.v, money = tar !== null;
      const yearOf = (v, u) => (u === "y" ? v * qty : (v / 1000) * hr.v * days * 12 * qty);
      const yo = yearOf(o.v, s.rpOu), yn = yearOf(n.v, s.rpNu), save = yo - yn, saveM = money ? save * tar : 0;
      const line = (v, u, y) => (u === "y" ? W.fmt(v, 0) + L(" кВт·год/рік", " kWh/yr") + (qty > 1 ? " × " + qty : "") : W.fmt(v / 1000, 3) + L(" кВт × ", " kW × ") + W.fmt(hr.v, 2) + L(" год × ", " h × ") + days + L(" дн. × 12", " days × 12") + (qty > 1 ? " × " + qty : "")) + " = " + kwh(y);
      const steps = [{ t: L("Старий за рік", "Old, a year"), l: [line(o.v, s.rpOu, yo)] }, { t: L("Новий за рік", "New, a year"), l: [line(n.v, s.rpNu, yn)] }, { t: L("Економія", "Savings"), l: [kwh(yo) + " − " + kwh(yn) + " = " + kwh(save)].concat(money ? [kwh(save) + " × " + m2(tar) + " = " + m2(saveM) + L(" на рік", " a year")] : []).concat(money && pr.v > 0 && saveM > 0 ? [m0(pr.v) + " ÷ " + m2(saveM) + " × 12 = " + months((pr.v / saveM) * 12)] : []) }];
      const tiles = [{ k: L("Старий за рік", "Old, a year"), v: kwh(yo) + (money ? " · " + m0(yo * tar) : "") }, { k: L("Новий за рік", "New, a year"), v: kwh(yn) + (money ? " · " + m0(yn * tar) : "") }, { k: L("Менше споживання", "Less energy"), v: yo > 0 ? pct((save / yo) * 100) : "—" }];
      if (money && pr.v > 0 && saveM > 0) tiles.push({ k: L("Окупиться за", "Pays off in"), v: months((pr.v / saveM) * 12) });
      const notes = [];
      if (save < 0) notes.push(box(esc, L("Новий прилад споживає більше за старий.", "The new appliance uses more than the old one."), L("Увага.", "Note.")));
      if (!money) notes.push(box(esc, L("Вкажіть тариф, щоб побачити економію в грошах і окупність.", "Enter the price per kWh to see the savings in money and the payback.")));
      const parts = [{ name: L("Старий", "Old"), v: yo, c: "#d85a30", lab: kwh(yo) }, { name: L("Новий", "New"), v: yn, c: "#1d9e75", lab: kwh(yn) }];
      const bars = '<div class="el__bars">' + parts.map((p) => '<div class="el__bar"><span class="el__barL">' + esc(p.name) + '</span><span class="el__barT"><i style="width:' + (Math.max(yo, yn) > 0 ? (p.v / Math.max(yo, yn)) * 100 : 0).toFixed(1) + "%;background:" + p.c + '"></i></span><span class="el__barV">' + esc(p.lab) + "</span></div>").join("") + "</div>";
      const copy = L("Економія: ", "Savings: ") + kwh(save) + L(" на рік", " a year") + (money ? ", " + m0(saveM) : "") + (money && pr.v > 0 && saveM > 0 ? "\n" + L("Окупиться за ", "Pays off in ") + months((pr.v / saveM) * 12) : "");
      return { ok: true, expr: (s.rpOu === "y" ? W.fmt(o.v, 0) + L(" кВт·год/рік", " kWh/yr") : W.fmt(o.v, 0) + L(" Вт", " W")) + " → " + (s.rpNu === "y" ? W.fmt(n.v, 0) + L(" кВт·год/рік", " kWh/yr") : W.fmt(n.v, 0) + L(" Вт", " W")), head: money ? [L("економія на рік", "saved a year"), m0(saveM)] : [L("економія на рік", "saved a year"), kwh(save)], headSub: money ? kwh(save) + L(" на рік · ", " a year · ") + m2(saveM / 12) + L(" на місяць", " a month") : L("вкажіть тариф, щоб побачити суму", "enter the price to see the amount"), subRaw: true, afterHead: bars, tiles, extraHtml: notes.join(""), steps, note: "", copyText: copy };
    },
    reset(h) { S.rp = Object.assign({}, DEF.rp); paint("rp", h.el); },
    fill(h) { S.rp = Object.assign({}, DEF.rp, { rpO: "60", rpN: "8", rpH: "5", rpQ: "6", rpPr: IS_EN ? "18" : "600" }); TAR = IS_EN ? "0.17" : "4.32"; exampleIn(); paint("rp", h.el); },
    share(p, h) { readS("rp", h.el); IDS.rp.forEach((id) => { const v = String(S.rp[id] || "").replace(/[\s ]/g, ""); if (v && v !== DEF.rp[id]) p.set(id, v.slice(0, 16)); }); shareCT(p); },
    apply(qs, h) { IDS.rp.forEach((id) => { if (qs.has(id)) S.rp[id] = qs.get(id).slice(0, 16); }); ["rpOu", "rpNu"].forEach((id) => { if (!["w", "y"].includes(S.rp[id])) S.rp[id] = "w"; }); applyCT(qs); paint("rp", h.el); }
  };

  // ====================== 4. Зарядна станція / павербанк ======================
  const bt = {
    key: "bt", type: "custom", req: () => ["btC"], nameUk: "Зарядна станція", nameEn: "Power station",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("btC", L("Ємність батареї", "Battery capacity"), iu(inp("btC", "1 024", 9), sel("btCu", [["wh", L("Вт·год", "Wh")], ["mah", L("мА·год", "mAh")]]))) + fld("btV", L("Напруга батареї, В", "Battery voltage, V"), inp("btV", "3,7", 5)) +
        fld("btE", L("Корисна частка (ККД), %", "Usable share (efficiency), %"), inp("btE", "85", 5)) + fld("btMax", L("Макс. потужність виходу, Вт", "Max output power, W"), inp("btMax", L("необов'язково", "optional"), 7)) + "</div>" +
        '<div class="ph__sub">' + L("Що живити", "What to power") + '</div><div class="el__rows" id="btRows"></div>' + addBar("bt") + curTar("bt") +
        hint(L("Ємність зарядної станції вказують у Вт·год, павербанка — у мА·год: для нього потрібна ще напруга елементів, зазвичай 3,7 В. Частину енергії забирають інвертор і перетворювачі, тому корисна частка — орієнтовно 80–90 %. Холодильник працює циклами, тож у середньому бере менше за паспортну потужність.", "A power station's capacity is given in Wh, a power bank's in mAh: for it you also need the cell voltage, usually 3.7 V. The inverter and converters take part of the energy, so the usable share is roughly 80–90%. A fridge works in cycles, so on average it draws less than its rated power."));
      VIS.bt = () => { el("btVW").style.display = el("btCu").value === "mah" ? "" : "none"; };
      RELABEL.bt = () => relTar(el, "bt");
      paint("bt", el); renderRows("bt", h); bindRows("bt", h); wire("bt", h);
    },
    calc(h) {
      const { el, esc } = h; readS("bt", el); const s = S.bt;
      const c = val(s.btC, 0, 1e7, L("Ємність", "Capacity")); if (c.err) return { ok: false, msg: c.err }; if (c.empty) return { ok: false, incomplete: true };
      const mah = s.btCu === "mah", v = val(s.btV, 0.5, 60, L("Напруга", "Voltage"), !mah), e = val(s.btE, 10, 100, L("Корисна частка", "Usable share"), true), mx = val(s.btMax, 0, 1e5, L("Макс. потужність", "Max power"), true), t = tariff();
      for (const x of [v, e, mx, t]) if (x.err) return { ok: false, msg: x.err };
      const volt = mah ? (v.empty ? 3.7 : v.v) : 0, wh = mah ? (c.v * volt) / 1000 : c.v, eff = e.empty ? 85 : e.v, usable = (wh * eff) / 100;
      const items = [];
      for (let i = 0; i < s.rows.length; i++) { const r = s.rows[i], n = rowName(r, i); if (!String(r.p || "").trim()) continue; const p = val(r.p, 0, 1e5, n + L(", потужність", ", power")); if (p.err) return { ok: false, msg: p.err }; const q = val(r.q, 1, 100, n + L(", штук", ", qty"), true); if (q.err) return { ok: false, msg: q.err }; items.push({ name: n, w: p.v * (q.empty ? 1 : q.v), i }); }
      const load = items.reduce((a, it) => a + it.w, 0), tar = t.empty ? null : t.v;
      const steps = [{ t: L("Ємність у Вт·год", "Capacity in Wh"), l: [mah ? W.fmt(c.v, 0) + L(" мА·год × ", " mAh × ") + W.fmt(volt, 2) + L(" В ÷ 1000 = ", " V ÷ 1000 = ") + W.fmt(wh, 1) + L(" Вт·год", " Wh") : W.fmt(wh, 0) + L(" Вт·год", " Wh")] }, { t: L("Корисна енергія", "Usable energy"), l: [W.fmt(wh, 1) + " × " + W.fmt(eff, 0) + " % = " + W.fmt(usable, 1) + L(" Вт·год", " Wh")] }];
      const tiles = [{ k: L("Ємність", "Capacity"), v: W.fmt(wh, wh >= 100 ? 0 : 1) + L(" Вт·год", " Wh") }, { k: L("Корисна енергія", "Usable energy"), v: W.fmt(usable, usable >= 100 ? 0 : 1) + L(" Вт·год", " Wh") }];
      if (tar !== null) tiles.push({ k: L("Повна зарядка з мережі", "Full charge from the grid"), v: "≈ " + m2((wh / 1000) * tar) });
      const notes = [];
      if (mx.v > 0 && load > mx.v) notes.push(box(esc, L("Навантаження " + W.fmt(load, 0) + " Вт більше за максимальну потужність виходу " + W.fmt(mx.v, 0) + " Вт: станція вимкнеться або не запустить прилади. Увімкніть менше приладів одночасно.", "The load of " + W.fmt(load, 0) + " W is above the max output of " + W.fmt(mx.v, 0) + " W: the station will shut down or not start the devices. Run fewer devices at once."), L("Перевантаження.", "Overload.")));
      notes.push(box(esc, L("Це оцінка: реальний час залежить від стану батареї, температури, ККД інвертора й того, як прилад споживає енергію. Чайник, праску чи обігрівач на 2 кВт більшість станцій не потягне або розрядиться за лічені хвилини.", "This is an estimate: real time depends on the battery's condition, temperature, inverter efficiency and how the device draws power. Most stations cannot run a 2 kW kettle, iron or heater, or drain within minutes.")));
      if (tar !== null) notes.push(box(esc, L("Вартість зарядки — без втрат на заряджання, тож з мережі піде трохи більше.", "The charging cost excludes charging losses, so the grid supplies a little more.")));
      let head, headSub, extra = "";
      if (load > 0) {
        const hrs = usable / load;
        steps.push({ t: L("Час роботи", "Runtime"), l: [W.fmt(usable, 1) + L(" Вт·год ÷ ", " Wh ÷ ") + W.fmt(load, 0) + L(" Вт = ", " W = ") + hm(hrs)] });
        head = [L("пропрацює", "will run"), "≈ " + hm(hrs)]; headSub = L("навантаження ", "load ") + W.fmt(load, 0) + L(" Вт", " W");
        tiles.unshift({ k: L("Навантаження", "Load"), v: W.fmt(load, 0) + L(" Вт", " W") });
        if (items.length > 1) extra = '<div class="ph__sub">' + L("Якщо живити лише один прилад", "If you power only one device") + "</div>" + UI.list([L("Прилад", "Device"), L("Потужність", "Power"), L("Пропрацює", "Runs for")], items.map((it) => ({ cells: [{ t: it.name, cls: "is-first" }, W.fmt(it.w, 0) + L(" Вт", " W"), it.w > 0 ? "≈ " + hm(usable / it.w) : "—"] })), { w: "minmax(0, 1.5fr) minmax(0, .8fr) minmax(0, 1.1fr)" });
      } else {
        head = [L("корисна енергія", "usable energy"), W.fmt(usable, usable >= 100 ? 0 : 1) + L(" Вт·год", " Wh")]; headSub = L("додайте прилади, щоб побачити час роботи", "add devices to see the runtime");
      }
      const copy = L("Батарея: ", "Battery: ") + W.fmt(wh, 0) + L(" Вт·год", " Wh") + (load > 0 ? "\n" + L("Навантаження: ", "Load: ") + W.fmt(load, 0) + L(" Вт", " W") + "\n" + L("Пропрацює: ≈ ", "Runs for: ≈ ") + hm(usable / load) : "");
      return { ok: true, expr: W.fmt(wh, 0) + L(" Вт·год · ККД ", " Wh · efficiency ") + W.fmt(eff, 0) + " %", head, headSub, subRaw: true, tiles, extraHtml: extra + notes.join(""), steps, note: "", copyText: copy };
    },
    reset(h) { S.bt = Object.assign({}, DEF.bt, { rows: [emptyBt()] }); paint("bt", h.el); renderRows("bt", h); },
    fill(h) { S.bt = Object.assign({}, DEF.bt, { btC: "1024", btMax: "1800", rows: ["rt", "lp", "led"].map((k) => { const a = BT.find((x) => x[0] === k); return { n: nm(a), p: a[3], q: k === "led" ? "2" : "1" }; }) }); TAR = IS_EN ? "0.17" : "4.32"; exampleIn(); paint("bt", h.el); renderRows("bt", h); },
    share(p, h) { readS("bt", h.el); IDS.bt.forEach((id) => { const v = String(S.bt[id] || "").replace(/[\s ]/g, ""); if (v && v !== DEF.bt[id]) p.set(id, v.slice(0, 16)); }); p.set("rows", S.bt.rows.map((r) => encRow([r.n, r.p, r.q])).join("|")); shareCT(p); },
    apply(qs, h) { IDS.bt.forEach((id) => { if (qs.has(id)) S.bt[id] = qs.get(id).slice(0, 16); }); if (!["wh", "mah"].includes(S.bt.btCu)) S.bt.btCu = "wh"; if (qs.has("rows")) S.bt.rows = qs.get("rows").split("|").slice(0, MAX_ROWS).map((r) => { const [n, p, q] = decRow(r); return { n, p, q }; }); applyCT(qs); paint("bt", h.el); renderRows("bt", h); }
  };

  return { modes: [ap, mt, rp, bt], exactNote: false, onReset() { S.ap.rows = [emptyAp(), emptyAp()]; S.mt = Object.assign({}, DEF.mt); S.rp = Object.assign({}, DEF.rp); S.bt = Object.assign({}, DEF.bt, { rows: [emptyBt()] }); TAR = ""; } };
});
