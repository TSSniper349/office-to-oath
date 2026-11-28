import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Archive, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Clock3, Download, Flag,
  FolderOpen, Gamepad2, Heart, Landmark, LayoutDashboard, MapPin, Plus, Upload, X,
} from 'lucide-react';
import { version } from '../../package.json';
import { showDay } from '../sim/calendar';
import { pack, regionById } from '../sim/content';
import { createCampaign, dispatch, engineVersion, jobTitle, office, profileSchema, startDay, type Command, type Profile, type State } from '../sim/engine';
import { readCareer, validateSave, writeCareer, type Save } from '../sim/storage';
import { Campaign, Career, Desk, Governing, Household, Record, Reference, Schedule, Stats } from './Views';
import { World, type WorldSelection } from './World';

const defaultProfile: Profile = { name: 'Alex Morgan', region: 'philadelphia', seed: 'office-to-oath', naturalBorn: true, residenceAtStart: 22 };
const initialSave = (profile: Profile): Save => ({ format: 1, engine: engineVersion, content: pack.id, profile, commands: [] });
const sections = [
  { id: 'desk', title: 'My desk', icon: FolderOpen, heading: 'Your desk' },
  { id: 'career', title: 'Career board', icon: BriefcaseBusiness, heading: 'Career board' },
  { id: 'household', title: 'Household', icon: Heart, heading: 'Household' },
  { id: 'campaign', title: 'Campaign', icon: Flag, heading: 'Presidential campaign' },
  { id: 'government', title: 'Governing', icon: Building2, heading: 'Governing' },
  { id: 'record', title: 'Career record', icon: Archive, heading: 'Career record' },
  { id: 'reference', title: 'Reference', icon: BookOpen, heading: 'Reference' },
] as const;
type Screen = (typeof sections)[number]['id'];

