import { z } from 'zod';
import { dayOf, electionDay, electorsMeet, nextCampaignYear, parseDay, presentmentDeadline, showDay, yearOf } from './calendar';
import { pack, regionById, sectorNames, sectors, type Sector } from './content';
import { elect, type ElectionResult } from './elections';
import { draw } from './random';

export const engineVersion = '1';
export const startDay = parseDay(pack.cutoff);
export const profileSchema = z.object({
  name: z.string().trim().min(1).max(36),
  seed: z.string().trim().min(1).max(64),
  region: z.enum(['philadelphia', 'chicago', 'denver']),
  naturalBorn: z.boolean(),
  residenceAtStart: z.number().int().min(0).max(22),
});
export const commandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('act'), id: z.string().max(80) }),
  z.object({ type: z.literal('advance'), mode: z.enum(['week', 'decision']) }),
]);
export type Profile = z.infer<typeof profileSchema>;
export type Command = z.infer<typeof commandSchema>;
type Position = { region: string; sector: Sector; level: number; started: number; termEnds: number | null };
type FileStage = 'review' | 'request' | 'waiting' | 'recommend' | 'approval' | 'closed';
type File = { number: number; opened: number; stage: FileStage; due: number; followUp: number | null; conflict: boolean; disposition: string };
type EventKind = 'work' | 'life' | 'world' | 'career' | 'election' | 'government';
export type Event = { date: number; kind: EventKind; title: string; detail: string };
type Application = { region: string; sector: Sector; due: number; level: number; status: 'review' | 'offer' };
type Campaign = {
  year: number;
  stage: 'nomination' | 'general' | 'electors' | 'count' | 'certified';
  effort: number;
  filed: boolean;
  funding: number;
  emphasis: string;
};
type Term = { starts: number; ends: number };
type Policy = { stage: 'notice' | 'comment' | 'review' | 'final' | 'litigation' | 'remand' | 'effective'; due: number; record: number; title: string };
type Budget = { stage: 'congress' | 'presented'; due: number; amount: number };
export type State = {
  profile: Profile;
  day: number;
  region: string;
  position: Position | null;
  file: File | null;
  fileCount: number;
  application: Application | null;
  events: Event[];
  skills: number;
  record: number;
  serviceDays: number;
  lastMilestone: number;
  cash: number;
  health: number;
  energy: number;
  care: number;
  family: number;
  work: number;
  publicTrust: number;
  funding: number;
  campaign: Campaign | null;
  lastCampaign: number;
  election: ElectionResult | null;
  elected: number;
  term: Term | null;
  termsCompleted: number;
  policy: Policy | null;
  budget: Budget | null;
  appointments: number;
  ending: 'two terms' | 'retired' | 'died' | null;
};
export type Group = 'work' | 'career' | 'life' | 'campaign' | 'government';
export type Action = { id: string; group: Group; title: string; detail: string; reason?: string };

const clamp = (value: number, max = 100) => Math.max(0, Math.min(max, value));
const elapsedYears = (state: State) => {
  const year = yearOf(state.day);
  const [, month, day] = pack.cutoff.split('-').map(Number);
  return year - yearOf(startDay) - Number(state.day < dayOf(year, month, day));
};
export const age = (state: State) => 22 + elapsedYears(state);

export function office(state: State) {
  const position = state.position;
  return position ? regionById(position.region).offices[position.sector] : null;
}

export function jobTitle(state: State): string {
  if (state.term) return 'President of the United States';
  const role = office(state);
  if (!role || !state.position) return state.campaign ? 'Presidential candidate' : 'Between appointments';
  if (state.position.level === 3) return 'Political appointee · Agency leadership';
  if (state.position.level === 2) return state.position.sector === 'federal' ? 'Senior program executive' : 'Program manager';
  return state.position.level === 1 ? role.senior : role.junior;
}

function event(state: State, kind: EventKind, title: string, detail: string): void {
  state.events.push({ date: state.day, kind, title, detail });
}

function openFile(state: State, conflict = false): void {
  const role = office(state);
  if (!role) return;
  state.fileCount += 1;
  state.file = { number: state.fileCount, opened: state.day, stage: 'review', due: state.day + 28, followUp: null, conflict, disposition: '' };
  event(state, 'work', role.caseName, conflict
    ? 'Your household has a disclosed connection to this applicant. Refer the file to your supervisor.'
    : 'A new case landed in your inbox. Review the record before the deadline.');
}

