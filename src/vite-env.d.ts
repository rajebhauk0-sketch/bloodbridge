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
