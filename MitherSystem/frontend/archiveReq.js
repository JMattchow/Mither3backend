let archives = [];
let selectedRecordId = null;
let selectedRecord = null;

// === LOAD & RENDER ARCHIVES ===
async function loadArchives() {
  try {
    const res = await fetch("http://localhost:5000/archive");
    archives = await res.json();
    renderArchives();
  } catch (err) {
    console.error("❌ Failed to load archives:", err);
  }
}

function renderArchives() {
  const tbody = document.getElementById("archiveTableBody");
  tbody.innerHTML = "";

  if (!archives.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No archiving records found</td></tr>`;
    return;
  }

  archives.forEach((record) => {
    const tr = document.createElement("tr");
    tr.id = `record-${record._id}`;
    const createdDate = record.createdAt
      ? new Date(record.createdAt).toLocaleDateString()
      : "N/A";

    tr.innerHTML = `
      <td>${record.name || "N/A"}</td>
      <td>${record.position || "N/A"}</td>
      <td>${record.status || "Pending"}</td>
      <td>${createdDate}</td>
      <td><button class="view-btn" onclick="viewRecord('${record._id}')">View</button></td>
    `;
    tbody.appendChild(tr);
  });
}

// === LOAD BRANCHES ===
async function loadBranches(preselectedBranch = "") {
  const select = document.getElementById("branchSelect");
  const expiryInput = document.querySelector('input[name="expiryDate"]');
  const salaryInput = document.querySelector('input[name="salary"]');
  const shiftSelect = document.querySelector('select[name="shift"]'); // shift select

  if (!select || !expiryInput || !salaryInput || !shiftSelect) return;

  try {
    const res = await fetch("http://localhost:5000/api/branches");
    const branches = await res.json();

    // Default placeholder + "To be set" option for branch
    select.innerHTML = `<option value="">Select Branch</option>
                        <option value="toBeSet">To be set</option>`;

    branches.forEach(branch => {
      const branchName = branch?.branchData?.branch || "Unnamed Branch";
      const option = document.createElement("option");
      option.value = branchName;
      option.textContent = branchName;
      if (branchName === preselectedBranch) option.selected = true;
      select.appendChild(option);
    });

    // Event listener for branch selection
    select.addEventListener("change", () => {
      const selectedValue = select.value;

      if (selectedValue === "toBeSet") {
        expiryInput.value = "";
        expiryInput.placeholder = "To be set";
        salaryInput.value = "";
        salaryInput.placeholder = "To be set";

        // Shift set to "To be set" and disabled
        shiftSelect.innerHTML = `<option value="toBeSet">To be set</option>`;
        shiftSelect.value = "toBeSet";
        shiftSelect.disabled = true;
      } else if (selectedValue === "") {
        // Default placeholder selected
        expiryInput.value = "";
        expiryInput.placeholder = "";
        salaryInput.value = "";
        salaryInput.placeholder = "";
        shiftSelect.innerHTML = `<option value="">Choose time of shift</option>`;
        shiftSelect.disabled = false;
      } else {
        const selectedBranch = branches.find(
          b => (b.branchData?.branch || "Unnamed Branch") === selectedValue
        );
        if (selectedBranch) {
          // Expiry and salary
          expiryInput.value = selectedBranch.expirationDate
            ? new Date(selectedBranch.expirationDate).toISOString().split("T")[0]
            : "";
          expiryInput.placeholder = selectedBranch.expirationDate ? "" : "To be set";

          salaryInput.value = selectedBranch.salary !== null ? selectedBranch.salary : "";
          salaryInput.placeholder = selectedBranch.salary !== null ? "" : "To be set";

          // Populate shift select
          shiftSelect.innerHTML = `<option value="">Choose time of shift</option>`;
          shiftSelect.disabled = false;

          if (selectedBranch.guardShift && selectedBranch.guardShift.length) {
            const shiftObj = selectedBranch.guardShift[0]; // first object
            if (shiftObj.day) {
              const dayOption = document.createElement("option");
              dayOption.value = `Day, ${shiftObj.day}`;
              dayOption.textContent = `Day, ${shiftObj.day}`;
              shiftSelect.appendChild(dayOption);
            }
            if (shiftObj.night) {
              const nightOption = document.createElement("option");
              nightOption.value = `Night, ${shiftObj.night}`;
              nightOption.textContent = `Night, ${shiftObj.night}`;
              shiftSelect.appendChild(nightOption);
            }
          }
        }
      }
    });

    // Trigger change to pre-fill if preselectedBranch exists
    if (preselectedBranch) select.dispatchEvent(new Event("change"));
  } catch (err) {
    console.error("❌ Failed to load branches:", err);
  }
}

// === MODALS ===
function viewRecord(id) {
  const record = archives.find((r) => String(r._id) === String(id));
  if (!record) return;

  selectedRecordId = id;
  selectedRecord = record;

  const creds = record.credentials || {};
  const requiredDocs = {
    barangayClearance: "Barangay Clearance",
    policeClearance: "Police Clearance",
    diClearance: "DI Clearance",
    nbiClearance: "NBI Clearance",
    personalHistory: "Personal & Family History",
    residenceHistory: "Residence History",
    maritalStatus: "Marital Status",
    physicalData: "Physical & Mental Data",
    educationData: "Educational Data",
    characterReference: "Character Reference",
    employmentHistory: "Employment History",
    neighborhoodInvestigation: "Neighborhood Investigation",
    militaryRecord: "Military Record",
  };

  let credList = "";
  for (const [key, label] of Object.entries(requiredDocs)) {
    credList += creds[key]
      ? `<div class="cred-item">✅ ${label}: <a href="http://localhost:5000/uploads/${encodeURIComponent(creds[key])}" target="_blank">View File</a></div>`
      : `<div class="cred-item">❌ ${label}: Not Submitted</div>`;
  }

  document.getElementById("modalBody").innerHTML = `
    <p><strong>Name:</strong> ${record.name}</p>
    <p><strong>Badge No:</strong> ${record.badgeNo || "N/A"}</p>
    <p><strong>Position:</strong> ${record.position || "N/A"}</p>
    <p><strong>Email:</strong> ${record.email || "N/A"}</p>
    <p><strong>Status:</strong> ${record.status || "Pending"}</p>
    <p><strong>Date Archived:</strong> ${record.createdAt ? new Date(record.createdAt).toLocaleString() : "N/A"}</p>
    <div class="cred-list"><h3>Credentials</h3>${credList}</div>
  `;
  openModal();
}

function openModal() { document.getElementById("detailsModal").style.display = "block"; }
function closeModal() { document.getElementById("detailsModal").style.display = "none"; }

async function openApproveModal() {
  closeModal();
  const modal = document.getElementById("approveModal");
  modal.style.display = "flex";

  const approveNameInput = document.getElementById("approveName");
  const badgeInput = document.querySelector('input[name="badgeNo"]');

  if (selectedRecord) {
    const name = selectedRecord.name || "";
    const badgeNo = selectedRecord.badgeNo || "";

    approveNameInput.value = name;
    badgeInput.value = badgeNo;

    // Fetch register data
    try {
      const res = await fetch(
        `http://localhost:5000/api/registers/search?name=${encodeURIComponent(name)}&badgeNo=${encodeURIComponent(badgeNo)}`
      );
      const data = await res.json();

      if (res.ok) {
        fillApproveForm(data); // ✅ Call the function to fill data
      } else {
        alert(data.msg || "No data found in Register database.");
      }
    } catch (err) {
      console.error("❌ Failed to fetch register data:", err);
      alert("Error fetching employee data.");
    }
  }

  loadBranches(selectedRecord?.branch || "");

  const statusInput = document.querySelector('input[name="status"]');
  if (statusInput) {
    statusInput.value = "Approved";
    statusInput.style.fontWeight = "bold";
  }
}

