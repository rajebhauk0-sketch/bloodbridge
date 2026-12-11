import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import fileConfig from 'virtual:firebase-applet-config';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
}

function cleanConfigValue(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim().replace(/^["']|["']$/g, '');
  if (!trimmed || /^MY_[A-Z0-9_]+$/.test(trimmed) || trimmed.startsWith('MY_PROJECT')) {
    return '';
  }
  return trimmed;
}

const firebaseConfig: FirebaseAppletConfig = {
  apiKey: cleanConfigValue(import.meta.env.VITE_FIREBASE_API_KEY) || cleanConfigValue(fileConfig?.apiKey),
  authDomain:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) || cleanConfigValue(fileConfig?.authDomain),
  projectId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_PROJECT_ID) || cleanConfigValue(fileConfig?.projectId),
  storageBucket:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET) || cleanConfigValue(fileConfig?.storageBucket),
  appId: cleanConfigValue(import.meta.env.VITE_FIREBASE_APP_ID) || cleanConfigValue(fileConfig?.appId),
  firestoreDatabaseId:
    cleanConfigValue(import.meta.env.VITE_FIREBASE_DATABASE_ID) ||
    cleanConfigValue(fileConfig?.firestoreDatabaseId) ||
    '(default)',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

const app = initializeApp(
  isFirebaseConfigured
    ? firebaseConfig
    : {
        apiKey: 'unconfigured',
        authDomain: 'unconfigured.firebaseapp.com',
        projectId: 'unconfigured',
        appId: 'unconfigured',
      }
);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured) {
    return false;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration — Firestore client is offline.');
    }
    return false;
  }
}

if (isFirebaseConfigured) {
  testConnection();
}
