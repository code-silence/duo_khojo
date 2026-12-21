
import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import {
    collection,
    onSnapshot,
    query,
    where,
} from 'firebase/firestore';
import {
    Gamepad2,
    House,
    Zap,
    Users,
    MessageCircle,
    UserRound,
    LogOut,
    X,
    ChevronDown,
} from 'lucide-react';

import { auth, db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import './AuthenticatedLayout.css';

const navigation = [
    { label: 'Dashboard', path: '/dashboard', icon: House },
    { label: 'Match', path: '/match', icon: Zap },
    { label: 'Requests', path: '/requests', icon: Users },
    { label: 'My Bonds', path: '/bonds', icon: Gamepad2 },
    { label: 'Messages', path: '/messages', icon: MessageCircle },
    { label: 'My Profile', path: '/profile', icon: UserRound },
];

function AuthenticatedLayout({ children }) {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [menuOpen, setMenuOpen] = useState(false);
    const [hasPendingRequest, setHasPendingRequest] = useState(false);

    useEffect(() => {
        if (!user?.uid) {
            setHasPendingRequest(false);
            return;
        }

        const pendingRequestsQuery = query(
            collection(db, 'duoRequests'),
            where('receiverId', '==', user.uid),
            where('status', '==', 'pending')
        );

        const unsubscribe = onSnapshot(
            pendingRequestsQuery,
            (snapshot) => {
                setHasPendingRequest(!snapshot.empty);
            },
            (error) => {
                console.error('Pending Request Notification Error:', error);
            }
        );

        return unsubscribe;
    }, [user?.uid]);

    async function handleLogout() {
        try {
            await signOut(auth);
            navigate('/login', { replace: true });
        } catch (error) {
            console.error('Logout Error:', error);
        }
    }

    const username = user?.displayName || user?.email?.split('@')[0] || 'Gamer';

    return (
        <div className="app-layout">
            <aside className="app-sidebar">
                <NavLink to="/dashboard" className="app-brand">
                    <span className="app-brand-icon">
                        <Gamepad2 size={23} />
                    </span>
                    <span>DuoKhojo</span>
                </NavLink>

                <div className="sidebar-section-label">MENU</div>

                <nav className="sidebar-nav">
                    {navigation.map(({ label, path, icon: Icon }) => (
                        <NavLink
                            key={path}
                            to={path}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <Icon size={19} />
                            <span>{label}</span>

                            {label === 'Requests' && hasPendingRequest && (
                                <span
                                    className="request-notification-dot"
                                    aria-label="Pending requests"
                                />
                            )}
                        </NavLink>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <button className="sidebar-link" onClick={handleLogout}>
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <div className="app-main">
                <header className="app-header">
                    <div className="mobile-brand">
                        <Gamepad2 size={23} />
                        <span>DuoKhojo</span>
                    </div>

                    <div className="header-user">
                        {user?.photoURL ? (
                            <img src={user.photoURL} alt="" className="header-avatar" />
                        ) : (
                            <span className="header-avatar-placeholder">
                                {username.charAt(0).toUpperCase()}
                            </span>
                        )}

                        <div className="header-user-info">
                            <strong>{username}</strong>
                            <span>Gamer</span>
                        </div>

                        <button
                            className="header-menu-button"
                            onClick={() => setMenuOpen(!menuOpen)}
                            aria-label="Account menu"
                        >
                            {menuOpen ? <X size={18} /> : <ChevronDown size={18} />}
                        </button>

                        {menuOpen && (
                            <div className="account-dropdown">
                                <button onClick={handleLogout}>
                                    <LogOut size={17} />
                                    Logout
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                <main className="app-content">{children}</main>

                <nav className="mobile-bottom-nav">
                    {navigation.slice(0, 5).map(({ label, path, icon: Icon }) => (
                        <NavLink
                            key={path}
                            to={path}
                            className={({ isActive }) =>
                                `mobile-nav-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <span className="mobile-nav-icon">
                                <Icon size={20} />

                                {label === 'Requests' && hasPendingRequest && (
                                    <span
                                        className="request-notification-dot"
                                        aria-label="Pending requests"
                                    />
                                )}
                            </span>

                            <span>{label === 'Dashboard' ? 'Home' : label}</span>
                        </NavLink>
                    ))}
                </nav>
            </div>
        </div>
    );
}

export default AuthenticatedLayout;
