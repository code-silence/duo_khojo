import {
  Gamepad2,
  Users,
  MessageCircle,
  ShieldCheck,
  ArrowRight,
  Search,
} from 'lucide-react';

import Navbar from '../components/layout/Navbar';
import './Home.css';

const games = [
  {
    name: 'PUBG Mobile',
    description: 'আপনার মতো Squad বা Duo Partner খুঁজুন।',
    tag: 'Battle Royale',
  },
  {
    name: 'Free Fire',
    description: 'আপনার পছন্দের Gaming Style-এর সঙ্গী খুঁজুন।',
    tag: 'Battle Royale',
  },
  {
    name: 'Mobile Legends',
    description: 'আপনার Team Composition-এর জন্য সঠিক Player খুঁজুন।',
    tag: 'MOBA',
  },
];

const steps = [
  {
    icon: <Gamepad2 />,
    title: 'Game Profile তৈরি করুন',
    description: 'আপনার পছন্দের Game নির্বাচন করে Rank ও Gaming Preferences যোগ করুন।',
  },
  {
    icon: <Search />,
    title: 'Gamer খুঁজুন',
    description: 'আপনার Rank, Role ও Play Style অনুযায়ী Compatible Gamer খুঁজুন।',
  },
  {
    icon: <Users />,
    title: 'Duo Bond তৈরি করুন',
    description: 'Request পাঠান। দুজনের সম্মতিতে তৈরি হবে আপনার Duo Bond।',
  },
  {
    icon: <MessageCircle />,
    title: 'একসাথে খেলুন',
    description: 'Chat করুন এবং নিজেদের পছন্দের Platform-এ যোগাযোগ করুন।',
  },
];

function Home() {
  return (
    <>
      <Navbar />

      <main>
        <section className="hero-section" id="home">
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />

          <div className="hero-content">
            <div className="hero-badge">
              <span className="status-dot" />
              বাংলাদেশের Gamers-দের জন্য
            </div>

            <h1>
              আপনার Gaming Partner
              <br />
              <span>খুঁজে নিন!</span>
            </h1>

            <p className="hero-description">
              একা Gaming করে আর কতদিন?
              আপনার পছন্দের Game, Rank ও Play Style অনুযায়ী
              খুঁজে নিন আপনার পরবর্তী Duo Partner।
            </p>

            <div className="hero-actions">
              <a href="#games" className="primary-button">
                Gamer খুঁজুন
                <ArrowRight size={19} />
              </a>

              <a href="#how-it-works" className="secondary-button">
                কীভাবে কাজ করে?
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>03</strong>
                <span>Supported Games</span>
              </div>

              <div className="stats-divider" />

              <div>
                <strong>01</strong>
                <span>Account, Multiple Profiles</span>
              </div>

              <div className="stats-divider" />

              <div>
                <strong>∞</strong>
                <span>Gaming Possibilities</span>
              </div>
            </div>
          </div>
        </section>

        <section className="games-section" id="games">
          <div className="section-heading">
            <span className="section-eyebrow">CHOOSE YOUR GAME</span>
            <h2>আপনার প্রিয় Game কোনটি?</h2>
            <p>
              আপনার পছন্দের Game নির্বাচন করুন।
              সেই Game-এর জন্য খুঁজে নিন আপনার Gaming Partner।
            </p>
          </div>

          <div className="games-grid">
            {games.map((game) => (
              <article className="game-card" key={game.name}>
                <div className="game-card-icon">
                  <Gamepad2 size={30} />
                </div>

                <span className="game-tag">{game.tag}</span>

                <h3>{game.name}</h3>
                <p>{game.description}</p>

                <a href="#register" className="game-card-link">
                  Profile তৈরি করুন
                  <ArrowRight size={17} />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="section-heading">
            <span className="section-eyebrow">HOW DUOKHOJO WORKS</span>
            <h2>সহজ ৪টি ধাপে আপনার Duo খুঁজুন</h2>
            <p>
              আপনার Gaming Partner খুঁজে পাওয়ার পুরো প্রক্রিয়াটি সহজ এবং ঝামেলামুক্ত।
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step, index) => (
              <article className="step-card" key={step.title}>
                <div className="step-number">
                  0{index + 1}
                </div>

                <div className="step-icon">
                  {step.icon}
                </div>

                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="trust-section">
          <ShieldCheck size={30} />

          <div>
            <h2>আপনার Privacy আমাদের কাছে গুরুত্বপূর্ণ</h2>
            <p>
              আপনার Game-specific Profile ও Contact Information
              নির্দিষ্ট Game এবং অনুমোদিত Duo Bond অনুযায়ী সুরক্ষিত থাকবে।
            </p>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="footer-brand">
          <Gamepad2 size={22} />
          <strong>DuoKhojo</strong>
        </div>

        <p>আপনার Gaming Partner খুঁজে নিন!</p>
        <span>© {new Date().getFullYear()} DuoKhojo. All rights reserved.</span>
      </footer>
    </>
  );
}

export default Home;