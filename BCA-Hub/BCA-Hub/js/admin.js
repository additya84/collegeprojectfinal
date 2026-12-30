(function () {
  const apiBaseUrl = window.BCA_API_BASE || "https://collegeprojectfinal-1.onrender.com/api";
  const tokenKey = "bcaHubToken";
  const profileKey = "bcaHubProfile";

  let currentAdmin = null;
  let cachedQuizzes = [];
  let cachedNotes = [];
  let cachedStudents = [];

  const gateEl = document.getElementById("admGate");
  const gateMsgEl = document.getElementById("admGateMsg");
  const appEl = document.getElementById("admApp");
  const globalMsgEl = document.getElementById("admGlobalMsg");

  function getToken() {
    return localStorage.getItem(tokenKey) || "";
  }

  function setGlobalMsg(text, type) {
    globalMsgEl.textContent = text || "";
    globalMsgEl.className = "adm-msg " + (type || "info");
  }

  function todayIso() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  async function apiFetch(path, options) {
    const token = getToken();
    const headers = Object.assign(
      { "Content-Type": "application/json" },
      (options && options.headers) || {}
    );
    if (token) {
      headers.Authorization = "Bearer " + token;
    }

    const res = await fetch(apiBaseUrl + path, Object.assign({}, options, { headers }));
    const text = await res.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = null; }
    }

    if (res.status === 401 || res.status === 403) {
      throw Object.assign(new Error((data && data.message) || "Unauthorized admin access."), { authFailed: true });
    }
    if (!res.ok) {
      throw new Error((data && data.message) || "Request failed (" + res.status + ").");
    }
    return data;
  }

  function redirectToLogin(reason) {
    if (gateMsgEl && reason) gateMsgEl.textContent = reason;
    appEl.hidden = true;
    gateEl.hidden = false;
    setTimeout(function () {
      window.location.replace("admin-login.html");
    }, 900);
  }

  function clearEl(el) {
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  function badge(text, variant) {
    const span = document.createElement("span");
    span.className = "adm-badge adm-badge-" + variant;
    span.textContent = text;
    return span;
  }

  // ---------- Tab Navigation ----------
  const tabMeta = {
    overview: ["Overview", "Manage daily quizzes, notes, and students safely."],
    quizzes: ["Quiz Management", "Create, edit, or rotate today's Daily Quiz anytime."],
    notes: ["Notes Management", "Add, publish, edit, or remove study notes across Sem 1–6."],
    students: ["Student Management", "View registered accounts, edit roles, block, or remove users."]
  };

  function switchTab(tab) {
    document.querySelectorAll(".adm-nav-btn[data-tab]").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.tab === tab);
    });
    document.querySelectorAll(".adm-panel").forEach(function (panel) {
      panel.classList.toggle("active", panel.id === "tab-" + tab);
    });
    if (tabMeta[tab]) {
      document.getElementById("admPageTitle").textContent = tabMeta[tab][0];
      document.getElementById("admPageSub").textContent = tabMeta[tab][1];
    }
    document.getElementById("admSidebar").classList.remove("open");
    document.getElementById("admOverlay").classList.remove("show");
  }

  document.querySelectorAll(".adm-nav-btn[data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () { switchTab(btn.dataset.tab); });
  });
  document.querySelectorAll("[data-jump]").forEach(function (btn) {
    btn.addEventListener("click", function () { switchTab(btn.dataset.jump); });
  });

  document.getElementById("admMenuToggle").addEventListener("click", function () {
    document.getElementById("admSidebar").classList.toggle("open");
    document.getElementById("admOverlay").classList.toggle("show");
  });
  document.getElementById("admOverlay").addEventListener("click", function () {
    document.getElementById("admSidebar").classList.remove("open");
    document.getElementById("admOverlay").classList.remove("show");
  });

  document.getElementById("admLogoutBtn").addEventListener("click", function () {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(profileKey);
    sessionStorage.removeItem("bcaHubLoggedIn");
    window.location.replace("admin-login.html");
  });

  // ---------- Stats ----------
  async function loadStats() {
    const data = await apiFetch("/admin/stats");
    document.getElementById("statUsers").textContent = String(data.totalUsers || 0);
    document.getElementById("statBlocked").textContent = String(data.blockedUsers || 0);
    document.getElementById("statNotes").textContent = String(data.publishedNotes || 0);
    document.getElementById("statDaily").textContent = String(data.dailyQuizzes || 0);
  }

  // ---------- Quiz Question Builder ----------
  const questionsListEl = document.getElementById("quizQuestionsList");

  function addQuestionCard(preset) {
    const qData = preset || { question: "", options: ["", "", "", ""], answer: 0 };
    const opts = Array.isArray(qData.options) ? qData.options.slice(0, 4) : ["", "", "", ""];
    while (opts.length < 4) opts.push("");

    const card = document.createElement("div");
    card.className = "adm-q-item";

    const head = document.createElement("div");
    head.className = "adm-q-head";
    const label = document.createElement("strong");
    label.textContent = "Question";
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "adm-btn adm-btn-danger";
    removeBtn.style.padding = "4px 9px";
    removeBtn.style.fontSize = "11.5px";
    removeBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Remove';
    removeBtn.addEventListener("click", function () {
      card.remove();
      renumberQuestions();
    });
    head.appendChild(label);
    head.appendChild(removeBtn);

    const qField = document.createElement("div");
    qField.className = "adm-field";
    const qInput = document.createElement("input");
    qInput.type = "text";
    qInput.className = "q-text";
    qInput.placeholder = "Enter question text";
    qInput.value = qData.question || "";
    qField.appendChild(qInput);

    const optGrid = document.createElement("div");
    optGrid.className = "adm-opt-grid";
    opts.forEach(function (val, idx) {
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "q-opt";
      inp.placeholder = "Option " + (idx + 1);
      inp.value = val || "";
      inp.style.padding = "8px 10px";
      inp.style.border = "1px solid #cbd5e1";
      inp.style.borderRadius = "8px";
      inp.style.fontSize = "13px";
      optGrid.appendChild(inp);
    });

    const ansField = document.createElement("div");
    ansField.className = "adm-field";
    ansField.style.marginTop = "8px";
    ansField.style.marginBottom = "0";
    const ansLabel = document.createElement("label");
    ansLabel.textContent = "Correct Option";
    const ansSel = document.createElement("select");
    ansSel.className = "q-answer";
    [0, 1, 2, 3].forEach(function (i) {
      const o = document.createElement("option");
      o.value = String(i);
      o.textContent = "Option " + (i + 1);
      if (Number(qData.answer) === i) o.selected = true;
      ansSel.appendChild(o);
    });
    ansField.appendChild(ansLabel);
    ansField.appendChild(ansSel);

    card.appendChild(head);
    card.appendChild(qField);
    card.appendChild(optGrid);
    card.appendChild(ansField);
    questionsListEl.appendChild(card);
    renumberQuestions();
  }

  function renumberQuestions() {
    questionsListEl.querySelectorAll(".adm-q-item .adm-q-head strong").forEach(function (el, idx) {
      el.textContent = "Question " + (idx + 1);
    });
  }

  function collectQuestions() {
    const out = [];
    questionsListEl.querySelectorAll(".adm-q-item").forEach(function (card) {
      const question = card.querySelector(".q-text").value.trim();
      const options = Array.from(card.querySelectorAll(".q-opt")).map(function (i) { return i.value.trim(); }).filter(Boolean);
      const answer = Number(card.querySelector(".q-answer").value || 0);
      if (question && options.length >= 2) {
        out.push({ question, options, answer: answer < options.length ? answer : 0 });
      }
    });
    return out;
  }

  function resetQuizForm() {
    document.getElementById("quizEditId").value = "";
    document.getElementById("quizFormTitle").textContent = "Create / Update Daily Quiz";
    document.getElementById("quizTitle").value = "";
    document.getElementById("quizSubject").value = "";
    document.getElementById("quizSemester").value = "1";
    document.getElementById("quizDifficulty").value = "Daily";
    document.getElementById("quizDate").value = todayIso();
    document.getElementById("quizTime").value = "600";
    document.getElementById("quizIsDaily").checked = true;
    document.getElementById("quizIsPublished").checked = true;
    clearEl(questionsListEl);
    addQuestionCard();
  }

  document.getElementById("addQuestionBtn").addEventListener("click", function () { addQuestionCard(); });
  document.getElementById("quizResetBtn").addEventListener("click", resetQuizForm);
  document.getElementById("toggleJsonImportBtn").addEventListener("click", function () {
    const box = document.getElementById("jsonImportBox");
    box.hidden = !box.hidden;
  });
  document.getElementById("applyJsonImportBtn").addEventListener("click", function () {
    const raw = document.getElementById("quizJsonInput").value.trim();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("JSON must be a non-empty array of questions.");
      }
      clearEl(questionsListEl);
      parsed.forEach(function (q) { addQuestionCard(q); });
      document.getElementById("jsonImportBox").hidden = true;
      setGlobalMsg("Loaded " + parsed.length + " questions from JSON. Review and click Save Quiz.", "success");
    } catch (err) {
      setGlobalMsg("Invalid JSON: " + err.message, "error");
    }
  });

  // ---------- Quizzes CRUD ----------
  async function loadQuizzes() {
    const data = await apiFetch("/admin/quizzes");
    cachedQuizzes = Array.isArray(data.quizzes) ? data.quizzes : [];
    const tbody = document.getElementById("quizzesTableBody");
    clearEl(tbody);

    if (cachedQuizzes.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "adm-empty";
      td.textContent = "No custom quizzes yet. Create today's Daily Quiz above!";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    cachedQuizzes.forEach(function (q) {
      const tr = document.createElement("tr");

      const tdTitle = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = q.title || "Untitled Quiz";
      tdTitle.appendChild(strong);
      if (q.isDaily) {
        tdTitle.appendChild(document.createTextNode(" "));
        tdTitle.appendChild(badge("Daily", "amber"));
      }

      const tdSub = document.createElement("td");
      tdSub.textContent = (q.subject || "") + " • Sem " + (q.semester || 1);

      const tdStatus = document.createElement("td");
      tdStatus.appendChild(document.createTextNode((q.quizDate || "") + " "));
      tdStatus.appendChild(badge(q.isPublished ? "Published" : "Draft", q.isPublished ? "green" : "slate"));

      const tdCount = document.createElement("td");
      tdCount.textContent = String((q.questions && q.questions.length) || 0) + " Qs";

      const tdAct = document.createElement("td");
      const wrap = document.createElement("div");
      wrap.className = "adm-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "adm-btn adm-btn-soft";
      editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      editBtn.title = "Edit quiz";
      editBtn.addEventListener("click", function () {
        document.getElementById("quizEditId").value = q.id;
        document.getElementById("quizFormTitle").textContent = "Edit Quiz";
        document.getElementById("quizTitle").value = q.title || "";
        document.getElementById("quizSubject").value = q.subject || "";
        document.getElementById("quizSemester").value = String(q.semester || 1);
        document.getElementById("quizDifficulty").value = q.difficulty || "Daily";
        document.getElementById("quizDate").value = q.quizDate || todayIso();
        document.getElementById("quizTime").value = String(q.timeSeconds || 600);
        document.getElementById("quizIsDaily").checked = Boolean(q.isDaily);
        document.getElementById("quizIsPublished").checked = Boolean(q.isPublished);
        clearEl(questionsListEl);
        (q.questions || []).forEach(function (item) { addQuestionCard(item); });
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const playLink = document.createElement("a");
      playLink.className = "adm-btn adm-btn-soft";
      playLink.title = "Open quiz preview";
      playLink.target = "_blank";
      const dataUrl = apiBaseUrl + "/content/quizzes/" + encodeURIComponent(q.id) + "/questions";
      playLink.href = "quiz/quiz.html?data=" + encodeURIComponent(dataUrl) +
        "&subject=" + encodeURIComponent(q.subject || "BCA Quiz") +
        "&title=" + encodeURIComponent(q.title || "Daily Quiz") +
        "&time=" + encodeURIComponent(String(q.timeSeconds || 600)) +
        "&back=index.html";
      playLink.innerHTML = '<i class="fa-solid fa-play"></i>';

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "adm-btn adm-btn-danger";
      delBtn.title = "Delete quiz";
      delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
      delBtn.addEventListener("click", async function () {
        if (!confirm('Delete quiz "' + q.title + '"?')) return;
        try {
          await apiFetch("/admin/quizzes/" + encodeURIComponent(q.id), { method: "DELETE" });
          setGlobalMsg("Quiz deleted.", "success");
          await Promise.all([loadQuizzes(), loadStats()]);
        } catch (err) {
          setGlobalMsg(err.message, "error");
        }
      });

      wrap.appendChild(editBtn);
      if (q.isPublished) wrap.appendChild(playLink);
      wrap.appendChild(delBtn);
      tdAct.appendChild(wrap);

      tr.appendChild(tdTitle);
      tr.appendChild(tdSub);
      tr.appendChild(tdStatus);
      tr.appendChild(tdCount);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  document.getElementById("quizForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    const editId = document.getElementById("quizEditId").value;
    const questions = collectQuestions();
    if (questions.length === 0) {
      setGlobalMsg("Please add at least one complete question with 2+ options.", "error");
      return;
    }

    const payload = {
      title: document.getElementById("quizTitle").value.trim(),
      subject: document.getElementById("quizSubject").value.trim(),
      semester: Number(document.getElementById("quizSemester").value),
      difficulty: document.getElementById("quizDifficulty").value,
      quizDate: document.getElementById("quizDate").value || todayIso(),
      timeSeconds: Number(document.getElementById("quizTime").value) || 600,
      isDaily: document.getElementById("quizIsDaily").checked,
      isPublished: document.getElementById("quizIsPublished").checked,
      questions
    };

    try {
      const path = editId ? "/admin/quizzes/" + encodeURIComponent(editId) : "/admin/quizzes";
      await apiFetch(path, {
        method: editId ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      setGlobalMsg(editId ? "Quiz updated successfully!" : "Quiz published successfully!", "success");
      resetQuizForm();
      await Promise.all([loadQuizzes(), loadStats()]);
    } catch (err) {
      setGlobalMsg(err.message, "error");
    }
  });

  // ---------- Notes CRUD ----------
  function resetNoteForm() {
    document.getElementById("noteEditId").value = "";
    document.getElementById("noteFormTitle").textContent = "Add / Create Note";
    document.getElementById("noteTitle").value = "";
    document.getElementById("noteSubject").value = "";
    document.getElementById("noteSemester").value = "1";
    document.getElementById("noteUnit").value = "Unit 1";
    document.getElementById("noteFileUrl").value = "";
    document.getElementById("noteDescription").value = "";
    document.getElementById("noteIsPublished").checked = true;
  }

  document.getElementById("noteResetBtn").addEventListener("click", resetNoteForm);

  function renderNotes() {
    const semFilter = document.getElementById("notesFilterSem").value;
    const list = semFilter
      ? cachedNotes.filter(function (n) { return String(n.semester) === semFilter; })
      : cachedNotes;

    const tbody = document.getElementById("notesTableBody");
    clearEl(tbody);

    if (list.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "adm-empty";
      td.textContent = "No notes found for this filter.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    list.forEach(function (n) {
      const tr = document.createElement("tr");

      const tdTitle = document.createElement("td");
      const strong = document.createElement("strong");
      strong.textContent = n.title || "";
      tdTitle.appendChild(strong);

      const tdSub = document.createElement("td");
      tdSub.textContent = (n.subject || "") + " • Sem " + (n.semester || 1);

      const tdUnit = document.createElement("td");
      tdUnit.textContent = n.unit || "Unit 1";

      const tdStatus = document.createElement("td");
      tdStatus.appendChild(badge(n.isPublished ? "Published" : "Draft", n.isPublished ? "green" : "slate"));

      const tdAct = document.createElement("td");
      const wrap = document.createElement("div");
      wrap.className = "adm-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "adm-btn adm-btn-soft";
      editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      editBtn.addEventListener("click", function () {
        document.getElementById("noteEditId").value = n.id;
        document.getElementById("noteFormTitle").textContent = "Edit Note";
        document.getElementById("noteTitle").value = n.title || "";
        document.getElementById("noteSubject").value = n.subject || "";
        document.getElementById("noteSemester").value = String(n.semester || 1);
        document.getElementById("noteUnit").value = n.unit || "Unit 1";
        document.getElementById("noteFileUrl").value = n.fileUrl || "";
        document.getElementById("noteDescription").value = n.description || "";
        document.getElementById("noteIsPublished").checked = Boolean(n.isPublished);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "adm-btn adm-btn-danger";
      delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
      delBtn.addEventListener("click", async function () {
        if (!confirm('Delete note "' + n.title + '"?')) return;
        try {
          await apiFetch("/admin/notes/" + encodeURIComponent(n.id), { method: "DELETE" });
          setGlobalMsg("Note deleted.", "success");
          await Promise.all([loadNotes(), loadStats()]);
        } catch (err) {
          setGlobalMsg(err.message, "error");
        }
      });

      wrap.appendChild(editBtn);
      wrap.appendChild(delBtn);
      tdAct.appendChild(wrap);

      tr.appendChild(tdTitle);
      tr.appendChild(tdSub);
      tr.appendChild(tdUnit);
      tr.appendChild(tdStatus);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  async function loadNotes() {
    const data = await apiFetch("/admin/notes");
    cachedNotes = Array.isArray(data.notes) ? data.notes : [];
    renderNotes();
  }

  document.getElementById("notesFilterSem").addEventListener("change", renderNotes);

  document.getElementById("noteForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    const editId = document.getElementById("noteEditId").value;
    const payload = {
      title: document.getElementById("noteTitle").value.trim(),
      subject: document.getElementById("noteSubject").value.trim(),
      semester: Number(document.getElementById("noteSemester").value),
      unit: document.getElementById("noteUnit").value.trim() || "Unit 1",
      fileUrl: document.getElementById("noteFileUrl").value.trim(),
      description: document.getElementById("noteDescription").value.trim(),
      isPublished: document.getElementById("noteIsPublished").checked
    };

    try {
      const path = editId ? "/admin/notes/" + encodeURIComponent(editId) : "/admin/notes";
      await apiFetch(path, {
        method: editId ? "PUT" : "POST",
        body: JSON.stringify(payload)
      });
      setGlobalMsg(editId ? "Note updated successfully!" : "Note created successfully!", "success");
      resetNoteForm();
      await Promise.all([loadNotes(), loadStats()]);
    } catch (err) {
      setGlobalMsg(err.message, "error");
    }
  });

  // ---------- Students CRUD ----------
  async function loadStudents() {
    const search = document.getElementById("studentSearch").value.trim();
    const sem = document.getElementById("studentFilterSem").value;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (sem) params.set("semester", sem);
    const qs = params.toString() ? "?" + params.toString() : "";

    const data = await apiFetch("/admin/students" + qs);
    cachedStudents = Array.isArray(data.students) ? data.students : [];
    const tbody = document.getElementById("studentsTableBody");
    clearEl(tbody);

    if (cachedStudents.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "adm-empty";
      td.textContent = "No matching students found.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    cachedStudents.forEach(function (s) {
      const tr = document.createElement("tr");

      const tdUser = document.createElement("td");
      const nameEl = document.createElement("strong");
      nameEl.textContent = s.name || "Student";
      const emailEl = document.createElement("div");
      emailEl.style.fontSize = "12px";
      emailEl.style.color = "#64748b";
      emailEl.textContent = s.email || "";
      tdUser.appendChild(nameEl);
      tdUser.appendChild(emailEl);

      const tdMeta = document.createElement("td");
      tdMeta.textContent = (s.rollNumber || "—") + " • Sem " + (s.semester || "—");

      const tdProg = document.createElement("td");
      tdProg.textContent = (s.progress || "0") + "% • Quiz " + (s.quizScore || "0") + "%";

      const tdRole = document.createElement("td");
      tdRole.appendChild(badge(s.role || "Student", s.role === "Admin" ? "blue" : "slate"));
      tdRole.appendChild(document.createTextNode(" "));
      tdRole.appendChild(badge(s.isBlocked ? "Blocked" : "Active", s.isBlocked ? "red" : "green"));

      const tdAct = document.createElement("td");
      const wrap = document.createElement("div");
      wrap.className = "adm-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "adm-btn adm-btn-soft";
      editBtn.innerHTML = '<i class="fa-solid fa-pen"></i>';
      editBtn.addEventListener("click", function () {
        document.getElementById("editStudentId").value = s.id;
        document.getElementById("editStudentName").value = s.name || "";
        document.getElementById("editStudentRoll").value = s.rollNumber || "";
        document.getElementById("editStudentSem").value = s.semester || "";
        document.getElementById("editStudentRole").value = s.role || "Student";
        document.getElementById("editStudentBlocked").checked = Boolean(s.isBlocked);
        document.getElementById("studentEditCard").hidden = false;
        document.getElementById("studentEditCard").scrollIntoView({ behavior: "smooth" });
      });

      const blockBtn = document.createElement("button");
      blockBtn.type = "button";
      blockBtn.className = "adm-btn adm-btn-warn";
      blockBtn.title = s.isBlocked ? "Unblock student" : "Block student";
      blockBtn.innerHTML = s.isBlocked ? '<i class="fa-solid fa-unlock"></i>' : '<i class="fa-solid fa-ban"></i>';
      blockBtn.addEventListener("click", async function () {
        try {
          await apiFetch("/admin/students/" + encodeURIComponent(s.id), {
            method: "PUT",
            body: JSON.stringify({
              name: s.name,
              rollNumber: s.rollNumber || "",
              semester: s.semester || "",
              course: s.course || "BCA Student",
              role: s.role || "Student",
              isBlocked: !s.isBlocked
            })
          });
          setGlobalMsg(s.isBlocked ? "Student unblocked." : "Student blocked.", "success");
          await Promise.all([loadStudents(), loadStats()]);
        } catch (err) {
          setGlobalMsg(err.message, "error");
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "adm-btn adm-btn-danger";
      delBtn.title = "Delete student";
      delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
      delBtn.addEventListener("click", async function () {
        if (!confirm('Delete account "' + s.email + '"? This cannot be undone.')) return;
        try {
          await apiFetch("/admin/students/" + encodeURIComponent(s.id), { method: "DELETE" });
          setGlobalMsg("Student deleted.", "success");
          await Promise.all([loadStudents(), loadStats()]);
        } catch (err) {
          setGlobalMsg(err.message, "error");
        }
      });

      wrap.appendChild(editBtn);
      if (s.id !== currentAdmin.id) {
        wrap.appendChild(blockBtn);
        wrap.appendChild(delBtn);
      }
      tdAct.appendChild(wrap);

      tr.appendChild(tdUser);
      tr.appendChild(tdMeta);
      tr.appendChild(tdProg);
      tr.appendChild(tdRole);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  document.getElementById("studentSearchBtn").addEventListener("click", function () {
    loadStudents().catch(function (err) { setGlobalMsg(err.message, "error"); });
  });
  document.getElementById("studentEditCancel").addEventListener("click", function () {
    document.getElementById("studentEditCard").hidden = true;
  });
  document.getElementById("studentEditForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    const id = document.getElementById("editStudentId").value;
    try {
      await apiFetch("/admin/students/" + encodeURIComponent(id), {
        method: "PUT",
        body: JSON.stringify({
          name: document.getElementById("editStudentName").value.trim(),
          rollNumber: document.getElementById("editStudentRoll").value.trim(),
          semester: document.getElementById("editStudentSem").value.trim(),
          course: "BCA Student",
          role: document.getElementById("editStudentRole").value,
          isBlocked: document.getElementById("editStudentBlocked").checked
        })
      });
      document.getElementById("studentEditCard").hidden = true;
      setGlobalMsg("Student account updated.", "success");
      await Promise.all([loadStudents(), loadStats()]);
    } catch (err) {
      setGlobalMsg(err.message, "error");
    }
  });

  async function refreshAll() {
    setGlobalMsg("Loading latest data...", "info");
    try {
      await Promise.all([loadStats(), loadQuizzes(), loadNotes(), loadStudents()]);
      setGlobalMsg("", "info");
    } catch (err) {
      if (err.authFailed) {
        redirectToLogin("Session expired or unauthorized. Redirecting to Admin Login...");
        return;
      }
      setGlobalMsg(err.message, "error");
    }
  }

  document.getElementById("admRefreshBtn").addEventListener("click", refreshAll);

  // ---------- Fail-Closed Boot Sequence ----------
  async function boot() {
    if (!getToken()) {
      redirectToLogin("Please sign in as an Administrator to access this page.");
      return;
    }

    try {
      const data = await apiFetch("/admin/me");
      if (!data || !data.admin) {
        redirectToLogin("Access denied. Administrator role required.");
        return;
      }
      currentAdmin = data.admin;
      document.getElementById("admName").textContent = currentAdmin.name || "Admin";
      document.getElementById("admEmail").textContent = currentAdmin.email || "";

      gateEl.hidden = true;
      appEl.hidden = false;

      resetQuizForm();
      await refreshAll();
    } catch (err) {
      if (err.authFailed) {
        redirectToLogin("Access denied. This page is strictly for administrators.");
      } else {
        gateMsgEl.textContent = err.message || "Unable to verify admin session.";
      }
    }
  }

  boot();
})();
