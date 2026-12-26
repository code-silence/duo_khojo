
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    collection,
    doc,
    getDoc,
    onSnapshot,
    query,
    where,
} from 'firebase/firestore';
import {
    Gamepad2,
    Users,
    LoaderCircle,
    ShieldCheck,
    Trophy,
    Hash,
    Search,
    X,
} from 'lucide-react';

import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import './Bonds.css';

const gameNames = {
    pubg: 'PUBG Mobile',
    'pubg-mobile': 'PUBG Mobile',
    freefire: 'Garena Free Fire',
    'free-fire': 'Garena Free Fire',
    mlbb: 'Mobile Legends: Bang Bang',
    mobilelegends: 'Mobile Legends: Bang Bang',
    'mobile-legends': 'Mobile Legends: Bang Bang',
};

function getGameName(game) {
    return gameNames[String(game || '').toLowerCase()] || game || 'Unknown Game';
}

function getProfileUid(profile) {
    return profile?.gameUid || profile?.uid || profile?.playerUid || '';
}

function Bonds() {
    const { user } = useAuth();
    const navigate = useNavigate();

    const [bonds, setBonds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (!user?.uid) return;

        const bondsQuery = query(
            collection(db, 'duoBonds'),
            where('memberIds', 'array-contains', user.uid),
            where('status', '==', 'active')
        );

        const unsubscribe = onSnapshot(
            bondsQuery,
            async (snapshot) => {
                try {
                    const bondData = await Promise.all(
                        snapshot.docs.map(async (bondDocument) => {
                            const bond = bondDocument.data();

                            const isSender = bond.senderId === user.uid;

                            const otherProfileId = isSender
                                ? bond.receiverProfileId
                                : bond.senderProfileId;

                            let otherProfile = null;

                            if (otherProfileId) {
                                const profileSnapshot = await getDoc(
                                    doc(db, 'gameProfiles', otherProfileId)
                                );

                                if (profileSnapshot.exists()) {
                                    otherProfile = {
                                        id: profileSnapshot.id,
                                        ...profileSnapshot.data(),
                                    };
                                }
                            }

                            return {
                                id: bondDocument.id,
                                ...bond,
                                otherProfile,
                            };
                        })
                    );

                    setBonds(
                        bondData.sort((a, b) => {
                            const aTime = a.createdAt?.toMillis?.() || 0;
                            const bTime = b.createdAt?.toMillis?.() || 0;
                            return bTime - aTime;
                        })
                    );

                    setError('');
                    setLoading(false);
                } catch (err) {
                    console.error('Load Bonds Error:', err);
                    setError('Duo Bonds লোড করা যায়নি। আবার চেষ্টা করুন।');
                    setLoading(false);
                }
            },
            (err) => {
                console.error('Bonds Listener Error:', err);
                setError('Duo Bonds লোড করা যায়নি। আবার চেষ্টা করুন।');
                setLoading(false);
            }
        );

        return unsubscribe;
    }, [user?.uid]);

    const filteredBonds = bonds.filter((bond) => {
        const profile = bond.otherProfile;
        const uid = getProfileUid(profile);

        const searchableText = [
            getGameName(bond.game),
            bond.game,
            profile?.inGameUsername,
            uid,
            profile?.serverId,
            profile?.rank,
            profile?.currentRank,
            profile?.highestRank,
            profile?.bio,
            ...(profile?.preferredRoles || []),
            ...(profile?.preferredLanes || []),
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();

        return searchableText.includes(searchTerm.trim().toLowerCase());
    });

    return (
        <div className="bonds-page">
            <header className="bonds-header">
                <span className="page-eyebrow">YOUR GAMING CONNECTIONS</span>
                <h1>My Duo Bonds</h1>
                <p>আপনার Gaming Partners-দের এক জায়গায় দেখুন।</p>
            </header>

            <section className="bonds-section">
                <div className="bonds-section-heading">
                    <div>
                        <h2>Active Duo Bonds</h2>
                        <p>আপনার তৈরি হওয়া Gaming Connections</p>
                    </div>

                    {!loading && !error && (
                        <span className="bonds-count">
                            {bonds.length} {bonds.length === 1 ? 'Bond' : 'Bonds'}
                        </span>
                    )}
                </div>

                {loading && (
                    <div className="bonds-state">
                        <LoaderCircle className="bonds-spinner" size={25} />
                        <p>Duo Bonds লোড হচ্ছে...</p>
                    </div>
                )}

                {!loading && error && (
                    <div className="bonds-alert error">
                        {error}
                    </div>
                )}

                {!loading && !error && bonds.length === 0 && (
                    <div className="bonds-empty">
                        <div className="bonds-empty-icon">
                            <Users size={32} />
                        </div>

                        <h3>এখনো কোনো Duo Bond তৈরি হয়নি</h3>
                        <p>
                            অন্য Gamers-এর সাথে Duo Bond তৈরি করতে Match খুঁজুন
                            অথবা পাওয়া Request গ্রহণ করুন।
                        </p>

                        <button
                            className="bonds-primary-button"
                            onClick={() => navigate('/match')}
                        >
                            <Gamepad2 size={18} />
                            Find a Gamer
                        </button>
                    </div>
                )}

                {!loading && !error && bonds.length > 0 && (
                    <>
                        <div className="bonds-search">
                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search by gamer, game, UID or rank..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />

                            {searchTerm && (
                                <button
                                    type="button"
                                    className="bonds-search-clear"
                                    onClick={() => setSearchTerm('')}
                                    aria-label="Clear search"
                                >
                                    <X size={18} />
                                </button>
                            )}
                        </div>

                        {filteredBonds.length > 0 ? (
                            <div className="bonds-grid">
                                {filteredBonds.map((bond) => {
                                    const profile = bond.otherProfile;
                                    const uid = getProfileUid(profile);

                                    return (
                                        <article className="bond-card" key={bond.id}>
                                            <div className="bond-card-top">
                                                <div className="bond-game-icon">
                                                    <Gamepad2 size={23} />
                                                </div>

                                                <span className="bond-active-status">
                                                    <ShieldCheck size={14} />
                                                    Active
                                                </span>
                                            </div>

                                            <div className="bond-game-name">
                                                {getGameName(bond.game)}
                                            </div>

                                            <h3 className="bond-player-name">
                                                {profile?.inGameUsername ||
                                                    'Gamer Profile Unavailable'}
                                            </h3>

                                            {profile ? (
                                                <>
                                                    <div className="bond-details">
                                                        {uid && (
                                                            <div className="bond-detail">
                                                                <Hash size={15} />
                                                                <span>UID: {uid}</span>
                                                            </div>
                                                        )}

                                                        {profile.serverId && (
                                                            <div className="bond-detail">
                                                                <Hash size={15} />
                                                                <span>
                                                                    Server ID: {profile.serverId}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {(profile.rank || profile.currentRank) && (
                                                            <div className="bond-detail">
                                                                <Trophy size={15} />
                                                                <span>
                                                                    Rank: {profile.rank || profile.currentRank}
                                                                </span>
                                                            </div>
                                                        )}

                                                        {profile.highestRank && (
                                                            <div className="bond-detail">
                                                                <Trophy size={15} />
                                                                <span>
                                                                    Highest: {profile.highestRank}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {Array.isArray(profile.preferredRoles) &&
                                                        profile.preferredRoles.length > 0 && (
                                                            <div className="bond-roles">
                                                                {profile.preferredRoles.map((role) => (
                                                                    <span key={role}>{role}</span>
                                                                ))}
                                                            </div>
                                                        )}

                                                    {profile.bio && (
                                                        <p className="bond-bio">{profile.bio}</p>
                                                    )}
                                                </>
                                            ) : (
                                                <p className="bond-unavailable">
                                                    এই Bond-এর Game Profile আর পাওয়া যাচ্ছে না।
                                                </p>
                                            )}

                                            <div className="bond-card-footer">
                                                <span>
                                                    <ShieldCheck size={15} />
                                                    Duo Bond Connected
                                                </span>
                                                <span className="bond-game-label">
                                                    {getGameName(bond.game)}
                                                </span>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="bonds-search-empty">
                                <Search size={28} />
                                <h3>কোনো Duo Bond পাওয়া যায়নি</h3>
                                <p>অন্য Gamer name, Game, UID অথবা Rank দিয়ে খুঁজুন।</p>
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm('')}
                                >
                                    Clear Search
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}

export default Bonds;
