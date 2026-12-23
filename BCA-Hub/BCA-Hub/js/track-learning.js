(function () {
    const learningStatsKey = "bcaHubLearningStats";
    const noteId = window.location.pathname.replace(/\\/g, "/").toLowerCase();
    const title = document.querySelector("h1")?.textContent?.trim() ||
        document.querySelector("title")?.textContent?.trim() ||
        "Notes";

    function getLearningStats() {
        try {
            return JSON.parse(localStorage.getItem(learningStatsKey)) || {};
        } catch {
            return {};
        }
    }

    let activeReadMs = 0;
    let lastCheck = Date.now();
    const requiredReadMs = 12000;
    let readTimer;

    function updateReadTime() {
        const now = Date.now();
        if (document.visibilityState === "visible") activeReadMs += Math.min(now - lastCheck, 1500);
        lastCheck = now;

        if (activeReadMs < requiredReadMs) return;

        const savedStats = getLearningStats();
        const stats = {
            ...savedStats,
            quizzes: Array.isArray(savedStats.quizzes) ? savedStats.quizzes : [],
            notes: Array.isArray(savedStats.notes) ? savedStats.notes : []
        };

        if (!stats.notes.some((note) => note && note.noteId === noteId)) {
            stats.notes.push({ noteId, title, readAt: new Date().toISOString() });
            localStorage.setItem(learningStatsKey, JSON.stringify(stats));
        }

        window.clearInterval(readTimer);
        document.removeEventListener("visibilitychange", resetReadTime);
    }

    function resetReadTime() {
        lastCheck = Date.now();
    }

    readTimer = window.setInterval(updateReadTime, 1000);
    document.addEventListener("visibilitychange", resetReadTime);
})();
