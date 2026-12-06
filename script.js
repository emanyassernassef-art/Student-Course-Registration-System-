// ================= DEFAULT DATA & SETTINGS =================
const defaultCourses = [
    { id: 1, code: "PL-2", section: "Sec 1", name: "Programming Language 2", credits: 3, instructor: "Dr. Ahmed Hassan", room: "Room 101", day: "Sunday", time: "9:00 AM - 11:00 AM", enrolled: 25, capacity: 30, registered: true },
    { id: 2, code: "DS-1", section: "Sec 1", name: "Data Structure 1", credits: 3, instructor: "Dr. Mona Ali", room: "Room 205", day: "Monday", time: "11:30 AM - 1:30 PM", enrolled: 28, capacity: 30, registered: true },
    { id: 3, code: "DB-1", section: "Sec 2", name: "Database 1", credits: 3, instructor: "Dr. Omar Khaled", room: "Lab 3", day: "Tuesday", time: "10:00 AM - 12:00 PM", enrolled: 20, capacity: 25, registered: true },
    { id: 4, code: "LD", section: "Sec 1", name: "Logic Design", credits: 3, instructor: "Dr. Sara Ibrahim", room: "Room 112", day: "Wednesday", time: "1:00 PM - 3:00 PM", enrolled: 30, capacity: 30, registered: true },
    { id: 5, code: "DC", section: "Sec 1", name: "Data Communication", credits: 3, instructor: "Dr. Youssef Adel", room: "Room 304", day: "Thursday", time: "9:30 AM - 11:30 AM", enrolled: 18, capacity: 30, registered: false },
    { id: 6, code: "SA", section: "Sec 1", name: "System Analysis", credits: 3, instructor: "Dr. Nourhan Mostafa", room: "Room 220", day: "Thursday", time: "12:00 PM - 2:00 PM", enrolled: 22, capacity: 30, registered: false },
    { id: 7, code: "AI-301", section: "Sec 1", name: "Artificial Intelligence", credits: 3, instructor: "Dr. Ali Mahmoud", room: "Room 105", day: "Sunday", time: "9:00 AM - 11:00 AM", enrolled: 15, capacity: 25, registered: false }
];

const defaultSettings = {
    regOpen: true,
    regStart: "2026-01-01",
    regEnd: "2026-12-31",
    maxCredits: 18,
    minCredits: 9,
    maxCourses: 6
};

let courses = JSON.parse(localStorage.getItem("uni_courses")) || defaultCourses;
let settings = JSON.parse(localStorage.getItem("uni_settings")) || defaultSettings;
let editIdx = -1;

function saveState() {
    localStorage.setItem("uni_courses", JSON.stringify(courses));
    localStorage.setItem("uni_settings", JSON.stringify(settings));
}

function showMsg(text, isError = false) {
    const box = document.getElementById("msgBox");
    if (!box) {
        alert(text);
        return;
    }
    box.textContent = text;
    box.className = "msg-box " + (isError ? "msg-err" : "msg-ok");
    setTimeout(() => { box.className = "msg-box"; }, 4500);
}

function isPeriodActive() {
    if (!settings.regOpen) return false;
    const today = new Date().toISOString().split("T")[0];
    if (settings.regStart && today < settings.regStart) return false;
    if (settings.regEnd && today > settings.regEnd) return false;
    return true;
}

// ================= 1. LOGIN & ROLE-BASED ACCESS =================
function loginUser(e) {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    const pass = document.getElementById("password").value.trim();
    const role = document.getElementById("role").value;

    if (!email || pass.length < 4) {
        showMsg("Please enter a valid email and password (at least 4 characters).", true);
        return;
    }

    localStorage.setItem("userEmail", email);
    localStorage.setItem("userRole", role);
    window.location.href = role === "admin" ? "admin.html" : "Dashboard.html";
}

function logoutUser(e) {
    if (e) e.preventDefault();
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userRole");
    window.location.href = "log.html";
}

