
import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

import {
  ArrowLeft,
  Gamepad2,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  LoaderCircle,
} from 'lucide-react';

import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { db } from '../services/firebase';

import './GameProfiles.css';

const games = [
  { id: 'pubg', name: 'PUBG Mobile' },
  { id: 'freefire', name: 'Garena Free Fire' },
  { id: 'mlbb', name: 'Mobile Legends: Bang Bang' },
];

const rankOptions = {
  mlbb: [
    'Warrior',
    'Elite',
    'Master',
    'Grandmaster',
    'Epic',
    'Legend',
    'Mythic',
    'Mythical Honor',
    'Mythical Glory',
    'Mythical Immortal',
  ],
  freefire: [
    'Bronze',
    'Silver',
    'Gold',
    'Platinum',
    'Diamond',
    'Heroic',
    'Elite Heroic',
    'Master',
    'Elite Master',
    'Grandmaster',
  ],
  pubg: [
    'Bronze',
    'Silver',
    'Gold',
    'Platinum',
    'Diamond',
    'Crown',
    'Ace',
    'Ace Master',
    'Ace Dominator',
    'Conquer',
  ],
};

const initialForm = {
  game: '',
  gameUid: '',
  serverId: '',
  inGameUsername: '',
  bio: '',
  rank: '',
  highestRank: '',
  preferredMode: '',
  preferredTeamSize: '',
  preferredRoles: [],
  preferredLanes: [],
  playStyle: '',
  language: 'Bengali',
  availability: '',
};

const modeOptions = {
  pubg: ['Classic', 'Arena', 'Both'],
  freefire: ['Battle Royale', 'Clash Squad', 'Both'],
};

const teamSizes = ['Duo', 'Trio', 'Squad'];

const roleOptions = [
  'Tank',
  'Fighter',
  'Assassin',
  'Mage',
  'Marksman',
  'Support',
  'Paragon',
];

const laneOptions = [
  'EXP Lane',
  'Mid Lane',
  'Gold Lane',
  'Jungle',
  'Roam',
];

const playStyles = [
  'Aggressive',
  'Balanced',
  'Defensive',
  'Supportive',
  'Strategic',
];

const languages = ['Bengali', 'English', 'Hindi', 'Other'];

const availabilityOptions = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night',
  'Flexible',
];

