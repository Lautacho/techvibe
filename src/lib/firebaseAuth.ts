import { initializeApp, getApps } from 'firebase/app';
import {
  FacebookAuthProvider,
  GithubAuthProvider,
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AuthProviderType } from '../types';

export const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// In-memory cache only (never store Google OAuth access tokens in localStorage/sessionStorage)
let cachedGoogleAccessToken: string | null = null;

export function getCachedGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export function initFirebaseAuth(
  onSignedOut?: () => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (!user) {
      cachedGoogleAccessToken = null;
      if (onSignedOut) onSignedOut();
    }
  });
}

export interface ProviderAuthPayload {
  provider: AuthProviderType;
  idToken: string;
  googleAccessToken?: string;
}

export async function signInStrictWithProvider(
  providerType: AuthProviderType
): Promise<ProviderAuthPayload> {
  if (providerType === 'google') {
    const provider = new GoogleAuthProvider();
    for (const scope of SCOPES) {
      provider.addScope(scope);
    }
    provider.setCustomParameters({ prompt: 'select_account' });

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    if (!accessToken) {
      throw new Error('Google did not return an OAuth verification token. Please try again.');
    }
    cachedGoogleAccessToken = accessToken;
    const idToken = await result.user.getIdToken(true);
    return {
      provider: 'google',
      idToken,
      googleAccessToken: accessToken,
    };
  }

  if (providerType === 'facebook') {
    const provider = new FacebookAuthProvider();
    provider.addScope('email');
    const result = await signInWithPopup(auth, provider);
    const idToken = await result.user.getIdToken(true);
    return {
      provider: 'facebook',
      idToken,
    };
  }

  const provider = new GithubAuthProvider();
  provider.addScope('user:email');
  const result = await signInWithPopup(auth, provider);
  const idToken = await result.user.getIdToken(true);
  return {
    provider: 'github',
    idToken,
  };
}

export async function firebaseSignOut(): Promise<void> {
  cachedGoogleAccessToken = null;
  await signOut(auth);
}
