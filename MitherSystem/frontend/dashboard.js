const token = localStorage.getItem("token");
const role = localStorage.getItem("role");
if (!token || (role !== "admin" && role !== "hr")) {
  if (role === "hr") {
    window.location.href = "hr_login.html";
  } else {
    window.location.href = "admin.html";
  }
}

const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const userRole = localStorage.getItem("role");
    localStorage.clear();
    if (userRole === "hr") {
      window.location.href = "hr_login.html";
    } else {
      window.location.href = "admin.html";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadDashboardStats();
  loadTodayComplaints(); 
  loadAttendanceAlerts();
});

async function loadDashboardStats() {
  try {
    const res = await fetch("http://localhost:5000/employees");
    if (!res.ok) throw new Error("Failed to fetch employees");
    const employees = await res.json();

    const total = employees.length;
    const active = employees.filter(e => e.employeeData?.basicInformation?.status === "Active").length;
    const inactive = employees.filter(e => e.employeeData?.basicInformation?.status === "Inactive").length;

    document.getElementById("totalCount").textContent = total;
    document.getElementById("activeCount").textContent = active;
    document.getElementById("inactiveCount").textContent = inactive;

    const activePercent = total > 0 ? Math.round((active / total) * 100) : 0;
    const inactivePercent = total > 0 ? Math.round((inactive / total) * 100) : 0;

    document.getElementById("totalPercent").textContent = "100%";
    document.getElementById("activePercent").textContent = `${activePercent}%`;
    document.getElementById("inactivePercent").textContent = `${inactivePercent}%`;

    const circleLength = 2 * Math.PI * 30;
    setCircleProgress("totalCircle", 100, circleLength);
    setCircleProgress("activeCircle", activePercent, circleLength);
    setCircleProgress("inactiveCircle", inactivePercent, circleLength);

  } catch (err) {
    console.error("Error loading dashboard stats:", err);
  }
}

function setCircleProgress(circleId, percent, circleLength) {
  const circle = document.getElementById(circleId);
  if (circle) {
    const offset = circleLength - (percent / 100) * circleLength;
    circle.style.strokeDasharray = circleLength;
    circle.style.strokeDashoffset = offset;
  }
}

async function loadComplaintsChart() {
  try {
    const res = await fetch("http://localhost:5000/tickets", {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if(!res.ok) throw new Error("Failed to fetch complaints");

    const tickets = await res.json();

    // Initialize counts for each day of the week (Sun=0, Mon=1,...)
    const weekCounts = [0,0,0,0,0,0,0];

    tickets.forEach(ticket => {
      if (!ticket.createdAt) return;

      const date = new Date(ticket.createdAt);
      // Convert to local date if needed
      const localDate = new Date(date.getTime() + date.getTimezoneOffset() * 60000);

      const day = localDate.getDay(); // 0=Sunday, 1=Monday ...
      weekCounts[day]++;
    });

    // Map to labels starting from Monday
    const labels = ['M','T','W','TH','F','S','S'];
    const data = [
      weekCounts[1], // Monday
      weekCounts[2], // Tuesday
      weekCounts[3], // Wednesday
      weekCounts[4], // Thursday
      weekCounts[5], // Friday
      weekCounts[6], // Saturday
      weekCounts[0]  // Sunday
    ];

    const ctx = document.getElementById('complaintschart').getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Number of Complaints',
          data: data,
          backgroundColor: 'rgba(255, 87, 51, 0.1)',
          borderColor: '#000000ff',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#000000ff',
          pointRadius: 6,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 2000, easing: 'easeInOutQuart' },
        scales: {
          y: { beginAtZero: true, suggestedMax: Math.max(...data)+9 }
        },
        plugins: { legend: { display: false } }
      }
    });

  } catch(err) {
    console.error("Error loading complaints chart:", err);
  }
}


// Call this after DOMContentLoaded



async function loadTodayComplaints() {
  try {
    const res = await fetch("http://localhost:5000/tickets", {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) throw new Error("Failed to fetch complaints");

    const complaints = await res.json();
    const today = new Date().toISOString().split("T")[0];
    const todaysComplaints = complaints.filter(c => new Date(c.createdAt).toISOString().split("T")[0] === today);

    const tbody = document.getElementById("complaints-body");
    tbody.innerHTML = "";

    if (todaysComplaints.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No complaints today</td></tr>`;
    } else {
      todaysComplaints.forEach(c => {
        const isUrgent = c.creatorRole === "client";
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${c.creatorName || "Unknown"}</td>
          <td>${c.subject || ""}</td>
          <td><span class="${isUrgent ? "urgent" : c.status === "Pending" ? "warning" : "success"}">
            ${isUrgent ? "Urgent" : c.status}
          </span></td>
          <td style="color: blue; font-weight: bold;">Today</td>
          <td><button class="view-record" data-id="${c._id}">View</button></td>
        `;
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll(".view-record").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          openTicketModal(btn.dataset.id);
        });
      });
    }
  } catch (err) {
    console.error("Error loading today's complaints:", err);
  }
}

