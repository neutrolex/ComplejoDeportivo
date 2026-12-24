import type { FirebaseOptions } from 'firebase/app'

// Datos del proyecto en Firebase. No son secretos: la seguridad está en firestore.rules.
export const PROYECTO: FirebaseOptions = {
  apiKey: 'AIzaSyA1-lzVGs0WftZGfCqxR6W5Q0CTeLH8kjA',
  authDomain: 'complejo-deportivo-31494.firebaseapp.com',
  projectId: 'complejo-deportivo-31494',
  storageBucket: 'complejo-deportivo-31494.firebasestorage.app',
  messagingSenderId: '320922081389',
  appId: '1:320922081389:web:ab673e8656e3602e8dc764',
}

export const PROYECTO_DEMO: FirebaseOptions = { projectId: 'demo-complejo', apiKey: 'demo' }
