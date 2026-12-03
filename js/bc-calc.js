/* bc-calc.js — країна за штрихкодом (префікси GS1): перевірка коду, список, довідник префіксів, сканування камерою.
   Таблиця префіксів — з gs1.org/standards/id-keys/company-prefix (звірено 03.12.2026).
   Сканер (js/bc-scan.js) підвантажується лише після натискання «Сканувати камерою». */
(function () {
  const SCAN_SRC = ((document.currentScript && document.currentScript.src) || "/js/bc-calc.js").replace("bc-calc.js", "bc-scan.js");

PhysCalc.start(({ L }) => {
  const UI = window.PhysUI, IS_EN = L(false, true);
  const MAX_LINES = 300;

  // ----- префікси GS1: "від-до ключ назва організації" (ключ — код країни ISO або особливий тип) -----
  const RAW = `001-019 US GS1 US
020-029 R Restricted Circulation Numbers within a geographic region (MO defined)
030-039 US GS1 US
040-049 RC GS1 Restricted Circulation Numbers within a company
050-059 USR GS1 US reserved for future use
060-139 US GS1 US
200-299 R Restricted Circulation Numbers within a geographic region (MO defined)
300-379 FR GS1 France
380 BG GS1 Bulgaria
381 XK GS1 Kosovo
383 SI GS1 Slovenija
385 HR GS1 Croatia
387 BA GS1 BIH (Bosnia-Herzegovina)
389 ME GS1 Montenegro
400-440 DE GS1 Germany
450-459 JP GS1 Japan
460-469 RU GS1 Russia
470 KG GS1 Kyrgyzstan
471 TW GS1 Chinese Taipei
474 EE GS1 Estonia
475 LV GS1 Latvia
476 AZ GS1 Azerbaijan
477 LT GS1 Lithuania
478 UZ GS1 Uzbekistan
479 LK GS1 Sri Lanka
480 PH GS1 Philippines
481 BY GS1 Belarus
482 UA GS1 Ukraine
483 TM GS1 Turkmenistan
484 MD GS1 Moldova
485 AM GS1 Armenia
486 GE GS1 Georgia
487 KZ GS1 Kazakstan
488 TJ GS1 Tajikistan
489 HK GS1 Hong Kong, China
490-499 JP GS1 Japan
500-509 GB GS1 UK
520-521 GR GS1 Association Greece
528 LB GS1 Lebanon
529 CY GS1 Cyprus
530 AL GS1 Albania
531 MK GS1 Macedonia
535 MT GS1 Malta
539 IE GS1 Ireland
540-549 BELU GS1 Belgium & Luxembourg
560 PT GS1 Portugal
569 IS GS1 Iceland
570-579 DK GS1 Denmark
590 PL GS1 Poland
594 RO GS1 Romania
599 HU GS1 Hungary
600-601 ZA GS1 South Africa
603 GH GS1 Ghana
604 SN GS1 Senegal
605 UG GS1 Uganda
606 AO GS1 Angola
607 OM GS1 Oman
608 BH GS1 Bahrain
609 MU GS1 Mauritius
610 FUT Managed by GS1 Global Office for future MO
611 MA GS1 Morocco
613 DZ GS1 Algeria
614 FUT Managed by GS1 Global Office for future MO
615 NG GS1 Nigeria
616 KE GS1 Kenya
617 CM GS1 Cameroon
618 CI GS1 Côte d'Ivoire
619 TN GS1 Tunisia
620 TZ GS1 Tanzania
621 SY GS1 Syria
622 EG GS1 Egypt
623 FUT Managed by GS1 Global Office for future MO
624 LY GS1 Libya
625 JO GS1 Jordan
626 IR GS1 Iran
627 KW GS1 Kuwait
628 SA GS1 Saudi Arabia
629 AE GS1 Emirates
630 QA GS1 Qatar
631 NA GS1 Namibia
632 RW GS1 Rwanda
640-649 FI GS1 Finland
680-681 CN GS1 China
690-699 CN GS1 China
700-709 NO GS1 Norway
729 IL GS1 Israel
730-739 SE GS1 Sweden
740 GT GS1 Guatemala
741 SV GS1 El Salvador
742 HN GS1 Honduras
743 NI GS1 Nicaragua
744 CR GS1 Costa Rica
745 PA GS1 Panama
746 DO GS1 Republica Dominicana
750 MX GS1 Mexico
754-755 CA GS1 Canada
758 FUT Managed by GS1 Global Office for future MO
759 VE GS1 Venezuela
760-769 CH GS1 Switzerland
770-771 CO GS1 Colombia
773 UY GS1 Uruguay
775 PE GS1 Peru
777 BO GS1 Bolivia
778-779 AR GS1 Argentina
780 CL GS1 Chile
784 PY GS1 Paraguay
786 EC GS1 Ecuador
789-790 BR GS1 Brasil
800-839 IT GS1 Italy
840-849 ES GS1 Spain
850 CU GS1 Cuba
858 SK GS1 Slovakia
859 CZ GS1 Czech
860 RS GS1 Serbia
865 MN GS1 Mongolia
867 KP GS1 North Korea
868-869 TR GS1 Türkiye
870-879 NL GS1 Netherlands
880-881 KR GS1 South Korea
883 MM GS1 Myanmar
884 KH GS1 Cambodia
885 TH GS1 Thailand
887 LA GS1 Laos
888 SG GS1 Singapore
890 IN GS1 India
893 VN GS1 Vietnam
894 FUT Managed by GS1 Global Office for future MO
896 PK GS1 Pakistan
899 ID GS1 Indonesia
900-919 AT GS1 Austria
930-939 AU GS1 Australia
940-949 NZ GS1 New Zealand
950 GO GS1 Global Office
951 GM Global Office - General Manager Number
952 DEMO Used for demonstrations and examples of the GS1 system
955 MY GS1 Malaysia
958 MO GS1 Macau, China
960-969 G8 Global Office - GTIN-8
977 ISSN Serial publications (ISSN)
978-979 ISBN Bookland (ISBN)
980 REF Refund receipts
981-983 CPC GS1 coupon identification for common currency areas
990-999 CPN GS1 coupon identification`;
  const ROWS = RAW.split("\n").map((ln) => { const m = ln.match(/^(\d{3})(?:-(\d{3}))? (\S+) (.+)$/); return { a: Number(m[1]), b: Number(m[2] || m[1]), k: m[3], org: m[4] }; });
  const rowOf = (p3) => ROWS.find((r) => p3 >= r.a && p3 <= r.b) || null;

  // ----- назви країн (Intl) і особливих діапазонів -----
  let DN = null; try { DN = new Intl.DisplayNames([IS_EN ? "en" : "uk"], { type: "region" }); } catch (e) { DN = null; }
  const cName = (cc) => { let n = ""; try { n = DN ? DN.of(cc) : ""; } catch (e) { n = ""; } return n && n !== cc ? n : cc; };
  const SPEC = {
    BELU: [L("Бельгія й Люксембург", "Belgium and Luxembourg"), ""],
    R: [L("Внутрішній код магазину", "In-store code"), L("Такі коди видає сам магазин чи мережа або GS1 країни для обігу всередині країни: так позначають вагові товари, товари з ціною в коді, власну фасовку. Країну за таким кодом не визначити.", "These codes are issued by a store or chain, or by the national GS1 office for use inside one country: weighed items, codes with the price inside, own packing. They do not point to a country.")],
    R8: [L("Внутрішній код магазину (RCN-8)", "In-store code (RCN-8)"), L("8-значні коди, що починаються з 0 чи 2, — внутрішні номери компанії чи магазину. Країну за таким кодом не визначити.", "8-digit codes starting with 0 or 2 are internal numbers of a company or store. They do not point to a country.")],
    RC: [L("Внутрішній код компанії", "Internal company code"), L("Цей діапазон GS1 відвела для номерів, які компанія використовує всередині себе. Країну за таким кодом не визначити.", "GS1 set this range aside for numbers a company uses internally. They do not point to a country.")],
    USR: [L("Резерв GS1 US", "Reserved by GS1 US"), L("GS1 US тримає цей діапазон у резерві на майбутнє, товарних кодів у ньому поки немає.", "GS1 US keeps this range for future use; there are no product codes in it yet.")],
    FUT: [L("Резерв GS1", "Reserved by GS1"), L("Префікс зарезервований центральним офісом GS1 для майбутньої національної організації.", "The prefix is held by GS1 Global Office for a future national organisation.")],
    GO: [L("Центральний офіс GS1", "GS1 Global Office"), L("Префікс центрального офісу GS1, а не окремої країни.", "This prefix belongs to GS1 Global Office, not to a country.")],
    GM: [L("Номери для RFID-міток (EPC)", "Numbers for RFID tags (EPC)"), L("Цей префікс використовують для номерів у системі RFID-міток EPC, а не для товарів на полиці.", "This prefix is used for numbers in the EPC RFID tag scheme, not for products on a shelf.")],
    DEMO: [L("Демонстраційний код", "Demonstration code"), L("Префікс 952 GS1 відвела для прикладів і демонстрацій. На справжніх товарах його не має бути.", "GS1 set prefix 952 aside for examples and demonstrations. It should not appear on real products.")],
    G8: [L("Короткий код GTIN-8 від GS1", "GTIN-8 from GS1 Global Office"), L("Діапазон 960–969 центральний офіс GS1 використовує для 8-значних кодів.", "GS1 Global Office uses the 960–969 range for 8-digit codes.")],
    ISSN: [L("Журнал чи газета (ISSN)", "Magazine or newspaper (ISSN)"), L("Префікс 977 позначає періодичні видання. Країну видання за ним не визначити.", "Prefix 977 marks periodicals. It does not show the country of publication.")],
    ISBN: [L("Книга (ISBN)", "Book (ISBN)"), L("Префікси 978 і 979 позначають книги. Мову чи країну видання показують наступні цифри ISBN, а не префікс.", "Prefixes 978 and 979 mark books. The language or country of the publisher is in the next digits of the ISBN, not in the prefix.")],
    REF: [L("Квитанція на повернення", "Refund receipt"), L("Префікс 980 використовують для квитанцій на повернення грошей, наприклад з автоматів прийому тари.", "Prefix 980 is used for refund receipts, for example from bottle return machines.")],
    CPC: [L("Купон (зона спільної валюти)", "Coupon (common currency area)"), L("Префікси 981–983 — купони GS1 для зон зі спільною валютою.", "Prefixes 981–983 are GS1 coupons for common currency areas.")],
    CPN: [L("Купон GS1", "GS1 coupon"), L("Коди, що починаються з 99, — купони, а не товари.", "Codes starting with 99 are coupons, not products.")],
    NONE: [L("Префікс не призначено", "Prefix not assigned"), L("Цього префікса немає в таблиці GS1: центральний офіс GS1 тримає його в резерві. Можливо, в коді помилка.", "This prefix is not in the GS1 table: GS1 Global Office keeps it in reserve. The code may contain a mistake.")]
  };
  const isCountry = (k) => k === "BELU" || (!SPEC[k] && /^[A-Z]{2}$/.test(k));
  const kName = (k) => (SPEC[k] ? SPEC[k][0] : cName(k));
  const rName = (r) => (r.k === "US" && IS_EN ? "United States" : kName(r.k));
  const p3s = (n) => String(n).padStart(3, "0");
  const rangeTx = (r) => (r.a === r.b ? p3s(r.a) : p3s(r.a) + "–" + p3s(r.b)).replace(/^990–999$/, "99");

  // ----- контрольна цифра GS1: з правого боку ваги 3, 1, 3, … -----
  const checkOf = (body) => { let s = 0; for (let i = body.length - 1, w = 3; i >= 0; i--, w = 4 - w) s += Number(body[i]) * w; return (10 - (s % 10)) % 10; };
  const isbn10 = (d13) => { const b = d13.slice(3, 12); let s = 0; for (let i = 0; i < 9; i++) s += Number(b[i]) * (10 - i); const c = (11 - (s % 11)) % 11; return b + (c === 10 ? "X" : String(c)); };
  const issnOf = (d13) => { const b = d13.slice(3, 10); let s = 0; for (let i = 0; i < 7; i++) s += Number(b[i]) * (8 - i); const c = (11 - (s % 11)) % 11; return b.slice(0, 4) + "-" + b.slice(4) + (c === 10 ? "X" : String(c)); };
  const fmtIsbn10 = (s) => s;

  // ----- розбір коду -----
  const TYPES = { 8: "EAN-8", 12: "UPC-A", 13: "EAN-13", 14: "GTIN-14" };
  const analyze = (raw) => {
    let s = String(raw || "").trim().replace(/^(ISBN|ISSN|EAN|UPC|GTIN)(-1[03])?[\s:：#-]*/i, "");
    const r = { raw: s, errs: [], notes: [] };
    s = s.replace(/[\s\-._   ]/g, "");
    if (!s) { r.empty = true; return r; }
    // ISBN-10 → EAN-13 (978)
    if (/^\d{9}[\dXx]$/.test(s)) {
      const b = s.slice(0, 9); let sum = 0; for (let i = 0; i < 9; i++) sum += Number(b[i]) * (10 - i); const c = (11 - (sum % 11)) % 11, cc = c === 10 ? "X" : String(c);
      if (s[9].toUpperCase() !== cc) { r.errs.push(L("10 цифр — це схоже на старий ISBN-10, але його контрольний знак мав би бути " + cc + ", а не " + s[9].toUpperCase() + ". Штрихкод товару має 8, 12, 13 або 14 цифр.", "10 digits looks like an old ISBN-10, but its check character should be " + cc + ", not " + s[9].toUpperCase() + ". A product barcode has 8, 12, 13 or 14 digits.")); return r; }
      r.fromIsbn10 = s.toUpperCase(); s = "978" + b; s += String(checkOf(s));
    }
    const bad = s.replace(/\d/g, "");
    if (bad) { r.errs.push(L("У штрихкоді лише цифри, а тут є «", "A barcode has only digits, but there is “") + [...new Set(bad.split(""))].slice(0, 3).join("», «") + L("».", "”.")); return r; }
    // без контрольної цифри (7, 11 цифр) — дописуємо
    if (s.length === 7 || s.length === 11) { r.added = true; s += String(checkOf(s)); }
    if (!TYPES[s.length]) { r.errs.push(L("Штрихкод товару має 8, 12, 13 або 14 цифр, а введено " + s.length + ".", "A product barcode has 8, 12, 13 or 14 digits, but " + s.length + " were entered.")); return r; }
    r.code = s; r.type = TYPES[s.length]; r.len = s.length;
    const body = s.slice(0, -1); r.cd = Number(s.slice(-1)); r.need = checkOf(body); r.sumOk = r.cd === r.need; r.fixed = body + r.need;
    // GTIN-14: перша цифра — рівень упаковки, далі 12 цифр GTIN-13 без його контрольної
    let g13 = null, g8 = null;
    if (s.length === 14) { r.ind = s[0]; const inner = s.slice(1, 13); g13 = inner + checkOf(inner); }
    else if (s.length === 13) g13 = s;
    else if (s.length === 12) g13 = "0" + s;
    else g8 = s;
    if (g13 && /^00000/.test(g13) && !/^0000000/.test(g13)) { g8 = g13.slice(5); r.notes.push(L("Це 8-значний код GTIN-8, доповнений нулями зліва.", "This is an 8-digit GTIN-8 padded with zeros on the left.")); g13 = null; }
    if (g13) {
      r.g13 = g13;
      if (/^0000000/.test(g13)) { r.key = "RC"; r.prefix = "0000000"; }
      else { const p = Number(g13.slice(0, 3)); r.prefix = g13.slice(0, 3); const row = rowOf(p); r.row = row; r.key = row ? row.k : "NONE"; if (r.key === "CPN") r.prefix = "99"; }
      if (s.length === 12) r.notes.push(L("У 12-значного коду UPC-A є прихований нуль попереду, тому префікс GS1 — 0 і перші дві цифри: " + r.prefix + ".", "A 12-digit UPC-A code has an implied leading zero, so the GS1 prefix is 0 plus the first two digits: " + r.prefix + "."));
      if (r.key === "ISBN" && g13.startsWith("978")) r.isbn10 = isbn10(g13);
      if (r.key === "ISSN") r.issn = issnOf(g13);
    } else {
      r.g8 = g8;
      if (g8[0] === "0" || g8[0] === "2") { r.key = "R8"; r.prefix = g8[0]; }
      else {
        const p = Number(g8.slice(0, 3)); r.prefix = g8.slice(0, 3); const row = rowOf(p); r.row = row; r.key = row ? row.k : "NONE";
        if (r.key === "G8") { const p4 = Number(g8.slice(0, 4)); r.g8org = p <= 961 || (p4 >= 9620 && p4 <= 9624) ? "GB" : p4 === 9625 || p4 === 9626 ? "PL" : ""; }
        else if (isCountry(r.key)) r.notes.push(L("Для 8-значних кодів країни розподіляють префікси окремо від 13-значних, тож країна тут орієнтовна.", "For 8-digit codes the national offices hand out prefixes separately from 13-digit codes, so the country here is approximate."));
      }
    }
    r.country = isCountry(r.key);
    r.what = r.key === "G8" && r.g8org ? kName("G8") + " → " + cName(r.g8org) : r.row && r.key === "US" ? rName(r.row) : kName(r.key);
    r.ok = r.sumOk;
    // 12 цифр із неправильною контрольною: можливо, це EAN-13 без останньої цифри
    if (s.length === 12 && !r.sumOk && !r.added) { const a = analyze(s + checkOf(s)); if (a.code && a.sumOk) { r.alt13 = a.code; r.alt13What = a.what; } }
    return r;
  };

  // ----- малюнок штрихкоду (EAN-13 / UPC-A / EAN-8) -----
  const LC = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const GC = LC.map((c) => c.split("").reverse().map((b) => (b === "1" ? "0" : "1")).join(""));
  const RC = LC.map((c) => c.split("").map((b) => (b === "1" ? "0" : "1")).join(""));
  const PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
  const bitsOf = (d) => {
    if (d.length === 13) { const p = PAR[Number(d[0])]; let b = "101"; for (let i = 1; i <= 6; i++) b += (p[i - 1] === "L" ? LC : GC)[Number(d[i])]; b += "01010"; for (let i = 7; i <= 12; i++) b += RC[Number(d[i])]; return b + "101"; }
    let b = "101"; for (let i = 0; i < 4; i++) b += LC[Number(d[i])]; b += "01010"; for (let i = 4; i < 8; i++) b += RC[Number(d[i])]; return b + "101";
  };
  const svgOf = (code) => {
    const d = code.length === 12 ? "0" + code : code, e8 = d.length === 8, bits = bitsOf(d), Q = e8 ? 7 : 11, W = Q + bits.length + 7, H = 62, GL = 6;
    const guard = (i) => (e8 ? i < 3 || (i >= 31 && i < 36) || i >= 64 : i < 3 || (i >= 45 && i < 50) || i >= 92);
    let rects = "", i = 0;
    while (i < bits.length) { if (bits[i] === "1") { let j = i; while (j < bits.length && bits[j] === "1" && guard(j) === guard(i)) j++; rects += '<rect x="' + (Q + i) + '" y="2" width="' + (j - i) + '" height="' + (guard(i) ? H + GL : H) + '"/>'; i = j; } else i++; }
    const tx = (x, t) => '<text x="' + x + '" y="' + (H + 13) + '" text-anchor="middle">' + t + "</text>";
    let txt = "";
    if (e8) { txt += tx(Q + 3 + 14, d.slice(0, 4)) + tx(Q + 36 + 14, d.slice(4)); }
    else { txt += tx(Q - 5, d[0]) + tx(Q + 3 + 21, d.slice(1, 7)) + tx(Q + 50 + 21, d.slice(7)); }
    return '<svg class="bc__svg" viewBox="0 0 ' + W + " " + (H + 17) + '" role="img" aria-label="' + L("Штрихкод ", "Barcode ") + code + '"><rect width="' + W + '" height="' + (H + 17) + '" fill="#fff"/><g fill="#111">' + rects + '</g><g class="bc__svgT" fill="#111">' + txt + "</g></svg>";
  };

  // ----- спільні шматки інтерфейсу -----
  const fld = (id, label, inner, full) => '<div class="ph__var' + (full ? " ph__var--full" : "") + '" id="' + id + 'W"><label class="ph__label" for="' + id + '">' + label + "</label>" + inner + "</div>";
  const hint = (t) => '<div class="ph__hint ph__mt12">' + t + "</div>";
  const box = (esc, t, strong, cls) => '<div class="ph__hintbox ph__mt12' + (cls ? " " + cls : "") + '">' + (strong ? "<b>" + esc(strong) + "</b> " : "") + esc(t) + "</div>";
  const ORIGIN = L("Перші цифри показують, у якій країні виробник чи постачальник отримав код у GS1, а не де виготовлено товар. Компанія може виробляти товар будь-де, а український імпортер може поставити на китайський товар код 482. Країну виробництва дивіться на етикетці (рядок «Країна походження» чи «Виготовлено в»).", "The first digits show the country where the manufacturer or supplier got the code from GS1, not where the product was made. A company can make products anywhere, and an importer can put its own national code on goods made abroad. For the country of manufacture, look at the label (“Made in” or “Country of origin”).");
  const PRIV = L("Перевірка й сканування працюють у вашому браузері: коди й відео з камери нікуди не надсилаються.", "The check and the scanning run in your browser: codes and camera video are not sent anywhere.");
  const pl = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? b : c);
  const codeOk = (r) => r.code && r.sumOk;
  const camIco = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  const checkSteps = (r) => {
    const body = r.code.slice(0, -1), parts = [], n = body.length; let sum = 0;
    for (let i = 0; i < n; i++) { const w = (n - i) % 2 === 1 ? 3 : 1; sum += Number(body[i]) * w; parts.push(body[i] + "·" + w); }
    return [
      { t: L("Множимо цифри (крім останньої) по черзі на 3 і 1, починаючи з правого боку, і додаємо", "Multiply the digits (except the last) by 3 and 1 in turn, starting from the right, and add them up"), l: [parts.join(" + ") + " = " + sum] },
      { t: L("Контрольна цифра — скільки бракує до найближчого числа, що ділиться на 10", "The check digit is what is missing to reach the next multiple of 10"), l: ["(10 − " + sum + " mod 10) mod 10 = " + r.need + (r.sumOk ? L(" → збігається з останньою цифрою ✓", " → matches the last digit ✓") : L(" → а в коді " + r.cd + " ✗", " → but the code has " + r.cd + " ✗"))] }
    ];
  };

  // ----- сканер (підвантажується за потреби) -----
  let scanLoad = null;
  const loadScan = () => scanLoad || (scanLoad = new Promise((res, rej) => { if (window.BcScan) return res(window.BcScan); const sc = document.createElement("script"); sc.src = SCAN_SRC; sc.async = true; sc.onload = () => (window.BcScan ? res(window.BcScan) : rej(new Error("scan"))); sc.onerror = () => { scanLoad = null; rej(new Error("load")); }; document.head.appendChild(sc); }));
  const stopScan = () => { if (window.BcScan) window.BcScan.close(); };

  // ===== 1. Перевірка =====
  const chk = {
    key: "chk", type: "custom", req: () => ["bcI"], nameUk: "Перевірка", nameEn: "Check",
    build(body, x, h) {
      body.innerHTML = '<div class="ph__vars">' + fld("bcI", L("Цифри під штрихкодом", "Digits under the barcode"), '<div class="bc__iu"><input class="ph__input bc__mono" id="bcI" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" maxlength="40" placeholder="' + L("4820000000000", "5000000000000") + '"><button type="button" class="ph__btn bc__scan" id="bcScan">' + camIco + "<span>" + L("Сканувати", "Scan") + "</span></button></div>", true) + "</div>" +
        '<div class="bc__cam" id="bcCam" hidden></div><div class="bc__camMsg" id="bcCamMsg" role="status" aria-live="polite"></div>' +
        hint(L("Введіть 13 цифр (EAN-13), 8 (EAN-8), 12 (UPC-A) або 14 (GTIN-14) — пробіли й дефіси можна. Або натисніть «Сканувати» й наведіть камеру телефона на штрихкод.", "Enter 13 digits (EAN-13), 8 (EAN-8), 12 (UPC-A) or 14 (GTIN-14); spaces and dashes are fine. Or press Scan and point your phone camera at the barcode."));
      const inp = h.el("bcI"), msg = h.el("bcCamMsg"), cam = h.el("bcCam"), btn = h.el("bcScan");
      inp.addEventListener("input", h.maybeCalc);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); h.calc(true); } });
      btn.addEventListener("click", () => {
        if (!cam.hidden) { stopScan(); return; }
        msg.textContent = L("Вмикаю камеру…", "Starting the camera…"); msg.className = "bc__camMsg";
        loadScan().then((S) => S.open(cam, {
          L,
          onState: (on) => { cam.hidden = !on; btn.classList.toggle("is-on", on); btn.querySelector("span").textContent = on ? L("Зупинити", "Stop") : L("Сканувати", "Scan"); if (on) msg.textContent = L("Наведіть камеру на штрихкод так, щоб він був упоперек рамки.", "Point the camera at the barcode so that it lies across the frame."); },
          onCode: (code) => { inp.value = code; msg.textContent = L("Зчитано: ", "Read: ") + code; if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* не всі браузери */ } h.calc(true); },
          onError: (t) => { msg.textContent = t; msg.className = "bc__camMsg bc__camMsg--err"; }
        })).catch(() => { msg.textContent = L("Не вдалося завантажити сканер. Перевірте з'єднання й спробуйте ще раз.", "Could not load the scanner. Check your connection and try again."); msg.className = "bc__camMsg bc__camMsg--err"; });
      });
    },
    calc(h) {
      const { el, esc } = h, r = analyze(el("bcI").value);
      if (r.empty) return { ok: false, incomplete: true };
      if (r.errs.length) return { ok: false, msg: r.errs[0] };
      const tiles = [{ k: L("Тип коду", "Code type"), v: r.type + (r.fromIsbn10 ? " (ISBN)" : "") }, { k: L("Префікс GS1", "GS1 prefix"), v: r.prefix }, { k: L("Контрольна цифра", "Check digit"), v: r.sumOk ? r.cd + " ✓" : r.cd + L(" → має бути ", " → should be ") + r.need }];
      if (r.row && r.row.org && isCountry(r.key)) tiles.push({ k: L("Організація", "Organisation"), v: r.row.org });
      if (r.isbn10) tiles.push({ k: "ISBN-10", v: fmtIsbn10(r.isbn10) });
      if (r.issn) tiles.push({ k: "ISSN", v: r.issn });
      if (r.ind !== undefined) tiles.push({ k: L("Рівень упаковки", "Packaging level"), v: r.ind + (r.ind === "0" ? L(" (сама одиниця)", " (the unit itself)") : r.ind === "9" ? L(" (товар зі змінною вагою)", " (variable measure)") : L(" (ящик чи упаковка)", " (case or pack)")) });
      let pre = "";
      if (r.added) pre += box(esc, L("Ви ввели код без контрольної цифри, тому калькулятор її дописав: " + r.code + ".", "You entered the code without its check digit, so the calculator added it: " + r.code + "."), L("Дописано.", "Added."));
      if (r.fromIsbn10) pre += box(esc, L("ISBN-10 " + r.fromIsbn10 + " перетворено на 13-значний штрихкод книги: " + r.code + ".", "ISBN-10 " + r.fromIsbn10 + " was converted to the 13-digit book barcode: " + r.code + "."), L("ISBN.", "ISBN."));
      if (!r.sumOk) pre += '<div class="ph__hintbox ph__mt12 bc__err"><b>' + esc(L("Помилка.", "Error.")) + "</b> " + esc(L("Остання цифра має бути " + r.need + ", а не " + r.cd + ". Найчастіше це помилка при введенні: перевірте цифри. Якщо решта цифр правильна, повний код — " + r.fixed + ".", "The last digit should be " + r.need + ", not " + r.cd + ". Usually this is a typing mistake, so check the digits. If the other digits are right, the full code is " + r.fixed + ".")) + "</div>";
      if (r.alt13) pre += box(esc, L("Якщо це 13-значний код EAN-13 без останньої цифри, повний код — " + r.alt13 + " (" + r.alt13What + "). Перевірте, чи під штрихкодом 13 цифр.", "If this is a 13-digit EAN-13 without its last digit, the full code is " + r.alt13 + " (" + r.alt13What + "). Check whether there are 13 digits under the barcode."), L("Можливо.", "Possibly."));
      const svg = r.sumOk && r.len !== 14 ? '<div class="bc__pic">' + svgOf(r.code) + "</div>" : "";
      const kind = r.country ? "" : SPEC[r.key] ? box(esc, SPEC[r.key][1], L("Що це за код.", "What this code is.")) : "";
      const g14 = r.ind !== undefined ? box(esc, L("14-значний код GTIN-14 друкують на ящиках і транспортних упаковках. Префікс GS1 тут — цифри 2–4.", "A 14-digit GTIN-14 is printed on cases and shipping packs. Its GS1 prefix is in digits 2–4.")) : "";
      const notes = r.notes.map((t) => box(esc, t)).join("");
      const g8x = r.key === "G8" && r.g8org ? box(esc, L("За приміткою GS1, коди 960, 961 і 9620–9624 видає GS1 UK, а 9625–9626 — GS1 Poland.", "According to the GS1 note, codes 960, 961 and 9620–9624 are issued by GS1 UK, and 9625–9626 by GS1 Poland.")) : "";
      const copy = r.code + " — " + r.what + (r.country ? " (" + L("префікс ", "prefix ") + r.prefix + ")" : "") + "\n" + (r.sumOk ? L("Контрольна цифра правильна", "Check digit is correct") : L("Контрольна цифра неправильна, має бути ", "Check digit is wrong, should be ") + r.need);
      return {
        ok: true, expr: r.type + " " + r.code, head: [r.country ? L("країна реєстрації коду", "country where the code was registered") : L("що це за код", "what this code is"), r.what],
        headSub: (r.sumOk ? L("контрольна цифра правильна", "the check digit is correct") : L("контрольна цифра неправильна", "the check digit is wrong")) + " · " + L("префікс ", "prefix ") + r.prefix, subRaw: true,
        tiles, afterHead: svg,
        extraHtml: pre + kind + g8x + g14 + notes + (r.country ? box(esc, ORIGIN, L("Важливо.", "Important.")) : "") + box(esc, PRIV),
        steps: checkSteps(r), note: "", copyText: copy
      };
    },
    reset(h) { h.el("bcI").value = ""; stopScan(); const m = h.el("bcCamMsg"); if (m) m.textContent = ""; },
    fill(h) { h.el("bcI").value = IS_EN ? "036000291452" : "4821234567895"; },
    share(p, h) { const v = h.el("bcI").value.replace(/[^\dXx]/g, ""); if (v) p.set("c", v.slice(0, 20)); },
    apply(qs, h) { const v = (qs.get("c") || "").replace(/[^\dXx]/g, ""); if (v) h.el("bcI").value = v.slice(0, 20); }
  };

  // ===== 2. Список =====
  const list = {
    key: "list", type: "custom", req: () => ["lsT"], nameUk: "Список", nameEn: "List",
    build(body, x, h) {
      body.innerHTML = '<div class="ph__vars"><div class="ph__var ph__var--full" id="lsTW"><label class="ph__label" for="lsT">' + L("Штрихкоди, по одному в рядку (до " + MAX_LINES + ")", "Barcodes, one per line (up to " + MAX_LINES + ")") + '</label><textarea class="ph__input ph__textarea bc__mono" id="lsT" rows="7" maxlength="20000" autocomplete="off" spellcheck="false" inputmode="numeric" placeholder="4820000000000&#10;5900000000000" aria-label="lsT"></textarea></div></div>' +
        hint(L("Зручно, щоб перевірити коди з накладної чи таблиці. Порожні рядки пропускаються, а результат можна скопіювати й вставити в таблицю.", "Handy for checking codes from an invoice or a spreadsheet. Empty lines are skipped, and the result can be copied into a spreadsheet."));
      h.el("lsT").addEventListener("input", h.maybeCalc);
    },
    calc(h) {
      const { el, esc } = h, lines = el("lsT").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (!lines.length) return { ok: false, incomplete: true };
      if (lines.length > MAX_LINES) return { ok: false, msg: L("Не більше " + MAX_LINES + " рядків за раз.", "No more than " + MAX_LINES + " lines at a time.") };
      const res = lines.map((ln) => analyze(ln)), good = res.filter(codeOk).length, bad = res.length - good;
      const by = {}; res.forEach((r) => { if (r.code && r.country) by[r.what] = (by[r.what] || 0) + 1; });
      const top = Object.keys(by).sort((a, b) => by[b] - by[a] || a.localeCompare(b));
      const st = (r) => (codeOk(r) ? "bc__st--ok" : "bc__st--bad");
      const what = (r) => (r.errs.length ? r.errs[0] : r.what + (r.country ? " · " + r.prefix : ""));
      const chkTx = (r) => (!r.code ? "✗" : r.sumOk ? "✓" : "✗ " + L("має бути ", "should be ") + r.need);
      const rows = res.map((r, i) => ({ cells: [String(i + 1), { t: (r.code || r.raw).slice(0, 24), cls: "bc__mono" }, { t: what(r).length > 120 ? what(r).slice(0, 117) + "…" : what(r) }, { t: chkTx(r), cls: st(r) }] }));
      const tbl = UI.list(["№", L("Код", "Code"), L("Країна чи тип", "Country or type"), L("Контроль", "Check")], rows, { w: "34px minmax(0, 1.25fr) minmax(0, 1.6fr) minmax(0, .9fr)" });
      const sumHtml = top.length ? '<div class="ph__sub">' + L("Скільки кодів з кожної країни", "How many codes from each country") + '</div><div class="bc__tags">' + top.map((k) => '<span class="bc__tag">' + esc(k) + " <b>" + by[k] + "</b></span>").join("") + "</div>" : "";
      const copy = res.map((r) => (r.code || r.raw) + "\t" + what(r) + "\t" + (codeOk(r) ? "OK" : L("ПОМИЛКА", "ERROR"))).join("\n");
      return {
        ok: true, expr: L("рядків: ", "lines: ") + res.length, head: [L("правильних кодів", "valid codes"), good + L(" з ", " of ") + res.length], headSub: bad ? L("з помилками: ", "with errors: ") + bad : L("помилок не знайдено", "no errors found"), subRaw: true,
        tiles: [{ k: L("Правильних", "Valid"), v: String(good) }, { k: L("З помилками", "With errors"), v: String(bad) }, { k: L("Країн", "Countries"), v: String(top.length) }],
        extraHtml: sumHtml + '<div class="ph__sub">' + L("Результат по кожному рядку", "Result for each line") + "</div>" + tbl + box(esc, ORIGIN, L("Важливо.", "Important.")) + box(esc, PRIV),
        steps: [], note: "", copyText: copy
      };
    },
    reset(h) { h.el("lsT").value = ""; },
    fill(h) { h.el("lsT").value = ["4821234567895", "5901234123457", "4006381333931", "8711000530085", "6901234567892", "9780306406157", "2100123012343", "4821234567896"].join("\n"); },
    share() {}, apply() {}
  };

  // ===== 3. Довідник =====
  const norm = (t) => String(t || "").toLowerCase().replace(/['’ʼ`]/g, "").replace(/ё/g, "е");
  const ref = {
    key: "ref", type: "custom", req: () => [], nameUk: "Довідник", nameEn: "Prefixes",
    build(body, x, h) {
      body.innerHTML = '<div class="ph__vars">' + fld("rfQ", L("Пошук: країна чи перші цифри коду", "Search: country or first digits of a code"), '<input class="ph__input" id="rfQ" type="search" autocomplete="off" spellcheck="false" maxlength="40" placeholder="' + L("Україна або 482", "Poland or 590") + '">', true) + "</div>" +
        hint(L("Порожнє поле — уся таблиця префіксів GS1. Можна ввести назву країни, організацію GS1 або від однієї до трьох перших цифр штрихкоду.", "An empty field shows the whole GS1 prefix table. Enter a country, a GS1 organisation or one to three first digits of a barcode."));
      h.el("rfQ").addEventListener("input", h.maybeCalc);
    },
    calc(h) {
      const { el, esc } = h, q = norm(el("rfQ").value.trim());
      let rows = ROWS;
      if (q) {
        const dg = q.replace(/[\s-]/g, "");
        if (/^\d+$/.test(dg)) { const p = dg.slice(0, 3); rows = ROWS.filter((r) => { for (let n = r.a; n <= r.b; n++) if (p3s(n).startsWith(p)) return true; return false; }); }
        else rows = ROWS.filter((r) => norm(rName(r) + " " + r.org + " " + r.k).includes(q));
      }
      const n = rows.length;
      if (!n) return { ok: false, msg: L("Нічого не знайдено. Спробуйте іншу назву або перші цифри коду.", "Nothing found. Try another name or the first digits of a code.") };
      const tbl = UI.list([L("Префікс", "Prefix"), L("Країна чи призначення", "Country or use"), L("Запис у таблиці GS1", "GS1 table entry")], rows.map((r) => ({ cells: [{ t: rangeTx(r), cls: "bc__mono" }, { t: rName(r), cls: isCountry(r.k) ? "" : "bc__spec" }, r.org] })), { w: "90px minmax(0, 1.1fr) minmax(0, 1.3fr)" });
      return {
        ok: true, expr: q ? L("пошук: ", "search: ") + el("rfQ").value.trim() : L("уся таблиця", "the whole table"), head: [L("знайдено рядків", "rows found"), String(n)], headSub: L("джерело: таблиця префіксів GS1 (gs1.org), звірено 03.12.2026", "source: GS1 prefix table (gs1.org), checked on 3 Dec 2026"), subRaw: true,
        tiles: [],
        extraHtml: tbl + box(esc, L("Префікси, яких немає в таблиці, GS1 тримає в резерві. Для 8-значних кодів GS1 країни розподіляють префікси окремо, тож для них таблиця орієнтовна.", "Prefixes missing from the table are held in reserve by GS1. For 8-digit codes the national offices hand out prefixes separately, so for them the table is approximate.")) + box(esc, ORIGIN, L("Важливо.", "Important.")),
        steps: [], note: "", copyText: rows.map((r) => rangeTx(r) + "\t" + rName(r) + "\t" + r.org).join("\n")
      };
    },
    reset(h) { h.el("rfQ").value = ""; },
    fill(h) { h.el("rfQ").value = L("Україна", "Germany"); },
    share(p, h) { const v = h.el("rfQ").value.trim(); if (v) p.set("q", v.slice(0, 40)); },
    apply(qs, h) { const v = qs.get("q"); if (v) h.el("rfQ").value = v.slice(0, 40); }
  };

  document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest(".ph__tab"); if (t && t.dataset.m !== "chk") stopScan(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopScan(); });
  return { modes: [chk, list, ref], exactNote: false, onReset: stopScan };
});
})();
