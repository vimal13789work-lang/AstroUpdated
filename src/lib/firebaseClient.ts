// Everything the app needs from Firebase, loaded on demand (dynamic import)
// so the ~600 KB Firebase SDK is not part of the first page load.
export { auth, googleProvider, getFirestoreUpgradeUrl, isFirestoreQuotaError } from './firebase';
export { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
export { runCloudSync } from './cloudSyncService';
