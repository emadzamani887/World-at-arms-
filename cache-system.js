/* World at Arms automatic local cache.
   Network-first for game data: refresh on every page entry; IndexedDB is offline fallback only.
   Static files are handled by sw.js. */
(() => {
  "use strict";

  const DB_NAME = "waa-local-cache-v1";
  const STORE_NAME = "responses";
  const DB_VERSION = 1;
  const MAX_RECORDS = 120;
  const MAX_AGE_MS = 72 * 60 * 60 * 1000;
  const inFlight = new Map();

  function currentPlayerKey() {
    try {
      const id = window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
      return id ? String(id) : null;
    } catch (_) {
      return null;
    }
  }

  function openCacheDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) return reject(new Error("IndexedDB unavailable"));
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
          store.createIndex("updatedAt", "updatedAt", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Cache database open failed"));
    });
  }

  async function cacheRead(key) {
    if (!key) return null;
    const db = await openCacheDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => {
        const row = req.result;
        if (!row || Date.now() - row.updatedAt > MAX_AGE_MS) return resolve(null);
        resolve(row.value);
      };
      req.onerror = () => reject(req.error || new Error("Cache read failed"));
      tx.oncomplete = () => db.close();
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }

  async function cacheWrite(key, value) {
    if (!key) return;
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({ key, value, updatedAt: Date.now() });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error || new Error("Cache write failed")); };
      tx.onabort = () => reject(tx.error || new Error("Cache write aborted"));
    });
    const count = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
    if (count > MAX_RECORDS) {
      const trimDb = await openCacheDb();
      await new Promise((resolve, reject) => {
        const tx = trimDb.transaction(STORE_NAME, "readwrite");
        const index = tx.objectStore(STORE_NAME).index("updatedAt");
        let remaining = count - MAX_RECORDS;
        const cursor = index.openCursor();
        cursor.onsuccess = () => {
          const item = cursor.result;
          if (!item || remaining <= 0) return;
          item.delete();
          remaining--;
          item.continue();
        };
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      trimDb.close();
    }
  }

  // Registering from the game root keeps the service-worker scope correct on GitHub Pages.
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" })
      .then(registration => registration.update())
      .catch(error => console.warn("[WAA cache] Service worker unavailable:", error));
  }

  // dbGet is used only for REST GET/SELECT reads. Mutations still go directly to the server.
  const originalDbGet = window.dbGet;
  if (typeof originalDbGet === "function") {
    window.dbGet = function (path) {
      const player = currentPlayerKey();
      const cacheKey = player ? player + "::" + String(path) : null;
      const requestKey = cacheKey || String(path);

      if (inFlight.has(requestKey)) return inFlight.get(requestKey);

      const task = (async () => {
        try {
          // Always ask the server first: every new game entry receives fresh data.
          const fresh = await originalDbGet.call(this, path);
          if (cacheKey) cacheWrite(cacheKey, fresh).catch(error =>
            console.warn("[WAA cache] Could not save data locally:", error)
          );
          return fresh;
        } catch (networkError) {
          // Cached data is a display fallback only; game actions remain server-validated.
          if (cacheKey) {
            try {
              const cached = await cacheRead(cacheKey);
              if (cached !== null) {
                window.__WAA_USING_OFFLINE_CACHE__ = true;
                console.warn("[WAA cache] Showing saved data because the server is unreachable.");
                return cached;
              }
            } catch (cacheError) {
              console.warn("[WAA cache] Could not read local data:", cacheError);
            }
          }
          throw networkError;
        } finally {
          inFlight.delete(requestKey);
        }
      })();

      inFlight.set(requestKey, task);
      return task;
    };
  }
})();
