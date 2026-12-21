
import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Gamepad2,
  ArrowLeft,
} from 'lucide-react';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithRedirect,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';

import { auth } from '../services/firebase';
import { ensureUserDocument } from '../services/userService';
import { useAuth } from '../context/AuthContext';

import './Auth.css';

function getErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'এই Email দিয়ে ইতোমধ্যে Account তৈরি করা হয়েছে।',
    'auth/invalid-email': 'সঠিক Email Address লিখুন।',
    'auth/invalid-credential': 'Email অথবা Password সঠিক নয়।',
    'auth/user-not-found': 'এই Email দিয়ে কোনো Account পাওয়া যায়নি।',
    'auth/wrong-password': 'Password সঠিক নয়।',
    'auth/weak-password': 'আরও শক্তিশালী Password ব্যবহার করুন।',
    'auth/too-many-requests': 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    'auth/network-request-failed': 'Internet Connection পরীক্ষা করে আবার চেষ্টা করুন।',
    'auth/unauthorized-domain': 'এই Website Firebase-এ Authorized করা নেই।',
    'auth/operation-not-allowed': 'এই Sign-In পদ্ধতিটি Firebase-এ চালু নেই।',
    'auth/popup-closed-by-user': 'Google Sign-In বাতিল করা হয়েছে।',
    'auth/account-exists-with-different-credential': 'এই Email অন্য Sign-In পদ্ধতিতে ব্যবহার করা হয়েছে।',
  };

  if (error.code === 'permission-denied' ||
    error.code === 'firestore/permission-denied') {
    return 'আপনার Profile সংরক্ষণ করা যায়নি। Firestore Rules পরীক্ষা করুন।';
  }

  return messages[error.code] || 'কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।';
}

function AuthLayout({ children, title, subtitle, footer }) {
  return (
    <main className="auth-page">
      <div className="auth-glow auth-glow-one" />
      <div className="auth-glow auth-glow-two" />

      <Link to="/" className="auth-back">
        <ArrowLeft size={18} />
        Home
      </Link>

      <section className="auth-card">
        <Link to="/" className="auth-logo">
          <span className="auth-logo-icon">
            <Gamepad2 size={25} />
          </span>
          <span>DuoKhojo</span>
        </Link>

        <div className="auth-heading">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        {children}

        <div className="auth-footer">{footer}</div>
      </section>

      <p className="auth-bottom-text">
        আপনার Gaming Partner খুঁজে নিন!
      </p>
    </main>
  );
}

function AuthRedirect({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="auth-loading">Loading...</div>;

  if (user) return <Navigate to="/dashboard" replace />;

  return children;
}

function GoogleButton({ disabled, onClick }) {
  return (
    <button
      type="button"
      className="auth-google"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="google-icon">G</span>
      Google দিয়ে Continue করুন
    </button>
  );
}

export function Login() {
  const navigate = useNavigate();
  const { authError, clearAuthError } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    setStatus('');
    clearAuthError();
    setLoading(true);

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await ensureUserDocument(credential.user);

      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('Login Error:', error);
      setStatus(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setStatus('');
    clearAuthError();

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
      });

      const result = await signInWithPopup(auth, provider);
      await ensureUserDocument(result.user);
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      setStatus(getErrorMessage(error));
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      setStatus('Password Reset করার আগে আপনার Email লিখুন।');
      return;
    }

    setStatus('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setStatus('Password Reset Link আপনার Email-এ পাঠানো হয়েছে।');
    } catch (error) {
      console.error('Password Reset Error:', error);
      setStatus(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthRedirect>
      <AuthLayout
        title="আবার ফিরে আসুন!"
        subtitle="আপনার DuoKhojo Account-এ Login করুন।"
        footer={
          <>
            নতুন এখানে? <Link to="/register">Account তৈরি করুন</Link>
          </>
        }
      >
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email Address</label>
          <input
            id="login-email"
            type="email"
            placeholder="আপনার Email লিখুন"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <div className="auth-label-row">
            <label htmlFor="login-password">Password</label>
            <button
              type="button"
              className="auth-text-button"
              onClick={handleForgotPassword}
              disabled={loading}
            >
              Password ভুলে গেছেন?
            </button>
          </div>

          <div className="auth-password-field">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              placeholder="আপনার Password লিখুন"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          {(status || authError) && (
            <p className="auth-status" role="alert">
              {status || getErrorMessage({ code: authError })}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'অপেক্ষা করুন...' : 'Login করুন'}
          </button>
        </form>

        <div className="auth-divider">
          <span>অথবা</span>
        </div>

        <GoogleButton
          disabled={loading}
          onClick={handleGoogleSignIn}
        />
      </AuthLayout>
    </AuthRedirect>
  );
}

export function Register() {
  const navigate = useNavigate();
  const { authError, clearAuthError } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const username = form.elements.username.value.trim();
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const confirmPassword = form.elements.confirmPassword.value;

    setStatus('');
    clearAuthError();

    if (password !== confirmPassword) {
      setStatus('দুটি Password মিলছে না। আবার চেষ্টা করুন।');
      return;
    }

    setLoading(true);

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      await updateProfile(credential.user, {
        displayName: username,
      });

      await ensureUserDocument(credential.user, username);

      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('Registration Error:', error);
      setStatus(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setStatus('');
    clearAuthError();

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account',
      });

      await signInWithRedirect(auth, provider);
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      setStatus(getErrorMessage(error));
    }
  }

  return (
    <AuthRedirect>
      <AuthLayout
        title="Join করুন DuoKhojo-তে!"
        subtitle="আপনার Gaming Journey শুরু করতে Account তৈরি করুন।"
        footer={
          <>
            আগে থেকেই Account আছে? <Link to="/login">Login করুন</Link>
          </>
        }
      >
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Username</label>
          <input
            id="register-name"
            name="username"
            type="text"
            placeholder="একটি Username দিন"
            autoComplete="username"
            minLength={3}
            maxLength={30}
            required
          />

          <label htmlFor="register-email">Email Address</label>
          <input
            id="register-email"
            name="email"
            type="email"
            placeholder="আপনার Email লিখুন"
            autoComplete="email"
            required
          />

          <label htmlFor="register-password">Password</label>
          <div className="auth-password-field">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="কমপক্ষে ৬ অক্ষরের Password"
              autoComplete="new-password"
              minLength={6}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>

          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="আবার Password লিখুন"
            autoComplete="new-password"
            minLength={6}
            required
          />

          {(status || authError) && (
            <p className="auth-status" role="alert">
              {status || getErrorMessage({ code: authError })}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? 'অপেক্ষা করুন...' : 'Account তৈরি করুন'}
          </button>
        </form>

        <div className="auth-divider">
          <span>অথবা</span>
        </div>

        <GoogleButton
          disabled={loading}
          onClick={handleGoogleSignIn}
        />
      </AuthLayout>
    </AuthRedirect>
  );
}
