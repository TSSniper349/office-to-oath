import { describe, expect, test } from 'vitest';
import { dayOf, electionDay, electorsMeet, presentmentDeadline } from '../src/sim/calendar';
import { contentSchema, pack, sectors } from '../src/sim/content';
import { elect, majority, totalElectors } from '../src/sim/elections';
import {
  age, availableActions, createCampaign, dispatch, engineVersion, jobTitle, replay,
  type Command, type Profile, type State,
} from '../src/sim/engine';
import { validateSave } from '../src/sim/storage';

const profile: Profile = { name: 'Taylor Reed', region: 'philadelphia', seed: 'test-life', naturalBorn: true, residenceAtStart: 22 };
const act = (id: string): Command => ({ type: 'act', id });
const week: Command = { type: 'advance', mode: 'week' };
const jump: Command = { type: 'advance', mode: 'decision' };
const allowed = (state: State, id: string) => availableActions(state).some(action => id === action.id && !action.reason);

function run(initial = createCampaign(profile)) {
  let state = initial;
  const commands: Command[] = [];
  return {
    get state() { return state; },
    commands,
    step(command: Command) {
      const result = dispatch(state, command);
      if (!result.ok) throw new Error(result.reason);
      state = result.state;
      commands.push(command);
    },
    until(check: (state: State) => boolean, action = jump, limit = 900) {
      for (let index = 0; index < limit && !check(state); index += 1) this.step(action);
      expect(check(state)).toBe(true);
    },
  };
}

function qualify() {
  const career = run();
  career.until(state => age(state) >= 35);
  if (career.state.position) career.step(act('resign'));
  return career;
}

function election(career: ReturnType<typeof run>, effort: boolean) {
  career.step(act('run'));
  career.step(act('file'));
  if (effort) {
    while (career.state.campaign && career.state.campaign.effort < 100) {
      if (allowed(career.state, 'platform')) career.step(act('platform'));
      else career.step(week);
    }
  }
  career.until(state => !state.campaign);
}

describe('content and dates', () => {
  test('all three regions contain four distinct sourced offices', () => {
    expect(pack.regions).toHaveLength(3);
    expect(new Set(pack.regions.flatMap(region => sectors.map(sector => region.offices[sector].caseName))).size).toBe(12);
    const broken = structuredClone(pack);
    delete broken.sources.apa;
    expect(contentSchema.safeParse(broken).success).toBe(false);
  });

  test('all electoral allocations are conserved and only Maine and Nebraska split', () => {
    expect(totalElectors).toBe(538);
    expect(majority).toBe(270);
    for (let i = 0; i < 100; i += 1) {
      const result = elect('seed:' + i, 2040, 48, 'CO');
      expect(result.player + result.rival).toBe(538);
      expect(result.states).toHaveLength(51);
      expect(result.states.every(state => state.player === 0 || state.player === state.total || ['ME', 'NE'].includes(state.code))).toBe(true);
    }
    expect(electionDay(2028)).toBe(dayOf(2028, 11, 7));
    expect(electionDay(2040)).toBe(dayOf(2040, 11, 6));
    expect(electorsMeet(2024)).toBe(dayOf(2024, 12, 17));
    expect(presentmentDeadline(dayOf(2026, 11, 27))).toBe(dayOf(2026, 12, 9));
  });
});

