(function () {
  const apiBaseUrl = window.BCA_API_BASE || "https://collegeprojectfinal-1.onrender.com/api";

  function safeUrl(url) {
    if (!url) return "";
    const trimmed = String(url).trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.indexOf(":") !== -1) return "";
    return trimmed;
  }

  function injectStyles() {
    if (document.getElementById("bca-live-styles")) return;
    const style = document.createElement("style");
    style.id = "bca-live-styles";
    style.textContent = [
      ".bca-live-wrap { margin: 22px 0; }",
      ".bca-live-banner {",
      "  display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;",
      "  padding: 20px 24px; border-radius: 18px; color: #ffffff;",
      "  background: linear-gradient(135deg, #2563eb, #6d5dfc);",
      "  box-shadow: 0 12px 28px rgba(37, 99, 235, 0.24); margin-bottom: 18px;",
      "}",
      ".bca-live-banner small { display: inline-block; background: rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; margin-bottom: 6px; }",
      ".bca-live-banner h3 { margin: 0 0 4px; font-size: 20px; }",
      ".bca-live-banner p { margin: 0; font-size: 13.5px; opacity: 0.92; }",
      ".bca-live-btn { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 10px; background: #ffffff; color: #1d4ed8; text-decoration: none; font-weight: 700; font-size: 13.5px; border: none; cursor: pointer; }",
      ".bca-live-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }",
      ".bca-live-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; box-shadow: 0 6px 18px rgba(15,23,42,0.05); }",
      ".bca-live-card small { font-size: 11.5px; font-weight: 600; color: #2563eb; }",
      ".bca-live-card h4 { margin: 4px 0 6px; font-size: 15.5px; color: #0f172a; }",
      ".bca-live-card p { margin: 0 0 12px; font-size: 13px; color: #475569; line-height: 1.5; }",
      ".bca-live-card a, .bca-live-card button { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 8px; background: #2563eb; color: #ffffff; text-decoration: none; font-size: 12.5px; font-weight: 600; border: none; cursor: pointer; }",
      "html.bca-dark .bca-live-card { background: #131c31 !important; border-color: #24324d !important; }",
      "html.bca-dark .bca-live-card h4 { color: #f1f5f9 !important; }",
      "html.bca-dark .bca-live-card p { color: #cbd5e1 !important; }",
      "@media (max-width: 768px) { .bca-live-banner { padding: 16px; } .bca-live-banner h3 { font-size: 17px; } .bca-live-grid { grid-template-columns: 1fr; } }"
    ].join("\n");
    document.head.appendChild(style);
  }

  async function renderLiveQuizzes() {
    const host = document.getElementById("liveQuizzesSection");
    if (!host) return;

    try {
      const res = await fetch(apiBaseUrl + "/content/quizzes");
      if (!res.ok) return;
      const data = await res.json();
      const quizzes = Array.isArray(data.quizzes) ? data.quizzes : [];
      if (quizzes.length === 0) return;

      injectStyles();
      const daily = quizzes.find(function (q) { return q.isDaily; }) || quizzes[0];
      const others = quizzes.filter(function (q) { return q.id !== daily.id; }).slice(0, 6);

      const dailyDataUrl = apiBaseUrl + "/content/quizzes/" + encodeURIComponent(daily.id) + "/questions";
      const dailyHref = "quiz.html?data=" + encodeURIComponent(dailyDataUrl) +
        "&subject=" + encodeURIComponent(daily.subject || "Daily Quiz") +
        "&title=" + encodeURIComponent(daily.title || "Daily Quiz") +
        "&time=" + encodeURIComponent(String(daily.timeSeconds || 600)) +
        "&back=index.html";

      const wrap = document.createElement("div");
      wrap.className = "bca-live-wrap";

      const banner = document.createElement("div");
      banner.className = "bca-live-banner";
      const left = document.createElement("div");
      const tag = document.createElement("small");
      tag.textContent = daily.isDaily ? "Today's Daily Quiz" : "Latest Quiz";
      const h3 = document.createElement("h3");
      h3.textContent = daily.title || "Daily Challenge";
      const p = document.createElement("p");
      p.textContent = (daily.subject || "BCA") + " • Sem " + (daily.semester || 1) + " • " + (daily.questionCount || 0) + " Questions";
      left.append(tag, h3, p);

      const startBtn = document.createElement("a");
      startBtn.className = "bca-live-btn";
      startBtn.href = dailyHref;
      startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start Quiz';
      banner.append(left, startBtn);
      wrap.appendChild(banner);

      if (others.length > 0) {
        const grid = document.createElement("div");
        grid.className = "bca-live-grid";
        others.forEach(function (q) {
          const card = document.createElement("div");
          card.className = "bca-live-card";
          const sm = document.createElement("small");
          sm.textContent = "Sem " + (q.semester || 1) + " • " + (q.difficulty || "Custom");
          const h4 = document.createElement("h4");
          h4.textContent = q.title || "Quiz";
          const desc = document.createElement("p");
          desc.textContent = (q.subject || "") + " • " + (q.questionCount || 0) + " Questions";
          const a = document.createElement("a");
          const url = apiBaseUrl + "/content/quizzes/" + encodeURIComponent(q.id) + "/questions";
          a.href = "quiz.html?data=" + encodeURIComponent(url) +
            "&subject=" + encodeURIComponent(q.subject || "BCA Quiz") +
            "&title=" + encodeURIComponent(q.title || "Quiz") +
            "&time=" + encodeURIComponent(String(q.timeSeconds || 600)) +
            "&back=index.html";
          a.innerHTML = '<i class="fa-solid fa-bolt"></i> Take Quiz';
          card.append(sm, h4, desc, a);
          grid.appendChild(card);
        });
        wrap.appendChild(grid);
      }

      host.innerHTML = "";
      host.appendChild(wrap);
      host.hidden = false;
    } catch (e) {}
  }

  async function renderLiveNotes() {
    const host = document.getElementById("liveNotesSection");
    if (!host) return;

    try {
      const res = await fetch(apiBaseUrl + "/content/notes");
      if (!res.ok) return;
      const data = await res.json();
      const notes = Array.isArray(data.notes) ? data.notes : [];
      if (notes.length === 0) return;

      injectStyles();
      const wrap = document.createElement("div");
      wrap.className = "bca-live-wrap";

      const title = document.createElement("h2");
      title.style.margin = "0 0 14px";
      title.style.fontSize = "22px";
      title.textContent = "Latest Added Notes";
      wrap.appendChild(title);

      const grid = document.createElement("div");
      grid.className = "bca-live-grid";

      notes.slice(0, 12).forEach(function (n) {
        const card = document.createElement("div");
        card.className = "bca-live-card";
        const sm = document.createElement("small");
        sm.textContent = "Sem " + (n.semester || 1) + " • " + (n.unit || "Notes");
        const h4 = document.createElement("h4");
        h4.textContent = n.title || "Study Note";
        const desc = document.createElement("p");
        desc.textContent = (n.subject ? n.subject + " — " : "") + (n.description || "Updated study material.");
        card.append(sm, h4, desc);

        const cleanUrl = safeUrl(n.fileUrl);
        if (cleanUrl) {
          const a = document.createElement("a");
          a.href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : "../../" + cleanUrl.replace(/^\/+/, "");
          a.target = "_blank";
          a.rel = "noopener";
          a.innerHTML = '<i class="fa-solid fa-download"></i> Open Notes';
          card.appendChild(a);
        } else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.setAttribute("data-coming-soon", "notes");
          btn.innerHTML = '<i class="fa-solid fa-clock"></i> Notes';
          card.appendChild(btn);
        }

        grid.appendChild(card);
      });

      wrap.appendChild(grid);
      host.innerHTML = "";
      host.appendChild(wrap);
      host.hidden = false;
    } catch (e) {}
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderLiveQuizzes();
    renderLiveNotes();
  });
})();
