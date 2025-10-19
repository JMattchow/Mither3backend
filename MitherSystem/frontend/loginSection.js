document.addEventListener("DOMContentLoaded", () => {
  const loginBtn = document.getElementById("loginBtn");
  const modal = document.getElementById("loginModal");
  const closeModal = document.getElementById("closeModal");

  // Show modal when login button is clicked
  loginBtn.addEventListener("click", () => {
    modal.style.display = "flex";
  });

  // Close modal when X is clicked
  closeModal.addEventListener("click", () => {
    modal.style.display = "none";
  });

  // Close modal when clicking outside it
  window.addEventListener("click", (e) => {
    if (e.target === modal) modal.style.display = "none";
  });

  // === Individual login buttons ===
  const adminBtn = document.querySelector(".role-btn:nth-child(1)");
  const hrBtn = document.querySelector(".role-btn:nth-child(2)");
  const employeeBtn = document.querySelector(".role-btn:nth-child(3)");
  const clientBtn = document.querySelector(".role-btn:nth-child(4)");

  adminBtn.addEventListener("click", () => {
    window.location.href = "admin.html";
  });

  hrBtn.addEventListener("click", () => {
    window.location.href = "hr_login.html";
  });

  employeeBtn.addEventListener("click", () => {
    window.location.href = "employee_login.html";
  });

  clientBtn.addEventListener("click", () => {
    window.location.href = "client_login.html";
  });
});
