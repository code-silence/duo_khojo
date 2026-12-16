
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  getRedirectResult,
  onAuthStateChanged,
} from 'firebase/auth';

import { auth } from '../services/firebase';
import { ensureUserDocument } from '../services/userService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let unsubscribe = () => {};

    async function initializeAuth() {
      try {
        const result = await getRedirectResult(auth);
        console.log('Google Redirect Result:', result);
console.log('Firebase Current User:', auth.currentUser);

        if (result?.user) {
          await ensureUserDocument(result.user);
        }
      } catch (error) {
        console.error('Google Sign-In Error:', error);
        setAuthError(error.code || 'auth/unknown');
      }

      unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      });
    }

    initializeAuth();

    return () => unsubscribe();
  }, []);

  const value = {
    user,
    loading,
    authError,
    clearAuthError: () => setAuthError(''),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
