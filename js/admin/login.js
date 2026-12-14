import { Auth } from "../auth.js";
import { Audit } from "../audit.js";

export async function renderAdminLogin() {
  const user = await Auth.current();
  if (user?.role === "admin" || user?.role === "hr" || user?.role === "ops") {
    location.hash = "#/admin";
  }
  setTimeout(bindLogin, 0);
  return `
    <section class="container card" style="max-width:560px">
      <h1 id="page-heading" tabindex="-1">Admin login</h1>
      <form id="admin-login-form" class="stack">
        <div class="field">
          <label for="admin-email">Email</label>
          <input id="admin-email" name="email" type="email" autocomplete="username" required>
        </div>
        <div class="field">
          <label for="admin-password">Password</label>
          <input id="admin-password" name="password" type="password" autocomplete="current-password" required>
        </div>
        <button type="submit">Sign in</button>
      </form>
    </section>
  `;
}

function bindLogin() {
  const form = document.getElementById("admin-login-form");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    try {
      const user = await Auth.login(data.get("email"), data.get("password"));
      if (!["admin", "hr", "ops"].includes(user.role)) {
        Auth.logout();
        throw new Error("This account cannot access the admin area.");
      }
      await Audit.log({ action: "admin_login", target: "authentication", note: "Admin sign in" });
      location.hash = "#/admin";
    } catch (error) {
      window.dispatchEvent(new CustomEvent("sssi:storage-error", { detail: error.message }));
    }
  });
}