function checkAuth(requiredRole = null) {
    const email = localStorage.getItem("userEmail");
    const role = localStorage.getItem("userRole");

    if (!email) {
        window.location.href = "log.html";
        return;
    }

    if (role === "admin" && requiredRole !== "admin") {
        window.location.href = "admin.html";
        return;
    }

    if (requiredRole === "admin" && role !== "admin") {
        alert("Access Denied: Admins only.");
        window.location.href = "Dashboard.html";
        return;
    }

    const userBadge = document.getElementById("navUser");
    if (userBadge) userBadge.textContent = `${email} (${role})`;

    const studentLinks = document.querySelectorAll(".student-only");
    const adminLinks = document.querySelectorAll(".admin-only");

    if (role === "admin") {
        studentLinks.forEach(el => el.style.display = "none");
        adminLinks.forEach(el => el.style.display = "list-item");
    } else {
        studentLinks.forEach(el => el.style.display = "list-item");
        adminLinks.forEach(el => el.style.display = "none");
    }
}

// ================= DASHBOARD STATS (STUDENT) =================
function renderDashboard() {
    checkAuth("student");
    const registered = courses.filter(c => c.registered);
    const totalCredits = registered.reduce((sum, c) => sum + Number(c.credits), 0);
    const availableCount = courses.filter(c => !c.registered && c.enrolled < c.capacity).length;

    const regEl = document.getElementById("dashRegCount");
    const hrsEl = document.getElementById("dashCreditHrs");
    const availEl = document.getElementById("dashAvailCount");
    const periodEl = document.getElementById("dashPeriodStatus");

    if (regEl) regEl.textContent = `${registered.length} / ${settings.maxCourses}`;
    if (hrsEl) hrsEl.textContent = `${totalCredits} / ${settings.maxCredits}`;
    if (availEl) availEl.textContent = availableCount;

    if (periodEl) {
        const active = isPeriodActive();
        periodEl.innerHTML = active
            ? `<span class="badge badge-open">Open (${settings.regStart} to ${settings.regEnd})</span>`
            : `<span class="badge badge-full">Closed</span>`;
    }
}

