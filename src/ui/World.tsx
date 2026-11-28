import type { CSSProperties, ReactNode, Ref } from 'react';
import {
  Armchair, Banknote, BookOpen, BriefcaseBusiness, Building2, CalendarDays, ClipboardList,
  Clock3, FileText, Flag, FolderOpen, Heart, House, Landmark, MapPin, Users, type LucideIcon,
} from 'lucide-react';
import workplace from '../assets/world/workplace.webp';
import home from '../assets/world/home.webp';
import civicHall from '../assets/world/civic-hall.webp';
import executiveOffice from '../assets/world/executive-office.webp';
import avatar from '../assets/world/avatar.webp';
import { showDay } from '../sim/calendar';
import { regionById } from '../sim/content';
import { availableActions, jobTitle, office, type State } from '../sim/engine';
import { ActionTile, caseLabel, money, type Play } from './Views';
import './world.css';

type Screen = 'desk' | 'career' | 'household' | 'campaign' | 'government' | 'record';
type Place = 'workplace' | 'home' | 'civic' | 'executive';
export type WorldSelection = { place: Place; station: number };
type Point = readonly [number, number];
type Station = {
  name: string;
  icon: LucideIcon;
  marker: Point;
  stand: Point;
  actions: readonly string[];
  dashboard: Screen;
  idle: string;
};
type Scene = {
  label: string;
  icon: LucideIcon;
  artwork: string;
  description: string;
  stations: [Station, Station, Station];
};

const scenes: Record<Place, Scene> = {
  workplace: {
    label: 'Workplace', icon: Building2, artwork: workplace,
    description: 'An administrative office with a wooden casework desk, records shelves and a supervisor’s desk under tall windows.',
    stations: [
      { name: 'Casework desk', icon: FileText, marker: [32, 57], stand: [50, 82],
        actions: ['review', 'request', 'recommend'], dashboard: 'desk', idle: 'The file will return to your desk when the next update arrives.' },
      { name: 'Records', icon: FolderOpen, marker: [23, 31], stand: [39, 54],
        actions: [], dashboard: 'record', idle: 'Open your career record to see previous decisions and service credit.' },
      { name: 'Supervisor’s office', icon: Users, marker: [71, 43], stand: [77, 71],
        actions: ['recuse', 'decide'], dashboard: 'desk', idle: 'Your supervisor handles referrals and independent decisions.' },
    ],
  },
  home: {
    label: 'Home', icon: House, artwork: home,
    description: 'An apartment with a terracotta sofa, a study desk by the window and a dining table.',
    stations: [
      { name: 'Dining table', icon: Heart, marker: [77, 38], stand: [64, 67], actions: ['family'],
        dashboard: 'household', idle: 'Check in with your household and see what needs your time.' },
      { name: 'Living room', icon: Armchair, marker: [24, 43], stand: [39, 74], actions: ['rest'],
        dashboard: 'household', idle: 'Your household and health records are available on the dashboard.' },
      { name: 'Study desk', icon: BookOpen, marker: [52, 31], stand: [48, 57], actions: ['train'],
        dashboard: 'household', idle: 'Review your skills and weekly capacity on the dashboard.' },
    ],
  },
  civic: {
    label: 'Civic hall', icon: Landmark, artwork: civicHall,
    description: 'A municipal hall with hiring counters, a public notice board and an elevated meeting space.',
    stations: [
      { name: 'Hiring counter', icon: BriefcaseBusiness, marker: [25, 52], stand: [43, 77],
        actions: ['accept', 'decline', 'apply'], dashboard: 'career', idle: 'Check the career board for pending applications and roles in other regions.' },
      { name: 'Notice board', icon: ClipboardList, marker: [48, 28], stand: [54, 59],
        actions: ['promote', 'appointment'], dashboard: 'career', idle: 'Review your career and the opportunities associated with your position.' },
      { name: 'Community forum', icon: Flag, marker: [75, 32], stand: [67, 60],
        actions: ['run', 'file', 'platform', 'coalition', 'visit'], dashboard: 'campaign', idle: 'Review your campaign and the current election schedule.' },
    ],
  },
  executive: {
    label: 'Executive office', icon: Flag, artwork: executiveOffice,
    description: 'An executive office with an ornate desk, a briefing table and a meeting area.',
    stations: [
      { name: 'President’s desk', icon: Landmark, marker: [73, 40], stand: [74, 69], actions: ['budget', 'sign', 'veto'],
        dashboard: 'government', idle: 'Review the status of bills and program funding.' },
      { name: 'Briefing table', icon: ClipboardList, marker: [24, 67], stand: [45, 83], actions: ['policy'],
        dashboard: 'government', idle: 'See the current agency docket and its next milestone.' },
      { name: 'Meeting area', icon: Users, marker: [28, 43], stand: [44, 63], actions: ['nominate'],
        dashboard: 'government', idle: 'Review nominations and confirmations.' },
    ],
  },
};

