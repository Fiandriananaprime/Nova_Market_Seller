import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getDownloadURL, getStorage, ref, uploadBytes } from "firebase/storage";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export type UploadedImage = {
  path: string;
  url: string;
};

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseStorageConfigured = (): boolean =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.storageBucket);

const getFirebaseApp = (): FirebaseApp => {
  if (!isFirebaseStorageConfigured()) {
    throw new Error(
      "Firebase Storage n’est pas configuré. Renseignez VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID et VITE_FIREBASE_STORAGE_BUCKET.",
    );
  }
  return getApps().length ? getApp() : initializeApp({
    apiKey: firebaseConfig.apiKey!,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId!,
    storageBucket: firebaseConfig.storageBucket!,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  });
};

const urlCache = new Map<string, string>();
const DIRECT_SRC_PATTERN = /^(https?:|data:|blob:)/i;

export const isDirectImageSrc = (value: string): boolean => DIRECT_SRC_PATTERN.test(value);

export const getCachedImageUrl = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  return isDirectImageSrc(value) ? value : urlCache.get(value);
};

const sanitizeFileName = (name: string): string => {
  const sanitized = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return sanitized.slice(-80) || "image";
};

export async function uploadImageToFirebase(
  file: File,
  storeId: string,
  folder = "products",
): Promise<UploadedImage> {
  if (!storeId) {
    throw new Error("Sélectionnez une boutique avant d’envoyer des images.");
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Format d’image non pris en charge. Utilisez JPG, PNG, WebP ou HEIC.");
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Chaque image doit peser moins de 10 Mo.");
  }

  const storage = getStorage(getFirebaseApp());
  const uniqueId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const storagePath = `stores/${storeId}/${folder}/${uniqueId}-${sanitizeFileName(file.name)}`;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, file, { contentType: file.type });
  const fullPath = snapshot.ref.fullPath;
  const url = await getDownloadURL(storageRef);
  urlCache.set(fullPath, url);
  return { path: fullPath, url };
}

export async function resolveImageUrl(value: string): Promise<string> {
  if (isDirectImageSrc(value)) return value;
  const cached = urlCache.get(value);
  if (cached) return cached;
  const url = await getDownloadURL(ref(getStorage(getFirebaseApp()), value));
  urlCache.set(value, url);
  return url;
}