function GameProfiles() {
  const { user } = useAuth();

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    if (!user?.uid) return;

    loadProfiles();
  }, [user?.uid]);

  async function loadProfiles() {
    setLoading(true);
    setError('');

    try {
      const profilesQuery = query(
        collection(db, 'gameProfiles'),
        where('userId', '==', user.uid),
      );

      const snapshot = await getDocs(profilesQuery);

      setProfiles(
        snapshot.docs.map((profileDoc) => ({
          id: profileDoc.id,
          ...profileDoc.data(),
        })),
      );
    } catch (err) {
      console.error('Game Profiles Loading Error:', err);
      setError('Game Profiles লোড করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }

  function openCreateForm(game) {
    setEditingProfile(null);

    setForm({
      ...initialForm,
      game,
    });

    setError('');
    setSuccess('');
    setFormOpen(true);
  }

  function openEditForm(profile) {
    setEditingProfile(profile);

    setForm({
      ...initialForm,
      ...profile,
      preferredRoles: profile.preferredRoles || [],
      preferredLanes: profile.preferredLanes || [],
    });

    setError('');
    setSuccess('');
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;

    setFormOpen(false);
    setEditingProfile(null);
    setForm(initialForm);
    setError('');
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function toggleRole(role) {
    setForm((current) => {
      const selected = current.preferredRoles.includes(role);

      const preferredRoles = selected
        ? current.preferredRoles.filter((item) => item !== role)
        : [...current.preferredRoles, role];

      const hasParagon = preferredRoles.includes('Paragon');

      return {
        ...current,
        preferredRoles,
        preferredLanes: hasParagon ? [] : current.preferredLanes,
      };
    });
  }

  function toggleLane(lane) {
    setForm((current) => ({
      ...current,
      preferredLanes: current.preferredLanes.includes(lane)
        ? current.preferredLanes.filter((item) => item !== lane)
        : [...current.preferredLanes, lane],
    }));
  }

  function validateForm() {
    if (!form.gameUid.trim()) return 'Game UID লিখুন।';
    if (form.game === 'mlbb' && !/^[0-9]+$/.test(form.gameUid)) {
      return 'MLBB UID শুধুমাত্র সংখ্যা দিয়ে লিখুন।';
    }
    if (!form.inGameUsername.trim()) return 'In-game Username লিখুন।';
    if (!form.bio.trim()) return 'আপনার Bio লিখুন।';
    if (!form.rank) return 'Current Rank নির্বাচন করুন।';
    if (!form.highestRank) return 'Highest Rank নির্বাচন করুন।';

    if (form.game !== 'mlbb') {
      if (!form.preferredMode) return 'Preferred Mode নির্বাচন করুন।';
      if (!form.preferredTeamSize) return 'Team Size নির্বাচন করুন।';
    }

    if (form.game === 'mlbb') {
      if (!form.serverId.trim()) return 'Server ID লিখুন।';

      if (form.preferredRoles.length === 0) {
        return 'অন্তত একটি Preferred Role নির্বাচন করুন।';
      }

      if (
        !form.preferredRoles.includes('Paragon') &&
        form.preferredLanes.length === 0
      ) {
        return 'অন্তত একটি Preferred Lane নির্বাচন করুন।';
      }
    }

    if (!form.playStyle) return 'Play Style নির্বাচন করুন।';
    if (!form.language) return 'Language নির্বাচন করুন।';
    if (!form.availability) return 'Availability নির্বাচন করুন।';

    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const existingProfile = editingProfile;

      const profileId =
        existingProfile?.id || `${user.uid}_${form.game}`;

      const profileRef = doc(db, 'gameProfiles', profileId);

      const profileData = {
        userId: user.uid,
        game: form.game,
        gameUid: form.gameUid.trim(),
        inGameUsername: form.inGameUsername.trim(),
        bio: form.bio.trim(),
        rank: form.rank,
        highestRank: form.highestRank,
        playStyle: form.playStyle,
        language: form.language,
        availability: form.availability,
        profileStatus: 'active',
        updatedAt: serverTimestamp(),
      };

      if (form.game === 'mlbb') {
        profileData.serverId = form.serverId.trim();
        profileData.preferredRoles = form.preferredRoles;
        profileData.preferredLanes = form.preferredRoles.includes('Paragon')
          ? []
          : form.preferredLanes;
      } else {
        profileData.preferredMode = form.preferredMode;
        profileData.preferredTeamSize = form.preferredTeamSize;
      }

      if (!existingProfile) {
        profileData.createdAt = serverTimestamp();
      }

      await setDoc(profileRef, profileData, { merge: true });

      setSuccess(
        existingProfile
          ? 'আপনার Game Profile আপডেট হয়েছে।'
          : 'আপনার Game Profile তৈরি হয়েছে।',
      );

      setFormOpen(false);
      setEditingProfile(null);
      setForm(initialForm);

      await loadProfiles();
    } catch (err) {
      console.error('Game Profile Save Error:', err);
      setError('Profile সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(profile) {
    const confirmed = window.confirm(
      `${profile.inGameUsername}-এর ${profile.game.toUpperCase()} Profile মুছে ফেলতে চান?`,
    );

    if (!confirmed) return;

    setDeletingId(profile.id);
    setError('');
    setSuccess('');

    try {
      await deleteDoc(doc(db, 'gameProfiles', profile.id));

      setProfiles((current) =>
        current.filter((item) => item.id !== profile.id),
      );

      setSuccess('Game Profile মুছে ফেলা হয়েছে।');
    } catch (err) {
      console.error('Game Profile Delete Error:', err);
      setError('Profile মুছে ফেলা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setDeletingId('');
    }
  }

  const getGame = (gameId) =>
    games.find((game) => game.id === gameId);

  const availableGames = games.filter(
    (game) => !profiles.some((profile) => profile.game === game.id),
  );

  return (
    <div className="game-profiles-page">
      <div className="game-profiles-header">
        <Link to="/dashboard" className="back-link">
          <ArrowLeft size={18} />
          Dashboard
        </Link>

        <div>
          <span className="page-eyebrow">YOUR GAMING IDENTITY</span>
          <h1>Game Profiles</h1>
          <p>
            প্রতিটি Game-এর জন্য আলাদা Gaming Profile তৈরি ও পরিচালনা করুন।
          </p>
        </div>
      </div>

      {error && <div className="profile-alert error">{error}</div>}
      {success && <div className="profile-alert success">{success}</div>}

      {loading ? (
        <div className="profiles-loading">
          <LoaderCircle className="loading-spinner" size={25} />
          Profiles লোড হচ্ছে...
        </div>
      ) : (
        <>
          <section className="my-game-profiles">
            <div className="profiles-section-heading">
              <div>
                <h2>আপনার Profiles</h2>
                <p>{profiles.length} / 3 Game Profiles তৈরি হয়েছে</p>
              </div>
            </div>

            {profiles.length === 0 ? (
              <div className="profiles-empty">
                <Gamepad2 size={38} />
                <h3>এখনো কোনো Game Profile নেই</h3>
                <p>
                  আপনার পছন্দের Game নির্বাচন করে প্রথম Profile তৈরি করুন।
                </p>
              </div>
            ) : (
              <div className="profiles-list">
                {profiles.map((profile) => {
                  const game = getGame(profile.game);

                  return (
                    <article className="owned-profile-card" key={profile.id}>
                      <div className="owned-profile-top">
                        <div className="owned-game-icon">
                          <Gamepad2 size={23} />
                        </div>

                        <span className="owned-profile-status">
                          Active Profile
                        </span>
                      </div>

                      <div className="owned-profile-info">
                        <span className="owned-game-name">
                          {game?.name || profile.game}
                        </span>

                        <h3>{profile.inGameUsername}</h3>

                        <p>UID: {profile.gameUid}</p>

                        {profile.game === 'mlbb' && (
                          <p>Server ID: {profile.serverId}</p>
                        )}

                        <span className="owned-rank">
                          Current: {profile.rank}
                        </span>

                        {profile.highestRank && (
                          <span className="owned-rank">
                            Highest: {profile.highestRank}
                          </span>
                        )}

                        {profile.bio && (
                          <p className="owned-profile-bio">
                            {profile.bio}
                          </p>
                        )}
                      </div>

                      <div className="owned-profile-actions">
                        <button
                          type="button"
                          className="profile-edit-button"
                          onClick={() => openEditForm(profile)}
                        >
                          <Pencil size={16} />
                          Edit
                        </button>

                        <button
                          type="button"
                          className="profile-delete-button"
                          disabled={deletingId === profile.id}
                          onClick={() => handleDelete(profile)}
                        >
                          {deletingId === profile.id ? (
                            <LoaderCircle
                              size={16}
                              className="loading-spinner"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {availableGames.length > 0 && (
            <section className="add-game-profiles">
              <div className="profiles-section-heading">
                <div>
                  <h2>Add Game Profile</h2>
                  <p>নতুন Game-এর জন্য আপনার Profile তৈরি করুন।</p>
                </div>
              </div>

              <div className="available-games-grid">
                {availableGames.map((game) => (
                  <button
                    type="button"
                    className="available-game-card"
                    key={game.id}
                    onClick={() => openCreateForm(game.id)}
                  >
                    <span className="available-game-icon">
                      <Gamepad2 size={25} />
                    </span>

                    <strong>{game.name}</strong>

                    <span className="available-game-action">
                      <Plus size={16} />
                      Create Profile
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {profiles.length === 3 && (
            <div className="all-games-created">
              <Gamepad2 size={19} />
              আপনি সবগুলো supported Game-এর Profile তৈরি করেছেন।
            </div>
          )}
        </>
      )}

      {formOpen && (
        <div className="profile-form-overlay">
          <div className="profile-form-modal">
            <div className="profile-form-header">
              <div>
                <span className="page-eyebrow">
                  {editingProfile ? 'EDIT PROFILE' : 'NEW GAME PROFILE'}
                </span>

                <h2>
                  {editingProfile
                    ? 'Profile আপডেট করুন'
                    : 'Game Profile তৈরি করুন'}
                </h2>

                <p>{getGame(form.game)?.name}</p>
              </div>

              <button
                type="button"
                className="form-close-button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form className="game-profile-form" onSubmit={handleSubmit}>
              <div className="form-field">
                <label htmlFor="gameUid">Game UID</label>
                <input
                  id="gameUid"
                  type="text"
                  inputMode={form.game === 'mlbb' ? 'numeric' : 'text'}
                  pattern={form.game === 'mlbb' ? '[0-9]*' : undefined}
                  value={form.gameUid}
                  onChange={(event) => {
                    const value = event.target.value;

                    updateField(
                      'gameUid',
                      form.game === 'mlbb' ? value.replace(/[^0-9]/g, '') : value
                    );
                  }}
                  placeholder="আপনার Game UID লিখুন"
                  required
                />
              </div>

              {form.game === 'mlbb' && (
                <div className="form-field">
                  <label htmlFor="serverId">Server ID</label>
                  <input
                    id="serverId"
                    type="text"
                    value={form.serverId}
                    onChange={(event) =>
                      updateField('serverId', event.target.value)
                    }
                    placeholder="যেমন: 1234"
                    required
                  />
                </div>
              )}

              <div className="form-field">
                <label htmlFor="inGameUsername">In-game Username</label>
                <input
                  id="inGameUsername"
                  type="text"
                  value={form.inGameUsername}
                  onChange={(event) =>
                    updateField('inGameUsername', event.target.value)
                  }
                  placeholder="আপনার Gaming Name"
                  required
                />
              </div>

              <div className="form-field full-width">
                <label htmlFor="bio">Bio</label>
                <textarea
                  id="bio"
                  value={form.bio}
                  onChange={(event) =>
                    updateField('bio', event.target.value)
                  }
                  placeholder="আপনার Gaming Style, experience বা নিজের সম্পর্কে কিছু লিখুন..."
                  maxLength={300}
                  rows={3}
                  required
                />

                <span className="field-hint">
                  সর্বোচ্চ ৩০০ অক্ষর ({form.bio.length}/300)
                </span>
              </div>

              <div className="form-field">
                <label htmlFor="rank">Current Rank</label>
                <select
                  id="rank"
                  value={form.rank}
                  onChange={(event) =>
                    updateField('rank', event.target.value)
                  }
                  required
                >
                  <option value="">Current Rank নির্বাচন করুন</option>

                  {rankOptions[form.game].map((rank) => (
                    <option key={rank} value={rank}>
                      {rank}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="highestRank">Highest Rank</label>
                <select
                  id="highestRank"
                  value={form.highestRank}
                  onChange={(event) =>
                    updateField('highestRank', event.target.value)
                  }
                  required
                >
                  <option value="">Highest Rank নির্বাচন করুন</option>

                  {rankOptions[form.game].map((rank) => (
                    <option key={rank} value={rank}>
                      {rank}
                    </option>
                  ))}
                </select>
              </div>

              {form.game !== 'mlbb' ? (
                <>
                  <div className="form-field">
                    <label htmlFor="preferredMode">Preferred Mode</label>
                    <select
                      id="preferredMode"
                      value={form.preferredMode}
                      onChange={(event) =>
                        updateField('preferredMode', event.target.value)
                      }
                      required
                    >
                      <option value="">Mode নির্বাচন করুন</option>

                      {modeOptions[form.game].map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="preferredTeamSize">
                      Preferred Team Size
                    </label>
                    <select
                      id="preferredTeamSize"
                      value={form.preferredTeamSize}
                      onChange={(event) =>
                        updateField('preferredTeamSize', event.target.value)
                      }
                      required
                    >
                      <option value="">Team Size নির্বাচন করুন</option>

                      {teamSizes.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-field full-width">
                    <label>Preferred Roles</label>

                    <div className="role-options">
                      {roleOptions.map((role) => (
                        <button
                          type="button"
                          key={role}
                          className={
                            form.preferredRoles.includes(role)
                              ? 'selected'
                              : ''
                          }
                          onClick={() => toggleRole(role)}
                        >
                          {role}
                        </button>
                      ))}
                    </div>

                    {form.preferredRoles.includes('Paragon') && (
                      <span className="field-hint">
                        Paragon নির্বাচন করেছেন। Preferred Lane নির্বাচন করার
                        প্রয়োজন নেই।
                      </span>
                    )}
                  </div>

                  <div className="form-field full-width">
                    <label>Preferred Lanes</label>

                    <div className="role-options">
                      {laneOptions.map((lane) => (
                        <button
                          type="button"
                          key={lane}
                          disabled={form.preferredRoles.includes('Paragon')}
                          className={
                            form.preferredLanes.includes(lane)
                              ? 'selected'
                              : ''
                          }
                          onClick={() => toggleLane(lane)}
                        >
                          {lane}
                        </button>
                      ))}
                    </div>

                    <span className="field-hint">
                      একাধিক Lane নির্বাচন করতে পারবেন।
                    </span>
                  </div>
                </>
              )}

              <div className="form-field">
                <label htmlFor="playStyle">Play Style</label>
                <select
                  id="playStyle"
                  value={form.playStyle}
                  onChange={(event) =>
                    updateField('playStyle', event.target.value)
                  }
                  required
                >
                  <option value="">Play Style নির্বাচন করুন</option>

                  {playStyles.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="language">Preferred Language</label>
                <select
                  id="language"
                  value={form.language}
                  onChange={(event) =>
                    updateField('language', event.target.value)
                  }
                  required
                >
                  {languages.map((language) => (
                    <option key={language} value={language}>
                      {language}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="availability">Availability</label>
                <select
                  id="availability"
                  value={form.availability}
                  onChange={(event) =>
                    updateField('availability', event.target.value)
                  }
                  required
                >
                  <option value="">কখন খেলেন?</option>

                  {availabilityOptions.map((availability) => (
                    <option key={availability} value={availability}>
                      {availability}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="profile-alert error">{error}</div>
              )}

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="form-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="form-save-button"
                  disabled={saving}
                >
                  {saving ? (
                    <LoaderCircle
                      size={18}
                      className="loading-spinner"
                    />
                  ) : (
                    <Save size={18} />
                  )}

                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default GameProfiles;