function exportCareer(save: Save) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'office-to-oath-career.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function App() {
  const [state, setState] = useState<State>(() => createCampaign(defaultProfile));
  const [mode, setMode] = useState<'world' | 'dashboard'>('world');
  const [worldSelection, setWorldSelection] = useState<WorldSelection>();
  const [screen, setScreen] = useState<Screen>('desk');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Opening local save');
  const [error, setError] = useState('');
  const [newCareer, setNewCareer] = useState(false);
  const [careerName, setCareerName] = useState(defaultProfile.name);
  const [careerRegion, setCareerRegion] = useState<Profile['region']>(defaultProfile.region);
  const [careerSeed, setCareerSeed] = useState('');
  const save = useRef(initialSave(defaultProfile));
  const storedRevision = useRef(0);
  const blocked = useRef(false);
  const inFlight = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const confirmDialog = useRef<HTMLDialogElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const mainTitle = useRef<HTMLHeadingElement>(null);
  const incoming = useRef<{ save: Save; state: State } | null>(null);
  const [replaceType, setReplaceType] = useState<'import' | 'retire'>('import');

  useEffect(() => {
    let active = true;
    readCareer().then(stored => {
      if (!active) return;
      if (stored) {
        storedRevision.current = stored.revision;
        const checked = validateSave(stored.save);
        save.current = checked.save;
        setState(checked.state);
      }
      setStatus(stored ? 'Saved on this device' : 'Local save');
    }).catch(err => {
      if (!active) return;
      blocked.current = true;
      setStatus('Save needs attention');
      setError(String(err.message ?? err) + ' Import a matching save or choose New career to replace the stored run.');
    }).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  async function saveState(next: State, nextSave: Save, replace = false) {
    if (inFlight.current || !loaded) return;
    if (blocked.current && !replace) {
      setError('The saved career needs attention. Reload, import a matching save, or start a new career.');
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setStatus('Saving');
    try {
      const revision = await writeCareer(nextSave, storedRevision.current);
      storedRevision.current = revision;
      save.current = nextSave;
      setState(next);
      setStatus('Saved on this device');
      setError('');
      blocked.current = false;
    } catch (err) {
      setStatus('Save interrupted');
      setError(err instanceof Error ? err.message : 'The browser could not save. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function command(action: Command) {
    if (inFlight.current || !loaded) return;
    const result = dispatch(state, action);
    if (!result.ok) { setError(result.reason); return; }
    void saveState(result.state, { ...save.current, commands: [...save.current.commands, action] });
  }

  function navigate(next: Screen) {
    setScreen(next);
    setMode('dashboard');
    requestAnimationFrame(() => mainTitle.current?.focus());
  }

  function showWorld() {
    setMode('world');
    requestAnimationFrame(() => mainTitle.current?.focus());
  }

  function play(id: string) {
    if (id === 'retire') {
      setReplaceType('retire');
      confirmDialog.current?.showModal();
    } else command({ type: 'act', id });
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = profileSchema.safeParse({
      ...defaultProfile, name: careerName, region: careerRegion,
      seed: careerSeed.trim() || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),
    });
    if (!values.success) { setError('Enter a name up to 36 characters and a seed up to 64 characters.'); return; }
    void saveState(createCampaign(values.data), initialSave(values.data), true);
    dialog.current?.close();
    setScreen('desk');
    setWorldSelection(undefined);
    setMode('world');
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 1_000_000) throw new Error('This file exceeds the career import limit of 1 MB.');
      incoming.current = validateSave(JSON.parse(await file.text()));
      setReplaceType('import');
      confirmDialog.current?.showModal();
    } catch (err) {
      setError(err instanceof Error ? 'Could not open career file. ' + err.message : 'Could not open career file.');
    }
  }

  function confirm() {
    confirmDialog.current?.close();
    if (replaceType === 'retire') command({ type: 'act', id: 'retire' });
    if (replaceType === 'import' && incoming.current) {
      void saveState(incoming.current.state, incoming.current.save, true);
      incoming.current = null;
      setScreen('desk');
      setWorldSelection(undefined);
      setMode('world');
    }
  }

  const region = regionById(state.region);
  const role = office(state);
  const currentSection = sections.find(section => section.id === screen)!;
  const disabled = busy || !loaded;
  const renderProps = { state, play, busy: disabled };
  const errorNotice = error && <div role="alert" className="error">{error}
    <button onClick={() => setError('')} aria-label="Dismiss message"><X size={17} /></button>
  </div>;
  const views = {
    desk: <Desk {...renderProps} />,
    career: <Career {...renderProps} />,
    household: <Household {...renderProps} />,
    campaign: <Campaign {...renderProps} />,
    government: <Governing {...renderProps} />,
    record: <Record state={state} />,
    reference: <Reference />,
  };

  return <>
    <a className="skip" href="#main">Skip to main content</a>
    <header className="topbar">
      <a href="#main" onClick={showWorld} className="brand">
        <span className="brand-icon"><Landmark size={24} strokeWidth={1.55} /></span>
        <span>Office <em>to</em> Oath<small>AN ADMINISTRATIVE LIFE</small></span>
      </a>
      <nav className="mode-switch" aria-label="Game views">
        <button type="button" aria-pressed={mode === 'world'} onClick={showWorld}><Gamepad2 size={17} /> World</button>
        <button type="button" aria-pressed={mode === 'dashboard'} onClick={() => navigate(screen)}><LayoutDashboard size={16} /> Control dashboard</button>
      </nav>
      <div className="topbar-right">
        <span className="save-state" role="status"><span />{status}</span>
        <button className="outline-button" onClick={() => { setNewCareer(false); dialog.current?.showModal(); }}><Archive size={16} /> <span>Save files</span></button>
      </div>
    </header>
    {mode === 'world' ? <World {...renderProps}
      advance={mode => command({ type: 'advance', mode })}
      openDashboard={navigate} selection={worldSelection} select={setWorldSelection}
      titleRef={mainTitle} error={errorNotice} version={version}
    /> : <div className="layout">
      <aside className="sidebar">
        <div className="profile">
          <div className="avatar">{state.profile.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]?.toUpperCase()).join('')}</div>
          <div><strong>{state.profile.name}</strong><small>{jobTitle(state)}</small></div>
        </div>
        <nav aria-label="Career screens">
          {sections.map(({ id, title, icon: Icon }) =>
            <button key={id} onClick={() => navigate(id)} aria-current={screen === id ? 'page' : undefined}
              className={screen === id ? 'nav-button active' : 'nav-button'}><Icon size={19} />{title}</button>)}
        </nav>
        <div className="sidebar-footer">
          <span>World baseline</span>
          <strong>{showDay(startDay)}</strong>
          <button className="text-button" onClick={() => navigate('reference')}>View model and sources</button>
        </div>
      </aside>
      <main id="main" className="main-content">
        <div className="main-topline">
          <div className="location"><MapPin size={16} />{region.home}<span aria-hidden="true">/</span>{role?.agency ?? (state.term ? 'The White House' : 'Between appointments')}</div>
          <time><CalendarDays size={17} />{showDay(state.day)}</time>
        </div>
        {errorNotice}
        {screen === 'desk' ? <div className="hero">
          <div className="hero-image" aria-hidden="true" />
          <div className="hero-copy">
            <span className="hero-label"><span /> {state.term ? 'Executive Office' : 'Career simulation'}</span>
            <h1 ref={mainTitle} tabIndex={-1}>{state.term ? 'The Oval Office' : state.day === startDay ? 'Your first day in office.' : 'Your desk.'}</h1>
            <p>{state.ending ? 'Your career record is ready.' : state.term ? 'Set priorities and work with the institutions that shape them.' : state.position
              ? 'Build a record of public service, one decision at a time.' : 'Plan your next position and keep your household moving.'}</p>
          </div>
        </div> : <h1 className="page-title" ref={mainTitle} tabIndex={-1}>{currentSection.heading}</h1>}
        {state.ending && <section className="ending" role="status"><Flag size={23} />
          <div><h2>{state.ending === 'two terms' ? 'Two full presidential terms' : 'Career complete'}</h2>
            <p>{state.termsCompleted} full terms · {state.elected} elections won · {state.record} service points</p></div>
          {screen !== 'record' && <button className="small-button" onClick={() => navigate('record')}>View career record</button>}
        </section>}
        {screen === 'desk' && <Stats state={state} />}
        {screen !== 'reference' && !state.ending && <div className="time-controls">
          <div><Clock3 size={16} /><span>Simulated time</span></div>
          <button className="secondary-button" disabled={disabled} onClick={() => command({ type: 'advance', mode: 'decision' })}>Next decision</button>
          <button className="primary-button" disabled={disabled} onClick={() => command({ type: 'advance', mode: 'week' })}>Advance one week</button>
        </div>}
        <div className={screen === 'reference' || screen === 'record' ? 'content-grid full' : 'content-grid'}>
          <div className="panels">{views[screen]}</div>
          {screen !== 'reference' && screen !== 'record' && <aside className="panels">
            <Schedule state={state} />
            <Record state={state} compact />
          </aside>}
        </div>
        <footer className="main-footer"><span>Office to Oath</span><span>Early access {version}</span></footer>
      </main>
    </div>}
    <dialog ref={dialog} aria-labelledby="save-title">
      <div className="dialog-heading"><h2 id="save-title">{newCareer ? 'New career' : 'Save files'}</h2>
        <button aria-label="Close save files" className="icon-button" onClick={() => dialog.current?.close()}><X size={20} /></button></div>
      {newCareer ? <form className="new-form" onSubmit={start}>
        <label>Character name<input value={careerName} onChange={event => setCareerName(event.target.value)} maxLength={36} required /></label>
        <label>Starting region<select value={careerRegion} onChange={event => setCareerRegion(event.target.value as Profile['region'])}>
          {pack.regions.map(item => <option key={item.id} value={item.id}>{item.home}</option>)}
        </select></label>
        <label>Replay seed (optional)<input value={careerSeed} onChange={event => setCareerSeed(event.target.value)} maxLength={64} /></label>
        <p>Starting a new career replaces your local save. You can export your current career first.</p>
        <button className="primary-button" disabled={disabled}>Start new career</button>
      </form> : <>
        <p>Your career is saved in this browser after each action.</p>
        <div className="dialog-actions">
          <button className="secondary-button" disabled={disabled || blocked.current} onClick={() => exportCareer(save.current)}><Download size={16} /> Export career</button>
          <button className="secondary-button" disabled={disabled} onClick={() => { dialog.current?.close(); importInput.current?.click(); }}><Upload size={16} /> Import career</button>
          <button className="primary-button" disabled={disabled} onClick={() => setNewCareer(true)}><Plus size={16} /> New career</button>
        </div>
      </>}
    </dialog>
    <dialog ref={confirmDialog} aria-labelledby="confirm-title">
      <div className="dialog-heading"><h2 id="confirm-title">{replaceType === 'retire' ? 'End this career?' : 'Replace your local career?'}</h2></div>
      <p>{replaceType === 'retire' ? 'Retirement ends this run and opens your career record.' : 'The imported file will replace the active career in this browser.'}</p>
      <div className="dialog-actions">
        <button className="secondary-button" onClick={() => confirmDialog.current?.close()}>Cancel</button>
        <button className="primary-button" onClick={confirm}>{replaceType === 'retire' ? 'Retire' : 'Replace career'}</button>
      </div>
    </dialog>
    <input type="file" accept=".json,application/json" hidden ref={importInput} onChange={event => {
      void upload(event.target.files?.[0]);
      event.target.value = '';
    }} />
  </>;
}
