/// <reference types="vite/client" />

declare module 'virtual:firebase-applet-config' {
  export interface VirtualFirebaseAppletConfig {
    projectId?: string;
    appId?: string;
    apiKey?: string;
    authDomain?: string;
    firestoreDatabaseId?: string;
    storageBucket?: string;
  }

  const config: VirtualFirebaseAppletConfig;
  export default config;
}

declare module 'virtual:pwa-register' {
  export interface RegisterSWOptions {
    immediate?: boolean;
    onNeedRefresh?: () => void;
    onOfflineReady?: () => void;
    onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void;
    onRegisteredSW?: (
      swScriptUrl: string,
      registration: ServiceWorkerRegistration | undefined
    ) => void;
    onRegisterError?: (error: unknown) => void;
  }

  export function registerSW(options?: RegisterSWOptions): (reloadPage?: boolean) => Promise<void>;
}
