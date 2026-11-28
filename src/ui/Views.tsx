import { useState } from 'react';
import { BriefcaseBusiness, CalendarDays, CircleCheck, Clock3, FileText, LockKeyhole, Search } from 'lucide-react';
import { dayOf, electionDay, electorsMeet, showDay } from '../sim/calendar';
import { pack, regionById, sectorNames, type Sector } from '../sim/content';
import directory from '../sim/directory.json';
import { age, availableActions, jobTitle, office, type Action, type Group, type State } from '../sim/engine';

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
export const money = (cents: number) => dollars.format(cents / 100);
export type Play = (id: string) => void;

export function ActionTile({ action, play, busy }: { action: Action; play: Play; busy: boolean }) {
  return <div className={'action-tile ' + (action.reason ? 'restricted' : '')}>
    <div><strong>{action.title}</strong><p>{action.detail}</p>
      {action.reason && <small className="reason"><LockKeyhole size={13} />{action.reason}</small>}
    </div>
    {action.reason
      ? <span className="locked-icon" aria-hidden="true"><LockKeyhole size={17} /></span>
      : <button className="small-button" disabled={busy} onClick={() => play(action.id)}
          aria-label={action.title}> {action.id.startsWith('apply:') ? 'Apply' : 'Choose'}</button>}
  </div>;
}

export function Actions({ state, group, play, busy, omit = [] }: { state: State; group: Group; play: Play; busy: boolean; omit?: string[] }) {
  const actions = availableActions(state).filter(action => action.group === group && !omit.includes(action.id));
  return <div className="action-list">{actions.map(action => <ActionTile key={action.id} action={action} play={play} busy={busy} />)}</div>;
}

export function Stats({ state }: { state: State }) {
  const items = [
    ['Age', age(state) + ' years', 'Simulated lifetime'],
    ['Household balance', money(state.cash), state.cash >= 0 ? 'Available savings' : 'Household debt'],
    ['Weekly capacity', state.work + ' available', 'Work and personal actions'],
    ['Service record', state.record + ' points', 'Casework and reviews'],
  ];
  return <div className="stats">{items.map(([label, value, detail]) =>
    <div className="stat" key={label}><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>)}</div>;
}

export function caseLabel(file: NonNullable<State['file']>): string {
  return {
    review: 'Awaiting review', request: 'Information needed', waiting: 'Waiting for response',
    recommend: 'Ready for recommendation', approval: 'Awaiting official decision', closed: file.disposition,
  }[file.stage];
}

export function Desk({ state, play, busy }: { state: State; play: Play; busy: boolean }) {
  const role = office(state);
  const file = state.file;
  if (!role || !file) return <section className="panel">
    <div className="panel-heading"><BriefcaseBusiness /><h2>Work queue</h2></div>
    <p>{state.term ? 'Your executive decisions are on the Governing desk.' : 'You’re between jobs. Search for administrative roles on the career board.'}</p>
  </section>;
  return <section className="panel assignment">
    <div className="panel-heading"><FileText /><h2>Current assignment</h2></div>
    <div className="case-header">
      <div><span className="overline">FILE {String(file.number).padStart(3, '0')} · {role.agency}</span>
        <h3>{role.caseName}</h3></div>
      <span className="case-status">{caseLabel(file)}</span>
    </div>
    <p>{file.conflict ? 'Your household has a disclosed connection to this applicant. Refer the file to your supervisor.' : role.record}</p>
    <p className="due"><Clock3 size={15} />{file.followUp ? 'Next scheduled update ' + showDay(file.followUp) : 'Due ' + showDay(file.due)}</p>
    <Actions state={state} group="work" play={play} busy={busy} />
    {file.stage === 'closed' && <p className="closed"><CircleCheck size={16} />The next case is assigned at the start of a new work cycle.</p>}
    {['waiting', 'approval'].includes(file.stage) && <p className="closed"><Clock3 size={16} />Advance time to receive the next update.</p>}
  </section>;
}

