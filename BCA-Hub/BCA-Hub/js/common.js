document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.getElementById("sidebarToggle");
  var sidebar = document.getElementById("sidebar");
  var overlay = document.getElementById("sidebarOverlay");
  if (toggle && sidebar) {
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
  avatars.forEach(function(avatar) {
    if (avatar && avatarUrl) avatar.src = avatarUrl;
  });

  var nameEls = document.querySelectorAll(".profile h4, .profile-box h4, #sidebarName, #topName, #profileName");
  nameEls.forEach(function(el) { if (el && profile.fullName) el.textContent = profile.fullName; });
  var welcomeText = document.querySelector("#welcomeText");
  if (welcomeText && profile.fullName) welcomeText.textContent = "Welcome back, " + profile.fullName + " 👋";
  var welcomeBanner = document.querySelector("#welcomeBanner");
  if (welcomeBanner && profile.fullName) welcomeBanner.innerHTML = "Welcome Back,<br>" + profile.fullName + " 👋";
  var courseEls = document.querySelectorAll(".profile span, .profile-box span, #sidebarCourse, #topCourse");
  courseEls.forEach(function(el) { if (el && profile.course) el.textContent = profile.course; });
  var sidebarWelcome = document.querySelector("#sidebarWelcome");
  var pagePath = window.location.pathname.replace(/\\/g, "/").toLowerCase();
  if (pagePath.indexOf("/pages/notes/") !== -1 && !document.querySelector('script[src*="track-learning.js"]')) {
    var trackerScript = document.createElement("script");
    trackerScript.src = commonScript ? new URL("track-learning.js", commonScript.src).href : "";
    if (trackerScript.src) document.body.appendChild(trackerScript);
  }
  if (sidebarWelcome && profile.fullName) sidebarWelcome.textContent = "Welcome back, " + profile.fullName + " 👋";
});

document.addEventListener("DOMContentLoaded", function () {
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
});
