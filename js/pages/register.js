import { Auth } from "../auth.js";
import { toast } from "../app.js";

const commonPasswords = ["password", "password123", "password1234", "1234567890", "qwerty12345"];

export async function renderRegister() {
  setTimeout(bindRegister, 0);
  return `
    <section class="container card form-card">
      <h1 id="page-heading" tabindex="-1">Create your candidate account</h1>
      <p>You will use it to apply, upload documents and track your application.</p>
      <form id="register-form" novalidate>
        ${field("fullName", "Full name", "text", true)}
        ${field("email", "Email", "email", true)}
        ${field("mobile", "Mobile", "tel", true)}
        ${field("password", "Password", "password", true)}
        ${field("confirmPassword", "Confirm password", "password", true)}
        <label class="field">
          <span>Terms and data-privacy notice (required)</span>
          <input id="terms" type="checkbox" required>
        </label>
        <div class="error-text" id="terms-error" hidden></div>
        <button type="submit">Create account</button>
        <p><a href="#/login">Already have an account? Sign in</a></p>
      </form>
    </section>
  `;
}

function bindRegister() {
  const form = document.getElementById("register-form");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    form.querySelectorAll(".error-text").forEach((error) => { error.hidden = true; });
    form.querySelectorAll("[aria-invalid]").forEach((input) => input.removeAttribute("aria-invalid"));
    const name = form.elements.fullName.value.trim();
    const email = form.elements.email.value.trim();
    const mobile = form.elements.mobile.value.trim();
    const password = form.elements.password.value;
    const confirm = form.elements.confirmPassword.value;
    let valid = true;
    for (const input of [form.elements.fullName, form.elements.email, form.elements.mobile, form.elements.password, form.elements.confirmPassword]) {
      if (!input.value.trim()) {
        valid = false;
        setError(input, "This field is required.");
      }
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      valid = false;
      setError(form.elements.email, "Enter a valid email, for example name@company.com.");
    }
    if (password.length < 10 || !/\d/.test(password) || commonPasswords.includes(password.toLowerCase())) {
      valid = false;
      setError(form.elements.password, "Use at least 10 characters, at least one number, and not a common password.");
    }
    if (password !== confirm) {
      valid = false;
      setError(form.elements.confirmPassword, "Passwords do not match.");
    }
    if (!document.getElementById("terms").checked) {
      valid = false;
      const error = document.getElementById("terms-error");
      error.textContent = "Accept the Terms and data-privacy notice.";
      error.hidden = false;
    }
    if (!valid) return;
    try {
      const user = await Auth.register({ name, email, mobile, password });
      await Auth.logout();
      location.hash = `#/verify-pending?email=${encodeURIComponent(user.email)}`;
    } catch (error) {
      toast(error.message);
    }
  });
}

function field(name, label, type, required) {
  return `<div class="field">
    <label for="${name}">${label}${required ? " (required)" : ""}</label>
    <input id="${name}" name="${name}" type="${type}" ${required ? "required" : ""} autocomplete="${name === "password" || name === "confirmPassword" ? "new-password" : name === "email" ? "email" : name === "fullName" ? "name" : "tel"}">
    <div class="error-text" id="${name}-error" hidden></div>
  </div>`;
}

function setError(input, message) {
  input.setAttribute("aria-invalid", "true");
  const error = document.getElementById(`${input.name}-error`);
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
}
