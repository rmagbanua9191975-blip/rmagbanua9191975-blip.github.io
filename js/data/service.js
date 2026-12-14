const DB_NAME = "sssi-files";
const DB_STORE = "files";
const DB_KEY = "sssi.v1.db";
const SESSION_KEY = "sssi.v1.session";
const CHOICE_KEY = "sssi.v1.choice";
const COLLECTIONS = [
  "users", "profiles", "positions", "applications", "documents", "checks",
  "services", "requests", "mailbox", "milestones", "faq", "audit", "settings"
];
const SCHEMA_VERSION = 1;

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function uid(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function showStorageError(error) {
  if (error && (error.name === "QuotaExceededError" || error.code === 22 || error.code === 1014)) {
    window.dispatchEvent(new CustomEvent("sssi:storage-error", {
      detail: "Storage quota exceeded. Remove or reduce uploaded files and try again."
    }));
  } else if (error) {
    window.dispatchEvent(new CustomEvent("sssi:storage-error", {
      detail: error.message || "The browser could not access prototype storage. Check browser storage and try again."
    }));
  }
}

export class DataService {
  static async init() {
    let stored;
    try {
      stored = localStorage.getItem(DB_KEY);
    } catch (error) {
      showStorageError(error);
      throw error;
    }
    if (stored === null) {
      await this.reset();
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(stored);
    } catch (error) {
      showStorageError(error);
      throw new Error("Saved prototype data is invalid and was not replaced.");
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      const error = new Error("Saved prototype data has an invalid structure.");
      showStorageError(error);
      throw error;
    }

    parsed.schemaVersion ??= SCHEMA_VERSION;
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      const error = new Error(`Unsupported prototype data schema version: ${parsed.schemaVersion}.`);
      showStorageError(error);
      throw error;
    }
    for (const collection of COLLECTIONS) {
      if (parsed[collection] === undefined) parsed[collection] = [];
      else if (!Array.isArray(parsed[collection])) {
        const error = new Error(`Saved prototype collection "${collection}" is invalid.`);
        showStorageError(error);
        throw error;
      }
    }
    this._save(parsed);
  }

  static _read() {
    try {
      const stored = localStorage.getItem(DB_KEY);
      return stored === null ? null : JSON.parse(stored);
    } catch (error) {
      showStorageError(error);
      throw error;
    }
  }

  static _save(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (error) {
      showStorageError(error);
      throw error;
    }
  }

  static async all(collection) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    return clone(db[collection] || []);
  }

  static async get(collection, id) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    return clone((db[collection] || []).find((item) => item.id === id) || null);
  }

  static async find(collection, predicateFn) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    return clone((db[collection] || []).find(predicateFn) || null);
  }

  static async create(collection, record) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    const created = { ...clone(record), id: record.id || uid(collection.slice(0, -1)) };
    db[collection] ||= [];
    db[collection].push(created);
    this._save(db);
    return clone(created);
  }

  static async update(collection, id, patch) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    const index = (db[collection] || []).findIndex((item) =>
      item.id === id || (collection === "profiles" && item.userId === id)
    );
    if (index < 0) return null;
    const existing = db[collection][index];
    db[collection][index] = { ...existing, ...clone(patch), id: existing.id };
    this._save(db);
    return clone(db[collection][index]);
  }

  static async remove(collection, id) {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    db[collection] = (db[collection] || []).filter((item) =>
      item.id !== id && !(collection === "profiles" && item.userId === id)
    );
    this._save(db);
  }

  static async nextRef() {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    const year = new Date().getFullYear();
    db.requestSequence ||= {};
    db.requestSequence[year] = (db.requestSequence[year] || 0) + 1;
    this._save(db);
    return `SR-${year}-${String(db.requestSequence[year]).padStart(4, "0")}`;
  }

  static _openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  static async putFile(blob, meta = {}) {
    if (blob.size > 5 * 1024 * 1024) throw new Error("Files must be 5 MB or smaller.");
    const allowed = {
      "application/pdf": true,
      "image/jpeg": true,
      "image/png": true,
      "application/msword": true,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": true
    };
    if (!allowed[blob.type]) throw new Error("Unsupported file type.");

    let storedBlob = blob;
    if (blob.type.startsWith("image/")) {
      try { storedBlob = await this._compressImage(blob); } catch (error) { /* Keep original if compression fails. */ }
    }

    const fileId = uid("file");
    const db = await this._openDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).put({ blob: storedBlob, meta }, fileId);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error("File storage was aborted."));
      });
    } catch (error) {
      showStorageError(error);
      throw error;
    } finally {
      db.close();
    }
    return fileId;
  }

  static async _compressImage(blob) {
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const result = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    bitmap.close();
    if (!result) throw new Error("Image compression failed.");
    return result;
  }

  static async getFile(fileId) {
    const db = await this._openDb();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = db.transaction(DB_STORE, "readonly");
        const request = transaction.objectStore(DB_STORE).get(fileId);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }

  static async removeFile(fileId) {
    const db = await this._openDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).delete(fileId);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
      });
    } finally {
      db.close();
    }
  }

  static async exportAll() {
    const db = this._read();
    if (!db) throw new Error("Data store is not initialized.");
    const filesDb = await this._openDb();
    const files = await new Promise((resolve, reject) => {
      const transaction = filesDb.transaction(DB_STORE, "readonly");
      const request = transaction.objectStore(DB_STORE).getAllKeys();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const entries = [];
    for (const fileId of files) {
      const record = await this.getFile(fileId);
      if (record?.blob) {
        entries.push({
          fileId,
          meta: record.meta,
          base64: await this._blobToBase64(record.blob),
          type: record.blob.type
        });
      }
    }
    filesDb.close();
    return JSON.stringify({ db, files: entries });
  }

  static async _blobToBase64(blob) {
    const buffer = await blob.arrayBuffer();
    let binary = "";
    const bytes = new Uint8Array(buffer);
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  static async importAll(json) {
    const payload = typeof json === "string" ? JSON.parse(json) : json;
    if (!payload?.db || payload.db.schemaVersion !== SCHEMA_VERSION || !Array.isArray(payload.files)) {
      throw new Error("Invalid demo export.");
    }
    const files = payload.files.map((file) => {
      if (!file || typeof file.fileId !== "string" || typeof file.base64 !== "string" || typeof file.type !== "string") {
        throw new Error("Invalid file entry in demo export.");
      }
      const bytes = atob(file.base64);
      const array = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
      return [file.fileId, { blob: new Blob([array], { type: file.type }), meta: file.meta || {} }];
    });

    const filesDb = await this._openDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = filesDb.transaction(DB_STORE, "readwrite");
        const store = transaction.objectStore(DB_STORE);
        store.clear();
        for (const [fileId, record] of files) store.put(record, fileId);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error("File import was aborted."));
      });
      this._save(payload.db);
    } catch (error) {
      showStorageError(error);
      throw error;
    } finally {
      filesDb.close();
    }
    this.clearTransientState();
  }

  static async putFileWithId(fileId, blob, meta = {}) {
    const db = await this._openDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(DB_STORE, "readwrite");
        transaction.objectStore(DB_STORE).put({ blob, meta }, fileId);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error("File storage was aborted."));
      });
    } catch (error) {
      showStorageError(error);
      throw error;
    } finally {
      db.close();
    }
  }

  static async reset() {
    const db = await this._openDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).clear();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
    const { Seed } = await import("./seed.js");
    const seed = await Seed.build();
    this._save(seed);
    this.clearTransientState();
  }

  static getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
  }

  static setSession(session) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }

  static clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  static clearTransientState() {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index);
      if (key?.startsWith("sssi.v1.")) sessionStorage.removeItem(key);
    }
  }

  static getChoice() {
    try { return JSON.parse(sessionStorage.getItem(CHOICE_KEY)); } catch { return null; }
  }

  static setChoice(choice) {
    sessionStorage.setItem(CHOICE_KEY, JSON.stringify(choice));
  }

  static getDraft(key) {
    try { return JSON.parse(sessionStorage.getItem(`sssi.v1.${key}`)); } catch { return null; }
  }

  static setDraft(key, value) {
    sessionStorage.setItem(`sssi.v1.${key}`, JSON.stringify(value));
  }

  static removeDraft(key) {
    sessionStorage.removeItem(`sssi.v1.${key}`);
  }
}