function fillApproveForm(data) {
  const form = document.getElementById("approveForm");
  if (!form) return;

  const map = {
    email: data.email,
    dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString().split("T")[0] : "",
    presentAddress: data.presentAddress,
    placeOfBirth: data.placeOfBirth,
    prevAddress: data.prevAddress,
    citizenship: data.citizenship,
    weight: data.weight,
    languageSpoken: data.languageSpoken,
    age: data.age,
    height: data.height,
    religion: data.religion,
    civilStatus: data.civilStatus,
    colorOfHair: data.colorOfHair,
    colorOfEyes: data.colorOfEyes,
    pslNo: data.pslNo,
    sssNo: data.sssNo,
    tinNo: data.tinNo,
    celNo: data.celNo,
    badgeNo: data.badgeNo,
  };

  Object.keys(map).forEach(key => {
    const input = form.querySelector(`[name="${key}"]`);
    if (input) {
      input.value = map[key] || "";
      input.readOnly = true;
      input.removeAttribute("required");
      input.removeAttribute("pattern");
    }
  });
}


function closeApproveModal() { document.getElementById("approveModal").style.display = "none"; }

// === EDUCATION TABLE ===
function initEducationTable() {
  const addBtn = document.getElementById("addEducationBtn");
  const tableBody = document.querySelector("#educationTable tbody");
  if (!addBtn || !tableBody) return;

  const createRow = () => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input type="text" required></td>
      <td><input type="text" required></td>
      <td><input type="text" required></td>
      <td><input type="text" required></td>
      <td><button type="button" class="remove-row">Remove</button></td>
    `;
    return tr;
  };

  const updateRemoveButtons = () => {
    const rows = tableBody.querySelectorAll("tr");
    rows.forEach((row) => {
      const btn = row.querySelector(".remove-row");
      btn.style.display = rows.length === 1 ? "none" : "";
    });
  };

  updateRemoveButtons();

  addBtn.addEventListener("click", (e) => {
    e.preventDefault();
    tableBody.appendChild(createRow());
    updateRemoveButtons();
  });

  tableBody.addEventListener("click", (e) => {
    if (e.target.classList.contains("remove-row")) {
      const rows = tableBody.querySelectorAll("tr");
      if (rows.length <= 1) return;
      e.target.closest("tr").remove();
      updateRemoveButtons();
    }
  });
}

// === PROFILE PREVIEW ===
function initProfilePreview() {
  const input = document.getElementById("profileImageInput");
  const preview = document.getElementById("profilePreview");
  if (!input || !preview) return;

  input.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => (preview.src = e.target.result);
    reader.readAsDataURL(file);
  });
}

// === SUBMIT HANDLER ===
function initSubmitHandler() {
  const form = document.getElementById("approveForm");
  
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!selectedRecordId) return alert("⚠️ No selected record!");

    const basicInformation = {
      pslNo: form.querySelector('input[name="pslNo"]').value.trim(),
      sssNo: form.querySelector('input[name="sssNo"]').value.trim(),
      tinNo: form.querySelector('input[name="tinNo"]').value.trim(),
      celNo: form.querySelector('input[name="celNo"]').value.trim(),
      shift: form.querySelector('select[name="shift"]').value.trim(),
      status: form.querySelector('input[name="status"]').value.trim(),
      expiryDate: form.querySelector('input[name="expiryDate"]').value,
      badgeNo: form.querySelector('input[name="badgeNo"]').value.trim(),
      salary: form.querySelector('input[name="salary"]').value.trim(),
      branch: form.querySelector('select[name="branch"]').value.trim(),
      role: form.querySelector('input[name="role"]').value,
    };

    const personalData = {
      name: form.querySelector('input[name="name"]').value.trim(),
      email: form.querySelector('input[name="email"]').value.trim(),
      dateOfBirth: form.querySelector('input[name="dateOfBirth"]').value,
      presentAddress: form.querySelector('input[name="presentAddress"]').value.trim(),
      placeOfBirth: form.querySelector('input[name="placeOfBirth"]').value.trim(),
      prevAddress: form.querySelector('input[name="prevAddress"]').value.trim(),
      citizenship: form.querySelector('input[name="citizenship"]').value.trim(),
      weight: form.querySelector('input[name="weight"]').value.trim(),
      languageSpoken: form.querySelector('input[name="languageSpoken"]').value.trim(),
      age: Number(form.querySelector('input[name="age"]').value),
      height: form.querySelector('input[name="height"]').value.trim(),
      religion: form.querySelector('input[name="religion"]').value.trim(),
      civilStatus: form.querySelector('input[name="civilStatus"]').value.trim(),
      colorOfHair: form.querySelector('input[name="colorOfHair"]').value.trim(),
      colorOfEyes: form.querySelector('input[name="colorOfEyes"]').value.trim(),
    };

    const eduRows = Array.from(form.querySelectorAll("#educationTable tbody tr"));
    const educationalBackground = eduRows.map((row) => {
      const inputs = row.querySelectorAll("input");
      return {
        school: inputs[0].value.trim(),
        inclusiveDate: inputs[1].value.trim(),
        degree: inputs[2].value.trim(),
        dateGraduated: inputs[3].value.trim(),
      };
    });

    const formData = new FormData();
    formData.append("basicInformation", JSON.stringify(basicInformation));
    formData.append("personalData", JSON.stringify(personalData));
    formData.append("educationalBackground", JSON.stringify(educationalBackground));
    formData.append("status", "Approved");

    const profileFile = form.querySelector('input[name="employeeProfile"]').files[0];
    if (profileFile) formData.append("employeeProfile", profileFile);

    try {
      const res = await fetch(`http://localhost:5000/accounts/approve/${selectedRecordId}`, {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Unknown error");

      alert("✅ Employee approved successfully!");
      closeApproveModal();
      document.getElementById(`record-${selectedRecordId}`)?.remove();
      archives = archives.filter((r) => String(r._id) !== String(selectedRecordId));
    } catch (err) {
      console.error("❌ Error approving employee:", err);
      alert("❌ Failed to approve employee. Check console for details.");
    }
  });
}