describe('career simulation', () => {
  test('the designated official owns the grant decision and the record replays', () => {
    const career = run();
    expect(dispatch(career.state, act('decide'))).toMatchObject({ ok: false, reason: expect.stringContaining('designated official') });
    expect(career.state.record).toBe(0);
    career.step(act('review'));
    career.step(act('request'));
    expect(dispatch(career.state, act('recommend'))).toMatchObject({ ok: false });
    career.until(state => state.file?.stage === 'recommend');
    career.step(act('recommend'));
    career.until(state => state.file?.stage === 'closed');
    expect(career.state.record).toBeGreaterThan(0);
    expect(career.state.events.at(-1)?.detail).toContain('EPA grants officer');
    expect(replay(profile, career.commands)).toEqual(career.state);
  });

  test('a disclosed conflict routes a file to the supervisor', () => {
    const start = createCampaign(profile);
    start.file!.conflict = true;
    const career = run(start);
    expect(dispatch(career.state, act('review'))).toMatchObject({ ok: false, reason: expect.stringContaining('conflict') });
    career.step(act('recuse'));
    expect(career.state.file?.disposition).toBe('Reassigned');
    expect(career.state.record).toBe(0);
  });

  test('term loss, a private job, and federal reentry preserve the lifetime record', () => {
    const career = run();
    career.until(state => state.position === null);
    expect(career.state.events.some(event => event.title === 'Your term appointment ended')).toBe(true);
    const priorService = career.state.serviceDays;
    for (const job of ['apply:chicago:private', 'apply:denver:federal']) {
      for (let attempt = 0; !career.state.application && attempt < 10; attempt += 1) {
        if (!allowed(career.state, job)) career.step(week);
        career.step(act(job));
        career.until(state => state.application?.status !== 'review');
      }
      expect(career.state.application?.status).toBe('offer');
      career.step(act('accept'));
    }
    expect(career.state.position?.sector).toBe('federal');
    expect(career.state.region).toBe('denver');
    expect(career.state.serviceDays).toBe(priorService);
    expect(replay(profile, career.commands)).toEqual(career.state);
  });

  test('household choices compete for weekly work capacity', () => {
    const career = run();
    const balance = career.state.cash;
    career.step(act('family'));
    career.step(act('rest'));
    career.step(act('train'));
    expect(career.state.work).toBe(0);
    expect(career.state.care).toBe(0);
    expect(dispatch(career.state, act('review')).ok).toBe(false);
    career.step(week);
    expect(career.state.cash).toBeGreaterThan(balance);
    expect(allowed(career.state, 'review')).toBe(true);
  });

  test('imports validate version and reject histories that contain an illegal action', () => {
    const save = { format: 1, engine: engineVersion, content: pack.id, profile, commands: [act('review'), week] };
    const loaded = validateSave(save);
    expect(loaded.state.file?.stage).toBe('request');
    expect(() => validateSave({ ...save, content: 'unknown' })).toThrow('different release');
    expect(() => validateSave({ ...save, commands: [act('decide')] })).toThrow('Save replay stopped');
  });
});

describe('campaign and governing', () => {
  test('eligibility blocks a junior employee and a naturalized candidate', () => {
    expect(dispatch(createCampaign(profile), act('run'))).toMatchObject({ ok: false, reason: expect.stringContaining('35') });
    const state = qualify().state;
    expect(dispatch({ ...state, profile: { ...profile, naturalBorn: false } }, act('run'))).toMatchObject({ ok: false, reason: expect.stringContaining('natural-born') });
    expect(dispatch({ ...state, position: createCampaign(profile).position }, act('run'))).toMatchObject({ ok: false, reason: expect.stringContaining('covered federal') });
  });

  test('nomination defeat keeps the career open', () => {
    const career = qualify();
    election(career, false);
    expect(career.state.elected).toBe(0);
    expect(career.state.events.at(-1)?.title).toBe('Nomination lost');
    expect(career.state.ending).toBeNull();
  });

  test('a complete deterministic career credits two terms only at their constitutional endpoints', () => {
    const career = qualify();
    election(career, true);
    expect(jobTitle(career.state)).toBe('President of the United States');
    expect(career.state.termsCompleted).toBe(0);
    if (!allowed(career.state, 'policy')) career.step(week);
    career.step(act('policy'));
    career.step(act('budget'));
    career.until(state => ['remand', 'effective'].includes(state.policy?.stage ?? ''));
    const titles = career.state.events.map(event => event.title);
    expect(titles.indexOf('Proposed rule published')).toBeLessThan(titles.indexOf('Public comment period closed'));
    expect(titles.indexOf('Public comment period closed')).toBeLessThan(titles.indexOf('Final rule published'));
    election(career, true);
    expect(career.state.termsCompleted).toBe(1);
    expect(career.state.elected).toBe(2);
    expect(allowed(career.state, 'run')).toBe(false);
    const end = career.state.term?.ends;
    career.until(state => !!state.ending);
    expect(career.state.day).toBe(end);
    expect(career.state.ending).toBe('two terms');
    expect(career.state.termsCompleted).toBe(2);
    expect(replay(profile, career.commands)).toEqual(career.state);
  });

  test('early retirement ends a partial presidential term without credit', () => {
    const career = qualify();
    election(career, true);
    career.step(act('retire'));
    expect(career.state.ending).toBe('retired');
    expect(career.state.termsCompleted).toBe(0);
    expect(career.state.term).toBeNull();
    expect(dispatch(career.state, week).ok).toBe(false);
  });
});
