/* iban-calc.js — калькулятор перевірки IBAN (ISO 13616, контроль за модулем 97): перевірка, скласти IBAN, перевірка списку.
   Залежить від iban-data.js (window.Ib). Номери рахунків не надсилаються, не потрапляють у посилання й аналітику (noShare). */
PhysCalc.start(({ L }) => {
  const I = window.Ib, UI = window.PhysUI, IS_EN = L(false, true);
  const MAX_LINES = 300;

  // ----- назви країн (Intl), банки -----
  let DN = null; try { DN = new Intl.DisplayNames([IS_EN ? "en" : "uk"], { type: "region" }); } catch (e) { DN = null; }
  const cName = (cc) => { let n = ""; try { n = DN ? DN.of(cc) : ""; } catch (e) { n = ""; } return n && n !== cc ? n : cc; };
  const ALIAS = { 322001: "monobank" };
  // АТ "БАНК "ГРАНТ" → АТ «БАНК «ГРАНТ»»: лапка після пробілу чи на початку відкриває, решта закривають, незакриті дописуються в кінці
  const quotesUa = (s) => { let t = s.replace(/(^|[\s(])"/g, "$1«").replace(/"/g, "»"); const d = (t.match(/«/g) || []).length - (t.match(/»/g) || []).length; return d > 0 ? t + "»".repeat(d) : t; };
  const bankOf = (mfo) => {
    const own = I.B[mfo], par = !own && I.BR[mfo] ? I.BR[mfo] : null, b = own || (par ? I.B[par] : null);
    if (!b) return null;
    const m = par || mfo, name = (IS_EN ? b[1] || b[0] : quotesUa(b[0])) + (ALIAS[m] ? " (" + ALIAS[m] + ")" : "");
    return { name, live: b[2] === 0, since: b[2] === 0 ? "" : b[2], treasury: !!b[3], branch: !!par };
  };

  // ----- формат BBAN: "6n,19c" → [[6,"n"],[19,"c"]] -----
  const FMT = {}; Object.keys(I.REG).forEach((cc) => { FMT[cc] = I.REG[cc].split(",").map((p) => [Number(p.slice(0, -1)), p.slice(-1)]); });
  const bbanLen = (cc) => FMT[cc].reduce((a, p) => a + p[0], 0);
  const TYPE_TX = { n: L("цифри", "digits"), a: L("великі латинські літери", "capital Latin letters"), c: L("латинські літери або цифри", "Latin letters or digits") };
  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  const fmtTx = (cc) => FMT[cc].map(([n, t]) => n + " " + (IS_EN ? (t === "n" ? (n === 1 ? "digit" : "digits") : t === "a" ? (n === 1 ? "letter" : "letters") : (n === 1 ? "letter or digit" : "letters or digits")) : t === "n" ? pl(n, "цифра", "цифри", "цифр") : t === "a" ? pl(n, "літера", "літери", "літер") : pl(n, "літера чи цифра", "літери чи цифри", "літер чи цифр"))).join(" + ");
  const okType = (ch, t) => (t === "n" ? /[0-9]/.test(ch) : t === "a" ? /[A-Z]/.test(ch) : /[A-Z0-9]/.test(ch));

  // ----- нормалізація: прибираємо пробіли й роздільники, кирилиця-двійники → латиниця (із позначкою) -----
  const CYR = { "А": "A", "В": "B", "Е": "E", "К": "K", "М": "M", "Н": "H", "О": "O", "Р": "P", "С": "C", "Т": "T", "У": "Y", "Х": "X", "І": "I", "Ї": "I", "Ј": "J", "Ѕ": "S" };
  const norm = (raw) => {
    let s = String(raw || "").trim().replace(/^IBAN[\s:：-]*/i, "");
    const cyr = [], bad = []; let out = "";
    for (const ch of s) {
      if (/[\s\-._/   ]/.test(ch)) continue;
      let c = ch.toUpperCase();
      if (CYR[c]) { cyr.push({ pos: out.length + 1, ch }); c = CYR[c]; }
      else if (!/[A-Z0-9]/.test(c)) bad.push({ pos: out.length + 1, ch });
      out += c;
    }
    return { s: out, cyr, bad };
  };
  const group4 = (s) => s.replace(/(.{4})/g, "$1 ").trim();

  // ----- модуль 97 -----
  const toDigits = (s) => s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  const mod97 = (digits) => { let r = 0; for (let i = 0; i < digits.length; i += 7) r = Number(String(r) + digits.slice(i, i + 7)) % 97; return r; };
  const checkFor = (cc, bban) => String(98 - mod97(toDigits(bban + cc + "00"))).padStart(2, "0");

  // ----- аналіз одного IBAN -----
  const analyze = (raw) => {
    const n = norm(raw), s = n.s, errs = [], r = { s, cyr: n.cyr, errs, ok: false };
    if (!s) { r.empty = true; return r; }
    if (n.bad.length) { errs.push(L("Недопустимі символи: ", "Invalid characters: ") + n.bad.slice(0, 3).map((b) => "«" + b.ch + "»" + L(" на позиції ", " at position ") + b.pos).join(", ") + L(". IBAN складається лише з латинських літер і цифр.", ". An IBAN has only Latin letters and digits.")); return r; }
    if (s.length < 5) { errs.push(L("Занадто короткий номер: IBAN має щонайменше 15 символів.", "The number is too short: an IBAN has at least 15 characters.")); return r; }
    const cc = s.slice(0, 2), cd = s.slice(2, 4); r.cc = cc; r.cd = cd;
    if (!/^[A-Z]{2}$/.test(cc)) { errs.push(L("Перші два символи — код країни латинськими літерами (UA, PL, DE…), а тут «", "The first two characters are the country code in Latin letters (UA, PL, DE…), but here they are “") + cc + L("».", "”.")); return r; }
    if (!FMT[cc]) { r.noCountry = true; errs.push(L("Код «", "The code “") + cc + L("» (", "” (") + cName(cc) + L(") не використовується в IBAN: такої країни немає в реєстрі IBAN.", ") is not used in IBANs: this country is not in the IBAN registry.")); return r; }
    r.country = cName(cc);
    if (!/^[0-9]{2}$/.test(cd)) errs.push(L("Символи 3–4 — контрольні цифри, а тут «", "Characters 3–4 are check digits, but here they are “") + cd + L("».", "”."));
    const need = 4 + bbanLen(cc); r.need = need;
    const bban = s.slice(4); r.bban = bban;
    r.lenOk = s.length === need; r.fmtOk = r.lenOk;
    if (s.length !== need) {
      const d = s.length - need;
      errs.push(L("Для країни ", "An IBAN from ") + r.country + L(" IBAN має ", " has ") + need + L(" символів, а введено ", " characters, but there are ") + s.length + " (" + (d > 0 ? L("на " + d + " більше", d + " too many") : L("бракує " + -d, (-d) + " missing")) + ").");
    } else {
      // позиції, що не відповідають формату країни
      const miss = []; let pos = 4;
      FMT[cc].forEach(([len, t]) => { for (let i = 0; i < len; i++, pos++) { const ch = s[pos]; if (!okType(ch, t)) miss.push({ p: pos + 1, ch, t }); } });
      if (miss.length) {
        r.fmtOk = false;
        const tip = (m) => (m.t === "n" && m.ch === "O" ? L(" — схоже на літеру O замість нуля", " — looks like the letter O instead of zero") : m.t === "n" && (m.ch === "I" || m.ch === "L") ? L(" — схоже на літеру замість одиниці", " — looks like a letter instead of one") : "");
        errs.push(L("Не той тип символу: ", "Wrong kind of character: ") + miss.slice(0, 3).map((m) => L("позиція ", "position ") + m.p + " «" + m.ch + "» (" + L("мають бути ", "expected ") + TYPE_TX[m.t] + ")" + tip(m)).join("; ") + (miss.length > 3 ? L(" і ще ", " and ") + (miss.length - 3) + L("", " more") : "") + ".");
      }
    }
    if (/^[0-9]{2}$/.test(cd) && /^[A-Z0-9]+$/.test(bban) && bban.length) {
      r.digits = toDigits(bban + cc + cd); r.rest = mod97(r.digits); r.fix = checkFor(cc, bban);
      r.sumOk = r.rest === 1 && cd !== "00" && cd !== "01" && cd !== "99";
      if (!r.sumOk && !errs.length) errs.push(L("Контрольна сума не сходиться: остача від ділення на 97 дорівнює ", "The checksum does not match: the remainder after dividing by 97 is ") + r.rest + L(", а має бути 1. Найімовірніше, в номері помилка в одній із цифр або дві сусідні цифри переставлено місцями.", ", but it must be 1. Most likely one digit is wrong or two neighbouring digits are swapped."));
    }
    if (cc === "UA" && bban.length >= 6 && /^[0-9]{6}$/.test(bban.slice(0, 6))) { r.mfo = bban.slice(0, 6); r.acc = bban.slice(6); r.bank = bankOf(r.mfo); }
    if (n.cyr.length) errs.unshift(L("У номері є кириличні літери: ", "The number contains Cyrillic letters: ") + n.cyr.slice(0, 3).map((c) => "«" + c.ch + "»" + L(" на позиції ", " at position ") + c.pos).join(", ") + L(". Банк такий IBAN не прийме: потрібні латинські.", ". A bank will not accept such an IBAN: Latin letters are needed."));
    r.ok = !errs.length && r.sumOk === true;
    // літера O/I/L замість цифри: якщо після заміни на 0/1 номер сходиться — підказуємо
    if (!r.ok && FMT[cc] && /[OIL]/.test(s.slice(4))) { const t = s.slice(0, 4) + s.slice(4).replace(/O/g, "0").replace(/[IL]/g, "1"); if (t.length === r.need && /^[0-9]{2}$/.test(cd) && mod97(toDigits(t.slice(4) + cc + cd)) === 1) r.olFix = t; }
    r.okAfterFix = n.cyr.length > 0 && errs.length === 1 && r.sumOk === true;
    return r;
  };

  // ----- спільні шматки розмітки -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '">' + label + "</label>" + inner + "</div>";
  const txt = (id, ph, max, mode) => '<input class="ph__input ib__mono" id="' + id + '" type="text" inputmode="' + (mode || "text") + '" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="' + max + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong, cls) => '<div class="ph__hintbox ph__mt12' + (cls ? " " + cls : "") + '">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const PRIV = L("Перевірка відбувається у вашому браузері: номер нікуди не надсилається й не потрапляє в посилання чи аналітику.", "The check runs in your browser: the number is not sent anywhere and does not go into links or analytics.");
  const LIMIT = L("Калькулятор перевіряє, чи номер складено правильно (країна, довжина, формат і контрольні цифри). Він не бачить, чи рахунок існує і кому належить, тож перед платежем звіряйте отримувача.", "The calculator checks that the number is built correctly (country, length, format and check digits). It cannot see whether the account exists or who owns it, so check the recipient before paying.");
  const NAT = L("У деяких країнах у самому номері рахунку є ще національні контрольні цифри; їх калькулятор не перевіряє.", "Some countries also have national check digits inside the account number; the calculator does not check them.");

  // кольоровий розбір: країна · контрольні цифри · банк · рахунок
  const partsHtml = (esc, cc, cd, bban, mfoLen) => {
    const b = mfoLen ? bban.slice(0, mfoLen) : "", a = mfoLen ? bban.slice(mfoLen) : bban;
    const seg = (cls, t) => (t ? '<span class="ib__p ib__p--' + cls + '">' + esc(t) + "</span>" : "");
    const lg = (cls, t) => '<span class="ib__lgI"><i class="ib__dot ib__p--' + cls + '"></i>' + esc(t) + "</span>";
    return '<div class="ib__parts">' + seg("cc", cc) + seg("cd", cd) + seg("bk", b) + seg("ac", a) + '</div><div class="ib__lg">' + lg("cc", L("країна", "country")) + lg("cd", L("контрольні цифри", "check digits")) + (mfoLen ? lg("bk", L("МФО банку", "bank code (MFO)")) + lg("ac", L("номер рахунку", "account number")) : lg("ac", "BBAN — " + L("код банку й рахунок", "bank code and account"))) + "</div>";
  };
  const bankText = (r) => (r.bank ? r.bank.name : L("немає в довіднику НБУ", "not in the NBU directory"));
  const bankBoxes = (esc, r) => {
    if (!r.mfo) return "";
    if (!r.bank) return box(esc, L("МФО " + r.mfo + " немає в довіднику банків НБУ станом на " + I.DATE + ". Перевірте цифри 5–10 номера: найчастіше помилка саме тут.", "MFO " + r.mfo + " is not in the NBU bank directory as of " + I.DATE + ". Check characters 5–10 of the number: this is where mistakes are most common."), L("Невідомий банк.", "Unknown bank."), "ib__warn");
    if (!r.bank.live) return box(esc, L("Банк ліквідується (з " + r.bank.since + "), рахунки в ньому вже не обслуговуються. Попросіть в отримувача нові реквізити.", "The bank is in liquidation (since " + r.bank.since + "), its accounts are no longer serviced. Ask the recipient for new details."), L("Увага.", "Note."), "ib__warn");
    if (r.bank.treasury) return box(esc, L("Це рахунок у Казначействі: так сплачують податки, збори й державні послуги. Номер рахунку отримувача беріть лише з офіційних реквізитів установи.", "This is a Treasury account, used for taxes, fees and state services. Take the recipient's account number only from the institution's official details."), L("Казначейство.", "Treasury."));
    return "";
  };
  const algoSteps = (cc, cd, bban, r) => {
    const moved = bban + cc + cd, letters = (cc + bban).replace(/[^A-Z]/g, "");
    const map = [...new Set(letters.split(""))].map((c) => c + " = " + (c.charCodeAt(0) - 55)).join(", ");
    return [
      { t: L("Переставляємо перші 4 символи в кінець", "Move the first 4 characters to the end"), l: [moved] },
      { t: L("Замінюємо літери числами (A = 10, B = 11, …, Z = 35)", "Replace letters with numbers (A = 10, B = 11, …, Z = 35)"), l: [map ? map : L("літер немає", "no letters"), r.digits] },
      { t: L("Ділимо на 97 й дивимось остачу", "Divide by 97 and take the remainder"), l: [L("остача = ", "remainder = ") + r.rest + (r.sumOk ? L(" → правильно (має бути 1)", " → correct (it must be 1)") : L(" → неправильно (має бути 1)", " → wrong (it must be 1)"))] }
    ];
  };

  // ===== 1. Перевірка =====
  const chk = {
    key: "chk", type: "custom", req: () => ["ibI"], nameUk: "Перевірка", nameEn: "Check",
    build(body, x, h) {
      body.innerHTML = '<div class="ph__vars">' + fld("ibI", L("IBAN", "IBAN"), txt("ibI", L("UA00 0000 0000 0000 0000 0000 0000 0", "DE00 0000 0000 0000 0000 00"), 80), true) + "</div>" +
        hint(L("Вставте номер як є: з пробілами чи без, великими чи малими літерами. Калькулятор перевірить країну, довжину, формат і контрольні цифри, а для українського IBAN покаже банк за МФО (довідник НБУ на " + I.DATE + ").", "Paste the number as it is: with or without spaces, in capital or small letters. The calculator checks the country, length, format and check digits, and for a Ukrainian IBAN shows the bank by its MFO code (NBU directory as of " + I.DATE + ")."));
      h.el("ibI").addEventListener("input", h.maybeCalc);
    },
    calc(h) {
      const { el, esc } = h, r = analyze(el("ibI").value);
      if (r.empty) return { ok: false, incomplete: true };
      const show = group4(r.s);
      const tiles = [];
      if (r.country) tiles.push({ k: L("Країна", "Country"), v: r.country + " (" + r.cc + ")" });
      if (r.need) tiles.push({ k: L("Довжина", "Length"), v: r.s.length + L(" з ", " of ") + r.need });
      if (r.rest !== undefined) tiles.push({ k: L("Контрольні цифри", "Check digits"), v: r.sumOk ? r.cd + " ✓" : r.fmtOk && !r.cyr.length ? r.cd + L(" → мали б бути ", " → should be ") + r.fix : r.cd + " ✗" });
      if (r.mfo) tiles.push({ k: L("Банк", "Bank"), v: bankText(r) });
      const errHtml = r.errs.map((e) => '<div class="ph__hintbox ph__mt12 ib__err"><b>' + esc(L("Помилка.", "Error.")) + "</b> " + esc(e) + "</div>").join("");
      const olHtml = r.olFix ? box(esc, L("Якщо замінити літеру O на нуль (а I чи L — на одиницю), номер правильний: ", "If the letter O is replaced with zero (and I or L with one), the number is correct: ") + group4(r.olFix) + ".", L("Виправлення.", "Fix.")) : "";
      const fixHtml = r.okAfterFix ? box(esc, L("Якщо замінити кириличні літери латинськими, номер правильний: ", "If the Cyrillic letters are replaced with Latin ones, the number is correct: ") + show + ".", L("Виправлення.", "Fix.")) : "";
      const sumHint = r.rest !== undefined && !r.sumOk && r.fmtOk && !r.cyr.length ? box(esc, L("Якщо решта номера правильна, контрольні цифри мали б бути " + r.fix + ". Але частіше помиляються в самому номері рахунку, тому краще перепитайте реквізити.", "If the rest of the number is right, the check digits would be " + r.fix + ". But mistakes are more often in the account number itself, so it is better to ask for the details again."), L("Підказка.", "Hint.")) : "";
      const parts = r.country && r.bban ? '<div class="ph__sub">' + L("З чого складається номер", "What the number is made of") + "</div>" + partsHtml(esc, r.cc, r.cd, r.bban, r.mfo ? 6 : 0) : "";
      const kv = [];
      if (r.need) kv.push([L("Формат", "Format"), r.need + L(" символів: 2 літери + 2 цифри + ", " characters: 2 letters + 2 digits + ") + fmtTx(r.cc)]);
      if (r.mfo) kv.push([L("МФО банку", "Bank code (MFO)"), r.mfo + (r.bank && r.bank.branch ? L(" — код регіонального підрозділу банку", " — a regional branch code of the bank") : "")]);
      if (r.acc) kv.push([L("Номер рахунку", "Account number"), r.acc + (/^0+[1-9A-Z]/.test(r.acc) ? L(" (без нулів попереду: ", " (without leading zeros: ") + r.acc.replace(/^0+/, "") + ")" : "")]);
      const kvHtml = kv.length ? '<dl class="ib__kv">' + kv.map(([a, b]) => "<dt>" + esc(a) + "</dt><dd>" + esc(b) + "</dd>").join("") + "</dl>" : "";
      const steps = r.rest !== undefined ? algoSteps(r.cc, r.cd, r.bban, r) : [];
      const verdict = r.ok ? L("правильний", "valid") : L("з помилкою", "invalid");
      const copy = "IBAN: " + show + " — " + verdict + (r.mfo ? "\n" + L("Банк: ", "Bank: ") + bankText(r) : "") + (r.errs.length ? "\n" + r.errs.join("\n") : "");
      return {
        ok: true, expr: show, head: [L("перевірка IBAN", "IBAN check"), r.ok ? L("Правильний ✓", "Valid ✓") : L("Неправильний ✗", "Invalid ✗")],
        headSub: r.ok ? L("країна, довжина, формат і контрольні цифри збігаються", "country, length, format and check digits match") : L("знайдено помилок: ", "errors found: ") + r.errs.length, subRaw: true,
        tiles,
        extraHtml: errHtml + olHtml + fixHtml + (r.olFix ? "" : sumHint) + bankBoxes(esc, r) + parts + kvHtml + box(esc, LIMIT, L("Що перевіряється.", "What is checked.")) + (r.cc && r.cc !== "UA" ? box(esc, NAT) : "") + box(esc, PRIV),
        steps, note: "", copyText: copy
      };
    },
    reset(h) { h.el("ibI").value = ""; },
    fill(h) { h.el("ibI").value = IS_EN ? "GB29 NWBK 6016 1331 9268 19" : "UA22 3052 9900 0002 6001 2345 6789 0"; },
    share() {}, apply() {}
  };

  // ===== 2. Скласти IBAN =====
  const MK_LIST = Object.keys(FMT).filter((c) => c !== "RU").sort((a, b) => (!IS_EN && a === "UA" ? -1 : !IS_EN && b === "UA" ? 1 : cName(a).localeCompare(cName(b), IS_EN ? "en" : "uk")));
  const DEF_C = IS_EN ? "GB" : "UA";
  const mkUi = (h) => { const ua = h.el("mkC").value === "UA"; h.el("mkMW").style.display = ua ? "" : "none"; h.el("mkAW").style.display = ua ? "" : "none"; h.el("mkBW").style.display = ua ? "none" : ""; const cc = h.el("mkC").value; h.el("mkBL").textContent = "BBAN — " + fmtTx(cc) + " (" + bbanLen(cc) + ")"; mkBank(h); };
  const mkBank = (h) => { const m = h.el("mkM").value.replace(/\D/g, ""), o = h.el("mkMB"); if (m.length !== 6) { o.textContent = ""; return; } const b = bankOf(m); o.textContent = b ? b.name + (b.live ? "" : L(" — у ліквідації", " — in liquidation")) : L("Немає в довіднику НБУ", "Not in the NBU directory"); o.classList.toggle("ib__bn--bad", !b || !b.live); };
  const mk = {
    key: "mk", type: "custom", req: (h) => (h && h.el && h.el("mkC") && h.el("mkC").value !== "UA" ? ["mkB"] : ["mkM", "mkA"]), nameUk: "Скласти IBAN", nameEn: "Build an IBAN",
    build(body, x, h) {
      const opts = MK_LIST.map((c) => '<option value="' + c + '">' + cName(c) + " (" + c + ")</option>").join("");
      body.innerHTML = '<div class="ph__vars ib__vars">' + fld("mkC", L("Країна", "Country"), '<select class="ph__unit ph__unit--wide" id="mkC" aria-label="' + L("Країна", "Country") + '">' + opts + "</select>", true) +
        fld("mkM", L("МФО банку (6 цифр)", "Bank code, MFO (6 digits)"), txt("mkM", "305299", 6, "numeric") + '<div class="ib__bn" id="mkMB" aria-live="polite"></div>') +
        fld("mkA", L("Номер рахунку (до 19 знаків)", "Account number (up to 19 characters)"), txt("mkA", "26001234567890", 19)) +
        '<div class="ph__var ph__var--full" id="mkBW"><label class="ph__label" for="mkB" id="mkBL">BBAN</label>' + txt("mkB", "", 40) + "</div></div>" +
        hint(L("Для України IBAN складається з МФО банку й номера рахунку: якщо номер коротший за 19 знаків, попереду додаються нулі. Для інших країн введіть BBAN — національний номер рахунку разом із кодом банку.", "A Ukrainian IBAN is made of the bank's MFO code and the account number; a number shorter than 19 characters is padded with zeros in front. For other countries enter the BBAN, the national account number with the bank code."));
      h.el("mkC").value = DEF_C;
      ["mkM", "mkA", "mkB"].forEach((id) => h.el(id).addEventListener("input", () => { if (id === "mkM") mkBank(h); h.maybeCalc(); }));
      h.el("mkC").addEventListener("change", () => { mkUi(h); h.maybeCalc(); });
      mkUi(h);
    },
    calc(h) {
      const { el, esc } = h, cc = el("mkC").value; let bban = "", mfo = "", acc = "";
      if (cc === "UA") {
        mfo = el("mkM").value.replace(/\s/g, ""); acc = norm(el("mkA").value).s;
        if (!mfo && !acc) return { ok: false, incomplete: true };
        if (!/^[0-9]{6}$/.test(mfo)) return { ok: false, msg: L("МФО — рівно 6 цифр.", "The MFO code is exactly 6 digits.") };
        if (!acc) return { ok: false, incomplete: true };
        if (!/^[A-Z0-9]{1,19}$/.test(acc)) return { ok: false, msg: L("Номер рахунку — до 19 латинських літер чи цифр.", "The account number is up to 19 Latin letters or digits.") };
        bban = mfo + acc.padStart(19, "0");
      } else {
        const n = norm(el("mkB").value); bban = n.s;
        if (!bban) return { ok: false, incomplete: true };
        if (n.bad.length || n.cyr.length) return { ok: false, msg: L("BBAN — лише латинські літери й цифри.", "The BBAN has only Latin letters and digits.") };
        if (bban.length !== bbanLen(cc)) return { ok: false, msg: L("Для країни " + cName(cc) + " BBAN має " + bbanLen(cc) + " символів (" + fmtTx(cc) + "), а введено " + bban.length + ".", "A BBAN from " + cName(cc) + " has " + bbanLen(cc) + " characters (" + fmtTx(cc) + "), but there are " + bban.length + ".") };
        let pos = 0; for (const [len, t] of FMT[cc]) { for (let i = 0; i < len; i++, pos++) if (!okType(bban[pos], t)) return { ok: false, msg: L("Символ " + (pos + 1) + " BBAN «" + bban[pos] + "»: тут мають бути ", "BBAN character " + (pos + 1) + " “" + bban[pos] + "”: expected ") + TYPE_TX[t] + "." }; }
      }
      const cd = checkFor(cc, bban), iban = cc + cd + bban, r = analyze(iban);
      const steps = [{ t: L("Ставимо 00 замість контрольних цифр і переставляємо код країни в кінець", "Put 00 as the check digits and move the country code to the end"), l: [bban + cc + "00"] },
        { t: L("Замінюємо літери числами (A = 10, …, Z = 35)", "Replace letters with numbers (A = 10, …, Z = 35)"), l: [toDigits(bban + cc + "00")] },
        { t: L("Контрольні цифри = 98 − остача від ділення на 97", "Check digits = 98 − remainder after dividing by 97"), l: ["98 − " + mod97(toDigits(bban + cc + "00")) + " = " + cd] }];
      const tiles = [{ k: L("Країна", "Country"), v: cName(cc) + " (" + cc + ")" }, { k: L("Контрольні цифри", "Check digits"), v: cd }, { k: L("Довжина", "Length"), v: String(iban.length) }];
      if (cc === "UA") tiles.push({ k: L("Банк", "Bank"), v: bankText(r) });
      const elec = '<div class="ph__sub">' + L("Для вставлення в платіжку (без пробілів)", "For pasting into a payment form (no spaces)") + '</div><div class="ib__elec ib__mono">' + esc(iban) + "</div>";
      return {
        ok: true, expr: cName(cc) + (cc === "UA" ? ", " + L("МФО ", "MFO ") + mfo : ""), head: [L("ваш IBAN", "your IBAN"), group4(iban)], headSub: L("перевірено: остача від ділення на 97 дорівнює 1", "checked: the remainder after dividing by 97 is 1"), subRaw: true, tiles,
        extraHtml: elec + bankBoxes(esc, r) + '<div class="ph__sub">' + L("З чого складається номер", "What the number is made of") + "</div>" + partsHtml(esc, cc, cd, bban, cc === "UA" ? 6 : 0) +
          box(esc, L("Складений IBAN правильний за формою, але номер рахунку видає банк. Перед тим як надсилати реквізити, звірте IBAN із випискою чи застосунком банку.", "The IBAN is correct in form, but the account number is issued by the bank. Before sending your details, compare the IBAN with your bank statement or app."), L("Важливо.", "Important.")) + (cc !== "UA" ? box(esc, NAT) : "") + box(esc, PRIV),
        steps, note: "", copyText: iban
      };
    },
    reset(h) { h.el("mkC").value = DEF_C; ["mkM", "mkA", "mkB"].forEach((id) => (h.el(id).value = "")); mkUi(h); },
    fill(h) { if (IS_EN) { h.el("mkC").value = "DE"; h.el("mkB").value = "370400440532013000"; } else { h.el("mkC").value = "UA"; h.el("mkM").value = "305299"; h.el("mkA").value = "26001234567890"; } mkUi(h); },
    share() {}, apply() {}
  };

  // ===== 3. Список =====
  const list = {
    key: "list", type: "custom", req: () => ["lsT"], nameUk: "Список", nameEn: "List",
    build(body, x, h) {
      body.innerHTML = '<div class="ph__vars"><div class="ph__var ph__var--full" id="lsTW"><label class="ph__label" for="lsT">' + L("IBAN, по одному в рядку (до " + MAX_LINES + ")", "IBANs, one per line (up to " + MAX_LINES + ")") + '</label><textarea class="ph__input ph__textarea ib__mono" id="lsT" rows="7" maxlength="20000" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="UA22 3052 9900 0002 6001 2345 6789 0&#10;PL61 1090 1014 0000 0712 1981 2874" aria-label="lsT"></textarea></div></div>' +
        hint(L("Зручно, щоб перевірити реквізити з таблиці чи листа перед масовою виплатою. Порожні рядки пропускаються.", "Handy for checking details from a spreadsheet or email before a bulk payment. Empty lines are skipped."));
      h.el("lsT").addEventListener("input", h.maybeCalc);
    },
    calc(h) {
      const { el, esc } = h, lines = el("lsT").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!lines.length) return { ok: false, incomplete: true };
      if (lines.length > MAX_LINES) return { ok: false, msg: L("Не більше " + MAX_LINES + " рядків за раз.", "No more than " + MAX_LINES + " lines at a time.") };
      const res = lines.map((ln) => analyze(ln)), good = res.filter((r) => r.ok).length, bad = res.length - good;
      const reason = (r) => (!r.ok && r.fmtOk && !r.cyr.length && !r.olFix && r.rest !== undefined && !r.sumOk ? L("контрольна сума не сходиться", "the checksum does not match") : r.ok ? (r.bank && !r.bank.live ? L("правильний, але банк ліквідується", "valid, but the bank is in liquidation") : r.mfo && !r.bank ? L("правильний, МФО немає в довіднику", "valid, MFO not in the directory") : L("правильний", "valid")) : r.okAfterFix ? L("кирилиця замість латиниці", "Cyrillic instead of Latin letters") : r.olFix ? L("літера O замість нуля (чи I/L замість 1)", "the letter O instead of zero (or I/L instead of 1)") : r.errs[0] || L("помилка", "error"));
      const short = (t) => (t.length > 140 ? t.slice(0, 137) + "…" : t);
      const st = (r) => (r.ok ? ((r.bank && !r.bank.live) || (r.mfo && !r.bank) ? "ib__st--warn" : "ib__st--ok") : "ib__st--bad");
      const rows = res.map((r, i) => ({ cells: [String(i + 1), { t: group4(r.s).slice(0, 48), cls: "ib__mono" }, { t: (r.ok ? "✓ " : "✗ ") + short(reason(r)), cls: st(r) }, r.mfo ? bankText(r) : r.country || ""] }));
      const tbl = UI.list(["№", "IBAN", L("Результат", "Result"), L("Банк / країна", "Bank / country")], rows, { w: "34px minmax(0, 1.6fr) minmax(0, 1.4fr) minmax(0, 1.1fr)" });
      const copy = res.map((r, i) => group4(r.s) + "\t" + (r.ok ? "OK" : L("ПОМИЛКА", "ERROR")) + "\t" + reason(r) + (r.mfo ? "\t" + bankText(r) : "")).join("\n");
      return {
        ok: true, expr: L("рядків: ", "lines: ") + res.length, head: [L("правильних", "valid"), good + L(" з ", " of ") + res.length], headSub: bad ? L("з помилками: ", "with errors: ") + bad : L("помилок не знайдено", "no errors found"), subRaw: true,
        tiles: [{ k: L("Правильних", "Valid"), v: String(good) }, { k: L("З помилками", "With errors"), v: String(bad) }],
        extraHtml: '<div class="ph__sub">' + L("Результат по кожному рядку", "Result for each line") + "</div>" + tbl + box(esc, L("Щоб побачити розбір і підказку для конкретного номера, вставте його на вкладці «Перевірка».", "To see the breakdown and a hint for a particular number, paste it on the Check tab.")) + box(esc, PRIV),
        steps: [], note: "", copyText: copy
      };
    },
    reset(h) { h.el("lsT").value = ""; },
    fill(h) {
      h.el("lsT").value = (IS_EN
        ? ["GB29 NWBK 6016 1331 9268 19", "DE89 3704 0044 0532 0130 00", "PL61 1090 1014 0000 0712 1981 2874", "FR14 2004 1010 0505 0001 3M02 606", "DE89 3704 0044 0532 0130 01", "NL91 ABNA 0417 1643", "UA22 3052 9900 0002 6001 2345 6789 0"]
        : ["UA22 3052 9900 0002 6001 2345 6789 0", "UA22 3052 9900 0002 6001 2345 6788 0", "UА22 3052 9900 0002 6001 2345 6789 0", "UA22 3052 9900 0002 6001 2345 6789", "UA42 3802 3600 0002 6001 2345 6789 0", "PL61 1090 1014 0000 0712 1981 2874", "DE89 3704 0044 0532 0130 00"]).join("\n");
    },
    share() {}, apply() {}
  };

  return { modes: [chk, mk, list], exactNote: false, noShare: true };
});
