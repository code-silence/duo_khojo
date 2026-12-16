import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Menu, X } from 'lucide-react';
import './Navbar.css';

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand" onClick={closeMenu}>
          <span className="brand-icon">
            <Gamepad2 size={25} />
          </span>
          <span>Duo<span className="brand-highlight">Khojo</span></span>
        </Link>

        <button
          className="mobile-menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>

        <nav className={`navbar-links ${menuOpen ? 'active' : ''}`}>
          <a href="#home" onClick={closeMenu}>হোম</a>
          <a href="#games" onClick={closeMenu}>Games</a>
          <a href="#how-it-works" onClick={closeMenu}>কীভাবে কাজ করে</a>

          <div className="navbar-actions">
            <Link
              to="/login"
              className="navbar-login"
              onClick={closeMenu}
            >
              লগইন
            </Link>

            <Link
              to="/register"
              className="navbar-register"
              onClick={closeMenu}
            >
              শুরু করুন
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Navbar;