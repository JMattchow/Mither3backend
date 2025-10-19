document.addEventListener("DOMContentLoaded", () => {
  const API_BASE = "http://localhost:5000";
  const token = localStorage.getItem("token");

  // ================= CALENDAR =================
  const calendarEl = document.getElementById("calendar");
  const monthYearEl = document.getElementById("monthYear");
  const prevMonthBtn = document.getElementById("prevMonth");
  const nextMonthBtn = document.getElementById("nextMonth");

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  let today = new Date();
  let currentMonth = today.getMonth();
  let currentYear = today.getFullYear();

  function renderCalendar(month, year) {
    calendarEl.innerHTML = "";

    // Weekday headers
    weekdays.forEach(day => {
      const div = document.createElement("div");
      div.textContent = day;
      div.classList.add("weekday");
      calendarEl.appendChild(div);
    });

    const firstDay = new Date(year, month).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Empty slots before start
    for (let i = 0; i < firstDay; i++) {
      calendarEl.appendChild(document.createElement("div"));
    }

    // Days
    for (let d = 1; d <= daysInMonth; d++) {
      const div = document.createElement("div");
      div.textContent = d;

      if (d === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
        div.classList.add("highlight");
      }

      calendarEl.appendChild(div);
    }

    monthYearEl.textContent = new Date(year, month).toLocaleString("default", {
      month: "long",
      year: "numeric",
    });
  }

  prevMonthBtn.addEventListener("click", () => {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
    renderCalendar(currentMonth, currentYear);
  });

  nextMonthBtn.addEventListener("click", () => {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
    renderCalendar(currentMonth, currentYear);
  });

  renderCalendar(currentMonth, currentYear);

  // ================= EMPLOYEES =================
  async function loadEmployees() {
    try {
      const res = await fetch(`${API_BASE}/employees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const employees = await res.json();
      const total = employees.length || 0;

      document.getElementById("totalEmployees").textContent = total;

      // Progress circle
      const circle = document.querySelector(".total-employees svg circle");
      const text = document.querySelector(".total-employees .circle-text");
      const radius = 30;
      const circumference = 2 * Math.PI * radius;

      let percent = total > 0 ? 100 : 0; // ❗ adjust if you want real % calculation
      circle.style.strokeDasharray = circumference;
      circle.style.strokeDashoffset = circumference - (percent / 100) * circumference;
      text.textContent = percent + "%";
    } catch (err) {
      console.error("Failed to fetch employees:", err);
      document.getElementById("totalEmployees").textContent = "0";
    }
  }

  // ================= SHIFTS =================
async function updateShiftInfo() {
  const now = new Date();
  const hours = now.getHours();
  const isDayShift = hours >= 7 && hours < 19;

  // Pattern:
  // AM → Day, Night, Day
  // PM → Night, Day, Night
  const shiftLabels = isDayShift
    ? [
        { label: "Shift in Progress", type: "Day Shift" },
        { label: "Last Shift", type: "Night Shift" },
        { label: "Next Shift", type: "Day Shift" }
      ]
    : [
        { label: "Shift in Progress", type: "Night Shift" },
        { label: "Last Shift", type: "Day Shift" },
        { label: "Next Shift", type: "Night Shift" }
      ];

  const cards = document.querySelectorAll(".shifts-grid .card");

  shiftLabels.forEach((shift, index) => {
    if (cards[index]) {
      cards[index].innerHTML = `
        <button class="shift-btn" data-shift="${shift.type}">
          ${shift.label}<br><strong>${shift.type}</strong>
        </button>
      `;

      // Reset previous highlights
      cards[index].classList.remove("active-shift");
    }
  });

  // Highlight the active shift card (first one: Shift in Progress)
  if (cards[0]) {
    cards[0].classList.add("active-shift");
  }

  // Add click event for each shift button
  document.querySelectorAll(".shift-btn").forEach(btn => {
    btn.addEventListener("click", () => openShiftModal(btn.dataset.shift));
  });
}

// ===== MODAL FUNCTION =====
async function openShiftModal(shiftType) {
  try {
    const res = await fetch("http://localhost:5000/api/branches");
    if (!res.ok) throw new Error("Failed to load branch data");
    const branches = await res.json();

    // Filter guards based on shift type (Day or Night)
    const filteredBranches = branches.filter(client => {
      const shift = client.branchData?.guardShift || {};
      return shiftType === "Day Shift"
        ? shift.day && shift.day !== "N/A"
        : shift.night && shift.night !== "N/A";
    });

    const rows = filteredBranches.length
      ? filteredBranches
          .map(
            client => `
        <tr>
          <td>${client.branchData?.branch || "N/A"}</td>
          <td>${
            shiftType === "Day Shift"
              ? client.branchData?.guardShift?.day || "N/A"
              : client.branchData?.guardShift?.night || "N/A"
          }</td>
        </tr>
      `
          )
          .join("")
      : `<tr><td colspan="2" style="text-align:center;">No guards available for this shift</td></tr>`;

    // Create modal dynamically
    const modal = document.createElement("div");
    modal.className = "shift-modal";
    modal.innerHTML = `
      <div class="shift-modal-content">
        <div class="modal-header">
          <h2>${shiftType}</h2>
          <span class="modal-close">&times;</span>
        </div>
        <div class="modal-body">
          <table class="shift-table">
            <thead>
              <tr>
                <th>Branch Name</th>
                <th>Shift</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    modal.style.display = "flex";

    // Close modal handlers
    modal.querySelector(".modal-close").onclick = () => modal.remove();
    modal.onclick = e => {
      if (e.target === modal) modal.remove();
    };
  } catch (err) {
    console.error(err);
    alert("Failed to open shift modal.");
  }
}

// Update every minute
setInterval(updateShiftInfo, 60000);
updateShiftInfo();

  // ================= ATTENDANCE =================
async function loadAttendance() {
  try {
    const res = await fetch(`${API_BASE}/attendance/all`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error("Failed to fetch attendance data");

    const records = await res.json();
    const tbody = document.querySelector(".status-table tbody");
    const notifList = document.getElementById("notifList");
    const notifDot = document.getElementById("notifDot");

    tbody.innerHTML = "";
    notifList.innerHTML = "";
    let alerts = [];

    if (!records.length) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center">No attendance records yet.</td></tr>`;
      notifDot.style.display = "none";
      return;
    }

    // Generate table + detect alerts
    records.forEach(record => {
      const checkin = new Date(record.checkinTime);
      const checkout = record.checkoutTime ? new Date(record.checkoutTime) : null;
      const status = record.status || "In Progress";

      // ===== Add notifications =====
      if (status.toLowerCase() === "late") {
        alerts.push(`${record.employeeName} was late on ${checkin.toLocaleDateString()}.`);
      } else if (status.toLowerCase() === "absent") {
        alerts.push(`${record.employeeName} was absent on ${checkin.toLocaleDateString()}.`);
      } else if (!record.checkoutTime && status.toLowerCase() !== "absent") {
        alerts.push(`${record.employeeName} has not checked out yet.`);
      }

      // ===== Populate table =====
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${record.employeeName}</td>
        <td>
          <img src="${API_BASE}${record.checkinImageUrl}" 
               alt="Check-in"
               style="width:50px;height:50px;object-fit:cover;cursor:pointer;border-radius:6px;" />
        </td>
        <td>${checkin.toLocaleString()}</td>
        <td>${checkout ? checkout.toLocaleString() : "-"}</td>
        <td><span class="status ${status.toLowerCase()}">${status}</span></td>
        <td><button class="view-photo-btn">View Photo</button></td>
      `;

      tr.querySelector(".view-photo-btn").addEventListener("click", () => {
        window.open(API_BASE + record.checkinImageUrl, "_blank");
      });

      tbody.appendChild(tr);
    });

    // ===== Update Notifications Modal =====
    if (alerts.length > 0) {
      notifDot.style.display = "block";
      alerts.forEach(msg => {
        const li = document.createElement("li");
        li.textContent = msg;
        notifList.appendChild(li);
      });
    } else {
      notifDot.style.display = "none";
      notifList.innerHTML = "<li>No new notifications</li>";
    }

  } catch (err) {
    console.error("Failed to fetch attendance:", err);
  }
}


  // ================= NOTIFICATIONS =================
  document.getElementById("notifBtn").addEventListener("click", () => {
    document.getElementById("notifModal").style.display = "flex";
  });

  document.getElementById("notifModal").addEventListener("click", e => {
    if (e.target.id === "notifModal") {
      document.getElementById("notifModal").style.display = "none";
    }
  });

  // Init
  loadEmployees();
  loadAttendance();
});
