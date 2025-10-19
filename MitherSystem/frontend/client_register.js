document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("clientRegisterForm");
  const profileInput = document.getElementById("profileImage");
  const profilePreview = document.getElementById("profilePreview");

  // Show preview
  profileInput.addEventListener("change", () => {
    const file = profileInput.files[0];
    if (file) {
      profilePreview.src = URL.createObjectURL(file);
      profilePreview.style.display = "block";
    } else {
      profilePreview.src = "";
      profilePreview.style.display = "none";
    }
  });

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const password = document.getElementById("clientPassword").value.trim();
  const passwordConfirm = document.getElementById("clientPasswordConfirm").value.trim();

  if (password !== passwordConfirm) {
    alert("❌ Passwords do not match. Please try again.");
    return;
  }

  const formData = new FormData();
  formData.append("name", document.getElementById("clientName").value.trim());
  formData.append("email", document.getElementById("clientEmail").value.trim());
  formData.append("password", password); // use the validated password
  formData.append("branch", document.getElementById("clientBranch").value.trim());

  const guardShift = {
    day: document.getElementById("guardShiftDay").value.trim(),
    night: document.getElementById("guardShiftNight").value.trim()
  };
  formData.append("guardShift", JSON.stringify(guardShift));
  formData.append("role", "client");
  formData.append("status", "Pending");

  const contractFile = document.getElementById("contractFile").files[0];
  if (contractFile) formData.append("contract", contractFile);

  const profileFile = profileInput.files[0];
  if (profileFile) formData.append("profileImage", profileFile);

  try {
    const res = await fetch("http://localhost:5000/accounts", {
      method: "POST",
      body: formData
    });

    if (!res.ok) throw new Error("Failed to create client request");

    alert("✅ Client request submitted. Waiting for admin approval.");
    form.reset();
    profilePreview.src = "";
    profilePreview.style.display = "none";
  } catch (err) {
    console.error("❌ Error creating client:", err);
    alert("Server error: " + err.message);
  }
});
});
