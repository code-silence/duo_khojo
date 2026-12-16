
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  ArrowRight,
  Gamepad2,
  Plus,
  Zap,
  Users,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';
import './Dashboard.css';

const games = {
  pubg: { name: 'PUBG Mobile', shortName: 'PUBG', icon: 'crosshair' },
  freefire: { name: 'Garena Free Fire', shortName: 'Free Fire', icon: 'flame' },
  mlbb: { name: 'Mobile Legends: Bang Bang', shortName: 'MLBB', icon: 'swords' },
};

function Dashboard() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  const username =
    user?.displayName || user?.email?.split('@')[0] || 'Gamer';

  useEffect(() => {
    let active = true;

    async function loadGameProfiles() {
      try {
        const profilesQuery = query(
          collection(db, 'gameProfiles'),
          where('userId', '==', user.uid),
        );

        const snapshot = await getDocs(profilesQuery);

        if (active) {
          setProfiles(
            snapshot.docs.map((profileDoc) => ({
              id: profileDoc.id,
              ...profileDoc.data(),
            })),
          );
        }
      } catch (error) {
        console.error('Game Profile Loading Error:', error);

        if (active) {
          setProfileError('Game Profiles লোড করা যায়নি। আবার চেষ্টা করুন।');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (user?.uid) loadGameProfiles();

    return () => {
      active = false;
    };
  }, [user?.uid]);

  return (
    <div className="dashboard">
      <section className="dashboard-welcome">
        <div>
          <span className="dashboard-eyebrow">YOUR GAMING SPACE</span>
          <h1>স্বাগতম, {username}!</h1>
          <p>আপনার পরবর্তী Gaming Partner খুঁজে নেওয়া যাক।</p>
        </div>

        <div className="welcome-decoration">
          <Gamepad2 size={64} />
        </div>
      </section>

      <section className="match-banner">
        <div className="match-banner-content">
          <span className="match-label">
            <Zap size={15} />
            DAILY MATCH
          </span>

          <h2>আপনার Duo Partner খুঁজুন!</h2>
          <p>
            আপনার পছন্দের Game নির্বাচন করুন। DuoKhojo আপনার জন্য
            একজন compatible Gamer খুঁজে দেবে।
          </p>

          <Link to="/match" className="dashboard-match-button">
            Match করুন
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="match-limit">
          <span className="match-limit-number">5</span>
          <strong>Matches / Day</strong>
          <span>প্রতিদিন সর্বোচ্চ ৫টি Match attempt</span>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>আপনার Game Profiles</h2>
            <p>প্রতিটি Game-এর জন্য আলাদা Profile রাখুন।</p>
          </div>

          <Link to="/game-profiles" className="section-action">
            Manage <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="dashboard-state">Profiles লোড হচ্ছে...</div>
        ) : profileError ? (
          <div className="dashboard-state error">{profileError}</div>
        ) : profiles.length === 0 ? (
          <div className="empty-profile-card">
            <div className="empty-profile-icon">
              <Gamepad2 size={28} />
            </div>

            <h3>এখনো কোনো Game Profile তৈরি করেননি</h3>
            <p>
              Match শুরু করার আগে আপনার পছন্দের Game-এর Profile তৈরি করুন।
            </p>

            <Link to="/game-profiles" className="create-profile-button">
              <Plus size={17} />
              Create Game Profile
            </Link>
          </div>
        ) : (
          <div className="game-profile-grid">
            {profiles.map((profile) => {
              const game = games[profile.game] || {
                name: profile.game || 'Game',
                shortName: profile.game || 'Game',
              };

              return (
                <article className="game-profile-card" key={profile.id}>
                  <div className="game-profile-top">
                    <span className="game-profile-icon">
                      <Gamepad2 size={22} />
                    </span>
                    <span className="profile-status">Profile Added</span>
                  </div>

                  <h3>{game.name}</h3>
                  <p>{profile.inGameUsername || 'In-game name not set'}</p>

                  {profile.rank && (
                    <span className="profile-rank">{profile.rank}</span>
                  )}
                </article>
              );
            })}

            {profiles.length < 3 && (
              <Link to="/game-profiles" className="add-game-card">
                <Plus size={24} />
                <span>আরেকটি Game Profile যোগ করুন</span>
              </Link>
            )}
          </div>
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h2>Duo Activity</h2>
            <p>আপনার connection এবং communication।</p>
          </div>
        </div>

        <div className="activity-grid">
          <Link to="/requests" className="activity-card">
            <span className="activity-icon purple">
              <Users size={21} />
            </span>
            <strong>Duo Requests</strong>
            <span>আপনার incoming ও outgoing requests দেখুন।</span>
            <ArrowRight size={17} className="activity-arrow" />
          </Link>

          <Link to="/bonds" className="activity-card">
            <span className="activity-icon blue">
              <ShieldCheck size={21} />
            </span>
            <strong>My Duo Bonds</strong>
            <span>আপনার connected Gaming Partners দেখুন।</span>
            <ArrowRight size={17} className="activity-arrow" />
          </Link>

          <Link to="/messages" className="activity-card">
            <span className="activity-icon pink">
              <MessageCircle size={21} />
            </span>
            <strong>Messages</strong>
            <span>আপনার Duo Partners-এর সাথে কথা বলুন।</span>
            <ArrowRight size={17} className="activity-arrow" />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
