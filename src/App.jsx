import React, { useCallback, useState } from 'react';
import KeyEntry from './components/KeyEntry.jsx';
import ShareSave from './components/ShareSave.jsx';
import LoadSave from './components/LoadSave.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import GlitchText from './components/GlitchText.jsx';

const SECTIONS = [
  {
    id: 'key',
    tab: 'Secret key',
    title: 'Secret key',
    description: 'Every save is encrypted for one Social Club account. Paste the key of yours to open your saves and to encrypt shared ones for you.',
  },
  {
    id: 'share',
    tab: 'Share save game',
    title: 'Share save game',
    subtitle: 'Decrypt & export',
    description: 'Pick your profile folder to see your progress and stats, then download a ZIP of your saves that anyone can load with their own key.',
  },
  {
    id: 'load',
    tab: 'Load save game',
    title: 'Load save game',
    subtitle: 'Encrypt for me',
    description: 'Open a save someone shared to see what is in it, then encrypt it with your key so it loads in your own profile.',
  },
];

function GlitchVeil({ active }) {
  const bars = [
    { top: '12%', height: '8%' },
    { top: '34%', height: '5%' },
    { top: '52%', height: '11%' },
    { top: '74%', height: '6%' },
    { top: '88%', height: '4%' },
  ];
  return (
    <div className={`glitch-veil ${active ? 'active' : ''}`} aria-hidden>
      <div className="chroma red" />
      <div className="chroma cyan" />
      {bars.map((b, i) => (
        <div key={i} className="bar" style={{ top: b.top, height: b.height, animationDelay: `${i * 20}ms` }} />
      ))}
    </div>
  );
}

export default function App() {
  const [sectionId, setSectionId] = useState('key');
  const [secretKey, setSecretKey] = useState('');
  const [veil, setVeil] = useState(false);
  const section = SECTIONS.find(({ id }) => id === sectionId);

  const go = useCallback((next) => {
    setVeil(true);
    window.setTimeout(() => setSectionId(next), 220);
    window.setTimeout(() => setVeil(false), 520);
  }, []);

  return (
    <div className="stage">
      <div className={`stage__content ${veil ? 'is-glitching' : ''}`}>
        <div className="frame">
          <header className="masthead">
            <div className="masthead__brand glitch title-xl" data-text="MP3 Save Toolkit">MP3 Save Toolkit</div>
            <div className="masthead__section">
              <h1
                className="masthead__title glitch"
                data-text={section.subtitle ? `${section.title} / ${section.subtitle}` : section.title}
              >
                {section.title}
                {section.subtitle && <span> / {section.subtitle}</span>}
              </h1>
              <p className="masthead__description">{section.description}</p>
            </div>
          </header>

          <nav className="tabs">
            {SECTIONS.map(({ id, tab }) => (
              <button
                key={id}
                className={`tabs__tab ${id === sectionId ? 'is-active' : ''}`}
                disabled={id !== 'key' && !secretKey}
                onClick={() => id !== sectionId && go(id)}
              >
                <GlitchText>{tab}</GlitchText>
              </button>
            ))}
            {secretKey && <span className="tabs__key">Key …{secretKey.slice(-4)}</span>}
          </nav>

          {/* All sections stay mounted, so switching tabs keeps what was picked. */}
          <main className="section" hidden={sectionId !== 'key'}>
            <KeyEntry initialKey={secretKey} onContinue={(key) => { setSecretKey(key); go('share'); }} />
          </main>
          {secretKey && (
            <>
              <main className="section" hidden={sectionId !== 'share'}>
                <ShareSave key={secretKey} secretKey={secretKey} />
              </main>
              <main className="section" hidden={sectionId !== 'load'}>
                <LoadSave key={secretKey} secretKey={secretKey} />
              </main>
            </>
          )}
        </div>

        <SiteFooter />
      </div>

      <GlitchVeil active={veil} />
    </div>
  );
}