// ================= 2. SEARCH / BROWSE COURSES =================
function renderCourses() {
    checkAuth("student");
    const grid = document.getElementById("coursesGrid");
    if (!grid) return;

    const searchVal = (document.getElementById("searchInput")?.value || "").toLowerCase();
    const filterVal = document.getElementById("filterSelect")?.value || "all";

    const filtered = courses.filter(c => {
        const matchesSearch =
            c.code.toLowerCase().includes(searchVal) ||
            c.name.toLowerCase().includes(searchVal) ||
            c.instructor.toLowerCase().includes(searchVal);

        if (filterVal === "available") return matchesSearch && c.enrolled < c.capacity && !c.registered;
        if (filterVal === "registered") return matchesSearch && c.registered;
        return matchesSearch;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<p style="grid-column:1/-1; text-align:center; padding:30px;">No matching courses found.</p>`;
        return;
    }

    grid.innerHTML = filtered.map(c => {
        const realIdx = courses.findIndex(item => item.id === c.id);
        const full = c.enrolled >= c.capacity;

        const btn = c.registered
            ? `<button type="button" class="btn btn-danger" style="width:100%" onclick="dropCourse(${realIdx})">Drop Section</button>`
            : full
            ? `<button type="button" class="btn btn-secondary" style="width:100%" disabled>Section Full</button>`
            : `<button type="button" class="btn btn-primary" style="width:100%" onclick="registerCourse(${realIdx})">Register Section</button>`;

        return `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                    <span class="badge">${c.code} - ${c.section}</span>
                    <span class="badge ${full ? 'badge-full' : ''}">Seats: ${c.enrolled}/${c.capacity}</span>
                </div>
                <h3 style="margin-bottom:6px; color:#103467;">${c.name}</h3>
                <p style="color:#4D79A8;font-size:14px;margin-bottom:6px"><strong>Instructor:</strong> ${c.instructor}</p>
                <p style="color:#223A5E;font-size:14px;margin-bottom:6px"><strong>Schedule:</strong> ${c.day} | ${c.time}</p>
                <p style="color:#223A5E;font-size:14px;margin-bottom:14px"><strong>Room:</strong> ${c.room} &bull; <strong>Credits:</strong> ${c.credits} hrs</p>
                ${btn}
            </div>
        `;
    }).join("");
}

// ================= 3. REGISTER COURSE SECTION =================
function registerCourse(i) {
    if (!isPeriodActive()) {
        showMsg("Registration period is currently CLOSED.", true);
        return;
    }

    const target = courses[i];
    if (target.registered) return;

    if (target.enrolled >= target.capacity) {
        showMsg("Cannot register: This section is already full.", true);
        return;
    }

    const registeredCourses = courses.filter(c => c.registered);

    if (registeredCourses.some(c => c.code === target.code)) {
        showMsg(`You are already registered in another section of ${target.code}.`, true);
        return;
    }

    if (registeredCourses.length + 1 > settings.maxCourses) {
        showMsg(`Limit Exceeded: Maximum allowed courses is ${settings.maxCourses}.`, true);
        return;
    }

    const currentCredits = registeredCourses.reduce((sum, c) => sum + Number(c.credits), 0);
    if (currentCredits + Number(target.credits) > settings.maxCredits) {
        showMsg(`Credit Limit Exceeded: Adding ${target.credits} hrs exceeds max limit (${settings.maxCredits} hrs).`, true);
        return;
    }

    const conflict = registeredCourses.find(c => c.day === target.day && c.time === target.time);
    if (conflict) {
        showMsg(`Schedule Conflict with ${conflict.code} (${conflict.day} at ${conflict.time}).`, true);
        return;
    }

    target.registered = true;
    target.enrolled++;
    saveState();
    renderCourses();
    showMsg(`Successfully registered ${target.code} (${target.section})!`);
}

// ================= 4. DROP COURSE SECTION =================
function dropCourse(i) {
    if (!isPeriodActive()) {
        showMsg("Add/Drop period is currently CLOSED. You cannot drop courses now.", true);
        return;
    }

    const target = courses[i];
    if (!target || !target.registered) return;

    target.registered = false;
    target.enrolled = Math.max(0, target.enrolled - 1);
    saveState();
    renderCourses();
    renderSchedule();
    showMsg(`Dropped ${target.code} (${target.section}) successfully.`);
}

// ================= 5. VIEW STUDENT SCHEDULE =================
function renderSchedule() {
    checkAuth("student");
    const tbody = document.getElementById("scheduleTableBody");
    if (!tbody) return;

    const registered = courses.filter(c => c.registered);
    const totalCredits = registered.reduce((sum, c) => sum + Number(c.credits), 0);

    const summaryEl = document.getElementById("scheduleSummary");
    if (summaryEl) {
        summaryEl.textContent = `Registered Courses: ${registered.length} | Total Credits: ${totalCredits} / ${settings.maxCredits} hrs`;
    }

    if (registered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="padding:25px;">No courses registered yet. Go to <b>Course List</b> to register.</td></tr>`;
        return;
    }

    const dayOrder = { Sunday: 1, Monday: 2, Tuesday: 3, Wednesday: 4, Thursday: 5, Friday: 6, Saturday: 7 };
    registered.sort((a, b) => (dayOrder[a.day] || 9) - (dayOrder[b.day] || 9));

    tbody.innerHTML = registered.map(c => {
        const realIdx = courses.findIndex(item => item.id === c.id);
        return `
            <tr>
                <td><strong>${c.day}</strong></td>
                <td>${c.time}</td>
                <td>${c.code} (${c.section})</td>
                <td>${c.name}</td>
                <td>${c.credits}</td>
                <td>${c.room}</td>
                <td>${c.instructor}</td>
                <td>
                    <button type="button" class="btn btn-danger" onclick="dropCourse(${realIdx})">Drop</button>
                </td>
            </tr>
        `;
    }).join("");
}

// ================= 6. ADMIN TABS & MANAGE COURSES =================
function switchAdminTab(tabName, btnEl) {
    document.querySelectorAll(".tab-panel").forEach(panel => panel.classList.remove("active"));
    document.querySelectorAll(".tab-btn").forEach(btn => btn.classList.remove("active"));

    const targetPanel = document.getElementById(`tab-${tabName}`);
    if (targetPanel) targetPanel.classList.add("active");
    if (btnEl) btnEl.classList.add("active");
}

function renderAdmin() {
    checkAuth("admin");
    loadSettingsToForm();

    const tbody = document.getElementById("adminTableBody");
    if (!tbody) return;

    tbody.innerHTML = courses.map((c, i) => `
        <tr>
            <td><strong>${c.code}</strong></td>
            <td>${c.section}</td>
            <td>${c.name}</td>
            <td>${c.credits}</td>
            <td>${c.instructor}</td>
            <td>${c.day} ${c.time} (${c.room})</td>
            <td>${c.enrolled}/${c.capacity}</td>
            <td>
                <button type="button" class="btn btn-secondary" onclick="startEdit(${i})">Edit</button>
                <button type="button" class="btn btn-danger" onclick="delCourse(${i})">Delete</button>
            </td>
        </tr>
    `).join("");
}

function saveCourse(e) {
    e.preventDefault();
    const capacityVal = Number(document.getElementById("cCapacity").value);
    const currentEnrolled = editIdx > -1 ? courses[editIdx].enrolled : 0;

    if (capacityVal < currentEnrolled) {
        showMsg(`Capacity cannot be less than currently enrolled students (${currentEnrolled}).`, true);
        return;
    }

    const item = {
        id: editIdx > -1 ? courses[editIdx].id : Date.now(),
        code: document.getElementById("cCode").value.trim().toUpperCase(),
        section: document.getElementById("cSection").value.trim(),
        name: document.getElementById("cName").value.trim(),
        credits: Number(document.getElementById("cCredits").value),
        instructor: document.getElementById("cInstructor").value.trim(),
        room: document.getElementById("cRoom").value.trim(),
        day: document.getElementById("cDay").value,
        time: document.getElementById("cTime").value.trim(),
        capacity: capacityVal,
        enrolled: currentEnrolled,
        registered: editIdx > -1 ? courses[editIdx].registered : false
    };

    if (editIdx > -1) {
        courses[editIdx] = item;
        editIdx = -1;
        document.getElementById("saveBtn").textContent = "Save Course";
        showMsg("Course section updated successfully.");
    } else {
        courses.push(item);
        showMsg("New course section added successfully.");
    }

    saveState();
    document.getElementById("courseForm").reset();
    renderAdmin();
}

function startEdit(i) {
    const coursesTabBtn = document.querySelector(".tab-btn");
    switchAdminTab("courses", coursesTabBtn);

    const c = courses[i];
    editIdx = i;
    document.getElementById("cCode").value = c.code;
    document.getElementById("cSection").value = c.section;
    document.getElementById("cName").value = c.name;
    document.getElementById("cCredits").value = c.credits;
    document.getElementById("cInstructor").value = c.instructor;
    document.getElementById("cRoom").value = c.room;
    document.getElementById("cDay").value = c.day;
    document.getElementById("cTime").value = c.time;
    document.getElementById("cCapacity").value = c.capacity;
    document.getElementById("saveBtn").textContent = "Update Course";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function delCourse(i) {
    if (!confirm(`Are you sure you want to delete ${courses[i].code}?`)) return;
    courses.splice(i, 1);
    saveState();
    renderAdmin();
    showMsg("Course section deleted.");
}

// ================= 7 & 8. ADMIN SETTINGS (PERIOD & LIMITS) =================
function loadSettingsToForm() {
    if (!document.getElementById("setRegOpen")) return;
    document.getElementById("setRegOpen").value = settings.regOpen ? "true" : "false";
    document.getElementById("setRegStart").value = settings.regStart;
    document.getElementById("setRegEnd").value = settings.regEnd;
    document.getElementById("setMaxCredits").value = settings.maxCredits;
    document.getElementById("setMaxCourses").value = settings.maxCourses;
}

function savePeriodSettings(e) {
    e.preventDefault();
    const start = document.getElementById("setRegStart").value;
    const end = document.getElementById("setRegEnd").value;

    if (start && end && start > end) {
        showMsg("Start date cannot be after End date.", true);
        return;
    }

    settings.regOpen = document.getElementById("setRegOpen").value === "true";
    settings.regStart = start;
    settings.regEnd = end;
    saveState();
    showMsg("Registration & Drop period settings updated!");
}

function saveLimitSettings(e) {
    e.preventDefault();
    const maxCr = Number(document.getElementById("setMaxCredits").value);
    const maxCo = Number(document.getElementById("setMaxCourses").value);

    if (maxCr < 3 || maxCo < 1) {
        showMsg("Please enter valid positive limits.", true);
        return;
    }

    settings.maxCredits = maxCr;
    settings.maxCourses = maxCo;
    saveState();
    showMsg("Credit & Course limits updated!");
}