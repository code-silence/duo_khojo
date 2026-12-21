
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Home from './pages/Home';
import { Login, Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AuthenticatedLayout from './components/layout/AuthenticatedLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import GameProfiles from './pages/GameProfiles';
import Match from './pages/Match';
import Requests from './pages/Requests';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="auth-loading">Loading...</div>;
  }

  return user ? (
    <AuthenticatedLayout>{children}</AuthenticatedLayout>
  ) : (
    <Navigate to="/login" replace />
  );
}

function ComingSoon({ title }) {
  return (
    <div className="dashboard-state">
      <h2>{title}</h2>
      <p>এই Section-এর কাজ শিগগিরই শুরু হবে।</p>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/match"
        element={
          <ProtectedRoute>
            <Match />
          </ProtectedRoute>
        }
      />
      <Route
        path="/requests"
        element={
          <ProtectedRoute>
            <Requests />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      {/* Game Profiles */}
      <Route
        path="/game-profiles"
        element={
          <ProtectedRoute>
            <GameProfiles />
          </ProtectedRoute>
        }
      />

      {/* Coming Soon Pages */}
      {[
        ['requests', 'Duo Requests'],
        ['bonds', 'My Duo Bonds'],
        ['messages', 'Messages'],
        ['profile', 'My Profile'],
      ].map(([path, title]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <ProtectedRoute>
              <ComingSoon title={title} />
            </ProtectedRoute>
          }
        />
      ))}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