export function createCampaign(input: Profile): State {
  const profile = profileSchema.parse(input);
  const state: State = {
    profile, day: startDay, region: profile.region,
    position: { region: profile.region, sector: 'federal', level: 0, started: startDay, termEnds: startDay + 3 * 364 },
    file: null, fileCount: 0, application: null, events: [], skills: 1, record: 0, serviceDays: 0, lastMilestone: 0,
    cash: 450_000, health: 90, energy: 80, care: 1, family: 76, work: 3, publicTrust: 22, funding: 6,
    campaign: null, lastCampaign: 0, election: null, elected: 0, term: null, termsCompleted: 0,
    policy: null, budget: null, appointments: 0, ending: null,
  };
  event(state, 'career', 'First day in public service', 'You joined ' + office(state)?.agency + ' on a term-funded assignment.');
  openFile(state);
  return state;
}

function candidateReason(state: State): string | undefined {
  if (state.campaign) return 'A campaign is already underway.';
  if (state.elected >= 2) return 'You have already been elected President twice.';
  if (!state.profile.naturalBorn) return 'The Constitution requires a natural-born U.S. citizen.';
  if (age(state) < 35) return 'Reach age 35 to unlock this scenario’s candidacy action.';
  if (state.profile.residenceAtStart + elapsedYears(state) < 14) return 'You need 14 years of U.S. residence.';
  if (state.position?.sector === 'federal') return 'Leave covered federal employment before entering this partisan race.';
  if (nextCampaignYear(state.day) <= state.lastCampaign) return 'Wait for the next election cycle.';
}