async function loadAttendanceAlerts() {
  try {
    const res = await fetch("http://localhost:5000/attendance/all", {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error("Failed to fetch attendance");

    const records = await res.json();
    const notifList = document.querySelector(".notificationslist");
    notifList.innerHTML = "";

    const alerts = [];
    const now = new Date();

    records.forEach(record => {
      const checkin = new Date(record.checkinTime);
      const checkout = record.checkoutTime ? new Date(record.checkoutTime) : null;
      const shiftStart = new Date(checkin); shiftStart.setHours(7,0,0,0);
      const shiftEnd = new Date(checkin); shiftEnd.setHours(19,0,0,0);

      if (checkin > shiftStart && (checkin - shiftStart)/60000 > 5) {
        alerts.push({ name: record.employeeName, msg: `Late Time-In at ${checkin.toLocaleTimeString()}` });
      }
      if (checkout && checkout < shiftEnd) {
        alerts.push({ name: record.employeeName, msg: `Early Time-Out at ${checkout.toLocaleTimeString()}` });
      }
    });

    if (alerts.length > 0) {
      alerts.forEach(a => {
        const div = document.createElement("div");
        div.classList.add("notif");
        div.innerHTML = `<p><b>${a.name}</b> - ${a.msg}</p>`;
        notifList.appendChild(div);
      });
      document.getElemenatById("notifDot").style.display = "block";
    }
  } catch (err) {
    console.error(err);
  }
}

// ===== Ticket Modal Logic =====
async function openTicketModal(ticketId) {
  try {
    const res = await fetch(`http://localhost:5000/tickets/${ticketId}`, {
      headers: { "Authorization": `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Failed to load ticket ${ticketId}`);
    const ticket = await res.json();

    document.getElementById("modalName").innerText = ticket.creatorName || "Unknown";
    document.getElementById("modalReportedEmployee").innerText = ticket.reportedEmployeeName || "N/A";
    document.getElementById("modalSubject").innerText = ticket.subject || "No subject";
    document.getElementById("modalSource").innerText = ticket.creatorRole === "client" ? "Client" : "Employee";
    document.getElementById("modalStatus").innerText = ticket.creatorRole === "client" ? "Urgent" : ticket.status;
    document.getElementById("modalStatus").className = "status " + (ticket.creatorRole === "client" ? "urgent" : ticket.status.toLowerCase());
    document.getElementById("modalRating").innerText = ticket.rating || "Not Rated";
    document.getElementById("modalConcern").innerText = ticket.concern || "No concern";
    document.getElementById("modalDate").innerText = ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : "Unknown";

    const markBtn = document.getElementById("markCompletedBtn");
    if (ticket.status === "Completed") {
      markBtn.disabled = true;
      markBtn.innerText = "Completed";
    } else {
      markBtn.disabled = false;
      markBtn.innerText = "Mark as Completed";
      markBtn.onclick = () => markCompleted(ticketId);
    }

    document.getElementById("ticketModal").style.display = "flex";
  } catch (err) {
    console.error("Error loading ticket details:", err);
    alert("Failed to open ticket modal.");
  }
}

async function markCompleted(ticketId) {
  try {
    const res = await fetch(`http://localhost:5000/tickets/${ticketId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ status: "Completed" }),
    });
    if (!res.ok) throw new Error("Failed to update ticket status");
    alert("Ticket marked as completed!");
    document.getElementById("ticketModal").style.display = "none";
    loadTodayComplaints();
  } catch (err) {
    console.error("Error updating ticket:", err);
    alert("Failed to mark as completed.");
  }
}

document.getElementById("closeBtn").addEventListener("click", () => {
  document.getElementById("ticketModal").style.display = "none";
});
window.addEventListener("click", (e) => {
  if (e.target.id === "ticketModal") document.getElementById("ticketModal").style.display = "none";
});


document.addEventListener("DOMContentLoaded", () => {
  loadDashboardStats();
  loadTodayComplaints(); 
  loadAttendanceAlerts();
  loadComplaintRatingsBarGraph();
  loadLeaveRequestsBar();
  loadComplaintsChart();
});

async function loadComplaintRatingsBarGraph() {
  try {
    const res = await fetch("http://localhost:5000/tickets", {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) throw new Error("Failed to fetch complaints");

    const tickets = await res.json();
    const ratingCounts = {1:0,2:0,3:0,4:0,5:0};
    tickets.forEach(t => {
      if(t.rating && ratingCounts[t.rating] !== undefined) ratingCounts[t.rating]++;
    });

    const maxCount = Math.max(...Object.values(ratingCounts), 1);

    document.querySelectorAll(".bar").forEach(bar => {
      const rating = bar.dataset.rating;
      const count = ratingCounts[rating] || 0;
      bar.querySelector(".count").textContent = count;
      bar.querySelector(".bar-fill::after"); // pseudo-element not accessible
      bar.querySelector(".bar-fill").style.setProperty('--fill-width', (count / maxCount * 100) + '%');
      bar.querySelector(".bar-fill").querySelector("::after");
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").querySelector("::after");
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
      bar.querySelector(".bar-fill").style.width = (count / maxCount * 100) + '%';
    });

  } catch (err) {
    console.error("Error loading complaints rating bar graph:", err);
  }
}

async function loadLeaveRequestsBar() {
  try {
    const res = await fetch("http://localhost:5000/leave-requests", {
      headers: { "Authorization": `Bearer ${token}` }
    });
    if(!res.ok) throw new Error("Failed to fetch leave requests");

    const leaves = await res.json();
    const count = leaves.length;
    const max = 20; // Example max for full bar
    const percent = Math.min((count / max) * 100, 100);

    document.getElementById("leaveCount").textContent = count;
    document.querySelector(".LeaveRequests .bar-fill.leave-fill::after"); // pseudo-element not accessible
    document.querySelector(".LeaveRequests .bar-fill.leave-fill").style.width = percent + '%';

  } catch(err) {
    console.error("Error loading leave requests:", err);
  }
}
