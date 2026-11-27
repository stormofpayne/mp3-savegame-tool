import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSaveInfo, summarizeSaves } from '../src/lib/saveInfo.js';
import { CLUE_STATS, GOLDEN_GUN_PART_STATS, STORY_LEVELS } from '../src/lib/gameData.js';
import { storySave, multiplayerSave, loadoutSave, writeRbf, element, int } from './helpers/saves.js';

const allFound = (names) => Object.fromEntries(names.map((name) => [name, 1]));

test('position: chapter, level and named checkpoint come from the level hash', () => {
  const info = readSaveInfo(storySave({ level: 's_club', checkpoint: 4 }));
  assert.equal(info.kind, 'story');
  assert.equal(info.position.level.chapter, 'CHAPTER II');
  assert.equal(info.position.level.chapterName, 'Nothing but the second best');
  assert.equal(info.position.level.title, 'NIGHTCLUB');
  assert.equal(info.position.checkpoint, 4);
  assert.equal(info.position.checkpointName, 'Kitchen');
});

test('position: split chapters use their part label', () => {
  assert.equal(readSaveInfo(storySave({ level: 's_nyc' })).position.level.chapter, 'CHAPTER IV PART I');
  assert.equal(readSaveInfo(storySave({ level: 's_nyc2' })).position.level.chapter, 'CHAPTER IV PART II');
  assert.equal(readSaveInfo(storySave({ level: 's_fav0' })).position.level.chapter, 'CHAPTER VII PROLOGUE');
});

test('position: a new game has none, an unknown level or checkpoint is still reported', () => {
  assert.equal(readSaveInfo(storySave()).position, null);

  const unknown = readSaveInfo(storySave({ level: 's_not_a_level', checkpoint: 2 }));
  assert.equal(unknown.position.level.title, 'UNKNOWN LEVEL');
  assert.equal(unknown.position.checkpointName, null);

  const beyond = readSaveInfo(storySave({ level: 's_club', checkpoint: 99 }));
  assert.equal(beyond.position.checkpointName, null);
  assert.equal(beyond.position.checkpoint, 99);
});

test('difficulty follows the game enum order, and is null when missing or out of range', () => {
  const difficulty = (value) => readSaveInfo(storySave({ settings: { CAMERA_DIFFICULTY: value } })).difficulty;
  assert.equal(difficulty(0), 'Super Easy');
  assert.equal(difficulty(5), 'Old School');
  assert.equal(difficulty(6), null);
  assert.equal(readSaveInfo(storySave()).difficulty, null);
});

test('stats: ints and floats are decoded, missing ones are undefined', () => {
  const info = readSaveInfo(storySave({
    stats: { SP_KILLS: 9173, SP_HEADSHOTS: 2969, SP_TIME_PLAYED: { float: 104273952 }, SP_BULLETS_FIRED: 90386 },
  }));
  assert.equal(info.kills, 9173);
  assert.equal(info.headshots, 2969);
  assert.equal(info.timePlayedMs, 104273952);
  assert.equal(info.shotsFired, 90386);
  assert.equal(info.deaths, undefined);
});

test('completion: equal parts of story, clues and golden gun parts, rounded down', () => {
  const completion = (stats) => readSaveInfo(storySave({ stats })).completion;

  assert.equal(completion({}), 0);
  const everything = { SP_STORY_PROGRESS_FINISHED: STORY_LEVELS.length, ...allFound(CLUE_STATS), ...allFound(GOLDEN_GUN_PART_STATS) };
  assert.equal(completion(everything), 100);
  assert.equal(completion({ ...everything, [CLUE_STATS[0]]: 0 }), 99, 'one clue missing is not 100%');
  assert.equal(completion({ SP_STORY_PROGRESS_FINISHED: 11 }), 16);   // (11/22) / 3
  assert.equal(completion({ SP_STORY_PROGRESS_FINISHED: 500 }), 33, 'a bad value counts as the whole story');

  const progress = readSaveInfo(storySave({ stats: { [GOLDEN_GUN_PART_STATS[0]]: { float: 1 } } })).progress;
  assert.deepEqual(progress.goldenGunParts, { done: 1, total: 81 });
  assert.deepEqual(progress.clues, { done: 0, total: 65 });
  assert.deepEqual(progress.story, { done: 0, total: 22 });
});

test('multiplayer stats and loadouts', () => {
  const mp = readSaveInfo(multiplayerSave({ MP_RANK: 10, MP_XP: 38025, MP_KILLS: 5, MP_CASH_EARNED: 5400 }));
  assert.deepEqual(
    { kind: mp.kind, rank: mp.rank, xp: mp.xp, kills: mp.kills, cash: mp.cashEarned, deaths: mp.deaths },
    { kind: 'multiplayer', rank: 10, xp: 38025, kills: 5, cash: 5400, deaths: undefined },
  );

  const loadouts = readSaveInfo(loadoutSave(['', 'Sniper', '']));
  assert.deepEqual(loadouts, { kind: 'loadouts', count: 3, names: ['Sniper'] });
});

test('unknown content is reported as such', () => {
  const other = writeRbf(element('SaveGameData', [element('SomethingElse', [int('version', 1)])]));
  assert.equal(readSaveInfo(other).kind, 'unknown');
});

test('summarizeSaves: progression wins over its backup, broken files are listed', () => {
  const progression = storySave({ level: 's_club' });
  const backup = storySave({ level: 's_fashion' });
  const garbage = new TextEncoder().encode('not a save');

  for (const order of [['MP3_PROG_BACKUP', 'MP3_PROGRESSION'], ['MP3_PROGRESSION', 'MP3_PROG_BACKUP']]) {
    const files = { MP3_PROGRESSION: progression, MP3_PROG_BACKUP: backup };
    const summary = summarizeSaves([...order.map((name) => ({ name, rbf: files[name] })), { name: 'MP3_STATS', rbf: garbage }]);
    assert.equal(summary.story.position.level.name, 's_club', `order ${order}`);
    assert.equal(summary.unreadable.length, 1);
    assert.equal(summary.unreadable[0].name, 'MP3_STATS');
  }

  const backupOnly = summarizeSaves([{ name: 'MP3_PROG_BACKUP', rbf: backup }]);
  assert.equal(backupOnly.story.position.level.name, 's_fashion');
});