export function availableActions(state: State): Action[] {
  if (state.ending) return [];
  const actions: Action[] = [];
  const add = (group: Group, id: string, title: string, detail: string, reason?: string) =>
    actions.push({ id, group, title, detail, reason });
  const effort = state.work < 1 ? 'Advance time to restore your weekly capacity.' : undefined;
  const role = office(state);
  const file = state.file;
  if (role && file) {
    const fileBlock = file.conflict ? 'Disclose the conflict and refer this file to your supervisor.' : effort;
    const workOptions: [FileStage, string, string, string][] = [
      ['review', 'review', 'Review the file', role.record],
      ['request', 'request', 'Request missing information', role.missing],
      ['recommend', 'recommend', 'Submit a recommendation', role.recommendation],
    ];
    for (const [stage, id, title, detail] of workOptions) {
      if (file.stage === stage) add('work', id, title, detail, fileBlock);
    }
    if (file.conflict && file.stage !== 'closed') {
      add('work', 'recuse', 'Disclose and reassign', 'Send the file and your disclosure to your supervisor.', effort);
    }
    if (file.stage !== 'closed') {
      add('work', 'decide', 'Issue the final decision', 'Decision authority · ' + role.approver, 'This position prepares the record. The designated official issues the decision.');
    }
  }
  if (state.position && !state.term) {
    const { started, level, sector } = state.position;
    if (level < 2) add('career', 'promote', 'Request a promotion review', 'Use your tenure, skills, and record to qualify for the next job level.',
      state.day - started < 364 ? 'Complete one year in your current level.'
        : state.record < (level + 1) * 3 ? 'Complete more cases to strengthen your record.'
          : state.skills < (level + 1) * 3 ? 'Build more skills through training.' : effort);
    if (sector === 'federal' && level === 2) {
      add('career', 'appointment', 'Seek an agency appointment', 'An independent administration considers your public-service record.',
        state.record < 12 ? 'Build a record of at least 12 completed cases.' : state.day - state.lastMilestone < 182 ? 'Wait six months after your last leadership review.' : effort);
    }
    add('career', 'resign', 'Leave this position', 'Keep your experience and start looking for your next role.');
  }
  if (!state.term) {
    if (state.application?.status === 'offer') {
      add('career', 'accept', 'Accept the offer', 'Start the new position and relocate if needed.',
        state.campaign && state.application.sector === 'federal' ? 'This federal role is incompatible with your active partisan candidacy.' : undefined);
      add('career', 'decline', 'Decline the offer', 'Keep your current plans and reopen your job search.');
    }
    for (const region of pack.regions) {
      for (const sector of sectors) {
        const opening = region.offices[sector];
        const sameOffice = region.id === state.position?.region && sector === state.position?.sector;
        const reason = sameOffice ? 'You already work in this office.'
          : state.application ? 'Finish your outstanding application first.'
            : state.campaign && sector === 'federal' ? 'This federal role is incompatible with your active partisan candidacy.'
              : state.skills < (sector === 'federal' || sector === 'state' ? 1 : 0) ? 'Meet the minimum skills requirement.' : effort;
        add('career', ['apply', region.id, sector].join(':'), opening.junior, sectorNames[sector] + ' · ' + opening.agency + ' · ' + region.home, reason);
      }
    }
  }
  add('life', 'train', 'Build a professional skill', 'Use weekly capacity to improve your qualifications.', effort);
  add('life', 'family', 'Spend time with family', 'Attend to care needs and strengthen household support.', effort);
  add('life', 'rest', 'Take time to recover', 'Restore energy and improve your health.', effort);
  add('life', 'retire', state.term ? 'Resign the presidency and retire' : 'Retire from public life', 'End the campaign and view your career record.');

  const reason = candidateReason(state);
  add('campaign', 'run', state.term ? 'Run for reelection' : 'Enter a presidential race',
    'Open your campaign for ' + nextCampaignYear(state.day) + '.', reason);
  if (state.campaign && (state.campaign.stage === 'nomination' || state.campaign.stage === 'general')) {
    if (!state.campaign.filed) add('campaign', 'file', 'Record your campaign filing', 'Record the committee and statement of candidacy in this campaign.', effort);
    add('campaign', 'platform', 'Develop your platform', 'Bring your work record and national priorities into the debate.', effort);
    add('campaign', 'coalition', 'Build a coalition', 'Win support and raise funds for the campaign.', effort);
    for (const target of ['PA', 'IL', 'CO']) {
      add('campaign', 'visit:' + target, 'Campaign in ' + target, 'Spend 15 campaign funds and focus on this state.',
        !state.campaign.filed ? 'Record the campaign filing first.' : state.campaign.funding < 15 ? 'Raise additional campaign funds.' : effort);
    }
  }
  if (state.term) {
    add('government', 'budget', 'Submit a budget request', 'Ask Congress for more program funding.', state.budget ? 'An appropriations request is already pending.' : effort);
    if (state.budget?.stage === 'presented') {
      add('government', 'sign', 'Sign the appropriations bill', 'Enact the bill and make the appropriation available.', effort);
      add('government', 'veto', 'Veto the bill', 'Return the bill to Congress with objections.', effort);
    }
    add('government', 'policy', 'Set an agency policy priority', 'Ask the agency to initiate a rulemaking where it has delegated authority.',
      state.policy && !['effective', 'remand'].includes(state.policy.stage) ? 'The agency has an active docket.' : effort);
    add('government', 'nominate', 'Submit an agency nomination', 'Send a nominee to the Senate for its independent consideration.',
      state.day - state.lastMilestone < 91 ? 'The next appointment review opens in three months.' : effort);
  }
  return actions;
}

function useCapacity(state: State): void {
  state.work -= 1;
  state.energy = clamp(state.energy - 5);
}

