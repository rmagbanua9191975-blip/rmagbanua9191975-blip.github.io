import { Auth } from "../auth.js";

export async function renderForgot() {
  setTimeout(bindForgot, 0);
  return `
    <section class="container card form-card">
      <h1 id="page-heading" tabindex="-1">Forgot password</h1>
      <form id="forgot-form" novalidate>
        <div class="field">
          <label for="forgot-email">Email (required)</label>
          <input id="forgot-email" name="email" type="email" required>
          <div class="error-text" id="forgot-error" hidden></div>
        </div>
        <button type="submit">Send reset message</button>
      </form>
    </section>
  `;

  function bindForgot() {
    const form = document.getElementById("forgot-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.elements.email.value.trim()) {
        const error = document.getElementById("forgot-error");
        error.textContent = "Enter your email.";
        error.hidden = false;
        return;
      }
      await Auth.requestReset(form.elements.email.value);
      form.closest("section").innerHTML = `
        <h1 id="page-heading" tabindex="-1">Check your Mailbox</h1>
        <p>If an account matches that email, a reset message has been sent to the simulated mailbox.</p>
        <a class="button" href="#/login">Return to login</a>
      `;
    });
  }
}

export async function renderReset({ params }) {
  setTimeout(bindReset, 0);
  return `
    <section class="container card form-card">
      <h1 id="page-heading" tabindex="-1">Reset password</h1>
      <form id="reset-form" novalidate>
        <div class="field">
          <label for="new-password">New password (required)</label>
          <input id="new-password" name="password" type="password" autocomplete="new-password" required>
          <div class="error-text" id="new-password-error" hidden></div>
        </div>
        <button type="submit">Set new password</button>
      </form>
    </section>
  `;

  function bindReset() {
    const form = document.getElementById("reset-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const password = form.elements.password.value;
      if (password.length < 10 || !/\d/.test(password)) {
        const error = document.getElementById("new-password-error");
        error.textContent = "Use at least 10 characters and at least one number.";
        error.hidden = false;
        return;
      }
      await Auth.resetPassword(params.userId, password);
      location.hash = "#/login";
    });
  }
}

