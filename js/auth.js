import { DataService } from "./data/service.js";
import { Mail } from "./mail.js";

export class Auth {
  static _activityBound = false;
  static _warningTimer = null;
  static _expiryTimer = null;

  static async _hash(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  static async register({ name, email, mobile, password, role = "candidate", verified = false }) {
    if (!["candidate", "admin"].includes(role)) throw new Error("Choose a supported account type.");
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await DataService.find("users", (user) => user.email.toLowerCase() === normalizedEmail);
    if (existing) throw new Error("An account already exists for this email.");
    const salt = crypto.getRandomValues(new Uint32Array(4)).join("-");
    const id = `${role}-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)}`;
    const user = await DataService.create("users", {
      role,
      email: normalizedEmail,
      passwordHash: await this._hash(`${salt}:${password}`),
      salt,
      verified,
      failedAttempts: 0,
      lockedUntil: null,
      createdAt: new Date().toISOString(),
      name
    });
    if (role === "candidate") {
      await DataService.create("profiles", {
        id: `profile-${user.id}`,
        userId: user.id,
        personal: { name, mobile },
        education: [],
        experience: [],
        licenses: [],
        resumeFileId: null
      });
    }
    if (!verified) {
      await Mail.send("verify_email", { toUserId: user.id, vars: { name } });
    }
    return user;
  }

  static async login(email, password) {
    const user = await DataService.find("users", (item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) throw new Error("Email or password is incorrect.");
    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
      throw new Error("This account is locked for five minutes.");
    }
    if (user.lockedUntil) {
      await DataService.update("users", user.id, { lockedUntil: null, failedAttempts: 0 });
    }
    const hash = await this._hash(`${user.salt}:${password}`);
    if (hash !== user.passwordHash) {
      const failedAttempts = (user.failedAttempts || 0) + 1;
      const patch = { failedAttempts };
      if (failedAttempts >= 5) patch.lockedUntil = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      await DataService.update("users", user.id, patch);
      throw new Error(failedAttempts >= 5 ? "This account is locked for five minutes." : "Email or password is incorrect.");
    }
    if (!user.verified) throw new Error("Verify your email before continuing.");
    await DataService.update("users", user.id, { failedAttempts: 0, lockedUntil: null });
    const settings = await DataService.get("settings", "settings");
    const timeout = (settings?.sessionTimeoutMin || 30) * 60 * 1000;
    const now = Date.now();
    DataService.setSession({
      userId: user.id,
      startedAt: now,
      lastActivityAt: now,
      timeoutMs: timeout,
      expiresAt: now + timeout,
      warningShown: false
    });
    window.dispatchEvent(new CustomEvent("sssi:auth-changed"));
    return this.current();
  }

  static logout() {
    clearTimeout(this._warningTimer);
    clearTimeout(this._expiryTimer);
    this._warningTimer = null;
    this._expiryTimer = null;
    DataService.clearSession();
    window.dispatchEvent(new CustomEvent("sssi:auth-changed"));
  }

  static async current() {
    const session = DataService.getSession();
    if (!session) return null;
    const settings = await DataService.get("settings", "settings");
    const timeout = session.timeoutMs || (settings?.sessionTimeoutMin || 30) * 60 * 1000;
    const lastActivityAt = session.lastActivityAt || session.startedAt || 0;
    session.timeoutMs = timeout;
    session.expiresAt = lastActivityAt + timeout;
    if (session.expiresAt <= Date.now()) {
      this.logout();
      window.dispatchEvent(new CustomEvent("sssi:session-expired"));
      return null;
    }
    this._bindActivity();
    this._scheduleSessionTimers(session);
    const warningAt = session.expiresAt - 60 * 1000;
    if (warningAt <= Date.now() && !session.warningShown) {
      session.warningShown = true;
      window.dispatchEvent(new CustomEvent("sssi:session-warning"));
    }
    DataService.setSession(session);
    return DataService.get("users", session.userId);
  }

  static _bindActivity() {
    if (this._activityBound) return;
    this._activityBound = true;
    const recordActivity = () => {
      const session = DataService.getSession();
      if (!session) return;
      const now = Date.now();
      if (session.expiresAt <= now) {
        this.logout();
        window.dispatchEvent(new CustomEvent("sssi:session-expired"));
        return;
      }
      session.lastActivityAt = now;
      session.expiresAt = now + (session.timeoutMs || 30 * 60 * 1000);
      session.warningShown = false;
      DataService.setSession(session);
      this._scheduleSessionTimers(session);
    };
    for (const eventName of ["pointerdown", "keydown", "touchstart"]) {
      window.addEventListener(eventName, recordActivity, { passive: true });
    }
  }

  static _scheduleSessionTimers(session) {
    clearTimeout(this._warningTimer);
    clearTimeout(this._expiryTimer);
    const remaining = Math.max(0, session.expiresAt - Date.now());
    this._warningTimer = setTimeout(() => {
      const current = DataService.getSession();
      if (!current || current.expiresAt !== session.expiresAt || current.warningShown) return;
      current.warningShown = true;
      DataService.setSession(current);
      window.dispatchEvent(new CustomEvent("sssi:session-warning"));
    }, Math.max(0, remaining - 60 * 1000));
    this._expiryTimer = setTimeout(() => {
      const current = DataService.getSession();
      if (!current || current.expiresAt > Date.now()) return;
      this.logout();
      window.dispatchEvent(new CustomEvent("sssi:session-expired"));
    }, remaining);
  }

  static async verifyEmail(userId) {
    return DataService.update("users", userId, { verified: true });
  }

  static async requestReset(email) {
    const user = await DataService.find("users", (item) => item.email.toLowerCase() === email.trim().toLowerCase());
    if (user) {
      await Mail.send("reset_password", { toUserId: user.id, vars: { name: user.name || "" } });
    }
  }

  static async resetPassword(userId, newPassword) {
    const user = await DataService.get("users", userId);
    if (!user) throw new Error("Account not found.");
    const salt = crypto.getRandomValues(new Uint32Array(4)).join("-");
    return DataService.update("users", userId, {
      salt,
      passwordHash: await this._hash(`${salt}:${newPassword}`),
      failedAttempts: 0,
      lockedUntil: null
    });
  }

  static async requireRole(...roles) {
    const user = await this.current();
    return Boolean(user && roles.includes(user.role));
  }
}