function applyAction(state: State, id: string): void {
  const [action, location, sector] = id.split(':');
  if (!['resign', 'retire', 'accept', 'decline', 'run'].includes(action)) useCapacity(state);
  const file = state.file;
  switch (action) {
    case 'review':
      file!.stage = 'request';
      event(state, 'work', 'Record reviewed', office(state)!.record);
      break;
    case 'request':
      file!.stage = 'waiting';
      file!.followUp = state.day + 7 + Math.floor(draw(state.profile.seed, 'applicant', file!.number) * 7);
      event(state, 'work', 'Information requested', office(state)!.missing);
      break;
    case 'recommend':
      file!.stage = 'approval';
      file!.followUp = state.day + 7;
      event(state, 'work', 'Recommendation submitted', 'The decision now belongs to the ' + office(state)!.approver + '.');
      break;
    case 'recuse':
      file!.conflict = false;
      file!.stage = 'closed';
      file!.disposition = 'Reassigned';
      event(state, 'work', 'File reassigned', 'Your supervisor routed the case to another analyst after your disclosure.');
      break;
    case 'promote':
      state.position!.level += 1;
      state.position!.started = state.day;
      event(state, 'career', 'Promotion approved', 'You are now a ' + jobTitle(state) + '.');
      break;
    case 'appointment': {
      state.lastMilestone = state.day;
      const selected = draw(state.profile.seed, 'appointment', state.day) < Math.min(0.85, 0.35 + state.record / 100);
      if (selected) {
        state.position!.level = 3;
        state.position!.started = state.day;
        state.position!.termEnds = null;
        state.publicTrust = clamp(state.publicTrust + 12);
      }
      event(state, 'career', selected ? 'Agency appointment offered' : 'Another candidate selected', 'The administration made its own selection after reviewing your record.');
      break;
    }
    case 'resign':
      event(state, 'career', 'Position left voluntarily', 'You left ' + office(state)!.agency + ' with your work record intact.');
      state.position = null;
      state.file = null;
      break;
    case 'apply':
      state.application = { region: location, sector: sector as Sector, due: state.day + 21, level: state.record >= 6 && state.skills >= 4 ? 1 : 0, status: 'review' };
      event(state, 'career', 'Application submitted', 'The hiring office at ' + regionById(location).offices[sector as Sector].agency + ' will review your application.');
      break;
    case 'accept': {
      const offer = state.application!;
      const relocation = offer.region !== state.region;
      if (relocation) {
        state.cash -= 180_000;
        state.energy = clamp(state.energy - 10);
      }
      state.region = offer.region;
      state.position = { region: offer.region, sector: offer.sector, level: offer.level, started: state.day, termEnds: null };
      state.application = null;
      event(state, 'career', 'New appointment', jobTitle(state) + ' at ' + office(state)!.agency + (relocation ? '. Your household relocated.' : '.'));
      openFile(state);
      break;
    }
    case 'decline':
      state.application = null;
      event(state, 'career', 'Offer declined', 'Your career search is open again.');
      break;
    case 'train':
      state.skills = clamp(state.skills + 1, 24);
      break;
    case 'family':
      state.family = clamp(state.family + 9);
      state.care = clamp(state.care - 1, 8);
      break;
    case 'rest':
      state.energy = clamp(state.energy + 23);
      state.health = clamp(state.health + 4);
      break;
    case 'retire':
      if (state.term) {
        state.term = null;
        event(state, 'government', 'Presidential resignation', 'The uncompleted term passes to the constitutional successor.');
      }
      state.ending = 'retired';
      event(state, 'life', 'Retired from public life', 'Your career record is ready to review.');
      break;
    case 'run':
      state.lastCampaign = nextCampaignYear(state.day);
      state.campaign = { year: state.lastCampaign, stage: 'nomination', effort: 0, filed: false, funding: 20, emphasis: '' };
      event(state, 'election', 'Presidential campaign opened', 'Nomination is scheduled for July ' + state.lastCampaign + '. Build support and record your filing.');
      break;
    case 'file':
      state.campaign!.filed = true;
      event(state, 'election', 'Campaign filing recorded', 'Your committee and candidacy filing are recorded in this scenario.');
      break;
    case 'platform':
      state.campaign!.effort = clamp(state.campaign!.effort + 5);
      break;
    case 'coalition':
      state.campaign!.effort = clamp(state.campaign!.effort + 4);
      state.campaign!.funding = clamp(state.campaign!.funding + 15, 150);
      break;
    case 'visit':
      state.campaign!.funding -= 15;
      state.campaign!.emphasis = location;
      state.campaign!.effort = clamp(state.campaign!.effort + 3);
      break;
    case 'budget':
      state.budget = { stage: 'congress', due: state.day + 56, amount: 0 };
      event(state, 'government', 'Budget request sent', 'Congress will consider the request. Current appropriations remain in place.');
      break;
    case 'sign':
      state.funding += state.budget!.amount;
      state.budget = null;
      state.publicTrust = clamp(state.publicTrust + 3);
      event(state, 'government', 'Appropriations bill signed', 'The enacted appropriation increases available program funding.');
      break;
    case 'veto':
      state.budget = null;
      event(state, 'government', 'Appropriations bill vetoed', 'The simulated Congress lets this bill lapse. Program funding remains unchanged.');
      break;
    case 'policy':
      state.policy = { stage: 'notice', due: state.day + 28, record: 0, title: 'Agency grant reporting rule' };
      event(state, 'government', 'Agency begins a rulemaking', 'The agency agreed to consider a reporting change under its modeled authority.');
      break;
    case 'nominate': {
      state.lastMilestone = state.day;
      const confirmed = draw(state.profile.seed, 'senate', state.day) < 0.6;
      if (confirmed) state.appointments += 1;
      event(state, 'government', confirmed ? 'Senate confirms the nominee' : 'Senate withholds confirmation', 'The Senate exercised independent judgment on the nomination.');
      break;
    }
    default:
      throw new Error('Unhandled action: ' + id);
  }
}

