import { initializeApp, getApps, getApp, type FirebaseOptions } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type UserCredential,
} from 'firebase/auth';
import firebaseConfigJson from '../../firebase-applet-config.json';

export const PRODUCTION_APP_URL = 'https://tastypastry.vercel.app';

/**
 * Resolve the canonical app URL for auth callbacks / password reset links.
 * Strictly prefers VITE_APP_URL or the production domain https://tastypastry.vercel.app
 * (only allowing window.location.origin when running on localhost or the production domain itself).
 */
export function getAuthRedirectBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_APP_URL as string | undefined)?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const { origin, hostname } = window.location;
    if (hostname === 'tastypastry.vercel.app' || hostname === 'localhost' || hostname === '127.0.0.1') {
      return origin;
    }
  }
  return PRODUCTION_APP_URL;
}

const resolvedFirebaseConfig: FirebaseOptions = {
  apiKey:
    (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    firebaseConfigJson.apiKey,
  authDomain:
    (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined)?.trim() ||
    firebaseConfigJson.authDomain,
  projectId:
    (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim() ||
    firebaseConfigJson.projectId,
  storageBucket:
    (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined)?.trim() ||
    firebaseConfigJson.storageBucket,
  messagingSenderId:
    (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined)?.trim() ||
    firebaseConfigJson.messagingSenderId,
  appId:
    (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() ||
    firebaseConfigJson.appId,
};

const app = getApps().length ? getApp() : initializeApp(resolvedFirebaseConfig);
export const auth = getAuth(app);
auth.languageCode = 'id';

// Ensure session persists across page reloads and tabs
const persistenceReady: Promise<void> = setPersistence(auth, browserLocalPersistence).catch(
  (err) => {
    console.warn('Auth persistence fallback:', err);
  },
);

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

export interface FriendlyAuthError {
  code: string;
  message: string;
  suggestEmailFallback?: boolean;
  suggestRedirect?: boolean;
}

function extractAuthCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    return String((error as { code: unknown }).code || '');
  }
  return '';
}

export function getFriendlyAuthError(error: unknown): FriendlyAuthError {
  const code = extractAuthCode(error);
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return {
        code,
        message:
          'Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi atau gunakan Email & Kata Sandi di atas.',
        suggestEmailFallback: true,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          'Pop-up login Google diblokir oleh browser. Kami menyediakan mode alih halaman (redirect) atau login menggunakan Email & Kata Sandi.',
        suggestEmailFallback: true,
        suggestRedirect: true,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message:
          'Permintaan login Google sebelumnya masih berjalan atau dibatalkan. Tunggu sebentar lalu coba lagi.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: `Domain "${currentHost || 'ini'}" belum diizinkan untuk OAuth Google di Firebase Authentication (auth/unauthorized-domain). Tambahkan domain tersebut ke Authorized Domains di Firebase Console, atau masuk menggunakan Email & Kata Sandi.`,
        suggestEmailFallback: true,
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          'Metode login ini belum diaktifkan di Firebase Console (auth/operation-not-allowed). Aktifkan provider Google dan/atau Email/Password pada menu Authentication → Sign-in method.',
        suggestEmailFallback: true,
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message:
          'Email ini sudah terdaftar menggunakan metode masuk lain. Silakan masuk menggunakan Email & Kata Sandi atau akun Google yang sama seperti saat mendaftar.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        message:
          'Email ini sudah terdaftar. Silakan beralih ke tab "Masuk" atau gunakan fitur Lupa Kata Sandi.',
      };
    case 'auth/invalid-email':
      return {
        code,
        message: 'Format alamat email tidak valid. Pastikan penulisan email sudah benar.',
      };
    case 'auth/weak-password':
      return {
        code,
        message: 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter agar akun Anda aman.',
      };
    case 'auth/missing-password':
      return {
        code,
        message: 'Mohon masukkan kata sandi terlebih dahulu.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        message:
          'Email atau kata sandi tidak cocok. Periksa kembali penulisan Anda, atau pilih tab "Daftar Akun" jika belum memiliki akun.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'Akun ini sedang dinonaktifkan. Silakan hubungi tim Tasty Pastry untuk bantuan.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message:
          'Terlalu banyak percobaan login dalam waktu singkat. Mohon tunggu beberapa menit lalu coba lagi.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message:
          'Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda lalu coba kembali.',
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        message:
          'Browser atau mode tampilan ini tidak mendukung pop-up OAuth Google. Silakan gunakan login Email & Kata Sandi atau buka di tab browser penuh.',
        suggestEmailFallback: true,
        suggestRedirect: true,
      };
    default: {
      const detail =
        error instanceof Error && error.message
          ? error.message
          : 'Terjadi kendala saat memproses autentikasi.';
      return {
        code: code || 'auth/unknown',
        message: `${detail}${code ? ` (${code})` : ''}`,
        suggestEmailFallback: true,
      };
    }
  }
}

export async function signInWithGoogle(options?: {
  useRedirect?: boolean;
}): Promise<{ credential: UserCredential | null; redirected: boolean }> {
  await persistenceReady;
  if (options?.useRedirect) {
    await signInWithRedirect(auth, googleAuthProvider);
    return { credential: null, redirected: true };
  }
  try {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    return { credential, redirected: false };
  } catch (err) {
    const code = extractAuthCode(err);
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      // Automatically fall back to redirect flow when popup is blocked
      await signInWithRedirect(auth, googleAuthProvider);
      return { credential: null, redirected: true };
    }
    throw err;
  }
}

export async function completeGoogleRedirectSignIn(): Promise<UserCredential | null> {
  await persistenceReady;
  return getRedirectResult(auth);
}

export async function signInWithEmail(email: string, password: string): Promise<UserCredential> {
  await persistenceReady;
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(
  fullName: string,
  email: string,
  password: string,
): Promise<UserCredential> {
  await persistenceReady;
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = fullName.trim();
  if (cleanName) {
    await updateProfile(credential.user, { displayName: cleanName }).catch(() => {
      // Profile displayName update is non-blocking; local profile stores fullName as well
    });
  }
  return credential;
}

export async function requestPasswordReset(email: string): Promise<void> {
  await persistenceReady;
  const targetUrl = `${getAuthRedirectBaseUrl()}/akun`;
  await sendPasswordResetEmail(auth, email.trim(), { url: targetUrl });
}

export const logOut = () => signOut(auth);
