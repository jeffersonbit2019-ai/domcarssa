import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, collection, query, where, getDocs, 
  writeBatch, doc, deleteDoc, addDoc, updateDoc,
  orderBy, limit, onSnapshot, getDoc, setDoc
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
// @ts-ignore
import firebaseConfig from '../firebase-applet-config.json';
import { Booking, CostEntry } from './types';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Administrative Functions
export const archiveBookings = async (month?: string) => {
  try {
    const bookingsRef = collection(db, 'bookings');
    // We can't easily query for "not archived" while filtering by month without composite index
    // So we fetch and filter in memory for administrative cleanup
    const snapshot = await getDocs(bookingsRef);
    const batch = writeBatch(db);
    let count = 0;

    snapshot.docs.forEach((document) => {
      const data = document.data() as Booking;
      if (data.status === 'ARQUIVADO') return;
      
      const shouldArchive = !month || data.service_date.startsWith(month);
      
      if (shouldArchive) {
        batch.update(document.ref, { status: 'ARQUIVADO' });
        count++;
      }
    });

    if (count > 0) {
      await batch.commit();
    }
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'bookings/archive');
    return 0;
  }
};

export const addCost = async (cost: Omit<CostEntry, 'id' | 'createdAt'>) => {
  try {
    const docRef = await addDoc(collection(db, 'costs'), {
      ...cost,
      createdAt: new Date().toISOString()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'costs');
  }
};

export const deleteCost = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'costs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `costs/${id}`);
  }
};

export const toggleUserBlock = async (uid: string, isBlocked: boolean) => {
  try {
    await updateDoc(doc(db, 'users', uid), { is_blocked: isBlocked });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
};

export const deleteBooking = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'bookings', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bookings/${id}`);
  }
};