function workplace(state: State): void {
  const position = state.position;
  if (!position) return;
  const file = state.file;
  state.serviceDays += Number(position.sector === 'federal');
  if (position.termEnds === state.day) {
    const extendsProject = state.record >= 4 && state.funding >= 5
      && draw(state.profile.seed, 'project-renewal', state.day) >= 0.64;
    if (extendsProject) {
      position.termEnds = null;
      event(state, 'career', 'Position renewed', 'Your office retained the program and renewed your assignment.');
    } else {
      state.position = null;
      state.file = null;
      event(state, 'career', 'Your term appointment ended', 'The project appointment reached the end of its term. Your career record, household, and job search continue.');
      return;
    }
  }
  if (file?.stage === 'waiting' && file.followUp === state.day) {
    file.stage = 'recommend';
    file.due = Math.max(file.due, state.day + 7);
    event(state, 'work', 'Applicant response received', 'The record is ready for your recommendation.');
  }
  if (file?.stage === 'approval' && file.followUp === state.day) {
    const accepted = draw(state.profile.seed, 'reviewing-official', file.number) < Math.min(0.97, 0.72 + state.skills * 0.018);
    file.stage = 'closed';
    file.disposition = accepted ? 'Approved' : 'Returned with findings';
    state.record += accepted ? 2 : 1;
    state.publicTrust = clamp(state.publicTrust + Number(accepted));
    event(state, 'work', file.disposition, 'The ' + office(state)!.approver + ' reviewed the submitted record and issued a decision.');
  }
  if (file && state.day >= file.due && ['review', 'request', 'recommend'].includes(file.stage)) {
    file.stage = 'closed';
    file.disposition = 'Deadline passed';
    event(state, 'work', 'Case deadline passed', 'The office closed your assignment when its deadline passed.');
  }
  if (file?.stage === 'closed' && state.day >= file.opened + 84) {
    openFile(state, draw(state.profile.seed, 'case-conflict', state.fileCount + 1) < 0.14);
  }
}

function household(state: State, week: number): void {
  const position = state.position;
  const pay = state.term ? 400_000 : position ? office(state)!.pay + position.level * 13_500 : 0;
  const region = regionById(state.region);
  const expenses = region.housing * 12 + 13_800 + state.care * 1_800;
  state.cash += Math.floor((pay * 0.78 - expenses) * 100 / 52);
  const debt = state.cash < -500_000;
  state.family = clamp(state.family - Number(state.care >= 3) - Number(debt));
  state.energy = clamp(state.energy + 10 - state.care);
  state.work = state.energy < 35 || state.health < 35 ? 2 : 3;
  if (week % 26 === 0) {
    const incident = draw(state.profile.seed, 'household', week);
    if (incident < 0.42) {
      state.care = clamp(state.care + 1, 8);
      state.family = clamp(state.family - 5);
      event(state, 'life', 'Care responsibilities increased', 'A family member needs more support. Your household now has less time and more expenses.');
    } else if (incident < 0.66) {
      state.cash -= 80_000;
      event(state, 'life', 'Unexpected household expense', 'An urgent repair cost $800.');
    } else {
      state.care = clamp(state.care - 1, 8);
      event(state, 'life', 'Family support arrived', 'A relative offered regular help with caregiving.');
    }
    const incidentWorld = draw(state.profile.seed, 'world', week);
    if (incidentWorld < 0.25) {
      state.cash -= 25_000;
      event(state, 'world', 'Global supply disruption', 'Delayed shipments and higher prices added $250 to household costs.');
    } else if (incidentWorld < 0.54) {
      state.funding = Math.max(0, state.funding - 1);
      event(state, 'world', 'Congress reduced program funding', 'A smaller appropriation increases pressure on term-funded projects.');
    } else if (incidentWorld < 0.77) {
      state.work = Math.max(0, state.work - 1);
      event(state, 'world', 'Local service disruption', 'A regional emergency took up some of your available time this week.');
    } else {
      state.funding += 1;
      event(state, 'world', 'Congress increased program funding', 'The appropriation eased pressure on term-funded projects.');
    }
  }
  if (week % 52 === 0 && position?.sector === 'private'
    && draw(state.profile.seed, 'employer-contraction', week) < 0.12) {
    event(state, 'career', 'Laid off', 'Your private employer lost a contract and eliminated this role. Your work history and job applications remain available.');
    state.position = null;
    state.file = null;
  }
  if (week % 52 === 0 && age(state) >= 52) {
    state.health = clamp(state.health - Math.floor((age(state) - 48) / 8) - Number(debt));
    const mortalityRisk = Math.max(0, age(state) - 68) * 0.005 + (100 - state.health) * 0.0007;
    if (age(state) >= 94 || draw(state.profile.seed, 'mortality', week) < mortalityRisk) {
      state.term = null;
      state.ending = 'died';
      event(state, 'life', 'End of a lifetime', 'Your final career record includes all completed appointments and elected terms.');
    }
  }
}