const locationOrder: Place[] = ['workplace', 'home', 'civic', 'executive'];

function point([x, y]: Point): CSSProperties {
  return { left: x + '%', top: y + '%' };
}

function StationDetails({ state, place, station }: { state: State; place: Place; station: Station }) {
  const { file } = state;
  const role = office(state);
  if (place === 'workplace' && role && file && station.dashboard === 'desk') {
    return <div className="world-file" aria-live="polite">
      <span className="world-meta">File {String(file.number).padStart(3, '0')}</span>
      <h3>{role.caseName}</h3>
      <div className="world-file-status">
        <span className="world-status-tag">{file.stage === 'closed' ? 'Case closed' : caseLabel(file)}</span>
        {file.stage === 'closed' ? <span>{caseLabel(file)}</span> : <span>
          {file.followUp ? 'Update ' + showDay(file.followUp) : 'Due ' + showDay(file.due)}
        </span>}
      </div>
    </div>;
  }
  if (place === 'home') {
    return <p className="world-station-detail">Energy {state.energy}/100 · Family support {state.family}/100 · Care load {state.care}/8</p>;
  }
  if (station.name === 'Hiring counter' && state.application) {
    const employer = regionById(state.application.region).offices[state.application.sector].agency;
    return <p className="world-station-detail">{state.application.status === 'offer'
      ? 'Offer received from ' + employer + '.'
      : 'Application under review at ' + employer + '. Review date ' + showDay(state.application.due) + '.'}</p>;
  }
  if (station.dashboard === 'campaign' && state.campaign) {
    return <p className="world-station-detail">{state.campaign.year} election cycle · Campaign funds {state.campaign.funding}</p>;
  }
  if (place === 'executive') {
    if (station.name === 'Briefing table' && state.policy) {
      return <p className="world-station-detail">{state.policy.title} · {state.policy.stage}</p>;
    }
    if (station.name === 'President’s desk' && state.budget) {
      return <p className="world-station-detail">Budget {state.budget.stage === 'presented' ? 'awaiting your response' : 'under congressional consideration'}.</p>;
    }
    return <p className="world-station-detail">Program funding {state.funding} · Confirmed officials {state.appointments}</p>;
  }
  return null;
}

type WorldProps = {
  state: State;
  busy: boolean;
  play: Play;
  advance: (mode: 'week' | 'decision') => void;
  openDashboard: (section: Screen) => void;
  selection: WorldSelection | undefined;
  select: (selection: WorldSelection) => void;
  titleRef: Ref<HTMLHeadingElement>;
  error: ReactNode;
  version: string;
};

