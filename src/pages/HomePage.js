import React, { useState } from 'react';
import { translations } from '../language';

function HomePage({ navigateTo }) {
  const [lang, setLang] = useState('english');
  const t = translations[lang];

  return (
    <div className="app">
      <nav className="navbar">
        <div className="nav-brand">🍱 Food Rescue</div>
        <div className="nav-links">
          <a href="#how-it-works">{t.how_it_works}</a>
          <a href="#stats">{t.impact}</a>
          <div className="lang-switcher">
            <button className={lang === 'english' ? 'lang-btn active' : 'lang-btn'} onClick={() => setLang('english')}>EN</button>
            <button className={lang === 'telugu' ? 'lang-btn active' : 'lang-btn'} onClick={() => setLang('telugu')}>తె</button>
            <button className={lang === 'hindi' ? 'lang-btn active' : 'lang-btn'} onClick={() => setLang('hindi')}>हि</button>
          </div>
          <button className="btn-login" onClick={() => navigateTo('login', 'restaurant')}>{t.login}</button>
        </div>
      </nav>

      <section className="hero hero-centered">
        <div className="hero-content hero-content-full">
          <div className="hero-badge">{t.badge}</div>
          <h1>{t.hero_title}</h1>
          <p className="hero-subtitle">{t.hero_subtitle}</p>
          <div className="hero-buttons">
            <button className="btn-primary" onClick={() => navigateTo('signup', 'restaurant')}>
              {t.donate}
              <span>{t.donate_sub}</span>
            </button>
            <button className="btn-secondary" onClick={() => navigateTo('signup', 'ngo')}>
              {t.receive}
              <span>{t.receive_sub}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="stats" id="stats">
        <div className="stat-item">
          <div className="stat-number">1.3B</div>
          <div className="stat-label">{t.stats_title1}</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <div className="stat-number">828M</div>
          <div className="stat-label">{t.stats_title2}</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <div className="stat-number">0</div>
          <div className="stat-label">{t.stats_title3}</div>
        </div>
      </section>

      <section className="how-it-works" id="how-it-works">
        <h2>{t.how_title}</h2>
        <p className="section-subtitle">{t.how_subtitle}</p>
        <div className="steps">
          <div className="step">
            <div className="step-icon">🏪</div>
            <div className="step-number">{t.step1_num}</div>
            <h3>{t.step1_title}</h3>
            <p>{t.step1_desc}</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step">
            <div className="step-icon">🔔</div>
            <div className="step-number">{t.step2_num}</div>
            <h3>{t.step2_title}</h3>
            <p>{t.step2_desc}</p>
          </div>
          <div className="step-arrow">→</div>
          <div className="step">
            <div className="step-icon">🤝</div>
            <div className="step-number">{t.step3_num}</div>
            <h3>{t.step3_title}</h3>
            <p>{t.step3_desc}</p>
          </div>
        </div>
      </section>

      <section className="user-types">
        <div className="user-card restaurant-card">
          <div className="user-card-icon">🏪</div>
          <h3>{t.rest_title}</h3>
          <ul>
            <li>✅ {t.rest1}</li>
            <li>✅ {t.rest2}</li>
            <li>✅ {t.rest3}</li>
            <li>✅ {t.rest4}</li>
          </ul>
          <button className="btn-user-card" onClick={() => navigateTo('signup', 'restaurant')}>
            {t.rest_btn}
          </button>
        </div>
        <div className="user-card ngo-card">
          <div className="user-card-icon">🤲</div>
          <h3>{t.ngo_title}</h3>
          <ul>
            <li>✅ {t.ngo1}</li>
            <li>✅ {t.ngo2}</li>
            <li>✅ {t.ngo3}</li>
            <li>✅ {t.ngo4}</li>
          </ul>
          <button className="btn-user-card" onClick={() => navigateTo('signup', 'ngo')}>
            {t.ngo_btn}
          </button>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-brand">🍱 Food Rescue</div>
        <p>{t.footer_tag}</p>
        <div className="footer-links">
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <a href="#privacy">Privacy</a>
        </div>
        <p className="footer-copy">© 2025 Food Rescue. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default HomePage;