function elections(state: State): void {
  const campaign = state.campaign;
  if (state.term?.ends === state.day) {
    state.termsCompleted += 1;
    state.term = null;
    event(state, 'government', 'Full elected term completed', 'Completed terms: ' + state.termsCompleted + ' of 2.');
    if (state.termsCompleted === 2) {
      state.ending = 'two terms';
      return;
    }
  }
  if (!campaign) return;
  const strength = campaign.effort * 0.72 + state.publicTrust * 0.48 + (state.term ? 5 : 0);
  if (campaign.stage === 'nomination' && state.day >= dayOf(campaign.year, 7, 1)) {
    const threshold = 28 + Math.floor(draw(state.profile.seed, 'nomination', campaign.year) * 18);
    if (!campaign.filed || strength < threshold) {
      state.campaign = null;
      event(state, 'election', 'Nomination lost', campaign.filed ? 'The party selected another nominee. Your life and career continue.' : 'Your campaign filing was never recorded.');
      return;
    }
    campaign.stage = 'general';
    event(state, 'election', 'Party nomination secured', 'The general election is on ' + showDay(electionDay(campaign.year)) + '.');
  }
  if (campaign.stage === 'general' && state.day === electionDay(campaign.year)) {
    state.election = elect(state.profile.seed, campaign.year, strength, campaign.emphasis);
    campaign.stage = 'electors';
    event(state, 'election', 'General election results', 'Projected electors: ' + state.election.player + ' for you, ' + state.election.rival + ' for your rival.');
  }
  if (campaign.stage === 'electors' && state.day === electorsMeet(campaign.year)) {
    campaign.stage = 'count';
    event(state, 'election', 'Electors cast their votes', 'Electors voted in their jurisdictions. The certificates go to Congress for counting.');
  }
  if (campaign.stage === 'count' && state.day === dayOf(campaign.year + 1, 1, 6)) {
    if (!state.election!.winner) {
      state.campaign = null;
      if (state.election!.houseDelegations === 25) {
        event(state, 'election', 'House vote unresolved', 'Neither ticket won a majority of state delegations in this simulated round. You did not secure the presidency.');
      } else {
        event(state, 'election', 'Election lost', 'The formal outcome went to your rival. You can continue your life and career.');
      }
      return;
    }
    campaign.stage = 'certified';
    state.elected += 1;
    event(state, 'election', state.election!.contingent ? 'House elects the President' : 'Electoral result certified',
      state.election!.contingent ? 'A majority of state delegations selected you in the modeled contingent election.' : 'Congress counted the electoral votes. Your inauguration is scheduled for January 20.');
  }
  if (campaign.stage === 'certified' && state.day === dayOf(campaign.year + 1, 1, 20)) {
    state.term = { starts: state.day, ends: dayOf(campaign.year + 5, 1, 20) };
    state.position = null;
    state.file = null;
    state.application = null;
    state.campaign = null;
    event(state, 'government', 'Sworn in as President', 'Your elected term began at noon Eastern on January 20.');
  }
}

