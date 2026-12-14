
// =====================================
// ELDERCARE - MEDICATION MANAGEMENT
// =====================================

// GET TODAY'S DATE
function getToday() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// =====================================
// TIME FUNCTIONS - AM / PM
// =====================================

// DISPLAY TIME WITH AM / PM
function formatTime(medicine) {
    if (!medicine.time) return "";

    // Support previously saved 24-hour entries
    if (!medicine.period) {
        const [h, m] = medicine.time.split(":").map(Number);
        const period = h >= 12 ? "PM" : "AM";
        const hour = h % 12 || 12;

        return `${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
    }

    return `${medicine.time} ${medicine.period}`;
}

// CONVERT TIME INTO MINUTES FOR SORTING
function timeToMinutes(medicine) {
    let [hours, minutes] = medicine.time.split(":").map(Number);

    const period = medicine.period ||
        (hours >= 12 ? "PM" : "AM");

    if (hours === 12) {
        hours = 0;
    }

    if (period === "PM") {
        hours += 12;
    }

    return hours * 60 + minutes;
}

// =====================================
// LOCAL STORAGE
// =====================================

function loadData(key) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
}

let residents = loadData("eldercare_residents");
let medicines = loadData("eldercare_medicines");
let history = loadData("eldercare_history");

function saveData() {
    localStorage.setItem(
        "eldercare_residents",
        JSON.stringify(residents)
    );

    localStorage.setItem(
        "eldercare_medicines",
        JSON.stringify(medicines)
    );

    localStorage.setItem(
        "eldercare_history",
        JSON.stringify(history)
    );
}

// SAFE HTML DISPLAY
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// =====================================
// NAVIGATION
// =====================================

document.querySelectorAll(".nav-btn").forEach(button => {

    button.addEventListener("click", () => {

        const page = button.dataset.page;

        document.querySelectorAll(".page").forEach(section => {
            section.classList.remove("active");
        });

        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        document.getElementById(page).classList.add("active");

        button.classList.add("active");

        document.getElementById("page-title").textContent =
            button.textContent;

        refreshAll();
    });
});

// =====================================
// DATE DISPLAY
// =====================================

document.getElementById("today-date").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// =====================================
// RESIDENT MANAGEMENT
// =====================================

document.getElementById("resident-form")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const resident = {
        id: Date.now().toString(),
        name: document.getElementById("resident-name").value.trim(),
        age: Number(document.getElementById("resident-age").value),
        gender: document.getElementById("resident-gender").value,
        room: document.getElementById("resident-room").value.trim(),
        contact: document.getElementById("resident-contact").value.trim()
    };

    if (
        !resident.name ||
        resident.age < 1 ||
        resident.age > 120 ||
        !resident.gender ||
        !resident.room
    ) {
        alert("Please enter valid resident details.");
        return;
    }

    residents.push(resident);

    saveData();

    this.reset();

    refreshAll();

    alert("Resident added successfully!");
});

// DISPLAY RESIDENTS

function displayResidents() {

    const container = document.getElementById("resident-list");

    if (residents.length === 0) {
        container.innerHTML =
            '<p class="empty">No residents registered.</p>';
        return;
    }

    container.innerHTML = `
        <table>
            <tr>
                <th>Name</th>
                <th>Age</th>
                <th>Gender</th>
                <th>Room</th>
                <th>Contact</th>
                <th>Action</th>
            </tr>

            ${residents.map(resident => `
                <tr>
                    <td>${escapeHTML(resident.name)}</td>
                    <td>${resident.age}</td>
                    <td>${escapeHTML(resident.gender)}</td>
                    <td>${escapeHTML(resident.room)}</td>
                    <td>${escapeHTML(resident.contact || "-")}</td>

                    <td>
                        <button class="action-btn delete"
                            onclick="deleteResident('${resident.id}')">
                            Delete
                        </button>
                    </td>
                </tr>
            `).join("")}
        </table>
    `;
}

// DELETE RESIDENT

function deleteResident(id) {

    if (!confirm("Delete this resident and their medicine records?")) {
        return;
    }

    const medicineIds = medicines
        .filter(m => m.residentId === id)
        .map(m => m.id);

    residents = residents.filter(r => r.id !== id);

    medicines = medicines.filter(m => m.residentId !== id);

    history = history.filter(
        record => !medicineIds.includes(record.medicineId)
    );

    saveData();

    refreshAll();
}

// =====================================
// RESIDENT DROPDOWN
// =====================================

function updateResidentDropdown() {

    const dropdown = document.getElementById("medicine-resident");

    const previousValue = dropdown.value;

    dropdown.innerHTML = `
        <option value="">Select Resident</option>

        ${residents.map(resident => `
            <option value="${resident.id}">
                ${escapeHTML(resident.name)}
                - Room ${escapeHTML(resident.room)}
            </option>
        `).join("")}
    `;

    if (residents.some(r => r.id === previousValue)) {
        dropdown.value = previousValue;
    }
}

// =====================================
// MEDICINE MANAGEMENT
// =====================================

document.getElementById("medicine-form")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const medicine = {

        id: Date.now().toString(),

        residentId:
            document.getElementById("medicine-resident").value,

        name:
            document.getElementById("medicine-name").value.trim(),

        dosage:
            document.getElementById("medicine-dosage").value.trim(),

        frequency:
            document.getElementById("medicine-frequency").value,

        time:
            document.getElementById("medicine-time").value,

        period:
            document.getElementById("medicine-period").value,

        start:
            document.getElementById("medicine-start").value,

        end:
            document.getElementById("medicine-end").value
    };

    // VALIDATION

    const validTime =
        /^(0?[1-9]|1[0-2]):[0-5][0-9]$/.test(medicine.time);

    if (!residents.some(r => r.id === medicine.residentId)) {
        alert("Please select a valid resident.");
        return;
    }

    if (!validTime) {
        alert("Enter time in 12-hour format, such as 09:30.");
        return;
    }

    if (!medicine.name || !medicine.dosage) {
        alert("Please enter medicine details.");
        return;
    }

    if (medicine.start > medicine.end) {
        alert("End date cannot be before start date.");
        return;
    }

    if (medicine.end < getToday()) {
        alert("Medicine end date cannot be in the past.");
        return;
    }

    medicines.push(medicine);

    saveData();

    this.reset();

    // Restore AM as default
    document.getElementById("medicine-period").value = "AM";

    refreshAll();

    alert(
        "Medicine added successfully!\nScheduled time: " +
        formatTime(medicine)
    );
});

// DISPLAY MEDICINES

function displayMedicines() {

    const container = document.getElementById("medicine-list");

    if (medicines.length === 0) {
        container.innerHTML =
            '<p class="empty">No medicines added.</p>';
        return;
    }

    container.innerHTML = `
        <table>
            <tr>
                <th>Resident</th>
                <th>Medicine</th>
                <th>Dosage</th>
                <th>Frequency</th>
                <th>Time</th>
                <th>Duration</th>
                <th>Action</th>
            </tr>

            ${medicines.map(medicine => {

                const resident = residents.find(
                    r => r.id === medicine.residentId
                );

                return `
                    <tr>

                        <td>${escapeHTML(resident?.name || "Unknown")}</td>

                        <td>${escapeHTML(medicine.name)}</td>

                        <td>${escapeHTML(medicine.dosage)}</td>

                        <td>${escapeHTML(medicine.frequency)}</td>

                        <td>${escapeHTML(formatTime(medicine))}</td>

                        <td>
                            ${escapeHTML(medicine.start)}
                            to
                            ${escapeHTML(medicine.end)}
                        </td>

                        <td>
                            <button class="action-btn delete"
                                onclick="deleteMedicine('${medicine.id}')">
                                Delete
                            </button>
                        </td>

                    </tr>
                `;

            }).join("")}
        </table>
    `;
}

// DELETE MEDICINE

function deleteMedicine(id) {

    if (!confirm("Delete this medicine?")) return;

    medicines = medicines.filter(m => m.id !== id);

    saveData();

    refreshAll();
}

// =====================================
// MEDICINE SCHEDULE
// =====================================

function getStatus(medicineId, date) {

    const record = history.find(
        item =>
            item.medicineId === medicineId &&
            item.date === date
    );

    return record ? record.status : "Pending";
}

// GET TODAY'S SCHEDULE

function getTodaySchedule() {

    const today = getToday();

    return medicines
        .filter(medicine =>
            medicine.start <= today &&
            medicine.end >= today
        )
        .sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
}

// DISPLAY SCHEDULE

function renderSchedule(containerId) {

    const container = document.getElementById(containerId);

    const schedule = getTodaySchedule();

    if (schedule.length === 0) {
        container.innerHTML =
            '<p class="empty">No medicines scheduled for today.</p>';
        return;
    }

    container.innerHTML = `
        <table>

            <tr>
                <th>Resident</th>
                <th>Medicine</th>
                <th>Dosage</th>
                <th>Time</th>
                <th>Status</th>
                <th>Action</th>
            </tr>

            ${schedule.map(medicine => {

                const resident = residents.find(
                    r => r.id === medicine.residentId
                );

                const status = getStatus(medicine.id, getToday());

                return `
                    <tr>

                        <td>${escapeHTML(resident?.name || "Unknown")}</td>

                        <td>${escapeHTML(medicine.name)}</td>

                        <td>${escapeHTML(medicine.dosage)}</td>

                        <td>${escapeHTML(formatTime(medicine))}</td>

                        <td>
                            <span class="status ${status}">
                                ${status}
                            </span>
                        </td>

                        <td>

                            ${status === "Pending" ? `

                                <button class="action-btn done"
                                    onclick="markMedicine('${medicine.id}', 'Administered')">
                                    Administered
                                </button>

                                <button class="action-btn missed"
                                    onclick="markMedicine('${medicine.id}', 'Missed')">
                                    Missed
                                </button>

                            ` : status}

                        </td>

                    </tr>
                `;

            }).join("")}

        </table>
    `;
}

// =====================================
// ADMINISTRATION TRACKING
// =====================================

function markMedicine(medicineId, status) {

    const medicine = medicines.find(m => m.id === medicineId);

    if (!medicine) return;

    const today = getToday();

    const existing = history.find(
        item =>
            item.medicineId === medicineId &&
            item.date === today
    );

    if (existing) {
        alert("This medicine already has a recorded status today.");
        return;
    }

    if (status === "Administered") {

        if (!confirm("Confirm that this medicine was actually administered as prescribed?")) {
            return;
        }
    }

    if (status === "Missed") {

        if (!confirm("Confirm that this scheduled dose was missed?")) {
            return;
        }
    }

    history.push({

        id: Date.now().toString(),

        medicineId: medicineId,

        medicineName: medicine.name,

        residentId: medicine.residentId,

        residentName:
            residents.find(r => r.id === medicine.residentId)?.name || "Unknown",

        scheduledTime: formatTime(medicine),

        date: today,

        time: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        }),

        status: status
    });

    saveData();

    refreshAll();

    alert("Administration status recorded successfully!");
}

// =====================================
// ADMINISTRATION HISTORY
// =====================================

document.getElementById("history-date").value = getToday();

document.getElementById("history-date")
.addEventListener("change", displayHistory);

function displayHistory() {

    const container = document.getElementById("history-list");

    const selectedDate =
        document.getElementById("history-date").value;

    const records = history.filter(
        record => record.date === selectedDate
    );

    if (records.length === 0) {

        container.innerHTML =
            '<p class="empty">No history available for this date.</p>';

        return;
    }

    container.innerHTML = `
        <table>

            <tr>
                <th>Resident</th>
                <th>Medicine</th>
                <th>Scheduled Time</th>
                <th>Date</th>
                <th>Recorded Time</th>
                <th>Status</th>
            </tr>

            ${records.map(record => `

                <tr>

                    <td>${escapeHTML(record.residentName)}</td>

                    <td>${escapeHTML(record.medicineName)}</td>

                    <td>${escapeHTML(record.scheduledTime || "-")}</td>

                    <td>${escapeHTML(record.date)}</td>

                    <td>${escapeHTML(record.time)}</td>

                    <td>
                        <span class="status ${record.status}">
                            ${escapeHTML(record.status)}
                        </span>
                    </td>

                </tr>

            `).join("")}

        </table>
    `;
}

// =====================================
// DASHBOARD AND REPORTS
// =====================================

function updateDashboard() {

    const schedule = getTodaySchedule();

    const administered = history.filter(
        item =>
            item.date === getToday() &&
            item.status === "Administered"
    ).length;

    const missed = history.filter(
        item =>
            item.date === getToday() &&
            item.status === "Missed"
    ).length;

    const pending = Math.max(
        0,
        schedule.length - administered - missed
    );

    document.getElementById("total-residents").textContent =
        residents.length;

    document.getElementById("total-medicines").textContent =
        medicines.length;

    document.getElementById("administered-count").textContent =
        administered;

    document.getElementById("missed-count").textContent =
        missed;

    document.getElementById("report-total").textContent =
        schedule.length;

    document.getElementById("report-administered").textContent =
        administered;

    document.getElementById("report-missed").textContent =
        missed;

    document.getElementById("report-pending").textContent =
        pending;

    renderSchedule("dashboard-schedule");
}

// =====================================
// REFRESH ALL SECTIONS
// =====================================

function refreshAll() {

    displayResidents();

    updateResidentDropdown();

    displayMedicines();

    renderSchedule("schedule-list");

    displayHistory();

    updateDashboard();
}

// =====================================
// START APPLICATION
// =====================================

refreshAll();
