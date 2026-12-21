
import { useCallback, useEffect, useState } from 'react';
import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    runTransaction,
    serverTimestamp,
    updateDoc,
    where,
} from 'firebase/firestore';
import {
    Check,
    Clock3,
    Gamepad2,
    Inbox,
    RefreshCw,
    Send,
    ShieldCheck,
    X,
} from 'lucide-react';

import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import './Requests.css';

const gameNames = {
    pubg: 'PUBG Mobile',
    freefire: 'Free Fire',
    mlbb: 'Mobile Legends',
};

function getBondId(userIdOne, userIdTwo, game) {
    const sortedIds = [userIdOne, userIdTwo].sort();
    return `${sortedIds[0]}__${sortedIds[1]}__${game}`;
}

function formatDate(timestamp) {
    if (!timestamp?.toDate) return 'Just now';

    return timestamp.toDate().toLocaleDateString('en-BD', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function Requests() {
    const { user } = useAuth();

    const [activeTab, setActiveTab] = useState('incoming');
    const [incoming, setIncoming] = useState([]);
    const [outgoing, setOutgoing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [actionId, setActionId] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [reloadKey, setReloadKey] = useState(0);

    const loadRequests = useCallback(async () => {
        if (!user?.uid) return;

        setError('');

        try {
            const requestsRef = collection(db, 'duoRequests');

            const [incomingSnapshot, outgoingSnapshot] = await Promise.all([
                getDocs(
                    query(
                        requestsRef,
                        where('receiverId', '==', user.uid)
                    )
                ),
                getDocs(
                    query(
                        requestsRef,
                        where('senderId', '==', user.uid)
                    )
                ),
            ]);

            const incomingDocs = incomingSnapshot.docs
                .map((item) => ({
                    id: item.id,
                    ...item.data(),
                }))
                .filter((item) => item.status !== 'declined');

            const outgoingDocs = outgoingSnapshot.docs
                .map((item) => ({
                    id: item.id,
                    ...item.data(),
                }))
                .filter((item) => item.status !== 'declined');

            const profileIds = [
                ...new Set([
                    ...incomingDocs.map((item) => item.senderProfileId),
                    ...outgoingDocs.map((item) => item.receiverProfileId),
                ].filter(Boolean)),
            ];

            const profileResults = await Promise.all(
                profileIds.map(async (profileId) => {
                    const profileSnapshot = await getDoc(
                        doc(db, 'gameProfiles', profileId)
                    );

                    return {
                        id: profileId,
                        data: profileSnapshot.exists()
                            ? profileSnapshot.data()
                            : null,
                    };
                })
            );

            const profileMap = new Map(
                profileResults.map((item) => [item.id, item.data])
            );

            const attachProfile = (request, profileId) => ({
                ...request,
                profile: profileMap.get(profileId) || null,
            });

            const sortByDate = (a, b) => {
                const dateA = a.createdAt?.toMillis?.() || 0;
                const dateB = b.createdAt?.toMillis?.() || 0;
                return dateB - dateA;
            };

            setIncoming(
                incomingDocs
                    .map((item) => attachProfile(item, item.senderProfileId))
                    .sort(sortByDate)
            );

            setOutgoing(
                outgoingDocs
                    .map((item) => attachProfile(item, item.receiverProfileId))
                    .sort(sortByDate)
            );
        } catch (loadError) {
            console.error('Load Duo Requests Error:', loadError);
            setError('Duo Requests লোড করা যায়নি। আবার চেষ্টা করুন।');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user?.uid]);

    useEffect(() => {
        loadRequests();
    }, [loadRequests, reloadKey]);

    function refreshRequests() {
        setRefreshing(true);
        setMessage('');
        setReloadKey((current) => current + 1);
    }

    async function handleAccept(request) {
        if (!request || request.status !== 'pending' || actionId) return;

        setActionId(request.id);
        setMessage('');
        setError('');

        const requestRef = doc(db, 'duoRequests', request.id);

        const bondId = getBondId(
            request.senderId,
            request.receiverId,
            request.game
        );

        const bondRef = doc(db, 'duoBonds', bondId);

        try {
            await runTransaction(db, async (transaction) => {
                const requestSnapshot = await transaction.get(requestRef);
                const bondSnapshot = await transaction.get(bondRef);

                if (!requestSnapshot.exists()) {
                    throw new Error('REQUEST_NOT_FOUND');
                }

                const latestRequest = requestSnapshot.data();

                if (
                    latestRequest.receiverId !== user.uid ||
                    latestRequest.status !== 'pending'
                ) {
                    throw new Error('REQUEST_NOT_PENDING');
                }

                if (bondSnapshot.exists()) {
                    throw new Error('BOND_ALREADY_EXISTS');
                }

                transaction.update(requestRef, {
                    status: 'accepted',
                    updatedAt: serverTimestamp(),
                });

                transaction.set(bondRef, {
                    senderId: latestRequest.senderId,
                    receiverId: latestRequest.receiverId,
                    memberIds: [
                        ...[latestRequest.senderId, latestRequest.receiverId].sort(),
                    ],
                    game: latestRequest.game,
                    senderProfileId: latestRequest.senderProfileId,
                    receiverProfileId: latestRequest.receiverProfileId,
                    requestId: request.id,
                    status: 'active',
                    createdAt: serverTimestamp(),
                });
            });

            setMessage('Duo Request গ্রহণ করা হয়েছে! আপনার Duo Bond তৈরি হয়েছে।');
            setReloadKey((current) => current + 1);
        } catch (acceptError) {
            console.error('Accept Duo Request Error:', acceptError);

            if (acceptError.message === 'BOND_ALREADY_EXISTS') {
                setError('এই Gamer-এর সঙ্গে এই Game-এর Duo Bond আগে থেকেই আছে।');
            } else if (acceptError.message === 'REQUEST_NOT_PENDING') {
                setError('এই Request আর Pending নেই। তালিকাটি Refresh করুন।');
                setReloadKey((current) => current + 1);
            } else {
                setError('Request গ্রহণ করা যায়নি। আবার চেষ্টা করুন।');
            }
        } finally {
            setActionId('');
        }
    }

    async function handleDecline(request) {
        if (!request || request.status !== 'pending' || actionId) return;

        setActionId(request.id);
        setMessage('');
        setError('');

        try {
            await updateDoc(doc(db, 'duoRequests', request.id), {
                status: 'declined',
                updatedAt: serverTimestamp(),
            });

            setMessage('Duo Request Decline করা হয়েছে।');
            setReloadKey((current) => current + 1);
        } catch (declineError) {
            console.error('Decline Duo Request Error:', declineError);
            setError('Request Decline করা যায়নি। আবার চেষ্টা করুন।');
        } finally {
            setActionId('');
        }
    }

    const requests = activeTab === 'incoming' ? incoming : outgoing;
    const pendingIncoming = incoming.filter(
        (request) => request.status === 'pending'
    ).length;

    if (loading) {
        return (
            <div className="requests-loading">
                <span className="requests-loader" />
                <p>আপনার Duo Requests লোড হচ্ছে...</p>
            </div>
        );
    }

    return (
        <div className="requests-page">
            <section className="requests-heading">
                <div>
                    <span className="requests-eyebrow">
                        <ShieldCheck size={15} />
                        DUOKHOJO CONNECTIONS
                    </span>

                    <h1>
                        Duo <span>Requests</span>
                    </h1>

                    <p>
                        আপনার কাছে আসা এবং পাঠানো Duo Requests পরিচালনা করুন।
                    </p>
                </div>

                <div className="requests-heading-icon">
                    <Inbox size={32} />
                </div>
            </section>

            <section className="requests-summary">
                <div className="requests-summary-icon">
                    <Clock3 size={21} />
                </div>

                <div>
                    <strong>{pendingIncoming} Pending Request</strong>
                    <p>আপনার অপেক্ষায় থাকা Duo Request</p>
                </div>

                <button
                    type="button"
                    className="requests-refresh-button"
                    onClick={refreshRequests}
                    disabled={refreshing || !!actionId}
                    aria-label="Refresh requests"
                >
                    <RefreshCw size={18} className={refreshing ? 'is-spinning' : ''} />
                </button>
            </section>

            <div className="requests-tabs">
                <button
                    type="button"
                    className={activeTab === 'incoming' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('incoming');
                        setMessage('');
                        setError('');
                    }}
                >
                    <Inbox size={18} />
                    Incoming
                    {pendingIncoming > 0 && (
                        <span className="requests-tab-count">{pendingIncoming}</span>
                    )}
                </button>

                <button
                    type="button"
                    className={activeTab === 'outgoing' ? 'active' : ''}
                    onClick={() => {
                        setActiveTab('outgoing');
                        setMessage('');
                        setError('');
                    }}
                >
                    <Send size={18} />
                    Outgoing
                    <span className="requests-tab-count">{outgoing.length}</span>
                </button>
            </div>

            {message && (
                <div className="requests-notice requests-success">
                    <Check size={18} />
                    {message}
                </div>
            )}

            {error && (
                <div className="requests-notice requests-error">
                    {error}
                </div>
            )}

            {requests.length === 0 ? (
                <section className="requests-empty">
                    <div className="requests-empty-icon">
                        {activeTab === 'incoming' ? (
                            <Inbox size={30} />
                        ) : (
                            <Send size={30} />
                        )}
                    </div>

                    <h2>
                        {activeTab === 'incoming'
                            ? 'কোনো Incoming Request নেই'
                            : 'কোনো Outgoing Request নেই'}
                    </h2>

                    <p>
                        {activeTab === 'incoming'
                            ? 'নতুন Duo Request এলে এখানে দেখতে পাবেন।'
                            : 'আপনার পাঠানো Duo Request এখানে দেখা যাবে।'}
                    </p>
                </section>
            ) : (
                <section className="requests-list">
                    {requests.map((request) => {
                        const isIncoming = activeTab === 'incoming';
                        const profile = request.profile;
                        const gameName = gameNames[request.game] || request.game;

                        return (
                            <article className="request-card" key={request.id}>
                                <div className="request-card-top">
                                    <span className="request-game">
                                        <Gamepad2 size={15} />
                                        {gameName}
                                    </span>

                                    <span className={`request-status status-${request.status}`}>
                                        {request.status === 'pending' ? 'Pending' : 'Accepted'}
                                    </span>
                                </div>

                                <div className="request-gamer">
                                    <div className="request-avatar">
                                        <Gamepad2 size={25} />
                                    </div>

                                    <div className="request-gamer-info">
                                        <h3>
                                            {profile?.inGameUsername || 'Unknown Gamer'}
                                        </h3>

                                        <p>
                                            {isIncoming
                                                ? 'আপনাকে Duo Request পাঠিয়েছেন'
                                                : 'আপনি এই Gamer-কে Request পাঠিয়েছেন'}
                                        </p>
                                    </div>
                                </div>

                                <div className="request-details">
                                    <div>
                                        <span>Current Rank</span>
                                        <strong>{profile?.rank || 'Not specified'}</strong>
                                    </div>

                                    <div>
                                        <span>Highest Rank</span>
                                        <strong>{profile?.highestRank || 'Not specified'}</strong>
                                    </div>

                                    {request.game === 'mlbb' && (
                                        <div>
                                            <span>Preferred Roles</span>
                                            <strong>
                                                {profile?.preferredRoles?.join(', ') || 'Not specified'}
                                            </strong>
                                        </div>
                                    )}
                                </div>

                                <div className="request-card-footer">
                                    <span>{formatDate(request.createdAt)}</span>

                                    {isIncoming && request.status === 'pending' && (
                                        <div className="request-actions">
                                            <button
                                                type="button"
                                                className="request-decline-button"
                                                onClick={() => handleDecline(request)}
                                                disabled={!!actionId}
                                            >
                                                <X size={17} />
                                                Decline
                                            </button>

                                            <button
                                                type="button"
                                                className="request-accept-button"
                                                onClick={() => handleAccept(request)}
                                                disabled={!!actionId}
                                            >
                                                <Check size={17} />
                                                {actionId === request.id ? 'Processing...' : 'Accept'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </section>
            )}
        </div>
    );
}

export default Requests;
