
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function ensureUserDocument(user, username = '') {
  const userRef = doc(db, 'users', user.uid);
  const userSnapshot = await getDoc(userRef);

  if (userSnapshot.exists()) {
    return;
  }

  const fallbackUsername =
    username.trim() ||
    user.displayName ||
    user.email?.split('@')[0] ||
    'Gamer';

  await setDoc(userRef, {
    username: fallbackUsername,
    displayName: user.displayName || fallbackUsername,
    avatar: user.photoURL || '',
    district: '',
    preferredLanguage: 'Bengali',
    createdAt: serverTimestamp(),
    accountStatus: 'active',
  });
}