export function World({ state, busy, play, advance, openDashboard, selection, select, titleRef, error, version }: WorldProps) {
  const options = locationOrder.filter(place =>
    (place !== 'workplace' || state.position) && (place !== 'executive' || state.term));
  const preferred: Place = state.term ? 'executive' : state.position ? 'workplace' : 'civic';
  const place = selection && options.includes(selection.place) ? selection.place : preferred;
  const scene = scenes[place];
  const stationIndex = place === selection?.place ? selection.station : 0;
  const station = scene.stations[stationIndex];
  const role = office(state);
  const region = regionById(state.region);
  const title = place === 'workplace' ? (role?.agency ?? scene.label) : place === 'home'
    ? 'Your apartment' : place === 'executive' ? 'The Oval Office' : 'Civic hall';
  const location = place === 'executive' ? 'Washington, DC' : region.home;
  const latest = state.events.at(-1);
  const actions = availableActions(state).filter(action => {
    const [kind, region] = action.id.split(':');
    return station.actions.includes(kind) && (kind !== 'apply' || region === state.region);
  });
  const waiting = place === 'workplace' && station.dashboard === 'desk'
    && !!state.file && ['waiting', 'approval'].includes(state.file.stage);
  const closed = place === 'workplace' && station.dashboard === 'desk' && state.file?.stage === 'closed';
  const emptyMessage = state.ending ? 'This career has ended. You can review its history on the dashboard.'
    : closed ? 'The next case is assigned at the start of a new work cycle.'
      : waiting ? 'Advance to the next decision to receive the update.' : station.idle;

  return <main id="main" className="world-main">
    <div className="world-shell">
      <div className="world-heading">
        <div>
          <div className="world-location"><MapPin size={15} />{location}<span />{scene.label}</div>
          <h1 ref={titleRef} tabIndex={-1}>{title}</h1>
        </div>
        <div className="world-date"><CalendarDays size={19} /><div><span>Simulation date</span><time>{showDay(state.day)}</time></div></div>
      </div>
      {error}
      {state.ending && <div className="world-ending" role="status">
        <Flag size={19} /><span>{state.ending === 'two terms' ? 'Two full presidential terms completed' : 'Career complete'}</span>
        <button className="world-text-button" onClick={() => openDashboard('record')}>View career record</button>
      </div>}
      <div className="world-grid">
        <section className="world-map" aria-label="World locations">
          <nav className="world-travel" aria-label="Travel to a location">
            {options.map(id => {
              const { label, icon: Icon } = scenes[id];
              return <button key={id} type="button" aria-pressed={id === place} onClick={() => {
                if (id !== place) select({ place: id, station: 0 });
              }}><Icon size={17} />{label}</button>;
            })}
          </nav>
          <div className="world-art" key={place}>
            <img className="world-environment" src={scene.artwork} alt={scene.description} width="1536" height="1024" />
            <div className="world-character" style={point(station.stand)} aria-hidden="true">
              <img src={avatar} alt="" width="213" height="320" />
            </div>
            {scene.stations.map(({ name, icon: Icon, marker }, index) => <button
              type="button" className="world-pin" style={point(marker)} key={name}
              aria-pressed={index === stationIndex} aria-label={name}
              onClick={() => select({ place, station: index })}>
              <Icon size={17} /><span>{name}</span>
            </button>)}
          </div>
          <div className="world-map-caption">
            <div className="world-player"><img src={avatar} alt="" width="213" height="320" /><div>
              <strong>{state.profile.name}</strong><span>{jobTitle(state)}</span>
            </div></div>
            <div className="world-metrics">
              <span><Clock3 size={16} /><span>Weekly capacity</span><strong>{state.work} / 3</strong></span>
              <span><Banknote size={18} /><span>Household</span><strong>{money(state.cash)}</strong></span>
            </div>
          </div>
        </section>
        <aside className="world-side" aria-label="Station and time controls">
          <section className="world-console" aria-labelledby="station-title">
            <div className="world-station-title"><span className="world-station-icon"><station.icon size={22} /></span><div>
              <span className="world-meta">Selected station</span>
              <h2 id="station-title">{station.name}</h2>
            </div></div>
            <StationDetails state={state} place={place} station={station} />
            {actions.length > 0 && <div className="action-list world-decisions">{actions.map(action =>
              <ActionTile key={action.id} action={action} play={play} busy={busy} />)}</div>}
            {(!actions.length || waiting) && <p className="world-idle">{emptyMessage}</p>}
            <button type="button" className="world-text-button" onClick={() => openDashboard(station.dashboard)}>View in dashboard</button>
          </section>
          {!state.ending && <section className="world-console world-clock" aria-labelledby="world-clock-title">
            <h2 id="world-clock-title"><Clock3 size={17} />Advance time</h2>
            <div className="world-time-controls">
              <button type="button" disabled={busy} className="world-time-primary" onClick={() => advance('decision')}>Next decision</button>
              <button type="button" disabled={busy} className="world-time-secondary" onClick={() => advance('week')}>Advance one week</button>
            </div>
          </section>}
          {latest && <section className="world-activity" aria-label="Latest activity">
            <span className="world-meta">Latest activity</span>
            <strong>{latest.title}</strong>
            <p>{latest.detail}</p>
          </section>}
        </aside>
      </div>
      <footer className="world-footer"><span>Office to Oath</span><span>Early access {version}</span></footer>
    </div>
  </main>;
}
