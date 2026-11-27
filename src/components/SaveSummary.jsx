import React, { useState } from 'react';
import { Crosshair, Gamepad2, Hourglass, Pill, Skull, Swords, Target, Wind } from 'lucide-react';
import GlitchText from './GlitchText.jsx';

const numbers = new Intl.NumberFormat('en-US');
const MISSING = '—';

function count(value) {
  return value === undefined || value === null ? MISSING : numbers.format(Math.round(value));
}

// hours:minutes:seconds, like the game's own stats pages
function duration(ms) {
  if (ms === undefined || ms === null) return MISSING;
  const seconds = Math.floor(ms / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
}

function ratio(part, whole) {
  return whole ? `${((100 * part) / whole).toFixed(1)}%` : MISSING;
}

// The save sheet: what the picked saves contain, one tab per part of the game. summary is the
// result of summarizeSaves, or null while there is nothing to show; emptyText is shown then.
export default function SaveSummary({ summary, emptyText }) {
  const { story, multiplayer, loadouts, customisation, unreadable = [] } = summary ?? {};
  const tabs = [
    story && { id: 'story', label: 'Single player', content: <StoryCareer story={story} /> },
    (multiplayer || loadouts || customisation) && {
      id: 'multiplayer',
      label: 'Multiplayer',
      content: <MultiplayerCareer multiplayer={multiplayer} loadouts={loadouts} customisation={customisation} />,
    },
  ].filter(Boolean);

  const [chosen, setChosen] = useState('story');
  const active = tabs.find((tab) => tab.id === chosen) ?? tabs[0];

  if (!active && unreadable.length === 0) return <p className="sheet-empty">{emptyText}</p>;

  return (
    <div className="sheet">
      {tabs.length > 0 && (
        <nav className="sheet__tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`sheet__tab ${tab === active ? 'is-active' : ''}`}
              onClick={() => setChosen(tab.id)}
            >
              <GlitchText>{tab.label}</GlitchText>
            </button>
          ))}
        </nav>
      )}
      <div className="sheet__body">
        {active?.content}
        {unreadable.map(({ name, reason }) => (
          <div key={name} className="err-text">{name} could not be read: {reason}</div>
        ))}
      </div>
    </div>
  );
}

function StoryCareer({ story }) {
  const { position, difficulty, progress, completion } = story;
  const level = position?.level;

  return (
    <div className="career">
      <div className="career-card">
        <div className="emblem" style={{ '--percent': completion }}>
          <span className="emblem__value"><GlitchText>{`${completion}%`}</GlitchText></span>
          <span className="emblem__label">complete</span>
        </div>

        <div className="career-card__heading">
          <GlitchText>{position ? level.chapter ?? level.title : 'New game'}</GlitchText>
        </div>
        {level?.chapterName && <div className="career-card__subheading">{level.chapterName}</div>}

        <dl className="career-card__rows">
          {position && <Row label="Level" value={level.title} />}
          {position && <Row label="Checkpoint" value={position.checkpointName ?? `#${position.checkpoint}`} />}
          {difficulty && <Row label="Difficulty" value={difficulty} />}
          <Row label="Story levels" value={`${progress.story.done}/${progress.story.total}`} />
          <Row label="Clues" value={`${progress.clues.done}/${progress.clues.total}`} />
          <Row label="Golden gun parts" value={`${progress.goldenGunParts.done}/${progress.goldenGunParts.total}`} />
          <Row label="Time played" value={duration(story.timePlayedMs)} strong />
        </dl>
      </div>

      <div className="tiles">
        <Tile label="Kills" Icon={Swords} value={count(story.kills)} />
        <Tile label="Headshots" Icon={Crosshair} value={count(story.headshots)} />
        <Tile label="Deaths" Icon={Skull} value={count(story.deaths)} />
        <Tile label="Accuracy" Icon={Target} value={ratio(story.shotsHit, story.shotsFired)} />
        <Tile label="Shootdodges" Icon={Wind} value={count(story.shootDodges)} />
        <Tile label="Bullet time kills" Icon={Hourglass} value={count(story.bulletTimeKills)} />
        <Tile label="Pills taken" Icon={Pill} value={count(story.painkillersTaken)} />
        <Tile label="Arcade levels" Icon={Gamepad2} value={count(story.arcadeLevelsUnlocked)} />
      </div>
    </div>
  );
}

function MultiplayerCareer({ multiplayer, loadouts, customisation }) {
  return (
    <div className="career">
      <div className="career-card">
        {multiplayer && (
          <>
            <div className="rank-badge">
              <span className="rank-badge__value"><GlitchText>{count(multiplayer.rank)}</GlitchText></span>
              <span className="rank-badge__label">rank</span>
            </div>
            <dl className="career-card__rows">
              <Row label="XP" value={count(multiplayer.xp)} strong />
              <Row label="Cash earned" value={multiplayer.cashEarned == null ? MISSING : `$${count(multiplayer.cashEarned)}`} strong />
            </dl>
          </>
        )}
      </div>

      <div className="stat-list">
        <div className="stat-list__title"><GlitchText>Your stats</GlitchText></div>
        <dl>
          {multiplayer && (
            <>
              <Row label="Kills" value={count(multiplayer.kills)} />
              <Row label="Deaths" value={count(multiplayer.deaths)} />
              <Row label="Matches played" value={count(multiplayer.matchesPlayed)} />
              <Row label="Matches won" value={count(multiplayer.matchesWon)} />
            </>
          )}
          {loadouts && <Row label="Loadout slots" value={count(loadouts.count)} />}
          {loadouts?.names.length > 0 && <Row label="Loadout names" value={loadouts.names.join(', ')} />}
          {customisation && <Row label="Saved avatars" value={count(customisation.avatars)} />}
          {customisation && <Row label="Purchased items" value={count(customisation.purchasedComponents)} />}
        </dl>
      </div>
    </div>
  );
}

function Tile({ label, Icon, value }) {
  return (
    <div className="tile">
      <div className="tile__label"><GlitchText>{label}</GlitchText></div>
      <Icon className="tile__icon" size={46} strokeWidth={1.4} aria-hidden="true" />
      <div className="tile__value">{value}</div>
    </div>
  );
}

function Row({ label, value, strong = false }) {
  return (
    <div className={`row ${strong ? 'row--strong' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
