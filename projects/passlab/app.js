/* ============================================================
   PassLab — оценка надёжности пароля + генератор.
   Чистый JavaScript, Web Crypto для генерации.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Анализатор ---------- */
  const input = document.getElementById("pw-input");
  const fill = document.getElementById("meter-fill");
  const label = document.getElementById("verdict-label");
  const timeEl = document.getElementById("verdict-time");
  const checksEl = document.getElementById("checks");

  const CHARSET = {
    lower: "abcdefghijklmnopqrstuvwxyz",
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?/|"
  };

  /* Кириллица для генератора */
  const CYRILLIC = "абвгдеёжзийклмнопрстуфхцчшщъыьэюяАБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ";

  /* Правила проверки (учитывают и латиницу, и кириллицу) */
  const RULES = [
    { id: "len", text: "Минимум 8 символов", test: (p) => p.length >= 8 },
    { id: "len12", text: "12+ символов", test: (p) => p.length >= 12 },
    { id: "lower", text: "Есть строчные буквы", test: (p) => /[a-zа-яё]/.test(p) },
    { id: "upper", text: "Есть заглавные буквы", test: (p) => /[A-ZА-ЯЁ]/.test(p) },
    { id: "digit", text: "Есть цифры", test: (p) => /[0-9]/.test(p) },
    { id: "symbol", text: "Есть спецсимволы", test: (p) => /[^A-Za-zА-Яа-яЁё0-9]/.test(p) }
  ];

  /* Грубая оценка времени взлома (перебор) в человекочитаемом виде */
  function crackTime(p) {
    if (!p) return "";
    let pool = 0;
    if (/[a-z]/.test(p)) pool += 26;
    if (/[A-Z]/.test(p)) pool += 26;
    if (/[0-9]/.test(p)) pool += 10;
    if (/[^A-Za-zА-Яа-яЁё0-9]/.test(p)) pool += 32;
    if (/[а-яё]/.test(p)) pool += 33;
    if (/[А-ЯЁ]/.test(p)) pool += 33;
    if (pool === 0) pool = 1;
    const combinations = Math.pow(pool, p.length);
    const guessesPerSec = 1e10; // 10 млрд попыток/сек (GPU-перебор)
    const seconds = combinations / guessesPerSec;
    return "≈ " + humanize(seconds) + " до взлома";
  }

  function humanize(sec) {
    if (sec < 1) return "мгновенно";
    const units = [
      ["секунд", 1],
      ["минут", 60],
      ["часов", 3600],
      ["дней", 86400],
      ["месяцев", 2592000],
      ["лет", 31536000]
    ];
    if (sec < 60) return Math.round(sec) + " сек";
    if (sec < 3600) return Math.round(sec / 60) + " мин";
    if (sec < 86400) return Math.round(sec / 3600) + " ч";
    if (sec < 2592000) return Math.round(sec / 86400) + " дн";
    if (sec < 31536000) return Math.round(sec / 2592000) + " мес";
    const years = sec / 31536000;
    if (years > 1e9) return "миллиарды лет";
    if (years > 1e6) return "миллионы лет";
    return Math.round(years).toLocaleString("ru") + " лет";
  }

  function analyze() {
    const p = input.value;
    const passed = RULES.filter((r) => r.test(p)).length;
    const score = p.length === 0 ? 0 : Math.round((passed / RULES.length) * 100);

    fill.style.width = score + "%";

    let color = "var(--danger)";
    let text = "—";
    if (p.length > 0) {
      if (score < 40) { color = "var(--danger)"; text = "Слабый"; }
      else if (score < 70) { color = "#f5a623"; text = "Средний"; }
      else if (score < 100) { color = "#8bd450"; text = "Хороший"; }
      else { color = "var(--ok)"; text = "Надёжный"; }
    }
    fill.style.background = color;
    label.textContent = text;
    label.style.color = p.length ? color : "var(--muted)";
    timeEl.textContent = crackTime(p);

    checksEl.innerHTML = RULES.map((r) => {
      const on = r.test(p);
      return `<li>
        <span class="dot dot--${on ? "on" : "off"}">${on ? "✓" : ""}</span>
        ${r.text}
      </li>`;
    }).join("");
  }

  input.addEventListener("input", analyze);

  /* ---------- Генератор ---------- */
  const len = document.getElementById("pw-len");
  const lenVal = document.getElementById("pw-len-val");
  const out = document.getElementById("gen-out");
  const genBtn = document.getElementById("gen-btn");
  const opts = {
    upper: document.getElementById("opt-upper"),
    lower: document.getElementById("opt-lower"),
    digits: document.getElementById("opt-digits"),
    symbols: document.getElementById("opt-symbols"),
    cyr: document.getElementById("opt-cyr")
  };

  len.addEventListener("input", () => { lenVal.textContent = len.value; });

  /* Криптостойкий случайный индекс без смещения (rejection sampling) */
  function randomInt(max) {
    const limit = Math.floor(0xffffffff / max) * max;
    const arr = new Uint32Array(1);
    do {
      crypto.getRandomValues(arr);
    } while (arr[0] >= limit);
    return arr[0] % max;
  }

  function generate() {
    let pool = "";
    if (opts.upper.checked) pool += CHARSET.upper;
    if (opts.lower.checked) pool += CHARSET.lower;
    if (opts.digits.checked) pool += CHARSET.digits;
    if (opts.symbols.checked) pool += CHARSET.symbols;
    if (opts.cyr && opts.cyr.checked) pool += CYRILLIC;

    if (!pool) {
      out.textContent = "Выбери хотя бы один набор символов";
      return;
    }

    const length = Number(len.value);
    let pwd = "";
    for (let i = 0; i < length; i++) {
      pwd += pool[randomInt(pool.length)];
    }
    out.textContent = pwd;
  }

  genBtn.addEventListener("click", generate);

  /* Инициализация */
  analyze();
  generate();
})();