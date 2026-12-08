import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

export const FIRESTORE_DATABASE = process.env.FIREBASE_FIRESTORE_DATABASE || "portfolio";
export const SITE_PATH = "site/content";

function privateKey() {
  const raw = process.env.FIREBASE_PRIVATE_KEY || "";
  return raw.includes("\\n") ? raw.replace(/\\n/g, "\n") : raw;
}

export function firebaseConfigured() {
  return Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
}

export function firebaseApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const key = privateKey();
  if (!projectId || !clientEmail || !key) {
    throw new Error("Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.");
  }
  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey: key }),
    projectId,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET
  });
}

export function siteDb(): Firestore {
  return getFirestore(firebaseApp(), FIRESTORE_DATABASE);
}

export function assetBucket() {
  const name = process.env.FIREBASE_STORAGE_BUCKET;
  if (!name) throw new Error("Set FIREBASE_STORAGE_BUCKET before uploading images.");
  return getStorage(firebaseApp()).bucket(name);
}
