/* names-calc.js — генератор логінів (з імені чи з випадкових слів) і генератор ніків (п'ятьма мовами з перекладом кожного ніка); на сторінці працює один режим, який задає data-gen на #ph (lg чи nk); залежить від km-data.js, pw-data.js, pw-names.js. Ім'я нікуди не надсилається й не потрапляє в посилання */
PhysCalc.start(({ L }) => {
  const P = window.Pw, N = window.PwNames, IS_EN = L(false, true);
  const host = document.getElementById("ph"), ONLY = host ? host.dataset.gen : "";
  const DEF = {
    lg: { name: "", words: "2", sep: "_", digits: "2", max: "20", count: "6", lang: "en" },
    nk: { lang: IS_EN ? "en" : "uk", script: "cyr", diac: "keep", tr: true, theme: "all", struct: "an", style: "camel", digits: "0", max: "20", count: "3" }
  };
  const F = {
    lg: [["plName", "name"], ["plWords", "words"], ["plSep", "sep"], ["plDig", "digits"], ["plMax", "max"], ["plCnt", "count"]].concat(IS_EN ? [] : [["plLang", "lang"]]),
    nk: [["pkTheme", "theme"], ["pkStruct", "struct"], ["pkStyle", "style"], ["pkDig", "digits"], ["pkMax", "max"], ["pkCnt", "count"], ["pkLang", "lang"], ["pkScript", "script"], ["pkDiac", "diac"]]
  };
  const S = { list: [], tr: [] };
  const LC = { uk: "UA", en: "EN", fr: "FR", de: "DE", es: "ES" };
  const LN = { uk: L("Українська", "Ukrainian"), en: L("Англійська", "English"), fr: L("Французька", "French"), de: L("Німецька", "German"), es: L("Іспанська", "Spanish") };
  // прапорці SVG (емодзі-прапорці Windows не показує); англійська — прапор Великої Британії
  const FLAG = {
    uk: '<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice"><rect width="3" height="1" fill="#0057b7"/><rect y="1" width="3" height="1" fill="#ffd700"/></svg>',
    en: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><rect width="60" height="30" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></svg>',
    fr: '<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice"><rect width="1" height="2" fill="#0055a4"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ef4135"/></svg>',
    de: '<svg viewBox="0 0 5 3" preserveAspectRatio="xMidYMid slice"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
    es: '<svg viewBox="0 0 3 2" preserveAspectRatio="xMidYMid slice"><rect width="3" height="2" fill="#aa151b"/><rect y="0.5" width="3" height="1" fill="#f1bf00"/></svg>'
  };
  Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); });

  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '">' + label + "</label>" + inner + "</div>";
  const sel = (id, opts) => '<select class="ph__unit ph__unit--wide" id="' + id + '" aria-label="' + id + '">' + opts.map(([v, t]) => '<option value="' + v + '">' + t + "</option>").join("") + "</select>";
  const inp = (id, ph, max, mode) => '<input class="ph__input" id="' + id + '" type="text" inputmode="' + (mode || "numeric") + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="' + (max || 4) + '" placeholder="' + ph + '" aria-label="' + id + '">';
  const togGrp = (title, items, st) => '<div class="ph__togGrp ph__mt12"><div class="ph__togTitle">' + title + '</div><div class="ph__togs">' + items.map(([k, t]) => '<button type="button" class="ph__tog" data-k="' + k + '" aria-pressed="' + (st[k] ? "true" : "false") + '"><i class="ph__togBox" aria-hidden="true"></i><span>' + t + "</span></button>").join("") + "</div></div>";
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong) => '<div class="ph__hintbox ph__mt12">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const num = (s, min, max) => { const t = String(s).trim(); if (!/^\d+$/.test(t)) return null; const v = Number(t); return v < min || v > max ? null : v; };

  // ----- стан і поля -----
  const readS = (mk, el) => { F[mk].forEach(([id, key]) => { if (el(id)) S[mk][key] = el(id).value; }); };
  const paint = (mk, el, body) => {
    F[mk].forEach(([id, key]) => { if (el(id)) el(id).value = S[mk][key]; });
    body.querySelectorAll("button.ph__tog").forEach((b) => b.setAttribute("aria-pressed", S[mk][b.dataset.k] ? "true" : "false"));
  };
  function wire(mk, body, h, ids) {
    curBody = body; body._pw = { mk, h };
    if (!body._pwBound) {
      body._pwBound = true;
      body.addEventListener("click", (e) => { const b = e.target.closest("button.ph__tog"); if (!b || !body._pw) return; const cur = body._pw, on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); S[cur.mk][b.dataset.k] = on; cur.h.maybeCalc(); });
    }
    ids.forEach((id) => { const e = h.el(id); if (!e) return; const f = () => { readS(mk, h.el); h.maybeCalc(); }; e.addEventListener("input", f); e.addEventListener("change", f); });
  }
  let curBody = null; const bodyOf = () => curBody;
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e2) { return false; }
    }
  }
  function resultHandlers(h) {
    const rb = h.el("result"); if (rb._pwBound) return; rb._pwBound = true;
    rb.addEventListener("click", (e) => {
      const cp = e.target.closest(".pw__cp");
      if (cp) { const s = S.list[Number(cp.dataset.i)]; if (s === undefined) return; copyText(s).then((ok) => { const old = cp.textContent; cp.textContent = ok ? L("Скопійовано", "Copied") : L("Не вийшло", "Failed"); if (ok) cp.classList.add("pw__ok"); setTimeout(() => { cp.textContent = old; cp.classList.remove("pw__ok"); }, 1300); }); return; }
      const tb = e.target.closest(".pw__tr");
      if (tb) { const row = S.tr[Number(tb.dataset.i)], it = row && row[Number(tb.dataset.j)]; if (!it) return; copyText(it[1]).then((ok) => { const b = tb.querySelector("b"), old = b.innerHTML; b.textContent = ok ? "✓" : "×"; b.classList.add("pw__flag--st"); tb.classList.toggle("pw__ok", ok); setTimeout(() => { b.innerHTML = old; b.classList.remove("pw__flag--st"); tb.classList.remove("pw__ok"); }, 1300); }); }
    });
  }

  // ----- відображення -----
  // tr — переклади: для кожного ніка список [мова, нік]; клацання по перекладу копіює його
  const trHtml = (esc, row, i) => '<div class="pw__trs">' + row.map(([l, t], j) => '<button type="button" class="pw__tr" data-i="' + i + '" data-j="' + j + '" title="' + LN[l] + L(" — копіювати", " — copy") + '" aria-label="' + LN[l] + ": " + esc(t).replace(/"/g, "&quot;") + L(", копіювати", ", copy") + '"><b class="pw__flag" aria-hidden="true">' + FLAG[l] + "</b><span>" + esc(t) + "</span></button>").join("") + "</div>";
  const rowsHtml = (esc, list, secret, tr) => '<div class="pw__list">' + list.map((s, i) => '<div class="pw__row' + (tr ? " pw__row--tr" : "") + '">' + '<span class="pw__nm">' + esc(s) + "</span>" + '<button type="button" class="ph__mini pw__cp" data-i="' + i + '">' + L("Копіювати", "Copy") + "</button>" + (tr ? trHtml(esc, tr[i], i) : "") + "</div>").join("") + "</div>";

  // ====================== логіни ======================
  const DIG_OPTS = [["0", L("Без цифр", "No digits")], ["2", L("2 цифри", "2 digits")], ["3", L("3 цифри", "3 digits")], ["4", L("4 цифри", "4 digits")]];
  const NAME_ERR = { name: L("У полі імені немає літер чи цифр.", "The name field has no letters or digits."), maxlen: L("Жоден варіант не вкладається у максимальну довжину: збільште її або зменште кількість слів чи цифр.", "No option fits the maximum length: raise it or reduce the words or digits.") };
  const lg = {
    key: "lg", type: "custom", req: () => [], nameUk: "Логіни", nameEn: "Usernames",
    build(body, x, h) {
      const { el } = h;
      body.innerHTML = '<div class="ph__vars">' + fld("plName", L("Ім'я та прізвище (необов'язково)", "First and last name (optional)"), inp("plName", L("Олег Махновець", "Oleh Makhnovets"), 60, "text"), true) +
        fld("plWords", L("Слів у логіні", "Words in the username"), sel("plWords", [["1", L("Одне слово", "One word")], ["2", L("Два слова", "Two words")], ["3", L("Три слова", "Three words")]])) + fld("plSep", L("Роздільник", "Separator"), sel("plSep", [["", L("Без роздільника", "No separator")], [".", L("Крапка (.)", "Period (.)")], ["_", L("Підкреслення (_)", "Underscore (_)")], ["-", L("Дефіс (-)", "Hyphen (-)")]])) +
        fld("plDig", L("Цифри в кінці", "Digits at the end"), sel("plDig", DIG_OPTS)) + fld("plMax", L("Макс. довжина (6–32)", "Max length (6–32)"), inp("plMax", "20", 2)) + fld("plCnt", L("Скільки варіантів (1–20)", "How many (1–20)"), inp("plCnt", "6", 2)) +
        (IS_EN ? "" : fld("plLang", L("Слова для логіна", "Words for the username"), sel("plLang", [["en", L("Англійські слова", "English words")], ["uk", L("Українські слова латиницею", "Ukrainian words in Latin letters")]]), true)) + "</div>" +
        hint(L("Якщо ввести ім'я, логіни складаються з нього: oleh.makhnovets, o.makhnovets, makhnovets_oleh. Кирилиця транслітерується за правилами КМУ 2010. Без імені логіни складаються з випадкових слів, наприклад quiet_river42. Ім'я нікуди не надсилається.", "If you enter a name, the usernames are built from it: oleh.makhnovets, o.makhnovets, makhnovets_oleh. Without a name they are made of random words, for example quiet_river42. The name is not sent anywhere."));
      paint("lg", el, body); wire("lg", body, h, F.lg.map((f) => f[0])); resultHandlers(h);
    },
    calc(h) {
      const { el, esc } = h; readS("lg", el); const s = S.lg;
      const mx = num(s.max, 6, 32); if (mx === null) return { ok: false, msg: L("Максимальна довжина: від 6 до 32.", "Maximum length: from 6 to 32.") };
      const cnt = num(s.count, 1, 20); if (cnt === null) return { ok: false, msg: L("Кількість варіантів: від 1 до 20.", "Number of options: from 1 to 20.") };
      const r = N.logins({ lang: IS_EN ? "en" : s.lang, theme: "all", words: Number(s.words), sep: s.sep, digits: Number(s.digits), max: mx, count: cnt, name: s.name });
      if (r.err) return { ok: false, msg: NAME_ERR[r.err] };
      S.list = r.list; const lens = r.list.map((x) => x.length), byName = !!s.name.trim();
      const steps = [
        { t: L("Як складено", "How it is built"), l: [byName ? L("з ім'я та прізвища: повне ім'я, ініціал і прізвище, прізвище й ім'я у вибраному роздільнику", "from the first and last name: full name, initial and surname, surname and name with the chosen separator") : L("з випадкових слів (", "from random words (") + s.words + L(")", ")") + (Number(s.digits) ? " + " + s.digits + L(" випадкові цифри", " random digits") : "")] },
        { t: L("Кількість варіантів", "Number of options"), l: ["≈ " + P.fmtCount(r.space)], note: r.short ? L("Різних варіантів за такими умовами менше, ніж ви просили: додайте цифри чи слова.", "There are fewer distinct options with these settings than you asked for: add digits or words.") : "" },
        { t: L("Випадковість", "Randomness"), l: [L("Слова й цифри обираються через crypto.getRandomValues без зсуву за модулем.", "Words and digits are picked with crypto.getRandomValues without modulo bias.")] }
      ];
      return { ok: true, expr: (byName ? L("з імені", "from a name") : L("з випадкових слів", "from random words")) + " · " + L("макс. довжина ", "max length ") + mx, head: [L("логінів", "usernames"), String(r.list.length)], headSub: L("можливих варіантів: ≈ ", "possible options: ≈ ") + P.fmtCount(r.space), subRaw: true, afterHead: rowsHtml(esc, r.list, false), tiles: [{ k: L("Довжина", "Length"), v: Math.min(...lens) === Math.max(...lens) ? String(lens[0]) : Math.min(...lens) + "–" + Math.max(...lens) }, { k: L("Варіантів", "Options"), v: "≈ " + P.fmtCount(r.space) }], extraHtml: box(esc, L("Логін — не секрет, але й не пароль: не вставляйте в нього пароль чи особисті дані, яких не хочете показувати. Перевірте, чи логін вільний і чи сервіс дозволяє крапки, підкреслення й дефіси та яка в нього довжина.", "A username is not a secret but not a password either: do not put a password or private data in it. Check whether the username is free and whether the service allows periods, underscores and hyphens and what length it accepts.")), steps, note: "", copyText: r.list.join("\n"), resText: "" };
    },
    reset(h) { S.lg = Object.assign({}, DEF.lg); paint("lg", h.el, bodyOf(h, "plName")); },
    fill(h) { S.lg = Object.assign({}, DEF.lg, { name: L("Олег Махновець", "Oleh Makhnovets"), sep: ".", digits: "0", count: "5" }); paint("lg", h.el, bodyOf(h, "plName")); },
    share() {}, apply() {}
  };

  // ====================== ніки ======================
  const nk = {
    key: "nk", type: "custom", req: () => [], nameUk: "Ніки", nameEn: "Nicknames",
    build(body, x, h) {
      const { el } = h;
      const langs = IS_EN ? [["en", "English"], ["fr", "French"], ["de", "German"], ["es", "Spanish"], ["uk", "Ukrainian"]] : [["uk", "Українська"], ["en", "Англійська"], ["fr", "Французька"], ["de", "Німецька"], ["es", "Іспанська"]];
      body.innerHTML = '<div class="ph__vars">' + fld("pkLang", L("Мова ніка", "Nickname language"), sel("pkLang", langs)) +
        fld("pkScript", L("Письмо", "Script"), sel("pkScript", [["cyr", L("Кирилицею", "Cyrillic")], ["lat", L("Латиницею", "Latin letters")]])) +
        fld("pkDiac", L("Діакритика", "Accents"), sel("pkDiac", [["keep", L("Залишити (é, ü, ñ)", "Keep (é, ü, ñ)")], ["plain", L("Прибрати (e, ue, n)", "Remove (e, ue, n)")]])) +
        fld("pkTheme", L("Тема", "Theme"), sel("pkTheme", [["all", L("Усі теми", "All themes")], ["animals", L("Тварини", "Animals")], ["nature", L("Природа", "Nature")], ["space", L("Космос", "Space")], ["fantasy", L("Фентезі й міфи", "Fantasy and myths")], ["history", L("Історія", "History")], ["tech", L("Технології", "Technology")]])) +
        fld("pkStruct", L("З чого складається", "Structure"), sel("pkStruct", [["an", L("Прикметник + іменник", "Adjective + noun")], ["n", L("Лише іменник", "Noun only")], ["nn", L("Два іменники", "Two nouns")]])) +
        fld("pkStyle", L("Вигляд", "Style"), sel("pkStyle", [["camel", L("З великих літер разом", "CamelCase together")], ["spaced", L("З пробілами", "With spaces")], ["snake", "snake_case"], ["lower", L("Малими літерами разом", "lowercase together")]])) +
        fld("pkDig", L("Цифри в кінці", "Digits at the end"), sel("pkDig", DIG_OPTS)) + fld("pkMax", L("Макс. довжина (8–30)", "Max length (8–30)"), inp("pkMax", "20", 2)) + fld("pkCnt", L("Скільки варіантів (1–3)", "How many (1–3)"), inp("pkCnt", "3", 1)) + "</div>" +
        togGrp(L("Переклад", "Translation"), [["tr", L("Показувати переклад іншими мовами", "Show translations into other languages")]], S.nk) +
        hint(L("Нік складається зі слів нашого словника, а прикметник узгоджується з родом іменника в кожній мові: Тиха Сова — Silent Owl — Chouette Silencieuse — Stille Eule — Lechuza Silenciosa. Українські слова латиницею транслітеруються за правилами КМУ 2010. Клацніть переклад, щоб скопіювати його.", "A nickname is made of words from our dictionary, and the adjective agrees with the noun’s gender in each language: Silent Owl — Chouette Silencieuse — Stille Eule — Lechuza Silenciosa. Click a translation to copy it."));
      paint("nk", el, body); wire("nk", body, h, F.nk.map((f) => f[0])); resultHandlers(h);
      const sync = () => { const v = el("pkLang").value; el("pkScriptW").style.display = v === "uk" ? "" : "none"; el("pkDiacW").style.display = v === "fr" || v === "de" || v === "es" ? "" : "none"; };
      sync(); el("pkLang").addEventListener("change", sync);
    },
    calc(h) {
      const { el, esc } = h; readS("nk", el); const s = S.nk;
      const mx = num(s.max, 8, 30); if (mx === null) return { ok: false, msg: L("Максимальна довжина: від 8 до 30.", "Maximum length: from 8 to 30.") };
      const cnt = num(s.count, 1, 3); if (cnt === null) return { ok: false, msg: L("Кількість варіантів: від 1 до 3.", "Number of options: from 1 to 3.") };
      const lang = N.LANGS.includes(s.lang) ? s.lang : IS_EN ? "en" : "uk", r = N.nicks({ lang, script: s.script, plain: s.diac === "plain", theme: s.theme, struct: s.struct, style: s.style, digits: Number(s.digits), max: mx, count: cnt, tr: !!s.tr });
      if (r.err) return { ok: false, msg: NAME_ERR.maxlen };
      S.list = r.list; S.tr = r.tr || []; const lens = r.list.map((x) => x.length);
      const steps = [
        { t: L("Слова", "Words"), l: [L("Слова беруться з нашого словника п'ятьма мовами: ", "Words come from our dictionary in five languages: ") + N.ADJ.length + L(" прикметників і ", " adjectives and ") + N.NOUNS.animals.length + L(" іменників у кожній темі", " nouns in each theme")], note: L("Прикметник узгоджується з родом іменника; у французькій та іспанській він зазвичай стоїть після іменника.", "The adjective agrees with the noun’s gender; in French and Spanish it usually comes after the noun.") },
        { t: L("Кількість варіантів", "Number of options"), l: ["≈ " + P.fmtCount(r.space)], note: r.short ? L("Різних варіантів за такими умовами менше, ніж ви просили: послабте довжину чи додайте цифри.", "There are fewer distinct options with these settings than you asked for: relax the length or add digits.") : "" },
        { t: L("Випадковість", "Randomness"), l: [L("Слова й цифри обираються через crypto.getRandomValues без зсуву за модулем.", "Words and digits are picked with crypto.getRandomValues without modulo bias.")] }
      ];
      return { ok: true, expr: L("макс. довжина ", "max length ") + mx, head: [L("ніків", "nicknames"), String(r.list.length)], headSub: L("можливих варіантів: ≈ ", "possible options: ≈ ") + P.fmtCount(r.space), subRaw: true, afterHead: rowsHtml(esc, r.list, false, r.tr), tiles: [{ k: L("Довжина", "Length"), v: Math.min(...lens) === Math.max(...lens) ? String(lens[0]) : Math.min(...lens) + "–" + Math.max(...lens) }, { k: L("Варіантів", "Options"), v: "≈ " + P.fmtCount(r.space) }], extraHtml: box(esc, L("Нік — це псевдонім для ігор, форумів і соцмереж. Подібний нік може бути зайнятий: перевірте його на потрібному сервісі й не вказуйте в ніку особисті дані. Переклад зроблено за нашим словником слово в слово: це гра слів, а не літературний переклад.", "A nickname is an alias for games, forums and social networks. A similar one may be taken: check it on the service you need and do not put personal data in it. Translations follow our dictionary word for word: it is wordplay, not a literary translation.")), steps, note: "", copyText: r.list.map((x, i) => (r.tr ? x + " (" + r.tr[i].map(([l, t]) => LC[l] + ": " + t).join(", ") + ")" : x)).join("\n"), resText: "" };
    },
    reset(h) { S.nk = Object.assign({}, DEF.nk); paint("nk", h.el, bodyOf(h, "pkTheme")); },
    fill(h) { S.nk = Object.assign({}, DEF.nk, { theme: "animals" }); paint("nk", h.el, bodyOf(h, "pkTheme")); },
    share() {}, apply() {}
  };
  const all = { lg, nk }, list = all[ONLY] ? [all[ONLY]] : [lg, nk];
  return { modes: list, exactNote: false, noShare: true, autoStart: true, onReset() { Object.keys(DEF).forEach((k) => { S[k] = Object.assign({}, DEF[k]); }); S.list = []; S.tr = []; } };
});
