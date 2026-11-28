import { draw } from './random';

// National Archives allocation for the 2024 and 2028 elections.
const allocation = [
  ['AL',9], ['AK',3], ['AZ',11], ['AR',6], ['CA',54], ['CO',10], ['CT',7], ['DE',3], ['DC',3],
  ['FL',30], ['GA',16], ['HI',4], ['ID',4], ['IL',19], ['IN',11], ['IA',6], ['KS',6], ['KY',8],
  ['LA',8], ['ME',4], ['MD',10], ['MA',11], ['MI',15], ['MN',10], ['MS',6], ['MO',10], ['MT',4],
  ['NE',5], ['NV',6], ['NH',4], ['NJ',14], ['NM',5], ['NY',28], ['NC',16], ['ND',3], ['OH',17],
  ['OK',7], ['OR',8], ['PA',19], ['RI',4], ['SC',9], ['SD',3], ['TN',11], ['TX',40], ['UT',6],
  ['VT',3], ['VA',13], ['WA',12], ['WV',4], ['WI',10], ['WY',3],
] as const;
export type StateCode = (typeof allocation)[number][0];
export const totalElectors = allocation.reduce((total, [, count]) => total + count, 0);
export const majority = Math.floor(totalElectors / 2) + 1;

export type ElectionResult = {
  year: number;
  states: { code: StateCode; total: number; player: number }[];
  player: number;
  rival: number;
  winner: boolean;
  contingent: boolean;
  houseDelegations: number | null;
};

export function elect(seed: string, year: number, strength: number, emphasis: string): ElectionResult {
  const national = 0.5 + Math.max(-0.13, Math.min(0.13, (strength - 48) / 255))
    + (draw(seed, 'election-cycle', year) - 0.5) * 0.055;
  const states = allocation.map(([code, total]) => {
    const key = year + ':' + code;
    const travel = code === emphasis ? 0.08 : 0;
    const lean = (draw('office-to-oath', 'fictional-state-lean', code) - 0.5) * 0.33;
    const share = national + travel + lean + (draw(seed, 'state-vote', key) - 0.5) * 0.12;
    let player = share >= 0.5 ? total : 0;
    if (code === 'ME' || code === 'NE') {
      player = share >= 0.5 ? 2 : 0;
      for (let district = 1; district <= total - 2; district += 1) {
        const difference = (draw(seed, 'district-vote', key + ':' + district) - 0.5) * 0.16;
        if (share + difference >= 0.5) player += 1;
      }
    }
    return { code, total, player };
  });
  const player = states.reduce((count, result) => count + result.player, 0);
  const rival = totalElectors - player;
  const contingent = player < majority && rival < majority;
  const houseDelegations = contingent ? states.filter(state =>
    state.code !== 'DC'
    && draw(seed, 'house-delegation', year + ':' + state.code) < (state.player ? 0.67 : 0.33)
  ).length : null;
  return {
    year, states, player, rival, contingent, houseDelegations,
    winner: houseDelegations === null ? player >= majority : houseDelegations >= 26,
  };
}
