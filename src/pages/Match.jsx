
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  Gamepad2,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
  Check,
  X,
  RefreshCw,
} from 'lucide-react';

import { db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import './Match.css';

const gameDetails = {
  pubg: {
    name: 'PUBG Mobile',
    shortName: 'PUBG',
    className: 'pubg',
    description: 'Find your next Battlegrounds teammate.',
  },
  freefire: {
    name: 'Free Fire',
    shortName: 'FREE FIRE',
    className: 'freefire',
    description: 'Find your next Battle Royale partner.',
  },
  mlbb: {
    name: 'Mobile Legends',
    shortName: 'MLBB',
    className: 'mlbb',
    description: 'Find your next ranked match partner.',
  },
};

const DAILY_LIMIT = 5;

function getDhakaDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function Match() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profiles, setProfiles] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [candidate, setCandidate] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [requesting, setRequesting] = useState(false);

  const remaining = Math.max(0, DAILY_LIMIT - attempts);

  const activeProfile = profiles.find(
    (profile) => profile.game === selectedGame
  );

  const usageId = `${user?.uid}_${getDhakaDate()}`;

  useEffect(() => {
    async function loadGameProfiles() {
      try {
        const profilesQuery = query(
          collection(db, 'gameProfiles'),
          where('userId', '==', user.uid)
        );

        const snapshot = await getDocs(profilesQuery);

        const userProfiles = snapshot.docs
          .map((document) => ({
            id: document.id,
            ...document.data(),
          }))
          .filter((profile) => gameDetails[profile.game]);

        setProfiles(userProfiles);

        if (userProfiles.length === 1) {
          setSelectedGame(userProfiles[0].game);
        }
      } catch (error) {
        console.error('Load Game Profiles Error:', error);
        setProfileError('আপনার Game Profiles লোড করা যায়নি। আবার চেষ্টা করুন।');
      } finally {
        setLoading(false);
      }
    }

    if (user?.uid) {
      loadGameProfiles();
    }
  }, [user?.uid]);

  useEffect(() => {
    async function loadDailyUsage() {
      if (!user?.uid) return;

      try {
        const usageRef = doc(db, 'matchUsage', usageId);
        const usageSnapshot = await runTransaction(db, async (transaction) => {
          return await transaction.get(usageRef);
        });

        setAttempts(
          usageSnapshot.exists()
            ? Math.min(DAILY_LIMIT, usageSnapshot.data().count || 0)
            : 0
        );
      } catch (error) {
        console.error('Load Match Usage Error:', error);
      }
    }

    loadDailyUsage();
  }, [user?.uid, usageId]);

  async function findRandomGamer() {
    if (!selectedGame || searching || requesting) return;

    if (attempts >= DAILY_LIMIT) {
      setMessage('আজকের ৫টি Match Attempt শেষ হয়েছে। আগামীকাল আবার চেষ্টা করুন।');
      return;
    }

    setSearching(true);
    setMessage('');
    setCandidate(null);

    try {
      const profilesQuery = query(
        collection(db, 'gameProfiles'),
        where('game', '==', selectedGame)
      );

      const snapshot = await getDocs(profilesQuery);

      const usageRef = doc(db, 'matchUsage', usageId);

      // Read the latest skipped/suggested users before choosing.
      const usageSnapshot = await runTransaction(db, async (transaction) => {
        return await transaction.get(usageRef);
      });

      const seenUserIds = usageSnapshot.exists()
        ? usageSnapshot.data().seenUserIds || []
        : [];

      const eligibleProfiles = snapshot.docs
        .map((document) => ({
          id: document.id,
          ...document.data(),
        }))
        .filter((profile) => {
          return (
            profile.userId &&
            profile.userId !== user.uid &&
            !seenUserIds.includes(profile.userId) &&
            profile.game === selectedGame
          );
        });

      if (eligibleProfiles.length === 0) {
        setMessage(
          'এই Game-এর জন্য আপাতত নতুন Gamer পাওয়া যাচ্ছে না। পরে আবার চেষ্টা করুন।'
        );
        return;
      }

      const randomIndex = Math.floor(
        Math.random() * eligibleProfiles.length
      );

      const selectedCandidate = eligibleProfiles[randomIndex];

      // Reserve one daily attempt and remember this candidate.
      const newCount = await runTransaction(db, async (transaction) => {
        const latestUsage = await transaction.get(usageRef);

        const currentCount = latestUsage.exists()
          ? latestUsage.data().count || 0
          : 0;

        const currentSeen = latestUsage.exists()
          ? latestUsage.data().seenUserIds || []
          : [];

        if (currentCount >= DAILY_LIMIT) {
          throw new Error('DAILY_LIMIT_REACHED');
        }

        transaction.set(
          usageRef,
          {
            userId: user.uid,
            date: getDhakaDate(),
            count: currentCount + 1,
            seenUserIds: [...new Set([
              ...currentSeen,
              selectedCandidate.userId,
            ])],
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        return currentCount + 1;
      });

      setAttempts(newCount);
      setCandidate(selectedCandidate);
    } catch (error) {
      console.error('Find Gamer Error:', error);

      if (error.message === 'DAILY_LIMIT_REACHED') {
        setAttempts(DAILY_LIMIT);
        setMessage('আজকের ৫টি Match Attempt শেষ হয়েছে।');
      } else {
        setMessage('Gamer খুঁজতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
      }
    } finally {
      setSearching(false);
    }
  }

  async function handleAccept() {
    if (!candidate || !activeProfile || requesting) return;

    setRequesting(true);
    setMessage('');

    try {
      await addDoc(collection(db, 'duoRequests'), {
        senderId: user.uid,
        receiverId: candidate.userId,
        game: selectedGame,
        senderProfileId: activeProfile.id,
        receiverProfileId: candidate.id,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setCandidate(null);
      setMessage('আপনার Duo Request সফলভাবে পাঠানো হয়েছে!');
    } catch (error) {
      console.error('Send Duo Request Error:', error);
      setMessage('Duo Request পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setRequesting(false);
    }
  }

  function handleGameChange(game) {
    setSelectedGame(game);
    setCandidate(null);
    setMessage('');
  }

  if (loading) {
    return (
      <div className="match-loading">
        <span className="match-loader" />
        <p>আপনার Game Profiles লোড হচ্ছে...</p>
      </div>
    );
  }

  return (
    <div className="match-page">
      <section className="match-heading">
        <div>
          <span className="match-eyebrow">
            <Sparkles size={15} />
            DUOKHOJO MATCHMAKING
          </span>

          <h1>
            আপনার Next <span>Duo</span> খুঁজুন!
          </h1>

          <p>
            আপনার পছন্দের Game নির্বাচন করুন এবং নতুন Gaming Partner খুঁজুন।
          </p>
        </div>

        <div className="match-heading-icon">
          <Gamepad2 size={34} />
        </div>
      </section>

      {profileError && (
        <div className="match-notice match-error">{profileError}</div>
      )}

      {!profileError && profiles.length === 0 && (
        <section className="match-empty">
          <div className="match-empty-icon">
            <Gamepad2 size={32} />
          </div>

          <h2>কোনো Game Profile পাওয়া যায়নি</h2>

          <p>
            Match শুরু করার আগে অন্তত একটি Game Profile তৈরি করুন।
          </p>

          <button
            className="match-primary-button"
            onClick={() => navigate('/game-profiles')}
          >
            Create Game Profile
            <ArrowRight size={18} />
          </button>
        </section>
      )}

      {!profileError && profiles.length > 0 && (
        <>
          <section className="match-game-section">
            <div className="match-section-heading">
              <div>
                <h2>আপনার Game নির্বাচন করুন</h2>
                <p>
                  {profiles.length === 1
                    ? 'আপনার একমাত্র Game Profile স্বয়ংক্রিয়ভাবে নির্বাচিত হয়েছে।'
                    : 'যে Game-এর জন্য Partner খুঁজতে চান সেটি নির্বাচন করুন।'}
                </p>
              </div>

              <span className="match-profile-count">
                {profiles.length} Profile{profiles.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="match-game-grid">
              {profiles.map((profile) => {
                const game = gameDetails[profile.game];
                const isSelected = selectedGame === profile.game;

                return (
                  <button
                    key={profile.id}
                    type="button"
                    className={`match-game-card ${game.className} ${
                      isSelected ? 'selected' : ''
                    }`}
                    onClick={() => handleGameChange(profile.game)}
                    disabled={searching || requesting}
                  >
                    <div className="match-game-card-top">
                      <span className="match-game-symbol">
                        <Gamepad2 size={23} />
                      </span>

                      {isSelected && (
                        <span className="match-selected-check">
                          <ShieldCheck size={17} />
                        </span>
                      )}
                    </div>

                    <strong>{game.name}</strong>
                    <span className="match-game-description">
                      {game.description}
                    </span>

                    <span className="match-game-username">
                      {profile.inGameUsername || 'Your Game Profile'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={`match-arena ${searching ? 'is-searching' : ''}`}>
            <div className="match-arena-decoration decoration-one" />
            <div className="match-arena-decoration decoration-two" />

            {searching ? (
              <div className="match-searching-content">
                <div className="match-radar">
                  <span className="radar-ring ring-one" />
                  <span className="radar-ring ring-two" />
                  <span className="radar-ring ring-three" />
                  <span className="radar-sweep" />
                  <Gamepad2 size={34} />
                </div>

                <h2>Finding your Duo...</h2>
                <p>আপনার জন্য একজন Gamer খোঁজা হচ্ছে।</p>

                <div className="match-search-progress">
                  <span />
                </div>
              </div>
            ) : (
              <div className="match-arena-content">
                <div className="match-arena-icon">
                  <Zap size={30} />
                </div>

                <span className="match-arena-label">READY TO MATCH?</span>

                <h2>আপনার Duo Partner অপেক্ষায়!</h2>

                <p>
                  {activeProfile
                    ? `${gameDetails[selectedGame].name} এর জন্য একজন Random Gamer খুঁজুন।`
                    : 'প্রথমে একটি Game নির্বাচন করুন।'}
                </p>

                <button
                  className="match-start-button"
                  onClick={findRandomGamer}
                  disabled={!selectedGame || searching || attempts >= DAILY_LIMIT}
                >
                  <Search size={22} />
                  <span>MATCH NOW</span>
                  <ArrowRight size={20} />
                </button>

                <span className="match-arena-hint">
                  আজকের বাকি Attempt: {remaining}/{DAILY_LIMIT}
                </span>
              </div>
            )}
          </section>

          {candidate && (
            <section className="match-candidate">
              <div className="match-candidate-heading">
                <span className="match-arena-label">YOUR MATCH SUGGESTION</span>
                <span className="match-candidate-game">
                  {gameDetails[selectedGame].shortName}
                </span>
              </div>

              <div className="match-candidate-profile">
                <div className="match-candidate-avatar">
                  <Gamepad2 size={30} />
                </div>

                <div className="match-candidate-details">
                  <h2>
                    {candidate.inGameUsername || 'Anonymous Gamer'}
                  </h2>
                  <p>{gameDetails[selectedGame].name} Player</p>
                </div>
              </div>

              <div className="match-candidate-stats">
                <div>
                  <span>Current Rank</span>
                  <strong>{candidate.rank || 'Not specified'}</strong>
                </div>

                <div>
                  <span>Highest Rank</span>
                  <strong>{candidate.highestRank || 'Not specified'}</strong>
                </div>

                {selectedGame === 'mlbb' && (
                  <>
                    <div>
                      <span>Preferred Roles</span>
                      <strong>
                        {candidate.preferredRoles?.join(', ') || 'Not specified'}
                      </strong>
                    </div>

                    <div>
                      <span>Preferred Lanes</span>
                      <strong>
                        {candidate.preferredLanes?.join(', ') || 'Not specified'}
                      </strong>
                    </div>
                  </>
                )}
              </div>

              {candidate.bio && (
                <div className="match-candidate-bio">
                  <span>About this Gamer</span>
                  <p>{candidate.bio}</p>
                </div>
              )}

              <div className="match-candidate-actions">
                <button
                  className="match-next-button"
                  onClick={findRandomGamer}
                  disabled={searching || requesting || attempts >= DAILY_LIMIT}
                >
                  <RefreshCw size={18} />
                  Go Next
                </button>

                <button
                  className="match-accept-button"
                  onClick={handleAccept}
                  disabled={requesting}
                >
                  <Check size={18} />
                  {requesting ? 'Sending...' : 'Accept'}
                </button>
              </div>

              {attempts >= DAILY_LIMIT && (
                <p className="match-limit-hint">
                  আজকের সব Attempt ব্যবহার হয়েছে। এই Gamer-কে Accept করতে পারবেন।
                </p>
              )}
            </section>
          )}

          {message && (
            <div className="match-notice">{message}</div>
          )}

          <section className="match-info">
            <div className="match-info-icon">
              <ShieldCheck size={21} />
            </div>

            <div>
              <strong>আপনার Game Profile নিরাপদ থাকবে</strong>
              <p>
                অন্য Gamer শুধুমাত্র নির্বাচিত Game-এর Profile দেখতে পারবেন।
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default Match;
