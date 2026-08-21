import React from 'react';
import { Share2, Gamepad2, ArrowRight, ChevronLeft } from 'lucide-react';

function Card({ Icon, title, desc, cta, onClick }) {
  return (
    <button className="menu-card" onClick={onClick}>
      <Icon className="menu-card__icon" size={30} strokeWidth={1.5} />
      <div>
        <div className="menu-card__title glitch" data-text={title}>{title}</div>
        <div className="menu-card__desc">{desc}</div>
      </div>
      <div className="menu-card__cta">{cta} <ArrowRight size={16} /></div>
    </button>
  );
}

export default function MainMenu({ onShare, onLoad, onBack }) {
  return (
    <div className="screen">
      <button className="back-link" onClick={onBack}><ChevronLeft size={15} /> Change secret key</button>

      <div className="text-center">
        <h2 className="glitch" data-text="What are we doing?" style={{ fontSize: 'clamp(1.6rem,4vw,2.6rem)' }}>
          What are we doing?
        </h2>
      </div>

      <div className="card-grid">
        <Card
          Icon={Share2}
          title="Share Save Game"
          desc="Strip the encryption from your saves so anyone can use them. Pick your profile
                folder and the tool decrypts every MP3_ file into a ZIP of portable .rbf files
                you can send to a friend."
          cta="Decrypt & export"
          onClick={onShare}
        />
        <Card
          Icon={Gamepad2}
          title="Load Save Game"
          desc="Adopt a shared save into your own profile. Drop in the .rbf files made with this
                tool and they’re re-encrypted with your key, so your copy of the game can load
                them normally."
          cta="Encrypt for me"
          onClick={onLoad}
        />
      </div>
    </div>
  );
}
