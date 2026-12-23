(function () {
  var learningStatsKey = "bcaHubLearningStats";

  function formatTime(seconds) {
    var total = Math.max(0, Number(seconds) || 0);
    var minutes = Math.floor(total / 60).toString().padStart(2, "0");
    var secs = (total % 60).toString().padStart(2, "0");
    return minutes + ":" + secs;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var latest = null;
    try {
      var stats = JSON.parse(localStorage.getItem(learningStatsKey)) || {};
      var quizzes = Array.isArray(stats.quizzes) ? stats.quizzes : [];
      if (quizzes.length > 0) {
        quizzes.sort(function (a, b) {
          return String(b.completedAt || "").localeCompare(String(a.completedAt || ""));
        });
        latest = quizzes[0];
      }
    } catch (e) {}

    if (latest) {
      var total = Number(latest.total) || 0;
      var correct = Number(latest.correct) || 0;
      var wrong = Math.max(0, total - correct);
      var percent = Number.isFinite(Number(latest.percent))
        ? Number(latest.percent)
        : (total > 0 ? Math.round((correct / total) * 100) : 0);

      var scoreEl = document.getElementById("score-percent");
      var correctEl = document.getElementById("correct-count");
      var wrongEl = document.getElementById("wrong-count");
      var totalEl = document.getElementById("total-count");
      var timeEl = document.getElementById("time-taken");
      var msgEl = document.getElementById("result-message");

      if (scoreEl) scoreEl.textContent = percent + "%";
      if (correctEl) correctEl.textContent = String(correct);
      if (wrongEl) wrongEl.textContent = String(wrong);
      if (totalEl) totalEl.textContent = String(total);
      if (timeEl) timeEl.textContent = formatTime(latest.timeTaken);
      if (msgEl) {
        msgEl.textContent =
          percent >= 80 ? "Great work, strong performance!" :
          percent >= 50 ? "Good effort! Keep practicing." :
          "Keep revising and try again.";
      }
    }

    var retryBtn = document.getElementById("retry-btn");
    var backBtn = document.getElementById("back-btn");

    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        if (window.history.length > 1) {
          window.history.back();
        } else {
          window.location.href = "index.html";
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", function () {
        window.location.href = "index.html";
      });
    }
  });
})();
