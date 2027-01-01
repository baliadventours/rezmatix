/**
 * Service to handle image uploads to Imgbb with built-in client-side WebP conversion and optimization.
 */

import { auth, db, storage, doc, setDoc, getActiveTenantId } from './firebase';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { detectBackendMode } from '../api/runtimeMode';
import { v1Api } from '../api';

const IMGBB_API_KEY = import.meta.env.VITE_IMGBB_API_KEY;
const MAX_FIRESTORE_SAFE_BYTES = 680 * 1024; // ~680KB binary => ~906KB base64 (< 1MB Firestore limit)

async function canvasToWebPFile(
  img: HTMLImageElement,
  baseName: string,
  width: number,
  height: number,
  quality: number
): Promise<File | null> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          resolve(null);
          return;
        }
        resolve(
          new File([blob], `${baseName}_optimized.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          })
        );
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Converts a standard image File (JPG, PNG, WebP, etc.) to a highly-compressed,
 * optimized WebP File in the browser using HTML5 Canvas.
 * Ensures output remains safely under 680KB for reliable uploads.
 */
async function optimizeAndConvertToWebP(
  file: File,
  maxWidth = 1600,
  maxHeight = 1200,
  quality = 0.8
): Promise<File> {
  if (typeof window === 'undefined' || !window.HTMLCanvasElement || !file.type.startsWith('image/')) {
    return file;
  }

  if (file.type === 'image/svg+xml' || file.type === 'image/gif' || file.type === 'image/x-icon' || file.type === 'image/vnd.microsoft.icon' || /\.ico$/i.test(file.name)) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = async (event) => {
      const img = new Image();
      img.onload = async () => {
        try {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }

          const baseName = file.name.replace(/\.[^/.]+$/, '');
          let currentQuality = quality;
          let currentWidth = width;
          let currentHeight = height;
          let bestFile = await canvasToWebPFile(img, baseName, currentWidth, currentHeight, currentQuality);

          // Step down quality/dimensions if still above Firestore-safe threshold
          for (let attempt = 0; attempt < 3 && bestFile && bestFile.size > MAX_FIRESTORE_SAFE_BYTES; attempt++) {
            currentQuality = Math.max(0.55, currentQuality - 0.12);
            currentWidth = Math.round(currentWidth * 0.82);
            currentHeight = Math.round(currentHeight * 0.82);
            const nextFile = await canvasToWebPFile(img, baseName, currentWidth, currentHeight, currentQuality);
            if (nextFile && nextFile.size < bestFile.size) {
              bestFile = nextFile;
            }
          }

          if (!bestFile) {
            resolve(file);
            return;
          }

          const initialKB = (file.size / 1024).toFixed(1);
          const finalKB = (bestFile.size / 1024).toFixed(1);
          const savedPercentage = file.size > 0 ? Math.round((1 - bestFile.size / file.size) * 100) : 0;

          if (typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('image-optimized', {
                detail: {
                  originalName: file.name,
                  optimizedName: bestFile.name,
                  originalSizeKb: parseFloat(initialKB),
                  optimizedSizeKb: parseFloat(finalKB),
                  percentSaved: savedPercentage,
                  width: currentWidth,
                  height: currentHeight,
                },
              })
            );
          }

          resolve(bestFile.size < file.size || file.size > MAX_FIRESTORE_SAFE_BYTES ? bestFile : file);
        } catch {
          resolve(file);
        }
      };

      img.onerror = () => resolve(file);
      img.src = event.target?.result as string;
    };

    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function uploadDirectToFirebaseFallback(fileToUpload: File): Promise<string | null> {
  if (!auth.currentUser) return null;

  // 1. Try Firebase Storage first
  try {
    const safeName = fileToUpload.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const path = `uploads/${Date.now()}_${safeName}`;
    const fileRef = storageRef(storage, path);
    await uploadBytes(fileRef, fileToUpload, {
      contentType: fileToUpload.type || 'image/webp',
    });
    const url = await getDownloadURL(fileRef);
    if (url) return url;
  } catch (storageErr) {
    console.warn('[Firebase Fallback] Storage upload unavailable, trying Firestore uploads:', storageErr);
  }

  // 2. Try Firestore `uploads/{docId}` (explicitly permitted for signed-in admins in firestore.rules)
  if (fileToUpload.size <= MAX_FIRESTORE_SAFE_BYTES) {
    try {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      const docId = Array.from({ length: 20 }, () =>
        chars.charAt(Math.floor(Math.random() * chars.length))
      ).join('');
      const base64 = await fileToBase64(fileToUpload);
      await setDoc(doc(db, 'uploads', docId), {
        name: fileToUpload.name,
        mimetype: fileToUpload.type || 'image/webp',
        base64,
        createdAt: new Date().toISOString(),
      });
      return `/api/uploads/${docId}`;
    } catch (firestoreErr) {
      console.warn('[Firebase Fallback] Firestore upload fallback failed:', firestoreErr);
    }
  }

  return null;
}

export async function uploadImage(file: File): Promise<string> {
  let fileToUpload = file;
  try {
    fileToUpload = await optimizeAndConvertToWebP(file);
  } catch (optError) {
    console.warn('[Image Converter] Optimization skipped, uploading original file:', optError);
  }

  // Self-hosted MySQL + VPS mode: upload directly via /api/v1/media/upload (JWT-authenticated)
  const mode = await detectBackendMode();
  if (mode === 'mysql') {
    const uploaded = await v1Api.media.upload(fileToUpload);
    if (uploaded?.publicUrl) {
      return uploaded.publicUrl;
    }
    throw new Error('Server upload did not return a valid URL.');
  }

  // Ensure auth state is ready if initialization is in progress
  if (typeof (auth as any).authStateReady === 'function') {
    try {
      await (auth as any).authStateReady();
    } catch (_) {}
  }

  let token: string | undefined;
  if (auth.currentUser) {
    try {
      token = await auth.currentUser.getIdToken();
    } catch {
      try {
        token = await auth.currentUser.getIdToken(true);
      } catch (_) {}
    }
  }

  // Attempt upload to server proxy first
  try {
    const formData = new FormData();
    formData.append('image', fileToUpload);
    const tenantId = getActiveTenantId();
    if (tenantId) {
      formData.append('tenantId', tenantId);
    }

    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: formData,
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `Server returned status ${response.status}`);
    }

    const data = await response.json();
    if (data.success && data.url) {
      return data.url;
    }
    throw new Error(data.error || 'Server upload did not return a valid URL');
  } catch (proxyError: any) {
    console.warn('[Upload Proxy] Server upload failed, trying Firebase / ImgBB fallback:', proxyError);

    // Fallback 1: Direct Firebase Storage / Firestore client upload for signed-in admins
    const firebaseUrl = await uploadDirectToFirebaseFallback(fileToUpload);
    if (firebaseUrl) {
      return firebaseUrl;
    }

    // Fallback 2: ImgBB if configured
    if (IMGBB_API_KEY) {
      const formData = new FormData();
      formData.append('image', fileToUpload);
      const response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (data.success) {
        return data.data.url;
      }
      throw new Error(data.error?.message || 'Failed to upload image to ImgBB');
    }

    if (
      proxyError?.message &&
      (proxyError.message.includes('Unauthorized') || proxyError.message.includes('Sign-in'))
    ) {
      throw new Error('Sign-in is required to upload files. Please sign in or pick from Gallery.');
    }

    throw new Error(proxyError?.message || 'Image upload failed. Please try again or pick from Gallery.');
  }
}

