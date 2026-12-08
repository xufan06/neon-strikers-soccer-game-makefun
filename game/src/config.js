// Neon Strikers — Pocket Cup: tuning table and static data.
// Everything the match logic needs to agree on lives here: pitch geometry,
// team colours, the three difficulty rungs and the three match lengths the
// menu offers, plus the commentary lines the ticker cycles through.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The pitch is drawn inside a margin that holds the crowd and the floodlit
// surround; play itself is bounded by PITCH.
export const PITCH = { x: 90, y: 110, w: 1100, h: 580 };
export const GOAL_W = 14;          // depth of each goal box beyond the line
export const GOAL_MOUTH = 168;     // height of the opening in the line
export const CENTRE_R = 74;

export const TEAM = {
  home: {
    name: 'NEON STRIKERS',
    short: 'NEON',
    shirt: '#19d3e6',
    trim: '#0a5d68',
    shorts: '#08303a',
    skin: '#f2c79b',
    dir: 1, // attacks the right-hand goal
  },
  away: {
    name: 'ROSE CITY',
    short: 'ROSE',
    shirt: '#ff5d7e',
    trim: '#701b30',
    shorts: '#38060f',
    skin: '#c98d64',
    dir: -1, // attacks the left-hand goal
  },
};

// Difficulty changes how sharp the CPU side is: how fast it moves, how
// quickly its tackler reacts, how far out it will shoot and how fast its
// goalkeeper slides along the line.
export const DIFFICULTIES = [
  { id: 'amateur', label: 'AMATEUR', cpuSpeed: 0.82, tackleDelay: 0.55, shootRange: 210, gkSpeed: 0.8, passError: 26 },
  { id: 'pro', label: 'PRO', cpuSpeed: 0.97, tackleDelay: 0.3, shootRange: 265, gkSpeed: 1.0, passError: 14 },
  { id: 'legend', label: 'LEGEND', cpuSpeed: 1.1, tackleDelay: 0.16, shootRange: 320, gkSpeed: 1.18, passError: 7 },
];

export const MATCH_LENGTHS = [
  { minutes: 1, label: '1 MIN' },
  { minutes: 2, label: '2 MIN' },
  { minutes: 3, label: '3 MIN' },
];

// Formation slots as fractions of the pitch, from each side's own goal
// (fx = 0 at own line, 1 at the far line; fy across the width). One keeper,
// two defenders, one midfielder, one forward: five a side.
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.50 },
  { role: 'DF', fx: 0.24, fy: 0.28 },
  { role: 'DF', fx: 0.24, fy: 0.72 },
  { role: 'MF', fx: 0.47, fy: 0.50 },
  { role: 'FW', fx: 0.68, fy: 0.44 },
];

export const LINES = {
  kickoff: ['Kick-off at the Pocket Dome!', 'The Pocket Cup final is under way!'],
  homeGoal: ['GOAL! The Strikers light up the dome!', 'Neon scores — the crowd goes wild!'],
  awayGoal: ['Rose City find the net!', 'The visitors strike — silence in the home end.'],
  homeShot: ['Neon let fly!', 'A Strikers effort whistles goalward!'],
  awayShot: ['Rose City try their luck!', 'A rose shot flashes across goal!'],
  tackle: ['Crunching tackle in midfield!', 'Won back with a sliding challenge!'],
  save: ['What a save by the keeper!', 'Tipped away — incredible reactions!'],
  fulltime: ['The whistle blows — that is full time!'],
  idle: ['Neon probing down the flanks…', 'Rose City keep their shape…', 'The midfield battle rages on…'],
};
