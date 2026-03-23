"use client";

export type SyncOperation = {
  id: string;
  type:
    | "habit_add"
    | "habit_delete"
    | "habit_checkin"
    | "habit_reorder"
    | "habit_toggle_date"
    | "social_update"
    | "other";
  payload: unknown;
  createdAt: string;
};

const DB_NAME = "habitos_offline_db";
const STORE_NAME = "sync_queue";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function enqueueOperation(operation: Omit<SyncOperation, "id" | "createdAt">) {
  if (typeof window === "undefined" || !("indexedDB" in window)) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({
      id: crypto.randomUUID(),
      type: operation.type,
      payload: operation.payload,
      createdAt: new Date().toISOString(),
    } satisfies SyncOperation);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function getQueuedOperations(): Promise<SyncOperation[]> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return [];
  const db = await openDb();
  const data = await new Promise<SyncOperation[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result ?? []) as SyncOperation[]);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return data.sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
}

export async function clearQueuedOperations(ids: string[]) {
  if (typeof window === "undefined" || !("indexedDB" in window) || !ids.length) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    ids.forEach((id) => store.delete(id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
