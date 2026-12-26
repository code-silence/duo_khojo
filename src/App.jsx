
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import Home from './pages/Home';
import { Login, Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import AuthenticatedLayout from './components/layout/AuthenticatedLayout';
import { AuthProvider, useAuth } from './context/AuthContext';
import GameProfiles from './pages/GameProfiles';
import Match from './pages/Match';
import Requests from './pages/Requests';
import Bonds from './pages/Bonds';
import Messages from './pages/Messages';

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

            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/game-profiles" element={<ProtectedRoute><GameProfiles /></ProtectedRoute>} />
            <Route path="/match" element={<ProtectedRoute><Match /></ProtectedRoute>} />
            <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
            <Route path="/bonds" element={<ProtectedRoute><Bonds /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />

            <Route
                path="/profile"
                element={
                    <ProtectedRoute>
                        <ComingSoon title="My Profile" />
                    </ProtectedRoute>
                }
            />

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
