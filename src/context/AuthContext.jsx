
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
    let mounted = true;

    async function initializeAuth() {
      try {
        await getRedirectResult(auth);
      } catch (error) {
        console.error('Google Sign-In Error:', error);

        if (mounted) {
          setAuthError(error.code || 'auth/unknown');
        }
      }

      unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        if (!mounted) return;

        setUser(currentUser);

        try {
          if (currentUser) {
            await ensureUserDocument(currentUser);
          }
        } catch (error) {
          console.error('User Document Error:', error);
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      });
    }

    initializeAuth();

    return () => {
      mounted = false;
      unsubscribe();
    };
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
