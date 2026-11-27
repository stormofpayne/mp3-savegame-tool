// Turns decrypted save files into what the page shows about them.
//
// Each save file holds one kind of data, recognised by the element under the RBF root:
//   SP                          story progress and stats  (MP3_PROGRESSION, MP3_PROG_BACKUP)
//   LanMPStats                  multiplayer stats         (MP3_STATS)
//   LanLoadout                  multiplayer loadouts      (MP3_LOADOUT)
//   LanPlayerCustomisationData  multiplayer avatars       (MP3_PLAYERCUSTOM)

import { parseRbf, findChild } from './rbf.js';
import { joaat } from './joaat.js';
import { STORY_LEVELS, DIFFICULTIES, CLUE_STATS, GOLDEN_GUN_PART_STATS } from './gameData.js';

// Reads the files of one profile, [{ name, rbf }], into the sections of the summary.
// The story comes from MP3_PROGRESSION when present, otherwise from its backup.
export function summarizeSaves(saves) {
  const summary = { story: null, multiplayer: null, loadouts: null, customisation: null, unreadable: [] };

  for (const { name, rbf } of saves) {
    let info;
    try {
      info = readSaveInfo(rbf);
    } catch (error) {
      summary.unreadable.push({ name, reason: error.message });
      continue;
    }
    if (info.kind === 'story' && summary.story && name !== 'MP3_PROGRESSION') continue;
    if (info.kind !== 'unknown') summary[info.kind] = info;
  }
  return summary;
}

export function readSaveInfo(rbf) {
  const content = parseRbf(rbf).children[0];
  switch (content?.name) {
    case 'SP': return readStory(content);
    case 'LanMPStats': return readMultiplayer(content);
    case 'LanLoadout': return readLoadouts(content);
    case 'LanPlayerCustomisationData': return readCustomisation(content);
    default: return { kind: 'unknown' };
  }
}

// ---- Story ------------------------------------------------------------------------------------

function readStory(sp) {
  const stats = readStats(findChild(sp, 'stats', 'statData'));
  const settings = readSettings(findChild(sp, 'settings', 'data'));

  const levelsFinished = Math.min(stats.get('SP_STORY_PROGRESS_FINISHED') ?? 0, STORY_LEVELS.length);
  const progress = {
    story: { done: levelsFinished, total: STORY_LEVELS.length },
    clues: countFound(stats, CLUE_STATS),
    goldenGunParts: countFound(stats, GOLDEN_GUN_PART_STATS),
  };

  return {
    kind: 'story',
    position: readPosition(findChild(sp, 'progress')),
    difficulty: DIFFICULTIES[settings.get('CAMERA_DIFFICULTY')] ?? null,
    progress,
    completion: completionPercent(Object.values(progress)),
    timePlayedMs: stats.get('SP_TIME_PLAYED'),
    kills: stats.get('SP_KILLS'),
    headshots: stats.get('SP_HEADSHOTS'),
    deaths: stats.get('SP_DEATHS'),
    shotsFired: stats.get('SP_BULLETS_FIRED'),
    shotsHit: stats.get('SP_BULLETS_HIT'),
    shootDodges: stats.get('SP_COUNT_SHOOT_DODGE'),
    bulletTimeKills: stats.get('SP_KILLS_BULLET_TIME'),
    painkillersTaken: stats.get('SP_PILLS_TAKEN'),
    arcadeLevelsUnlocked: stats.get('SP_ARCADE_LEVELS_UNLOCKED'),
  };
}

const LEVELS_BY_HASH = new Map(STORY_LEVELS.map((level) => [joaat(level.name), level]));

// Where the player will continue from, or null for a new game that has not started a level.
function readPosition(progress) {
  const levelHash = intValue(progress, 'levelHash') >>> 0;
  if (levelHash === 0) return null;

  const level = LEVELS_BY_HASH.get(levelHash)
    ?? { name: `0x${levelHash.toString(16)}`, title: 'UNKNOWN LEVEL', checkpoints: [] };
  const checkpoint = intValue(progress, 'checkpointIndex');
  return { level, checkpoint, checkpointName: level.checkpoints[checkpoint] ?? null };
}

function countFound(stats, statNames) {
  const done = statNames.filter((name) => (stats.get(name) ?? 0) > 0).length;
  return { done, total: statNames.length };
}

// The game keeps no completion figure of its own. This one weighs equally the three things it
// counts against a known total: story levels finished, clues found and golden gun parts found.
// It rounds down so that 100% means everything is done.
function completionPercent(parts) {
  const average = parts.reduce((sum, { done, total }) => sum + done / total, 0) / parts.length;
  return Math.floor(average * 100);
}

// ---- Multiplayer ------------------------------------------------------------------------------

function readMultiplayer(lanStats) {
  const stats = readStats(findChild(lanStats, 'stats', 'statData'));
  return {
    kind: 'multiplayer',
    rank: stats.get('MP_RANK'),
    xp: stats.get('MP_XP'),
    kills: stats.get('MP_KILLS'),
    deaths: stats.get('MP_DEATHS'),
    matchesPlayed: stats.get('MP_GAMES_PLAYED'),
    matchesWon: stats.get('MP_GAMES_WON'),
    cashEarned: stats.get('MP_CASH_EARNED'),
  };
}

function readLoadouts(lanLoadout) {
  const slots = findChild(lanLoadout, 'grids')?.children ?? [];
  return {
    kind: 'loadouts',
    count: slots.length,
    names: slots.map((slot) => readText(findChild(slot, 'customName'))).filter(Boolean),
  };
}

function readCustomisation(customisation) {
  const purchased = findChild(customisation, 'purchasedComponents')?.data;
  return {
    kind: 'customisation',
    avatars: findChild(customisation, 'avatars')?.children.length ?? 0,
    purchasedComponents: purchased ? purchased.length / 4 : 0,
  };
}

// ---- Shared readers ---------------------------------------------------------------------------

const STAT_RECORD_SIZE = 12;
const STAT_TYPE_FLOAT = 2;

// statData holds 12-byte records: name hash, value, flags. The low four bits of the flags give
// the type of the value: 1 for int32, 2 for float32.
function readStats(statData) {
  const values = new Map();
  if (statData?.data) {
    const view = new DataView(statData.data.buffer, statData.data.byteOffset, statData.data.byteLength);
    for (let offset = 0; offset + STAT_RECORD_SIZE <= view.byteLength; offset += STAT_RECORD_SIZE) {
      const hash = view.getUint32(offset, true);
      const isFloat = (view.getUint32(offset + 8, true) & 0x0f) === STAT_TYPE_FLOAT;
      values.set(hash, isFloat ? view.getFloat32(offset + 4, true) : view.getInt32(offset + 4, true));
    }
  }
  return { get: (name) => values.get(joaat(name)) };
}

// settings/data holds one <Item> per setting, with the hash of its name and its value.
function readSettings(data) {
  const values = new Map();
  for (const item of data?.children ?? []) {
    values.set(intValue(item, 'id') >>> 0, intValue(item, 'data'));
  }
  return { get: (name) => values.get(joaat(name)) };
}

function intValue(node, name) {
  return findChild(node, name)?.value ?? 0;
}

// Text stored as a char_array: the characters up to the first zero byte.
function readText(node) {
  if (!node?.data) return '';
  const end = node.data.indexOf(0);
  return new TextDecoder().decode(node.data.subarray(0, end === -1 ? undefined : end)).trim();
}
