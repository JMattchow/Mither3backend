const API_URL = "http://localhost:5000/api/users";

const form = document.getElementById("loginForm");
const getOtpBtn = document.getElementById("getOtpBtn");
const otpInput = document.getElementById("otp");
const errorP = document.getElementById("error");

// ===== Step 1: Request OTP =====
getOtpBtn.addEventListener("click", async () => {
  errorP.textContent = "";
  const email = document.getElementById("email").value.trim();
  const badgeNumber = document.getElementById("badgeNumber").value.trim();
  const password = document.getElementById("password").value.trim();

  if (!email || !badgeNumber || !password) {
    errorP.textContent = "Please fill Email, Badge Number, and Password first.";
    return;
  }

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, badgeNumber }),
    });

    const data = await res.json();
    console.log("Login response:", data);

    if (!res.ok) {
      errorP.textContent = data.msg || "Failed to send OTP.";
      return;
    }

    otpInput.disabled = false;
    otpInput.value = "";
    otpInput.focus();
    errorP.textContent = "OTP sent to your email.";
  } catch (err) {
    console.error("OTP request error:", err);
    errorP.textContent = "Server error while requesting OTP.";
  }
});

// ===== Step 2: Submit OTP =====
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorP.textContent = "";

  const email = document.getElementById("email").value.trim();
  const otp = otpInput.value.trim();

  if (otpInput.disabled) {
    errorP.textContent = "Please click 'Get OTP' first.";
    return;
  }

  if (!otp) {
    errorP.textContent = "Please enter the OTP.";
    return;
  }

  try {
    const res = await fetch(`${API_URL}/verify-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp }),
    });

    const data = await res.json();
    console.log("OTP verification response:", data);

    if (!res.ok) {
      errorP.textContent = data.msg || "OTP verification failed.";
      return;
    }

    // Save info to localStorage
    localStorage.setItem("token", data.token);
    localStorage.setItem("name", data.name);
    localStorage.setItem("role", data.role);

    // Redirect to employee dashboard
    window.location.href = "guardduty.html";
  } catch (err) {
    console.error("OTP verification error:", err);
    errorP.textContent = "Server error during login.";
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const registerLink = document.getElementById("registerLink");
  const registerModal = document.getElementById("registerModal");
  const closeRegister = document.getElementById("closeRegister");

  // Open Register Modal
  registerLink.addEventListener("click", (e) => {
    e.preventDefault();
    registerModal.style.display = "flex";
  });

  // Close Register Modal
  closeRegister.addEventListener("click", () => {
    registerModal.style.display = "none";
  });

  // Close modal when clicking outside
  window.addEventListener("click", (e) => {
    if (e.target === registerModal) {
      registerModal.style.display = "none";
    }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const nextBtn = document.getElementById("nextBtn");
  const prevBtn = document.getElementById("prevBtn");
  const step1 = document.getElementById("step1");
  const step2 = document.getElementById("step2");

  nextBtn.addEventListener("click", () => {
    step1.style.display = "none";
    step2.style.display = "block";
  });

  prevBtn.addEventListener("click", () => {
    step2.style.display = "none";
    step1.style.display = "block";
  });
});document.addEventListener("DOMContentLoaded", () => {
  const nextBtn = document.getElementById("nextBtn");
  const prevBtn = document.getElementById("prevBtn");
  const steps = document.querySelectorAll(".form-step");

  let currentStep = 0;

  function showStep(index) {
    steps.forEach((step, i) => {
      step.classList.toggle("active", i === index);
    });
  }

  nextBtn.addEventListener("click", () => {
    if (currentStep < steps.length - 1) {
      currentStep++;
      showStep(currentStep);
    }
  });

  prevBtn.addEventListener("click", () => {
    if (currentStep > 0) {
      currentStep--;
      showStep(currentStep);
    }
  });

  // Initialize view
  showStep(currentStep);
});

// ===== REGISTER FORM SUBMIT =====
document.addEventListener("DOMContentLoaded", () => {
  const registerForm = document.getElementById("registerForm");

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Collect data from all inputs
    const data = {
      fullName: document.getElementById("fullName").value.trim(),
      email: document.getElementById("registerEmail").value.trim(),
      dateOfBirth: document.getElementById("dateOfBirth").value,
      presentAddress: document.getElementById("presentAddress").value.trim(),
      placeOfBirth: document.getElementById("placeOfBirth").value.trim(),
      prevAddress: document.getElementById("prevAddress").value.trim(),
      citizenship: document.getElementById("citizenship").value.trim(),
      weight: document.getElementById("weight").value.trim(),
      languageSpoken: document.getElementById("languageSpoken").value.trim(),
      age: document.getElementById("age").value.trim(),
      height: document.getElementById("height").value.trim(),
      religion: document.getElementById("religion").value.trim(),
      civilStatus: document.getElementById("civilStatus").value.trim(),
      colorOfHair: document.getElementById("colorOfHair").value.trim(),
      colorOfEyes: document.getElementById("colorOfEyes").value.trim(),
      pslNo: document.getElementById("pslNo").value.trim(),
      sssNo: document.getElementById("sssNo").value.trim(),
      tinNo: document.getElementById("tinNo").value.trim(),
      celNo: document.getElementById("celNo").value.trim(),
      badgeNo: document.getElementById("badgeNo").value.trim(),
    };

    try {
      const res = await fetch("http://localhost:5000/api/registers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(result.msg || "Registration failed!");
        return;
      }

      alert("Registration successful!");
      document.getElementById("registerModal").style.display = "none";
      registerForm.reset();
    } catch (err) {
      console.error("Register error:", err);
      alert("Server error during registration.");
    }
  });
});