function government(state: State): void {
  const bill = state.budget;
  if (bill?.stage === 'congress' && bill.due === state.day) {
    const votes = draw(state.profile.seed, 'congress', bill.due);
    if (votes < 0.2) {
      state.budget = null;
      event(state, 'government', 'Congress did not pass the bill', 'The appropriation request expired without enough votes.');
    } else {
      bill.stage = 'presented';
      bill.amount = votes < 0.65 ? 1 : 2;
      bill.due = presentmentDeadline(state.day);
      event(state, 'government', 'Appropriations bill presented', 'Congress approved this version and presented it for your decision.');
    }
  } else if (bill?.stage === 'presented' && bill.due === state.day) {
    state.funding += bill.amount;
    state.budget = null;
    event(state, 'government', 'Appropriations bill took effect', 'Under the scenario’s congressional calendar, the unsigned bill became law.');
  }
  const policy = state.policy;
  if (!policy || policy.due !== state.day) return;
  switch (policy.stage) {
    case 'notice':
      policy.stage = 'comment';
      policy.due += 30;
      event(state, 'government', 'Proposed rule published', 'The agency published notice and opened its modeled public comment period.');
      break;
    case 'comment':
      policy.stage = 'review';
      policy.record = 30 + Math.floor(draw(state.profile.seed, 'public-comments', policy.due) * 85);
      policy.due += 21;
      event(state, 'government', 'Public comment period closed', 'The agency has ' + policy.record + ' submissions to consider before final action.');
      break;
    case 'review':
      policy.stage = 'final';
      policy.due += 30;
      event(state, 'government', 'Final rule published', 'The agency considered the record and published a final rule with a future effective date.');
      break;
    case 'final':
      policy.stage = 'litigation';
      policy.due += 56;
      event(state, 'government', 'Rule challenged in court', 'The rule took effect and a petitioner sought judicial review of the agency record.');
      break;
    case 'litigation': {
      const remand = draw(state.profile.seed, 'judicial-review', policy.due) < 0.32;
      policy.stage = remand ? 'remand' : 'effective';
      event(state, 'government', remand ? 'Court remanded the rule' : 'Court left the rule in place',
        remand ? 'The agency must revisit the record and address the modeled defect.' : 'The court resolved the challenge and the rule remains in effect.');
      break;
    }
  }
}

function nextDay(state: State): void {
  state.day += 1;
  const elapsed = state.day - startDay;
  // Constitutional transitions take priority over ordinary events on the same date.
  elections(state);
  if (state.ending) return;
  if (elapsed % 7 === 0) household(state, elapsed / 7);
  if (state.ending) return;
  workplace(state);
  const application = state.application;
  if (application?.status === 'review' && application.due === state.day) {
    const chance = Math.min(0.96, 0.65 + state.skills * 0.018 + state.record * 0.009);
    if (draw(state.profile.seed, 'hiring-review', [state.day, application.region, application.sector].join(':')) < chance) {
      application.status = 'offer';
      event(state, 'career', 'Job offer received', 'The hiring office selected your application. Review the offer on the career board.');
    } else {
      state.application = null;
      event(state, 'career', 'Hiring decision received', 'The employer selected another candidate. You can submit a new application.');
    }
  }
  government(state);
}

function advance(state: State, mode: 'week' | 'decision'): void {
  const days = mode === 'week' ? 7 : 91;
  for (let i = 0; i < days && !state.ending; i += 1) {
    const previousEvents = state.events.length;
    nextDay(state);
    if (mode === 'decision' && state.events.length > previousEvents) break;
  }
}

function commandRejection(state: State, command: Command): string | undefined {
  if (state.ending) return 'This campaign has ended.';
  if (command.type === 'act') {
    const choice = availableActions(state).find(action => action.id === command.id);
    return choice ? choice.reason : 'This action is unavailable here.';
  }
}

function executeCommand(state: State, command: Command): void {
  if (command.type === 'advance') advance(state, command.mode);
  else applyAction(state, command.id);
}

export function dispatch(state: State, command: Command): { ok: true; state: State } | { ok: false; reason: string } {
  const reason = commandRejection(state, command);
  if (reason) return { ok: false, reason };
  const next = structuredClone(state);
  executeCommand(next, command);
  return { ok: true, state: next };
}

export function replay(profile: Profile, commands: Command[]): State {
  const state = createCampaign(profile);
  for (const command of commands) {
    const reason = commandRejection(state, command);
    if (reason) throw new Error('Save replay stopped: ' + reason);
    executeCommand(state, command);
  }
  return state;
}
