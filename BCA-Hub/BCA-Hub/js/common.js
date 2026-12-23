(function () {
  if (window.__bcaCommonInit) return;
  window.__bcaCommonInit = true;

  try {
    if (localStorage.getItem("bcaHubTheme") === "dark") {
      document.documentElement.classList.add("bca-dark");
    }
  } catch (e) {}

  (function loadEnhancements() {
    var scriptEl = document.currentScript || document.querySelector('script[src*="common.js"]');
    if (!scriptEl || !scriptEl.src) return;
    if (!document.querySelector('link[href*="enhance.css"]')) {
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL("../css/enhance.css", scriptEl.src).href;
      document.head.appendChild(link);
    }
    if (!document.querySelector('script[src*="enhance.js"]')) {
      var enh = document.createElement("script");
      enh.src = new URL("enhance.js", scriptEl.src).href;
      enh.defer = true;
      document.head.appendChild(enh);
    }
  })();

  function ensurePopupStyles() {
    if (document.getElementById("bca-popup-styles")) return;
    var style = document.createElement("style");
    style.id = "bca-popup-styles";
    style.textContent = [
      ".bca-popup-overlay {",
      "  position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);",
      "  display: none; align-items: center; justify-content: center;",
      "  padding: 16px; z-index: 20000; backdrop-filter: blur(2px);",
      "}",
      ".bca-popup-overlay.open { display: flex; }",
      ".bca-popup-box {",
      "  position: relative; width: 100%; max-width: 360px;",
      "  background: #ffffff; color: #0f172a; border-radius: 16px;",
      "  padding: 26px 22px 22px; text-align: center;",
      "  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);",
      "  font-family: 'Poppins', Segoe UI, sans-serif;",
      "  animation: bcaPopIn 0.18s ease-out;",
      "}",
      "@keyframes bcaPopIn { from { transform: scale(0.92); opacity: 0; } to { transform: scale(1); opacity: 1; } }",
      ".bca-popup-close {",
      "  position: absolute; top: 10px; right: 12px; width: 32px; height: 32px;",
      "  border: none; background: transparent; color: #64748b;",
      "  font-size: 22px; line-height: 1; cursor: pointer; border-radius: 8px;",
      "}",
      ".bca-popup-close:hover { background: #f1f5f9; color: #0f172a; }",
      ".bca-popup-icon {",
      "  width: 52px; height: 52px; margin: 0 auto 12px; border-radius: 50%;",
      "  background: #eff6ff; color: #2563eb; display: flex;",
      "  align-items: center; justify-content: center; font-size: 24px;",
      "}",
      ".bca-popup-box h3 { margin: 0 0 8px; font-size: 19px; font-weight: 700; color: #0f172a; }",
      ".bca-popup-box p { margin: 0 0 18px; font-size: 14px; line-height: 1.55; color: #475569; }",
      ".bca-popup-ok {",
      "  min-width: 110px; padding: 10px 24px; border: none; border-radius: 10px;",
      "  background: #2563eb; color: #ffffff; font-size: 14px; font-weight: 600;",
      "  cursor: pointer; transition: background 0.15s ease;",
      "}",
      ".bca-popup-ok:hover { background: #1d4ed8; }",
      "@media (max-width: 480px) {",
      "  .bca-popup-box { max-width: 310px; padding: 22px 16px 18px; }",
      "  .bca-popup-icon { width: 44px; height: 44px; font-size: 20px; }",
      "  .bca-popup-box h3 { font-size: 17px; }",
      "  .bca-popup-box p { font-size: 13px; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function ensurePopupElement() {
    ensurePopupStyles();
    var overlay = document.getElementById("bcaComingSoonPopup");
    if (overlay) return overlay;

    overlay = document.createElement("div");
    overlay.id = "bcaComingSoonPopup";
    overlay.className = "bca-popup-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "bcaPopupTitle");
    overlay.innerHTML = [
      '<div class="bca-popup-box">',
      '  <button type="button" class="bca-popup-close" aria-label="Close">&times;</button>',
      '  <div class="bca-popup-icon" id="bcaPopupIcon"><i class="fa-solid fa-clock"></i></div>',
      '  <h3 id="bcaPopupTitle">Content Will Be Posted Soon</h3>',
      '  <p id="bcaPopupMessage">This file has not been uploaded yet. The content will be posted soon.</p>',
      '  <button type="button" class="bca-popup-ok">OK</button>',
      '</div>'
    ].join("");

    document.body.appendChild(overlay);

    function closePopup() {
      overlay.classList.remove("open");
    }

    overlay.querySelector(".bca-popup-close").addEventListener("click", closePopup);
    overlay.querySelector(".bca-popup-ok").addEventListener("click", closePopup);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closePopup();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && overlay.classList.contains("open")) closePopup();
    });

    return overlay;
  }

  function isPaperContext(el) {
    var path = window.location.pathname.replace(/\\/g, "/").toLowerCase();
    var text = (el && el.textContent ? el.textContent : "").toLowerCase();
    var href = el && el.getAttribute ? (el.getAttribute("href") || "").toLowerCase() : "";
    return (
      path.indexOf("/papers/") !== -1 ||
      href.indexOf("/qs/") !== -1 ||
      href.indexOf("pyq") !== -1 ||
      (el && el.closest && !!el.closest(".paper-card")) ||
      text.indexOf("question paper") !== -1 ||
      text.indexOf("pyq") !== -1 ||
      text.indexOf("paper") !== -1
    );
  }

  function showComingSoonPopup(options) {
    var opts = options || {};
    var overlay = ensurePopupElement();
    var iconEl = overlay.querySelector("#bcaPopupIcon");
    var titleEl = overlay.querySelector("#bcaPopupTitle");
    var msgEl = overlay.querySelector("#bcaPopupMessage");

    var iconClass = opts.iconClass || "fa-solid fa-file-circle-question";
    iconEl.innerHTML = '<i class="' + iconClass + '"></i>';
    titleEl.textContent = opts.title || "Content Will Be Posted Soon";
    msgEl.textContent = opts.message || "This file has not been uploaded yet. The content will be posted soon.";

    overlay.classList.add("open");
    var okBtn = overlay.querySelector(".bca-popup-ok");
    if (okBtn) okBtn.focus();
  }

  window.showComingSoonPopup = showComingSoonPopup;

  function showContextPopup(el) {
    if (isPaperContext(el)) {
      showComingSoonPopup({
        iconClass: "fa-solid fa-file-lines",
        title: "Question Paper Available Soon",
        message: "This question paper has not been uploaded yet. It will be available soon."
      });
    } else {
      showComingSoonPopup({
        iconClass: "fa-solid fa-clock",
        title: "Content Will Be Posted Soon",
        message: "This file has not been uploaded yet. The content will be posted soon."
      });
    }
  }

  function isSameOriginUrl(urlString) {
    try {
      var resolved = new URL(urlString, window.location.href);
      return resolved.origin === window.location.origin && /^https?:$/i.test(resolved.protocol);
    } catch (e) {
      return false;
    }
  }

  function openLink(anchor) {
    var target = anchor.getAttribute("target");
    var href = anchor.href;
    if (anchor.hasAttribute("download")) {
      var temp = document.createElement("a");
      temp.href = href;
      temp.setAttribute("download", anchor.getAttribute("download") || "");
      temp.style.display = "none";
      document.body.appendChild(temp);
      temp.click();
      temp.remove();
      return;
    }
    if (target === "_blank") {
      window.open(href, "_blank", "noopener");
    } else {
      window.location.href = href;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var toggle = document.getElementById("sidebarToggle");
    var sidebar = document.getElementById("sidebar");
    var overlay = document.getElementById("sidebarOverlay");
    if (toggle && sidebar && !toggle.dataset.bcaToggleBound) {
      toggle.dataset.bcaToggleBound = "1";
      toggle.addEventListener("click", function () {
        sidebar.classList.toggle("open");
        if (overlay) overlay.classList.toggle("show");
      });
      if (overlay) {
        overlay.addEventListener("click", function () {
          sidebar.classList.remove("open");
          overlay.classList.remove("show");
        });
      }
    }

    var savedProfile = localStorage.getItem("bcaHubProfile");
    var profile = {};
    if (savedProfile) {
      try { profile = JSON.parse(savedProfile) || {}; } catch (e) {}
    }

    var commonScript = document.querySelector('script[src*="common.js"]');
    var defaultAvatar = commonScript
      ? new URL("../assets/images/profile.png", commonScript.src).href
      : "";
    var avatarUrl = profile.avatar || defaultAvatar;
    if (avatarUrl && commonScript && !/^(data:|https?:|blob:)/i.test(avatarUrl)) {
      avatarUrl = new URL(avatarUrl, commonScript.src).href;
    }

    var avatars = document.querySelectorAll(".profile img, .profile-box img, .profile-icon img, #sidebarAvatar, #topAvatar");
    avatars.forEach(function (avatar) {
      if (avatar && avatarUrl) avatar.src = avatarUrl;
    });

    var nameEls = document.querySelectorAll(".profile h4, .profile-box h4, #sidebarName, #topName, #profileName");
    nameEls.forEach(function (el) { if (el && profile.fullName) el.textContent = profile.fullName; });
    var welcomeText = document.querySelector("#welcomeText");
    if (welcomeText && profile.fullName) welcomeText.textContent = "Welcome back, " + profile.fullName + " 👋";
    var welcomeBanner = document.querySelector("#welcomeBanner");
    if (welcomeBanner && profile.fullName) welcomeBanner.innerHTML = "Welcome Back,<br>" + profile.fullName + " 👋";
    var courseEls = document.querySelectorAll(".profile span, .profile-box span, #sidebarCourse, #topCourse");
    courseEls.forEach(function (el) { if (el && profile.course) el.textContent = profile.course; });
    var sidebarWelcome = document.querySelector("#sidebarWelcome");
    var pagePath = window.location.pathname.replace(/\\/g, "/").toLowerCase();
    if (pagePath.indexOf("/pages/notes/") !== -1 && !document.querySelector('script[src*="track-learning.js"]')) {
      var trackerScript = document.createElement("script");
      trackerScript.src = commonScript ? new URL("track-learning.js", commonScript.src).href : "";
      if (trackerScript.src) document.body.appendChild(trackerScript);
    }
    if (sidebarWelcome && profile.fullName) sidebarWelcome.textContent = "Welcome back, " + profile.fullName + " 👋";

    // Card search filter
    document.querySelectorAll(".top-center input, .search-box input, .hero-search input").forEach(function (input) {
      input.addEventListener("input", function () {
        var term = this.value.toLowerCase().trim();
        var container = this.closest(".top-center, .hero-search") || this.closest(".search-box");
        if (!container) return;
        var cards = container.parentElement.querySelectorAll(".subject-card, .semester-card, .note-card, .paper-card, .study-card, .resource-card, .card, .topic-card");
        if (cards.length === 0) {
          cards = document.querySelectorAll(".subject-card, .semester-card, .note-card, .paper-card, .study-card, .resource-card, .topic-card, .grid-card");
        }
        cards.forEach(function (card) {
          var text = card.textContent.toLowerCase();
          card.style.display = term === "" || text.indexOf(term) !== -1 ? "" : "none";
        });
      });
    });

    // Global handler for missing download files, question papers, and placeholder links
    document.addEventListener("click", function (event) {
      if (event.defaultPrevented) return;

      var target = event.target;
      if (!target || !target.closest) return;

      // 1) Check links (<a>)
      var anchor = target.closest("a");
      if (anchor) {
        var rawHref = (anchor.getAttribute("href") || "").trim();
        var isDownload = anchor.hasAttribute("download") || anchor.classList.contains("download-btn");
        var isPdf = /\.pdf(?:[?#]|$)/i.test(rawHref);
        var isComingSoon = anchor.hasAttribute("data-coming-soon");

        if (isComingSoon) {
          event.preventDefault();
          showContextPopup(anchor);
          return;
        }

        if ((rawHref === "" || rawHref === "#") && (isDownload || isPdf || isPaperContext(anchor))) {
          event.preventDefault();
          showContextPopup(anchor);
          return;
        }

        if (!rawHref || rawHref.startsWith("#") || /^(mailto:|tel:|javascript:|data:)/i.test(rawHref)) {
          return;
        }

        // Check same-origin PDF / download links before navigating
        if ((isPdf || isDownload) && isSameOriginUrl(anchor.href)) {
          event.preventDefault();
          fetch(anchor.href, { method: "HEAD" })
            .then(function (response) {
              if (response.ok) {
                openLink(anchor);
              } else {
                showContextPopup(anchor);
              }
            })
            .catch(function () {
              showContextPopup(anchor);
            });
          return;
        }

        // Also intercept clicks to missing/empty local HTML pages
        if (/\.html(?:[?#]|$)/i.test(rawHref) && isSameOriginUrl(anchor.href)) {
          var isEmptyKnown = /html-tags\.html(?:[?#]|$)/i.test(rawHref);
          if (isEmptyKnown) {
            event.preventDefault();
            showContextPopup(anchor);
            return;
          }
          // Let normal navigation happen for real links except 404 check on known optional pages
          if (/searching\.html(?:[?#]|$)/i.test(rawHref)) {
            event.preventDefault();
            fetch(anchor.href, { method: "HEAD" })
              .then(function (response) {
                if (response.ok) {
                  openLink(anchor);
                } else {
                  showContextPopup(anchor);
                }
              })
              .catch(function () {
                showContextPopup(anchor);
              });
          }
        }
        return;
      }

      // 2) Check unlinked <button> elements for Download / Notes / Paper actions
      var btn = target.closest("button");
      if (!btn || btn.hasAttribute("onclick") || btn.id === "sidebarToggle" || btn.closest(".bca-popup-overlay")) return;
      if (btn.type === "submit" && btn.closest("form")) return;

      var btnText = (btn.textContent || "").toLowerCase().trim();
      var hasDownloadIntent =
        btn.hasAttribute("data-coming-soon") ||
        btn.classList.contains("download-btn") ||
        btn.closest(".paper-card") ||
        btnText.indexOf("download") !== -1 ||
        btnText === "notes" ||
        btnText === "view pdf";

      if (hasDownloadIntent && !btn.dataset.bcaActionHandled) {
        event.preventDefault();
        showContextPopup(btn);
      }
    });
  });
})();

