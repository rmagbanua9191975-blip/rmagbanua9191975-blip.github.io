import { Auth } from "../auth.js";
import { Audit } from "../audit.js";

export async function renderLogin({ query }) {
  setTimeout(bindLogin, 0);
  return `
    <section class="container card form-card">
      <h1 id="page-heading" tabindex="-1">Candidate login</h1>
      <form id="candidate-login-form" novalidate>
        <div class="field">
          <label for="login-email">Email (required)</label>
          <input id="login-email" name="email" type="email" autocomplete="username" required>
          <div class="error-text" id="email-error" hidden></div>
        </div>
        <div class="field">
          <label for="login-password">Password (required)</label>
          <input id="login-password" name="password" type="password" autocomplete="current-password" required>
          <div class="error-text" id="password-error" hidden></div>
        </div>
        <button type="submit">Sign in</button>
        <p><a href="#/forgot">Forgot password?</a> · <a href="#/register">Create an account</a></p>
      </form>
    </section>
  `;

  function bindLogin() {
    const form = document.getElementById("candidate-login-form");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const user = await Auth.login(form.elements.email.value, form.elements.password.value);
        if (user.role !== "candidate") {
          Auth.logout();
          throw new Error("Use the admin login for this account.");
        }
        if (!user.verified) {
          throw new Error("Verify your email before continuing.");
        }
        await Audit.log({ action: "candidate_login", target: user.id, note: "Candidate sign in" });
        location.hash = `#${query.next || "/me"}`;
      } catch (error) {
        const message = error.message.includes("locked")
          ? "Too many attempts. Try again in 5 minutes."
          : error.message;
        const errorElement = document.getElementById("password-error");
        errorElement.textContent = message;
        errorElement.hidden = false;
      }
    });
  }
}