export function Career({ state, play, busy }: { state: State; play: Play; busy: boolean }) {
  const [region, setRegion] = useState(state.region);
  const [sector, setSector] = useState<Sector | 'all'>('all');
  const actions = availableActions(state).filter(action => action.group === 'career');
  const openings = actions.filter(action => {
    const [kind, location, field] = action.id.split(':');
    return kind === 'apply' && location === region && (sector === 'all' || sector === field);
  });
  return <>
    <section className="panel">
      <div className="panel-heading"><BriefcaseBusiness /><h2>Career status</h2></div>
      <h3>{jobTitle(state)}</h3>
      <p>{office(state)?.agency ?? 'Your employment record stays with you between jobs.'}</p>
      {state.position?.termEnds && <p className="due"><CalendarDays size={15} />Term appointment ends {showDay(state.position.termEnds)}</p>}
      <p>{state.skills} skill points · {state.record} service points · {Math.floor(state.serviceDays / 365)} years of federal service</p>
      {state.application && <p className="notice">
        {state.application.status === 'offer' ? 'Offer from ' : 'Application under review at '}
        {regionById(state.application.region).offices[state.application.sector].agency}.
        {state.application.status === 'review' && ' Review date ' + showDay(state.application.due) + '.'}
      </p>}
      <div className="action-list">{actions.filter(action => !action.id.startsWith('apply:'))
        .map(action => <ActionTile key={action.id} action={action} play={play} busy={busy} />)}</div>
    </section>
    <section className="panel">
      <div className="panel-heading"><Search /><h2>Administrative vacancies</h2></div>
      <div className="filters">
        <label>Region<select value={region} onChange={e => setRegion(e.target.value)}>
          {pack.regions.map(item => <option value={item.id} key={item.id}>{item.home}</option>)}
        </select></label>
        <label>Sector<select value={sector} onChange={e => setSector(e.target.value as Sector | 'all')}>
          <option value="all">All sectors</option>
          {Object.entries(sectorNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select></label>
      </div>
      <div className="action-list">{openings.map(action => <ActionTile key={action.id} action={action} play={play} busy={busy} />)}</div>
      {!openings.length && <p>The vacancy board is available between presidential terms.</p>}
    </section>
  </>;
}

export function Household({ state, play, busy }: { state: State; play: Play; busy: boolean }) {
  return <section className="panel">
    <div className="panel-heading"><BriefcaseBusiness /><h2>Life outside work</h2></div>
    <p>{regionById(state.region).home} · Age {age(state)} · {money(state.cash)} household balance</p>
    <div className="meters">{[
      ['Health', state.health], ['Energy', state.energy], ['Family support', state.family],
    ].map(([name, value]) => <label key={name}>{name} <strong>{value}/100</strong><meter min={0} max={100} value={value} /></label>)}</div>
    <p>Current caregiving load is {state.care} of 8. Care and recovery use the same weekly capacity as casework.</p>
    <Actions state={state} group="life" play={play} busy={busy} />
  </section>;
}

export function Campaign({ state, play, busy }: { state: State; play: Play; busy: boolean }) {
  return <>
    <section className="panel">
      <div className="panel-heading"><CalendarDays /><h2>Road to the presidency</h2></div>
      <p>{state.termsCompleted} of 2 full terms completed · {state.elected} of 2 elections won · Public trust {state.publicTrust}/100</p>
      {state.campaign && <div className="notice">
        <strong>{state.campaign.year} election cycle</strong>
        <p>{state.campaign.stage === 'nomination' ? 'Party decision on ' + showDay(dayOf(state.campaign.year, 7, 1))
          : state.campaign.stage === 'general' ? 'General election on ' + showDay(electionDay(state.campaign.year))
            : state.campaign.stage === 'electors' ? 'Electors meet on ' + showDay(electorsMeet(state.campaign.year))
              : state.campaign.stage === 'count' ? 'Congress counts the electoral votes on Jan 6.'
              : 'Inauguration on Jan 20.'}</p>
        <p>Campaign preparation {state.campaign.effort}/100 · Funds {state.campaign.funding} · Filing {state.campaign.filed ? 'recorded' : 'pending'}</p>
      </div>}
      <Actions state={state} group="campaign" play={play} busy={busy} />
    </section>
    {state.election && <section className="panel">
      <div className="panel-heading"><FileText /><h2>{state.election.year} election results</h2></div>
      <p>{state.election.player} electors for you · {state.election.rival} for the rival ticket</p>
      {state.election.contingent && <p>House delegation votes for you · {state.election.houseDelegations}</p>}
      <details><summary>State and district totals</summary>
        <ul className="electors">{state.election.states.map(item =>
          <li key={item.code}><strong>{item.code}</strong> {item.player} / {item.total}</li>)}</ul>
      </details>
    </section>}
  </>;
}

export function Governing({ state, play, busy }: { state: State; play: Play; busy: boolean }) {
  return <section className="panel">
    <div className="panel-heading"><BriefcaseBusiness /><h2>Executive desk</h2></div>
    {state.term ? <p>Term ends {showDay(state.term.ends)} · Program funding {state.funding} · Officials confirmed {state.appointments}</p>
      : <p>The executive desk opens at inauguration.</p>}
    {state.budget && <p className="notice">Budget {state.budget.stage === 'presented' ? 'presented for signature or veto' : 'under congressional consideration'} · {showDay(state.budget.due)}</p>}
    {state.policy && <p className="notice">{state.policy.title} · {state.policy.stage} · {state.policy.record} public submissions</p>}
    <Actions state={state} group="government" play={play} busy={busy} />
  </section>;
}

export function Schedule({ state }: { state: State }) {
  const items: { date: number; title: string }[] = [];
  if (state.file && state.file.stage !== 'closed') {
    items.push({ date: state.file.followUp ?? state.file.due, title: state.file.followUp ? 'Assignment update' : 'Assignment deadline' });
  }
  if (state.application?.status === 'review') items.push({ date: state.application.due, title: 'Hiring review' });
  if (state.position?.termEnds) items.push({ date: state.position.termEnds, title: 'Term appointment ends' });
  if (state.term) items.push({ date: state.term.ends, title: 'Presidential term ends' });
  if (state.campaign) {
    const { stage, year } = state.campaign;
    const details = {
      nomination: { date: dayOf(year, 7, 1), title: 'Party nomination' },
      general: { date: electionDay(year), title: 'General election' },
      electors: { date: electorsMeet(year), title: 'Electors meet' },
      count: { date: dayOf(year + 1, 1, 6), title: 'Electoral count' },
      certified: { date: dayOf(year + 1, 1, 20), title: 'Inauguration' },
    };
    items.push(details[stage]);
  }
  return <section className="panel">
    <div className="panel-heading"><CalendarDays /><h2>Upcoming</h2></div>
    {items.length ? <ul className="calendar">{items.sort((a, b) => a.date - b.date).slice(0, 3).map(item =>
      <li key={item.title}><time>{showDay(item.date)}</time><strong>{item.title}</strong></li>)}</ul>
      : <p>Your calendar is clear.</p>}
  </section>;
}

export function Record({ state, compact = false }: { state: State; compact?: boolean }) {
  const [group, setGroup] = useState('all');
  const history = state.events.filter(item => group === 'all' || item.kind === group);
  return <section className="panel">
    <div className="panel-heading"><FileText /><h2>{compact ? 'Recent activity' : 'Career record'}</h2></div>
    {!compact && <label className="record-filter">Show<select value={group} onChange={e => setGroup(e.target.value)}>
      {['all', 'work', 'life', 'world', 'career', 'election', 'government'].map(kind => <option key={kind}>{kind}</option>)}
    </select></label>}
    {history.length ? <ol className="activity">{history.slice(compact ? -4 : undefined).reverse().map((item, index) =>
      <li key={item.date + ':' + index}><small>{showDay(item.date)} · {item.kind}</small><strong>{item.title}</strong><p>{item.detail}</p></li>)}</ol>
      : <p>No entries in this category yet.</p>}
  </section>;
}

export function Reference() {
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const terms = query.trim().toLowerCase();
  const results = directory.filter(item => item.name.toLowerCase().includes(terms)).sort((a, b) => a.name.localeCompare(b.name));
  const titles = new Map(directory.map(item => [item.id, item.name]));
  return <>
    <section className="panel">
      <div className="panel-heading"><FileText /><h2>Model and sources</h2></div>
      <p>U.S. baseline {pack.cutoff}. Subsequent events, characters, salaries, probabilities, and decisions are scenario content. Open an entry to see what the game models.</p>
      <div className="reference-rules">{Object.values(pack.rules).map(rule =>
        <details key={rule.name}>
          <summary>{rule.name}<span>{rule.treatment}</span></summary>
          <p>{rule.jurisdiction}{rule.effectiveFrom ? ' · Effective ' + rule.effectiveFrom : ''}</p>
          <p>{rule.detail}</p>
          <ul>{rule.sources.map(id => <li key={id}><a href={pack.sources[id].url} target="_blank" rel="noreferrer">{pack.sources[id].title}</a></li>)}</ul>
        </details>
      )}</div>
    </section>
    <section className="panel">
      <div className="panel-heading"><Search /><h2>Federal Register directory</h2></div>
      <p>{directory.length} published organization listings. The directory includes historical entries, aliases, and subunits. EPA Regions 3, 5, and 8 have playable grant files.</p>
      <label>Search organizations<input type="search" value={query} onChange={e => { setQuery(e.target.value); setShowAll(false); }} /></label>
      <ul className="directory">{results.slice(0, showAll ? undefined : 16).map(item =>
        <li key={item.id}><a href={'https://www.federalregister.gov/agencies/' + item.slug} target="_blank" rel="noreferrer">{item.name}</a>
          {item.parent_id && <small>{titles.get(item.parent_id)}</small>}</li>)}</ul>
      {!results.length && <p>No organizations match your search.</p>}
      {results.length > 16 && !showAll && <button className="small-button" onClick={() => setShowAll(true)}>Show all {results.length} matches</button>}
    </section>
  </>;
}
