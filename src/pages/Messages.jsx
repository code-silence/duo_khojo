
import { useEffect, useRef, useState } from 'react';
import {
    addDoc,
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    where,
} from 'firebase/firestore';
import {
    ArrowLeft,
    Gamepad2,
    LoaderCircle,
    MessageCircle,
    Send,
} from 'lucide-react';

import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import './Messages.css';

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

function formatMessageTime(timestamp) {
    if (!timestamp?.toDate) return 'Sending...';

    return timestamp.toDate().toLocaleTimeString('en-BD', {
        hour: 'numeric',
        minute: '2-digit',
    });
}

function formatPreviewTime(timestamp) {
    if (!timestamp?.toDate) return '';

    const date = timestamp.toDate();
    const now = new Date();

    const isToday = date.toDateString() === now.toDateString();

    if (isToday) {
        return formatMessageTime(timestamp);
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    }

    return date.toLocaleDateString('en-BD', {
        day: 'numeric',
        month: 'short',
    });
}

function Messages() {
    const { user } = useAuth();

    const [bonds, setBonds] = useState([]);
    const [selectedBondId, setSelectedBondId] = useState(null);
    const [messages, setMessages] = useState([]);

    const [loadingBonds, setLoadingBonds] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [sending, setSending] = useState(false);

    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const [chatError, setChatError] = useState('');

    const chatMessagesRef = useRef(null);

    const selectedBond = bonds.find((bond) => bond.id === selectedBondId);

    // Load active Duo Bonds and their partner profiles.
    useEffect(() => {
        if (!user?.uid) {
            setBonds([]);
            setLoadingBonds(false);
            return;
        }

        let cancelled = false;
        let loadVersion = 0;

        setLoadingBonds(true);
        setError('');

        const bondsQuery = query(
            collection(db, 'duoBonds'),
            where('memberIds', 'array-contains', user.uid),
            where('status', '==', 'active')
        );

        const unsubscribe = onSnapshot(
            bondsQuery,
            async (snapshot) => {
                const currentVersion = ++loadVersion;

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

                            // Fetch the latest message for the conversation preview.
                            let latestMessage = null;

                            try {
                                const latestMessageQuery = query(
                                    collection(
                                        db,
                                        'duoBonds',
                                        bondDocument.id,
                                        'messages'
                                    ),
                                    orderBy('createdAt', 'desc'),
                                    limit(1)
                                );

                                const latestSnapshot = await getDocs(
                                    latestMessageQuery
                                );

                                if (!latestSnapshot.empty) {
                                    const latestDocument = latestSnapshot.docs[0];

                                    latestMessage = {
                                        id: latestDocument.id,
                                        ...latestDocument.data(),
                                    };
                                }
                            } catch (messageError) {
                                console.error(
                                    'Latest Message Error:',
                                    messageError
                                );
                            }

                            return {
                                id: bondDocument.id,
                                ...bond,
                                otherProfile,
                                latestMessage,
                            };
                        })
                    );

                    if (cancelled || currentVersion !== loadVersion) return;

                    bondData.sort((a, b) => {
                        const aTime = a.latestMessage?.createdAt?.toMillis?.()
                            || a.createdAt?.toMillis?.()
                            || 0;

                        const bTime = b.latestMessage?.createdAt?.toMillis?.()
                            || b.createdAt?.toMillis?.()
                            || 0;

                        return bTime - aTime;
                    });

                    setBonds(bondData);

                    setSelectedBondId((currentId) => {
                        if (!currentId) return null;

                        return bondData.some((bond) => bond.id === currentId)
                            ? currentId
                            : null;
                    });

                    setError('');
                    setLoadingBonds(false);
                } catch (err) {
                    console.error('Load Conversations Error:', err);

                    if (!cancelled) {
                        setError('Conversations লোড করা যায়নি। আবার চেষ্টা করুন।');
                        setLoadingBonds(false);
                    }
                }
            },
            (err) => {
                console.error('Bonds Listener Error:', err);

                if (!cancelled) {
                    setError('Conversations লোড করা যায়নি। আবার চেষ্টা করুন।');
                    setLoadingBonds(false);
                }
            }
        );

        return () => {
            cancelled = true;
            unsubscribe();
        };
    }, [user?.uid]);

    // Listen to messages in the selected Duo Bond.
    useEffect(() => {
        if (!selectedBondId || !user?.uid) {
            setMessages([]);
            setChatError('');
            setLoadingMessages(false);
            return;
        }

        setLoadingMessages(true);
        setChatError('');

        const messagesQuery = query(
            collection(
                db,
                'duoBonds',
                selectedBondId,
                'messages'
            ),
            orderBy('createdAt', 'asc'),
            limit(100)
        );

        const unsubscribe = onSnapshot(
            messagesQuery,
            (snapshot) => {
                const messageData = snapshot.docs.map((messageDocument) => ({
                    id: messageDocument.id,
                    ...messageDocument.data(),
                    pending: messageDocument.metadata.hasPendingWrites,
                }));

                setMessages(messageData);
                setLoadingMessages(false);
                setChatError('');
            },
            (err) => {
                console.error('Messages Listener Error:', err);
                setChatError('Messages লোড করা যায়নি। আবার চেষ্টা করুন।');
                setLoadingMessages(false);
            }
        );

        return unsubscribe;
    }, [selectedBondId, user?.uid]);

    // Keep the latest message visible.
    useEffect(() => {
        const container = chatMessagesRef.current;

        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }, [messages, selectedBondId]);

    async function handleSendMessage(event) {
        event.preventDefault();

        const text = draft.trim();

        if (!text || !selectedBondId || sending) return;

        if (text.length > 2000) {
            setChatError('Message সর্বোচ্চ ২০০০ characters হতে পারবে।');
            return;
        }

        setSending(true);
        setChatError('');

        try {
            await addDoc(
                collection(
                    db,
                    'duoBonds',
                    selectedBondId,
                    'messages'
                ),
                {
                    senderId: user.uid,
                    text,
                    createdAt: serverTimestamp(),
                }
            );

            setDraft('');
        } catch (err) {
            console.error('Send Message Error:', err);
            setChatError('Message পাঠানো যায়নি। আবার চেষ্টা করুন।');
        } finally {
            setSending(false);
        }
    }

    function openConversation(bondId) {
        setSelectedBondId(bondId);
        setDraft('');
        setChatError('');
    }

    function backToConversations() {
        setSelectedBondId(null);
        setDraft('');
    }

    return (
        <div className="messages-page">
            <header className="messages-header">
                <span className="page-eyebrow">YOUR PRIVATE CHATS</span>
                <h1>Messages</h1>
                <p>আপনার Duo Partners-দের সাথে কথা বলুন।</p>
            </header>

            {error && (
                <div className="messages-alert">
                    {error}
                </div>
            )}

            <section
                className={`messages-container ${selectedBondId ? 'chat-selected' : ''
                    }`}
            >
                {/* Conversation list */}
                <aside className="conversations-panel">
                    <div className="conversations-heading">
                        <div>
                            <h2>Conversations</h2>
                            <p>{bonds.length} Active Duo Bonds</p>
                        </div>

                        <MessageCircle size={21} />
                    </div>

                    {loadingBonds && (
                        <div className="messages-state">
                            <LoaderCircle className="messages-spinner" size={25} />
                            <p>Conversations লোড হচ্ছে...</p>
                        </div>
                    )}

                    {!loadingBonds && !error && bonds.length === 0 && (
                        <div className="conversations-empty">
                            <MessageCircle size={30} />
                            <h3>কোনো Conversation নেই</h3>
                            <p>
                                Active Duo Bond তৈরি হলে এখানে Chat করতে পারবেন।
                            </p>
                        </div>
                    )}

                    {!loadingBonds && bonds.length > 0 && (
                        <div className="conversations-list">
                            {bonds.map((bond) => {
                                const profile = bond.otherProfile;
                                const latestMessage = bond.latestMessage;

                                const isLastMessageMine =
                                    latestMessage?.senderId === user.uid;

                                return (
                                    <button
                                        type="button"
                                        key={bond.id}
                                        className={`conversation-item ${selectedBondId === bond.id
                                                ? 'active'
                                                : ''
                                            }`}
                                        onClick={() => openConversation(bond.id)}
                                    >
                                        <div className="conversation-avatar">
                                            {profile?.inGameUsername
                                                ?.charAt(0)
                                                ?.toUpperCase() || (
                                                    <Gamepad2 size={22} />
                                                )}
                                        </div>

                                        <div className="conversation-info">
                                            <div className="conversation-top">
                                                <h3>
                                                    {profile?.inGameUsername ||
                                                        'Gamer Profile Unavailable'}
                                                </h3>

                                                <span className="conversation-time">
                                                    {formatPreviewTime(
                                                        latestMessage?.createdAt
                                                    )}
                                                </span>
                                            </div>

                                            <span className="conversation-game">
                                                {getGameName(bond.game)}
                                            </span>

                                            <p className="conversation-preview">
                                                {latestMessage ? (
                                                    <>
                                                        {isLastMessageMine && 'You: '}
                                                        {latestMessage.text}
                                                    </>
                                                ) : (
                                                    'এখনো কোনো Message নেই'
                                                )}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </aside>

                {/* Chat panel */}
                <section className="chat-panel">
                    {!selectedBond ? (
                        <div className="chat-placeholder">
                            <div className="chat-placeholder-icon">
                                <MessageCircle size={34} />
                            </div>

                            <h2>আপনার Conversation নির্বাচন করুন</h2>
                            <p>
                                আপনার Duo Partner-এর সাথে কথা বলতে বাম পাশের
                                তালিকা থেকে একটি Conversation খুলুন।
                            </p>
                        </div>
                    ) : (
                        <>
                            <header className="chat-header">
                                <button
                                    type="button"
                                    className="chat-back-button"
                                    onClick={backToConversations}
                                    aria-label="Back to conversations"
                                >
                                    <ArrowLeft size={21} />
                                </button>

                                <div className="chat-header-avatar">
                                    {selectedBond.otherProfile?.inGameUsername
                                        ?.charAt(0)
                                        ?.toUpperCase() || (
                                            <Gamepad2 size={21} />
                                        )}
                                </div>

                                <div className="chat-header-info">
                                    <h2>
                                        {selectedBond.otherProfile?.inGameUsername ||
                                            'Gamer Profile Unavailable'}
                                    </h2>
                                    <span>
                                        {getGameName(selectedBond.game)}
                                    </span>
                                </div>
                            </header>

                            <div className="chat-messages" ref={chatMessagesRef}>
                                {loadingMessages && (
                                    <div className="messages-state">
                                        <LoaderCircle
                                            className="messages-spinner"
                                            size={25}
                                        />
                                        <p>Messages লোড হচ্ছে...</p>
                                    </div>
                                )}

                                {!loadingMessages &&
                                    !chatError &&
                                    messages.length === 0 && (
                                        <div className="chat-empty">
                                            <MessageCircle size={30} />
                                            <h3>Conversation শুরু করুন</h3>
                                            <p>
                                                আপনার Duo Partner-কে প্রথম
                                                Message পাঠান।
                                            </p>
                                        </div>
                                    )}

                                {messages.map((message) => {
                                    const isMine =
                                        message.senderId === user.uid;

                                    return (
                                        <div
                                            key={message.id}
                                            className={`message-row ${isMine ? 'mine' : 'theirs'
                                                }`}
                                        >
                                            <div className="message-bubble">
                                                <p>{message.text}</p>

                                                <span className="message-time">
                                                    {message.pending
                                                        ? 'Sending...'
                                                        : formatMessageTime(
                                                            message.createdAt
                                                        )}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}


                            </div>

                            {chatError && (
                                <div className="chat-error">
                                    {chatError}
                                </div>
                            )}

                            <form
                                className="chat-input-area"
                                onSubmit={handleSendMessage}
                            >
                                <div className="chat-input-wrapper">
                                    <input
                                        type="text"
                                        value={draft}
                                        onChange={(event) =>
                                            setDraft(event.target.value)
                                        }
                                        placeholder="আপনার Message লিখুন..."
                                        maxLength={2000}
                                        disabled={sending}
                                        aria-label="Write a message"
                                    />

                                    <span className="chat-character-count">
                                        {draft.length}/2000
                                    </span>
                                </div>

                                <button
                                    type="submit"
                                    className="chat-send-button"
                                    disabled={!draft.trim() || sending}
                                    aria-label="Send message"
                                >
                                    {sending ? (
                                        <LoaderCircle
                                            size={19}
                                            className="messages-spinner"
                                        />
                                    ) : (
                                        <Send size={19} />
                                    )}
                                </button>
                            </form>
                        </>
                    )}
                </section>
            </section>
        </div>
    );
}

export default Messages;
