(function () {
  if (window.__bcaEnhanceInit) return;
  window.__bcaEnhanceInit = true;

  var THEME_KEY = "bcaHubTheme";
  var BOOKMARKS_KEY = "bcaHubBookmarks";
  var STREAK_KEY = "bcaHubStreak";
  var NEWSLETTER_KEY = "bcaHubNewsletterEmail";

  // Apply saved dark mode early to avoid flash
  try {
    if (localStorage.getItem(THEME_KEY) === "dark") {
      document.documentElement.classList.add("bca-dark");
    }
  } catch (e) {}

  function getSiteBase() {
    var script = document.querySelector('script[src*="common.js"]');
    if (script && script.src) {
      return new URL("../", script.src).href;
    }
    return window.location.origin + "/";
  }

  function safeJsonParse(raw, fallback) {
    try {
      return JSON.parse(raw) || fallback;
    } catch (e) {
      return fallback;
    }
  }

  // ---------- Toast notifications ----------
  function showToast(message, type) {
    var container = document.getElementById("bcaToastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "bcaToastContainer";
      document.body.appendChild(container);
    }

    var toast = document.createElement("div");
    toast.className = "bca-toast " + (type || "info");
    var icon = type === "success" ? "fa-circle-check" : type === "error" ? "fa-circle-exclamation" : "fa-sparkles";
    toast.innerHTML = '<i class="fa-solid ' + icon + '"></i><span></span>';
    toast.querySelector("span").textContent = message;
    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.add("hide");
      setTimeout(function () {
        toast.remove();
      }, 220);
    }, 2400);
  }
  window.showToast = showToast;

  // ---------- Daily study streak ----------
  function updateStreak() {
    var today = new Date();
    var todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    var data = safeJsonParse(localStorage.getItem(STREAK_KEY), { count: 0, lastDate: "" });

    if (data.lastDate !== todayStr) {
      var yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      var yStr = yesterday.getFullYear() + "-" + String(yesterday.getMonth() + 1).padStart(2, "0") + "-" + String(yesterday.getDate()).padStart(2, "0");

      data.count = data.lastDate === yStr ? (Number(data.count) || 0) + 1 : 1;
      data.lastDate = todayStr;
      try {
        localStorage.setItem(STREAK_KEY, JSON.stringify(data));
      } catch (e) {}
    }
    return data.count || 1;
  }

  // ---------- Bookmarks ----------
  function getBookmarks() {
    var list = safeJsonParse(localStorage.getItem(BOOKMARKS_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveBookmarks(list) {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list.slice(0, 12)));
    } catch (e) {}
  }

  function isCurrentBookmarked() {
    var url = window.location.href.split("#")[0];
    return getBookmarks().some(function (b) { return b && b.url === url; });
  }

  function toggleBookmark(btn) {
    var url = window.location.href.split("#")[0];
    var title = (document.title || "BCA Hub Page").replace(/\s*\|\s*BCA Hub.*$/i, "").replace(/^BCA Hub\s*-\s*/i, "").trim();
    var list = getBookmarks();
    var idx = list.findIndex(function (b) { return b && b.url === url; });

    if (idx >= 0) {
      list.splice(idx, 1);
      saveBookmarks(list);
      if (btn) btn.classList.remove("active");
      showToast("Removed from saved bookmarks", "info");
    } else {
      list.unshift({ title: title || "Saved Topic", url: url, savedAt: new Date().toISOString() });
      saveBookmarks(list);
      if (btn) btn.classList.add("active");
      showToast("Saved to your bookmarks!", "success");
    }
    renderDashboardExtras();
  }

  // ---------- Command palette / quick jump ----------
  function getQuickLinks() {
    var base = getSiteBase();
    return [
      { group: "Main", label: "Home", path: "index.html", icon: "fa-house" },
      { group: "Main", label: "Dashboard", path: "dashboard.html", icon: "fa-gauge-high" },
      { group: "Main", label: "Notes Hub (Sem 1–6)", path: "pages/notes/notes.html", icon: "fa-book" },
      { group: "Main", label: "Syllabus", path: "syllabus/syllabus.html", icon: "fa-file-lines" },
      { group: "Main", label: "Previous Question Papers", path: "papers/index.html", icon: "fa-file-pdf" },
      { group: "Main", label: "Quiz Hub", path: "quiz/index.html", icon: "fa-clipboard-question" },
      { group: "Main", label: "Placement Portal", path: "placement/index.html", icon: "fa-briefcase" },
      { group: "Main", label: "Community", path: "community/index.html", icon: "fa-users" },
      { group: "Main", label: "Profile", path: "profile/profile.html", icon: "fa-user" },
      { group: "Semesters", label: "Semester 1 Notes", path: "pages/notes/semester1/index.html", icon: "fa-book-open" },
      { group: "Semesters", label: "Semester 2 Notes", path: "pages/notes/semester2/index.html", icon: "fa-book-open" },
      { group: "Semesters", label: "Semester 3 Notes", path: "pages/notes/semester3/index.html", icon: "fa-book-open" },
      { group: "Semesters", label: "Semester 4 Notes", path: "pages/notes/semester4/index.html", icon: "fa-book-open" },
      { group: "Semesters", label: "Semester 5 Notes", path: "pages/notes/semester5/index.html", icon: "fa-book-open" },
      { group: "Semesters", label: "Semester 6 Notes", path: "pages/notes/semester6/index.html", icon: "fa-book-open" },
      { group: "Question Papers", label: "Semester 1 Papers", path: "papers/semester1/index.html", icon: "fa-file-pdf" },
      { group: "Question Papers", label: "Semester 2 Papers", path: "papers/semester2/index.html", icon: "fa-file-pdf" },
      { group: "Question Papers", label: "Semester 3–6 Papers", path: "papers/index.html", icon: "fa-file-pdf" },
      { group: "Coding", label: "Coding Hub", path: "pages/coding/index.html", icon: "fa-code" },
      { group: "Coding", label: "C Programming", path: "pages/coding/c/index.html", icon: "fa-terminal" },
      { group: "Coding", label: "C++ Programming", path: "pages/coding/cpp/index.html", icon: "fa-code" },
      { group: "Coding", label: "C# Programming", path: "pages/coding/csharp/index.html", icon: "fa-hashtag" },
      { group: "Coding", label: "Data Structures & Algorithms (DSA)", path: "pages/coding/dsa/index.html", icon: "fa-diagram-project" },
      { group: "Coding", label: "HTML & CSS", path: "pages/coding/html-css/index.html", icon: "fa-palette" },
      { group: "Coding", label: "JavaScript", path: "pages/coding/javascript/index.html", icon: "fa-bolt" },
      { group: "Coding", label: "SQL & Databases", path: "pages/coding/sql/index.html", icon: "fa-database" },
      { group: "Placement", label: "Aptitude Prep", path: "placement/aptitude/index.html", icon: "fa-calculator" },
      { group: "Placement", label: "Logical Reasoning", path: "placement/reasoning/index.html", icon: "fa-brain" },
      { group: "Placement", label: "Interview Prep", path: "placement/interview/index.html", icon: "fa-comments" },
      { group: "Placement", label: "Resume & Templates", path: "placement/resume/index.html", icon: "fa-file-signature" }
    ].map(function (item) {
      return { group: item.group, label: item.label, url: base + item.path, icon: item.icon };
    });
  }

  function ensureCommandPalette(streak) {
    var overlay = document.getElementById("bcaCmdOverlay");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "bcaCmdOverlay";
    overlay.className = "bca-cmd-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = [
      '<div class="bca-cmd-modal">',
      '  <div class="bca-cmd-header">',
      '    <i class="fa-solid fa-magnifying-glass"></i>',
      '    <input type="text" class="bca-cmd-input" id="bcaCmdInput" placeholder="Jump to notes, coding, quizzes, papers...">',
      '    <span class="bca-cmd-kbd">ESC</span>',
      '  </div>',
      '  <div class="bca-cmd-meta">',
      '    <span>Quick Jump &amp; Bookmarks</span>',
      '    <span class="bca-streak-pill"><i class="fa-solid fa-fire"></i> ' + streak + '-day streak</span>',
      '  </div>',
      '  <div class="bca-cmd-list" id="bcaCmdList"></div>',
      '</div>'
    ].join("");

    document.body.appendChild(overlay);

    var input = overlay.querySelector("#bcaCmdInput");
    var listEl = overlay.querySelector("#bcaCmdList");

    function renderItems(query) {
      var q = (query || "").toLowerCase().trim();
      var bookmarks = getBookmarks().map(function (b) {
        return { group: "Saved Bookmarks", label: b.title, url: b.url, icon: "fa-bookmark" };
      });
      var items = bookmarks.concat(getQuickLinks()).filter(function (item) {
        return !q || item.label.toLowerCase().indexOf(q) !== -1 || item.group.toLowerCase().indexOf(q) !== -1;
      });

      if (items.length === 0) {
        listEl.innerHTML = '<div class="bca-cmd-empty">No matching pages found. Try "DBMS", "C++", or "Quiz".</div>';
        return;
      }

      var lastGroup = "";
      listEl.innerHTML = "";
      items.forEach(function (item) {
        if (item.group !== lastGroup) {
          lastGroup = item.group;
          var g = document.createElement("div");
          g.className = "bca-cmd-group";
          g.textContent = item.group;
          listEl.appendChild(g);
        }
        var a = document.createElement("a");
        a.className = "bca-cmd-item";
        a.href = item.url;
        a.innerHTML = '<i class="fa-solid ' + item.icon + '"></i><span></span><small></small>';
        a.querySelector("span").textContent = item.label;
        a.querySelector("small").textContent = item.group === "Saved Bookmarks" ? "Saved" : "Open";
        listEl.appendChild(a);
      });
    }

    function openPalette() {
      overlay.classList.add("open");
      input.value = "";
      renderItems("");
      setTimeout(function () { input.focus(); }, 20);
    }

    function closePalette() {
      overlay.classList.remove("open");
    }

    input.addEventListener("input", function () { renderItems(input.value); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) closePalette(); });
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (overlay.classList.contains("open")) closePalette(); else openPalette();
      } else if (e.key === "Escape" && overlay.classList.contains("open")) {
        closePalette();
      }
    });

    window.openBcaCommandPalette = openPalette;
    return overlay;
  }

  // ---------- Scroll progress bar ----------
  function initScrollProgress() {
    if (document.getElementById("bcaScrollProgress")) return;
    var bar = document.createElement("div");
    bar.id = "bcaScrollProgress";
    document.body.appendChild(bar);

    function update() {
      var doc = document.documentElement;
      var scrollTop = window.scrollY || doc.scrollTop || 0;
      var maxScroll = (doc.scrollHeight - doc.clientHeight) || 0;
      var pct = maxScroll > 0 ? Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)) : 0;
      bar.style.width = pct + "%";
    }

    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  // ---------- Floating dock ----------
  function initFloatingDock() {
    if (document.querySelector(".bca-dock")) return;
    var dock = document.createElement("div");
    dock.className = "bca-dock";

    var searchBtn = document.createElement("button");
    searchBtn.type = "button";
    searchBtn.className = "bca-dock-btn";
    searchBtn.title = "Quick Jump (Ctrl+K)";
    searchBtn.setAttribute("aria-label", "Quick Jump");
    searchBtn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
    searchBtn.addEventListener("click", function () {
      if (window.openBcaCommandPalette) window.openBcaCommandPalette();
    });

    var bmBtn = document.createElement("button");
    bmBtn.type = "button";
    bmBtn.className = "bca-dock-btn" + (isCurrentBookmarked() ? " active" : "");
    bmBtn.title = "Save / Bookmark this page";
    bmBtn.setAttribute("aria-label", "Bookmark this page");
    bmBtn.innerHTML = '<i class="fa-solid fa-bookmark"></i>';
    bmBtn.addEventListener("click", function () { toggleBookmark(bmBtn); });

    var themeBtn = document.createElement("button");
    themeBtn.type = "button";
    themeBtn.className = "bca-dock-btn";
    function syncThemeIcon() {
      var dark = document.documentElement.classList.contains("bca-dark");
      themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
      themeBtn.title = dark ? "Switch to Light Mode" : "Switch to Dark Mode";
    }
    syncThemeIcon();
    themeBtn.addEventListener("click", function () {
      var dark = document.documentElement.classList.toggle("bca-dark");
      try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch (e) {}
      syncThemeIcon();
      showToast(dark ? "Dark mode enabled" : "Light mode enabled", "info");
    });

    var topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "bca-dock-btn bca-top-btn";
    topBtn.title = "Back to Top";
    topBtn.setAttribute("aria-label", "Back to Top");
    topBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    topBtn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    window.addEventListener("scroll", function () {
      topBtn.classList.toggle("show", (window.scrollY || 0) > 260);
    }, { passive: true });

    dock.appendChild(searchBtn);
    dock.appendChild(bmBtn);
    dock.appendChild(themeBtn);
    dock.appendChild(topBtn);
    document.body.appendChild(dock);
  }

  // ---------- One-click copy on code blocks ----------
  function initCodeCopyButtons() {
    document.querySelectorAll("pre").forEach(function (pre) {
      if (pre.dataset.bcaCopyReady) return;
      pre.dataset.bcaCopyReady = "1";

      var parent = pre.parentElement;
      if (parent && (parent.classList.contains("code-box") || parent.classList.contains("code-block"))) {
        parent.classList.add("bca-code-wrap");
      } else {
        var wrap = document.createElement("div");
        wrap.className = "bca-code-wrap";
        pre.parentNode.insertBefore(wrap, pre);
        wrap.appendChild(pre);
        parent = wrap;
      }

      if (parent.querySelector(".bca-copy-btn")) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bca-copy-btn";
      btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
      btn.addEventListener("click", function () {
        var text = pre.innerText || pre.textContent || "";
        function onSuccess() {
          btn.classList.add("copied");
          btn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
          showToast("Code copied to clipboard!", "success");
          setTimeout(function () {
            btn.classList.remove("copied");
            btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy';
          }, 1600);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(onSuccess).catch(fallback);
        } else {
          fallback();
        }
        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); onSuccess(); } catch (e) {}
          ta.remove();
        }
      });
      parent.appendChild(btn);
    });
  }

  // ---------- Animated stat counters ----------
  function initStatCounters() {
    var els = document.querySelectorAll(".stats .stat-card h2");
    if (!els.length || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        observer.unobserve(el);
        var raw = (el.textContent || "").trim();
        var match = raw.match(/^(\d+)(\+?)$/);
        if (!match) return;
        var target = Number(match[1]);
        var suffix = match[2] || "";
        if (target < 5) return;

        var startTime = performance.now();
        var duration = 850;
        function step(now) {
          var progress = Math.min(1, (now - startTime) / duration);
          var eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.round(target * eased) + suffix;
          if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.25 });

    els.forEach(function (el) { observer.observe(el); });
  }

  // ---------- Subtle scroll reveal ----------
  function initScrollReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var selectors = [
      ".feature-card",
      ".semester-card",
      ".subject-card",
      ".topic-card",
      ".resource-card",
      ".paper-card",
      ".quiz-card",
      ".tech-card"
    ].join(",");

    var nodes = Array.from(document.querySelectorAll(selectors)).slice(0, 60);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("bca-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -20px 0px" });

    nodes.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight) return; // Keep above-fold immediately visible
      el.classList.add("bca-reveal");
      observer.observe(el);
    });
  }

  // ---------- Homepage interactivity ----------
  function initHomeEnhancements() {
    var headerSearch = document.querySelector("#header .nav-buttons i.fa-magnifying-glass");
    if (headerSearch) {
      headerSearch.title = "Quick Jump (Ctrl+K)";
      headerSearch.addEventListener("click", function () {
        if (window.openBcaCommandPalette) window.openBcaCommandPalette();
      });
    }

    var newsletter = document.querySelector(".newsletter");
    if (newsletter) {
      var input = newsletter.querySelector('input[type="email"]');
      var button = newsletter.querySelector("button");
      if (input && button) {
        var savedEmail = localStorage.getItem(NEWSLETTER_KEY);
        if (savedEmail) {
          button.textContent = "Subscribed";
        }
        button.addEventListener("click", function (e) {
          e.preventDefault();
          var email = (input.value || "").trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showToast("Please enter a valid email address", "error");
            input.focus();
            return;
          }
          try { localStorage.setItem(NEWSLETTER_KEY, email); } catch (err) {}
          button.textContent = "Subscribed";
          input.value = "";
          showToast("Thanks for subscribing to BCA Hub updates!", "success");
        });
      }
    }
  }

  // ---------- Dashboard bookmarks & streak widget ----------
  function renderDashboardExtras() {
    var path = window.location.pathname.replace(/\\/g, "/").toLowerCase();
    if (!path.endsWith("/dashboard.html") && path !== "/dashboard.html") return;

    var main = document.querySelector(".main-content");
    if (!main) return;

    var streak = updateStreak();
    var bookmarks = getBookmarks();
    var existing = document.getElementById("bcaHubExtras");
    if (!existing) {
      existing = document.createElement("section");
      existing.id = "bcaHubExtras";
      existing.className = "bca-hub-extras";
      var anchor = main.querySelector(".welcome-banner");
      if (anchor && anchor.nextSibling) {
        main.insertBefore(existing, anchor.nextSibling);
      } else {
        main.appendChild(existing);
      }
    }

    var headHtml = [
      '<div class="bca-hub-extras-head">',
      '  <h3><i class="fa-solid fa-bookmark" style="color:#f59e0b;margin-right:6px;"></i>Saved Topics &amp; Streak</h3>',
      '  <span class="bca-streak-pill"><i class="fa-solid fa-fire"></i> ' + streak + '-day study streak</span>',
      '</div>'
    ].join("");

    if (bookmarks.length === 0) {
      existing.innerHTML = headHtml + '<p style="font-size:13px;color:#64748b;margin:0;">Tap the bookmark icon in the bottom-right corner on any Notes, Coding, or Placement page to save it here. Press <strong>Ctrl+K</strong> anytime to quick-jump!</p>';
    } else {
      existing.innerHTML = headHtml + '<div class="bca-bookmarks-grid"></div>';
      var grid = existing.querySelector(".bca-bookmarks-grid");
      bookmarks.forEach(function (bm, idx) {
        var chip = document.createElement("a");
        chip.className = "bca-bookmark-chip";
        chip.href = bm.url;
        chip.innerHTML = '<i class="fa-solid fa-bookmark"></i><span></span><button type="button" class="bca-bookmark-remove" aria-label="Remove bookmark">&times;</button>';
        chip.querySelector("span").textContent = bm.title;
        chip.querySelector(".bca-bookmark-remove").addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          var list = getBookmarks();
          list.splice(idx, 1);
          saveBookmarks(list);
          renderDashboardExtras();
          showToast("Bookmark removed", "info");
        });
        grid.appendChild(chip);
      });
    }

    // Wire Continue Learning & Sidebar Explore buttons once
    var continueBtn = main.querySelector(".welcome-banner .btn1");
    if (continueBtn && !continueBtn.dataset.bcaWired) {
      continueBtn.dataset.bcaWired = "1";
      continueBtn.addEventListener("click", function () {
        var saved = getBookmarks();
        if (saved.length > 0 && saved[0].url) {
          window.location.href = saved[0].url;
        } else {
          window.location.href = "./pages/notes/notes.html";
        }
      });
    }

    var exploreBtn = document.querySelector(".sidebar-card button");
    if (exploreBtn && !exploreBtn.dataset.bcaWired) {
      exploreBtn.dataset.bcaWired = "1";
      exploreBtn.addEventListener("click", function () {
        if (window.openBcaCommandPalette) window.openBcaCommandPalette();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var streak = updateStreak();
    ensureCommandPalette(streak);
    initScrollProgress();
    initFloatingDock();
    initCodeCopyButtons();
    initStatCounters();
    initScrollReveal();
    initHomeEnhancements();
    renderDashboardExtras();
  });
})();
