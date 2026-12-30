const apiBaseUrl = "https://collegeprojectfinal-1.onrender.com/api";
const storageKey = "bcaHubProfile";
const tokenKey = "bcaHubToken";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = loginForm.querySelector('button[type="submit"]');

// Pre-warm the Render backend while the user is still typing
fetch(apiBaseUrl.replace(/\/api\/?$/, "/health"), { method: "GET", cache: "no-store" }).catch(() => {});

function showLoginMessage(message, isError = false) {
    loginMessage.textContent = message;
    loginMessage.style.color = isError ? "#dc2626" : "#16a34a";
}

async function readResponse(response) {
    const responseText = await response.text();

    if (!responseText) {
        return null;
    }

    try {
        return JSON.parse(responseText);
    } catch {
        throw new Error("The login server returned an unreadable response. Please try again later.");
    }
}

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        email: document.getElementById("loginEmail").value.trim(),
        password: document.getElementById("loginPassword").value
    };

    loginButton.disabled = true;
    showLoginMessage("Checking login...");

    try {
        const response = await fetch(`${apiBaseUrl}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await readResponse(response);

        if (!response.ok) {
            throw new Error(data?.message || "Login failed. Check your email and password.");
        }

        if (!data?.token || !data?.user) {
            throw new Error("The login server response is missing account information. Please try again later.");
        }

        localStorage.setItem(tokenKey, data.token);
        localStorage.setItem(storageKey, JSON.stringify({
            fullName: data.user.name || data.user.fullName || "Student",
            email: data.user.email || payload.email,
            rollNumber: data.user.rollNumber || "",
            semester: data.user.semester || "",
            course: "BCA Student",
            role: data.user.role || "Student"
        }));
        sessionStorage.setItem("bcaHubLoggedIn", "true");

        window.location.href = "index.html";
    } catch (error) {
        if (error instanceof TypeError) {
            showLoginMessage("Can’t reach the login server right now. It may be unavailable or starting up. Please try again in a minute.", true);
        } else {
            showLoginMessage(error.message || "Login failed. Please try again.", true);
        }
    } finally {
        loginButton.disabled = false;
    }
});
