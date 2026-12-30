const learningStatsKey = "bcaHubLearningStats";
const profileKey = "bcaHubProfile";
const tokenKey = "bcaHubToken";
const apiBaseUrl = "https://collegeprojectfinal-1.onrender.com/api";

const NOTE_PROGRESS_POINTS = 2;     // 1 real note read = +2%
const QUIZ_PROGRESS_POINTS = 8;     // 1 quiz attempted = +8%

function getProfile() {
    try {
        return JSON.parse(localStorage.getItem(profileKey)) || {};
    } catch {
        return {};
    }
}

function getDisplayName(profile = getProfile()) {
    return profile.fullName || profile.name || "Student";
}

function getDashboardAvatar(profile) {
    const avatar = profile.avatar || "assets/images/profile.png";

    if (avatar.startsWith("../assets/")) {
        return avatar.replace("../assets/", "assets/");
    }

    return avatar;
}

function isRealNoteEntry(note) {
    if (!note || !note.noteId) return false;
    if (note.source === "real-note-read") return true;
    return /\/pages\/notes\/semester[1-6]\/(?!index\.html$)[^/]+\.html$/i.test(String(note.noteId));
}

function renderUserDetails() {
    const profile = getProfile();
    const displayName = getDisplayName(profile);
    const course = profile.course || "BCA Student";
    const avatar = getDashboardAvatar(profile);
    const topWelcome = document.querySelector(".top-left p");
    const bannerTitle = document.querySelector(".welcome-left h1");
    const profileName = document.querySelector(".profile-text h4");
    const profileCourse = document.querySelector(".profile-text span");
    const profileImage = document.querySelector(".profile img");
    const profileBox = document.querySelector(".profile");

    if (topWelcome) {
        topWelcome.textContent = `Welcome back, ${displayName}`;
    }

    if (bannerTitle) {
        bannerTitle.textContent = "";
        bannerTitle.append("Welcome Back,");
        bannerTitle.append(document.createElement("br"));
        bannerTitle.append(displayName);
    }

    if (profileName) {
        profileName.textContent = displayName;
    }

    if (profileCourse) {
        profileCourse.textContent = course;
    }

    if (profileImage) {
        profileImage.src = avatar;
    }

    if (profileBox) {
        profileBox.addEventListener("click", () => {
            window.location.href = "./profile/profile.html";
        });
    }
}

function getLearningStats() {
    try {
        const stats = JSON.parse(localStorage.getItem(learningStatsKey)) || {};
        return {
            ...stats,
            notes: Array.isArray(stats.notes) ? stats.notes : [],
            quizzes: Array.isArray(stats.quizzes) ? stats.quizzes : []
        };
    } catch {
        return { notes: [], quizzes: [] };
    }
}

function calculateProgress(stats) {
    const uniqueQuizzes = new Map();
    (Array.isArray(stats.quizzes) ? stats.quizzes : []).forEach((quiz, index) => {
        if (!quiz || !Number.isFinite(Number(quiz.percent))) return;
        const quizId = quiz.quizId || `${quiz.subject || "quiz"}-${quiz.title || index}`;
        uniqueQuizzes.set(quizId, quiz);
    });
    const quizzes = Array.from(uniqueQuizzes.values());

    // Only count genuine subject note reads (never button clicks or index pages)
    const uniqueNotes = new Map();
    (Array.isArray(stats.notes) ? stats.notes : []).forEach((note) => {
        if (!isRealNoteEntry(note)) return;
        uniqueNotes.set(String(note.noteId).toLowerCase(), note);
    });
    const notes = Array.from(uniqueNotes.values());

    const averageScore = quizzes.length
        ? Math.round(quizzes.reduce((total, quiz) => total + Number(quiz.percent || 0), 0) / quizzes.length)
        : 0;

    const progress = Math.max(0, Math.min(100, (notes.length * NOTE_PROGRESS_POINTS) + (quizzes.length * QUIZ_PROGRESS_POINTS)));

    return {
        progress,
        quizzesTaken: quizzes.length,
        notesRead: notes.length,
        averageScore
    };
}

function updateProfileProgress(progressData) {
    const savedProfile = localStorage.getItem(profileKey);

    if (!savedProfile) {
        return;
    }

    try {
        const profile = JSON.parse(savedProfile);
        profile.completedCourses = String(progressData.notesRead);
        profile.quizScore = String(progressData.averageScore);
        profile.progress = String(progressData.progress);
        localStorage.setItem(profileKey, JSON.stringify(profile));
        syncProfileProgress(profile);
    } catch {
    }
}

async function syncProfileProgress(profile) {
    const token = localStorage.getItem(tokenKey);

    if (!token) {
        return;
    }

    try {
        await fetch(`${apiBaseUrl}/profile/me`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(profile)
        });
    } catch {
    }
}

function renderProgress() {
    const progressData = calculateProgress(getLearningStats());
    const circle = document.querySelector(".circle");
    const circleValue = document.querySelector(".circle h1");
    const progressList = document.querySelector(".progress-list");
    const statCards = document.querySelectorAll(".stats-card .card-content h2");

    if (circle) {
        const degrees = Math.round((progressData.progress / 100) * 360);
        circle.style.background = `conic-gradient(#6d5dfc 0deg, #6d5dfc ${degrees}deg, #e2e8f0 ${degrees}deg, #e2e8f0 360deg)`;
    }

    if (circleValue) {
        circleValue.textContent = `${progressData.progress}%`;
        circleValue.style.color = "#6d5dfc";
    }

    // Update real stats cards (keep Previous Papers count intact at index 2)
    if (statCards.length >= 4) {
        statCards[0].textContent = String(progressData.notesRead);
        statCards[1].textContent = String(progressData.quizzesTaken);
        statCards[3].textContent = `${progressData.averageScore}%`;
    }

    if (progressList) {
        progressList.innerHTML = `
            <p>Notes read: <strong>${progressData.notesRead}</strong></p>
            <p>Quiz attempted: <strong>${progressData.quizzesTaken}</strong></p>
        `;
    }

    updateProfileProgress(progressData);
}

renderUserDetails();
renderProgress();
window.addEventListener("storage", (event) => {
    if (event.key === learningStatsKey) renderProgress();
});
