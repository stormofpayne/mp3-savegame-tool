import React, { useCallback, useState } from 'react';
import KeyEntry from './components/KeyEntry.jsx';
import MainMenu from './components/MainMenu.jsx';
import ShareSave from './components/ShareSave.jsx';
import LoadSave from './components/LoadSave.jsx';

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
  const [step, setStep] = useState('key');
  const [secretKey, setSecretKey] = useState('');
  const [veil, setVeil] = useState(false);

  const go = useCallback((next) => {
    setVeil(true);
    window.setTimeout(() => setStep(next), 220);
    window.setTimeout(() => setVeil(false), 520);
  }, []);

  return (
    <div className="stage">
      <div className={`stage__content ${veil ? 'is-glitching' : ''}`}>
        <div className="topbar">
          {step !== 'key' && <div className="brand"><b>MP3</b> SAVE TOOLKIT</div>}
        </div>

        <div key={step} style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column' }}>
          {step === 'key' && (
            <KeyEntry initialKey={secretKey} onContinue={(k) => { setSecretKey(k); go('menu'); }} />
          )}
          {step === 'menu' && (
            <MainMenu onShare={() => go('share')} onLoad={() => go('load')} onBack={() => go('key')} />
          )}
          {step === 'share' && <ShareSave secretKey={secretKey} onBack={() => go('menu')} />}
          {step === 'load' && <LoadSave secretKey={secretKey} onBack={() => go('menu')} />}
        </div>

        <footer className="footer">created by <b>StormOfPayne</b></footer>
      </div>

      <GlitchVeil active={veil} />
    </div>
  );
}
