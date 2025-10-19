// ====== CHECK-IN SCRIPT ======
const checkinForm = document.getElementById("checkinForm");
const checkinResultDiv = document.getElementById("checkinResult");
const checkinTimeInput = document.getElementById("checkinTime");
const capturedImageInput = document.getElementById("capturedImage");

// ==== CAMERA MODAL SETUP ====
const cameraModal = document.getElementById("cameraModal");
const openCameraBtn = document.getElementById("openCameraBtn"); // trigger button
const closeCameraBtn = document.getElementById("closeCameraModal");

const video = document.querySelector("#cameraModal video");
const canvas = document.querySelector("#cameraModal canvas");
const captureBtn = document.getElementById("captureBtn");
const retakeBtn = document.getElementById("retakeBtn");
const uploadBtn = document.getElementById("usePhotoBtn");

let stream;

// Open camera modal
openCameraBtn?.addEventListener("click", async () => {
  cameraModal.style.display = "block";

  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;
  } catch (err) {
    alert("Camera access denied: " + err.message);
  }
});

// Close modal
closeCameraBtn?.addEventListener("click", () => {
  cameraModal.style.display = "none";
  stopCamera();
  resetModalUI();
});

// Capture photo
captureBtn?.addEventListener("click", () => {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0);

  const imageData = canvas.toDataURL("image/png");
  capturedImageInput.value = imageData;

  video.style.display = "none";
  canvas.style.display = "block";
  captureBtn.style.display = "none";
  retakeBtn.style.display = "inline-block";
  uploadBtn.style.display = "inline-block";
});

// Retake
retakeBtn?.addEventListener("click", () => {
  resetModalUI();
});

// Use photo (upload)
uploadBtn?.addEventListener("click", () => {
  if (!capturedImageInput.value) {
    alert("Please capture a photo first!");
    return;
  }
  cameraModal.style.display = "none";
  stopCamera();
});

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
}

function resetModalUI() {
  video.style.display = "block";
  canvas.style.display = "none";
  captureBtn.style.display = "inline-block";
  retakeBtn.style.display = "none";
  uploadBtn.style.display = "none";
  capturedImageInput.value = "";
}

// ==== TIME AUTO-FILL ====
window.addEventListener("DOMContentLoaded", () => {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  checkinTimeInput.value = `${hours}:${minutes}`;
});

// ==== CHECK-IN SUBMIT ====
checkinForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const imageData = capturedImageInput.value;
  if (!imageData) {
    alert("Please take a photo first!");
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    alert("You must be logged in to check-in");
    return;
  }

  try {
    // Convert base64 → Blob
    const byteString = atob(imageData.split(",")[1]);
    const mimeString = imageData.split(",")[0].split(":")[1].split(";")[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    const blob = new Blob([ab], { type: mimeString });

    // Create FormData
    const formData = new FormData();
    formData.append("checkinImage", blob, "checkin.png");
    formData.append("checkinTime", checkinTimeInput.value);

    const res = await fetch("http://localhost:5000/checkin", {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }, // ✅ no Content-Type here
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText || "Failed to submit check-in");
    }

    const data = await res.json();
    const imageUrl = data.record?.checkinImageUrl
      ? `http://localhost:5000${data.record.checkinImageUrl}`
      : "";

    checkinResultDiv.innerHTML = `
      <p><strong>${data.message}</strong></p>
      <p><strong>Employee:</strong> ${data.record.employeeName}</p>
      <p>Check-in Time: ${new Date(data.record.checkinTime).toLocaleString()}</p>
      ${imageUrl ? `<img src="${imageUrl}" alt="Uploaded Image" style="width:100px;"/>` : ""}
    `;
  } catch (err) {
    alert(err.message);
  }
});



// ====== CHECK-OUT SCRIPT ======
const checkoutForm = document.getElementById("checkoutForm");
const checkoutResultDiv = document.getElementById("checkoutResult");
const checkoutTimeInput = document.getElementById("checkoutTime");

window.addEventListener("DOMContentLoaded", () => {
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  checkoutTimeInput.value = `${hours}:${minutes}`;
});

checkoutForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const checkoutTime = checkoutTimeInput.value;
  const token = localStorage.getItem("token");

  if (!token) {
    alert("You must be logged in to check-out");
    return;
  }

  try {
    const res = await fetch("http://localhost:5000/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify({ checkoutTime }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(errorText || "Failed to submit check-out");
    }

    const data = await res.json();
    checkoutResultDiv.innerHTML = `
      <p><strong>${data.message}</strong></p>
      <p><strong>Employee:</strong> ${data.record.employeeName}</p>
      <p>Check-out Time: ${new Date(data.record.checkoutTime).toLocaleString()}</p>
    `;
  } catch (err) {
    alert(err.message);
  }
});

// ====== TICKET SUBMISSION ======
// ====== TICKET SUBMISSION ======
const ticketForm = document.getElementById('ticketForm');

ticketForm?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const subject = document.getElementById('subject').value.trim();
  const concern = document.getElementById('concern').value.trim();
  const token = localStorage.getItem("token");

  if (!token) {
    alert("You must be logged in to submit a ticket");
    return;
  }

  if (!subject || !concern) {
    alert("Please fill out subject and concern.");
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/tickets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ subject, concern }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.message || "Failed to submit ticket");

    alert(`✅ ${data.message}\nStatus: ${data.ticket.status}`);
    ticketForm.reset();
    await loadMyTickets();
  } catch (err) {
    console.error("Ticket submission error:", err);
    alert(err.message);
  }
});



// ====== LOAD EMPLOYEE TICKETS ======
async function loadMyTickets() {
  const token = localStorage.getItem("token");
  if (!token) {
    alert("No token found! Please log in.");
    window.location.href = "/login.html";
    return;
  }

  try {
    const res = await fetch('http://localhost:5000/tickets', {
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Failed to fetch tickets");
    }

    const tickets = await res.json();
    const tableBody = document.querySelector('#ticketsTable tbody');
    tableBody.innerHTML = "";

    if (tickets.length === 0) {
      const row = document.createElement('tr');
      row.innerHTML = `<td colspan="4" style="text-align:center;">No tickets submitted yet.</td>`;
      tableBody.appendChild(row);
      return;
    }

    tickets.forEach(ticket => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${ticket.subject}</td>
        <td>${ticket.status}</td>
        <td>${ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : ''}</td>
        <td>
          <a href="message.html?id=${ticket._id}" class="view-record">View</a>
        </td>
      `;
      tableBody.appendChild(row);
    });

  } catch (err) {
    console.error("Error loading tickets:", err);
    alert("Failed to load your tickets. See console for details.");
  }
}

window.addEventListener("DOMContentLoaded", loadMyTickets);
