(function () {
    const learningStatsKey = "bcaHubLearningStats";
    const noteId = window.location.pathname.replace(/\\/g, "/").toLowerCase();

    // Only track REAL subject note pages (ignore notes hub and semester index listings)
    const isRealSubjectNote = /\/pages\/notes\/semester[1-6]\/(?!index\.html$)[^/]+\.html$/i.test(noteId);
    if (!isRealSubjectNote) {
        return;
    }

    const title = document.querySelector("h1")?.textContent?.trim() ||
        document.querySelector("title")?.textContent?.replace(/\s*\|\s*BCA Hub.*$/i, "").trim() ||
        "Subject Notes";

    function todayLocalIso() {
        const d = new Date();
        return d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0") + "-" +
            String(d.getDate()).padStart(2, "0");
    }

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

    function markNoteAsRead() {
        const savedStats = getLearningStats();
        const stats = {
            ...savedStats,
            quizzes: Array.isArray(savedStats.quizzes) ? savedStats.quizzes : [],
            notes: Array.isArray(savedStats.notes) ? savedStats.notes : []
        };

        const today = todayLocalIso();
        const existingIndex = stats.notes.findIndex((note) => note && note.noteId === noteId);

        if (existingIndex === -1) {
            stats.notes.push({
                noteId,
                title,
                source: "real-note-read",
                readAt: new Date().toISOString(),
                readDate: today
            });
        } else {
            stats.notes[existingIndex] = {
                ...stats.notes[existingIndex],
                source: "real-note-read",
                readAt: new Date().toISOString(),
                readDate: today
            };
        }

        // Reading a real note today resets inactivity decay
        stats.lastStudyDate = today;
        localStorage.setItem(learningStatsKey, JSON.stringify(stats));

        if (existingIndex === -1 && typeof window.showToast === "function") {
            window.showToast("Note read counted! +2% progress added", "success");
        }
    }

    function updateReadTime() {
        const now = Date.now();
        if (document.visibilityState === "visible") {
            activeReadMs += Math.min(now - lastCheck, 1500);
        }
        lastCheck = now;

        if (activeReadMs < requiredReadMs) return;

        markNoteAsRead();
        window.clearInterval(readTimer);
        document.removeEventListener("visibilitychange", resetReadTime);
    }

    function resetReadTime() {
        lastCheck = Date.now();
    }

    readTimer = window.setInterval(updateReadTime, 1000);
    document.addEventListener("visibilitychange", resetReadTime);
})();