// ==== Archive Modal Controls ====
function openArchiveModal() {
  document.getElementById("archiveModal").style.display = "flex";
  showStep(0); // start at step 1
}

function closeArchiveModal() {
  document.getElementById("archiveModal").style.display = "none";
  document.getElementById("multiStepForm").reset();
  currentStep = 0;
  showStep(currentStep);
}

// ==== Multi-Step Form ====
let currentStep = 0;
const steps = document.querySelectorAll("#archiveModal .step");

function showStep(index) {
  steps.forEach((step, i) => step.classList.toggle("active", i === index));
}

function nextStep() {
  if (currentStep < steps.length - 1) {
    currentStep++;
    showStep(currentStep);
    if (currentStep === 2) previewFiles();
  }
}

function prevStep() {
  if (currentStep > 0) {
    currentStep--;
    showStep(currentStep);
  }
}

// ==== Preview Uploaded Files ====
function previewFiles() {
  const filesToCheck = {
    "Barangay Clearance": "barangay",
    "Police Clearance": "police",
    "DI Clearance": "di",
    "NBI Clearance": "nbi",
    "Personal & Family History": "personal",
    "Residence History": "residence",
    "Marital Status": "marital",
    "Physical & Mental Data": "physical",
    "Educational Data": "education",
    "Character Reference": "reference",
    "Employment History": "employment",
    "Neighborhood Investigation": "neighborhood",
    "Military Record": "military"
  };

  const container = document.getElementById("verificationContainer");
  container.innerHTML = "";

  for (const [label, id] of Object.entries(filesToCheck)) {
    const fileInput = document.getElementById(id);
    const file = fileInput?.files[0];
    const div = document.createElement("div");
    div.classList.add("file-preview");
    div.innerHTML = file
      ? `✅ ${label}: <a href="${URL.createObjectURL(file)}" target="_blank">${file.name}</a>`
      : `❌ ${label}: Missing`;
    container.appendChild(div);
  }
}

// ==== Submit Archive Form ====
document.getElementById("multiStepForm").addEventListener("submit", async function(e){
  e.preventDefault();
  const formData = new FormData(this);

  try {
    const res = await fetch("http://localhost:5000/archive", { method: "POST", body: formData });
    const result = await res.json();
    document.getElementById("submissionStatus").innerText = res.ok
      ? "✅ Credentials archived successfully!"
      : "❌ Failed: " + result.message;

    if(res.ok){
      closeArchiveModal();
      loadArchives(); // refresh table
    }
  } catch(err) {
    document.getElementById("submissionStatus").innerText = "⚠️ Error: " + err.message;
  }
});

// === INIT ===
document.addEventListener("DOMContentLoaded", () => {
  loadArchives();
  initEducationTable();
  initProfilePreview();
  initSubmitHandler();
});
