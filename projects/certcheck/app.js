/* ============================================================
   CertCheck — проверка сертификата по номеру.
   Данные: window.CERT_DB (реестр ФСТЭК), window.CERT_HINTS.
   Чистый JavaScript, без зависимостей.
   ============================================================ */

(function () {
  "use strict";

  const input = document.getElementById("cert-input");
  const form = document.getElementById("cert-form");
  const result = document.getElementById("result");
  const hints = document.getElementById("hints");
  const countEl = document.getElementById("cc-count");

  /* Нормализация ввода */
  function normalize(value) {
    return (value || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  /* Статус по сроку действия */
  function getStatus(expires) {
    if (!expires) return { text: "Нет данных", cls: "muted" };
    if (/бессрочно/i.test(expires)) return { text: "Бессрочно", cls: "ok" };

    const end = new Date(expires);
    if (isNaN(end.getTime())) return { text: expires, cls: "muted" };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return end < today
      ? { text: "Истёк", cls: "danger" }
      : { text: "Действует", cls: "ok" };
  }

  /* Поиск: точное совпадение по номеру → частичное по номеру/названию/заявителю */
  function findCert(query) {
    const q = normalize(query);
    if (!q) return null;

    const exact = window.CERT_DB.find((c) => normalize(c.number) === q);
    if (exact) return exact;

    return (
      window.CERT_DB.find((c) => normalize(c.number).includes(q)) ||
      window.CERT_DB.find((c) => normalize(c.product).includes(q)) ||
      window.CERT_DB.find((c) => normalize(c.vendor).includes(q)) ||
      null
    );
  }

  function esc(s) {
    return (s || "").replace(/[&<>"]/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
    }[m]));
  }

  function row(label, value) {
    if (!value) return "";
    return `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`;
  }

  /* Рендер карточки результата */
  function render(cert) {
    if (!cert) {
      result.innerHTML = `
        <div class="result result--empty">
          <div class="result__badge">Не найдено</div>
          <p>Сертификат с таким номером не найден в реестре.
          Попробуй один из примеров ниже или проверь формат номера.</p>
        </div>`;
      return;
    }

    const st = getStatus(cert.expires);

    result.innerHTML = `
      <div class="result result--card">
        <div class="result__head">
          <div>
            <div class="result__number">Сертификат № ${esc(cert.number)}</div>
            <h3 class="result__product">${esc(cert.product)}</h3>
          </div>
          <span class="status status--${st.cls}">${st.text}</span>
        </div>
        <dl class="result__grid">
          ${row("Орган по сертификации", cert.authority)}
          ${row("Заявитель", cert.vendor)}
          ${row("Испытательная лаборатория", cert.lab)}
          ${row("Схема сертификации", cert.scheme)}
          ${row("Дата внесения в реестр", cert.issued)}
          ${row("Срок действия", cert.expires)}
          ${row("Техподдержка до", cert.support)}
        </dl>
        ${cert.requirements ? `<p class="result__note">${esc(cert.requirements)}</p>` : ""}
      </div>`;
  }

  /* Подсказки */
  function renderHints() {
    const list = (window.CERT_HINTS || []).slice(0, 4);
    hints.innerHTML =
      '<span class="hints__label">Примеры:</span>' +
      list.map((h) => `<button type="button" class="hint" data-value="${esc(h)}">${esc(h)}</button>`).join("");

    hints.querySelectorAll(".hint").forEach((btn) => {
      btn.addEventListener("click", () => {
        input.value = btn.dataset.value;
        form.requestSubmit();
      });
    });
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render(findCert(input.value));
  });

  input.addEventListener("input", () => {
    if (!input.value.trim()) result.innerHTML = "";
  });

  /* Счётчик записей */
  if (countEl) {
    countEl.textContent = "В реестре: " + window.CERT_DB.length + " записей";
  }

  renderHints();
})();