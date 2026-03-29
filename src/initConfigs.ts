import { doc, setDoc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function initializeAppConfigs() {
  try {
    const settingsRef = doc(db, 'appSettings', 'global');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        whatsapp_number: '5571987551129',
        start_time: '08:00',
        end_time: '18:00',
        interval_minutes: 60
      });
    }

    const pauseRef = doc(db, 'agendaPause', 'status');
    const pauseSnap = await getDoc(pauseRef);
    if (!pauseSnap.exists()) {
      await setDoc(pauseRef, {
        is_paused: false,
        pause_message: 'Estou realizando manutenções em minha agenda. Volto em breve!',
        pause_until: null
      });
    }
  } catch (error) {
    console.error('Error initializing app configs:', error);
  }
}
