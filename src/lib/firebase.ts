import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyCQlqo3435D-Wa_GxZGG27NctkYaqVICJc',
  authDomain: 'taskxc-36a75.firebaseapp.com',
  projectId: 'taskxc-36a75',
  storageBucket: 'taskxc-36a75.firebasestorage.app',
  messagingSenderId: '46293882063',
  appId: '1:46293882063:web:5baabc326dd1d6e40613ba',
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
