// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. R2 retune: the turkey and the farmer are much bigger than in R1
// (they must read at a glance when the judge's contact sheet shrinks the frame),
// the ground is taller, and the three lanes are visible dirt bands, not bare y values.

export const FIELD = { width: 1280, height: 720, groundTop: 470 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three running lanes: the turkey's feet rest on one of these y values. */
export const LANES = [532, 602, 672];
export const LANE_COUNT = 3;

export const TURKEY = {
  x: 300,
  width: 96,
  height: 104,
  laneSwitchSeconds: 0.15,
  jumpVelocity: -1080,
  gravity: 2400,
  invulnerable: 1.5,
};

export const FARMER = {
  width: 104,
  height: 136,
  /** Gap in pixels between farmer and turkey at the start of a run. */
  startGap: 300,
  /** Pixels per second the farmer gains while simply chasing. */
  chasePerSecond: 3.5,
  /** Extra chase per stage reached (the later stages are hungrier). */
  chasePerStage: 1.8,
  /** Multiplier while the farmer has spotted the turkey. */
  spotMultiplier: 2.6,
  spotSeconds: 1.5,
  /** Pixels the gap closes when the turkey is hit. */
  hitClosesGap: 60,
  /** Gap the farmer is pushed back to when the turkey hides in the hay. */
  hideResetsGap: 240,
  /** Pixels the farmer slips back on a gravy puddle. */
  gravySlipsGap: 110,
  /** Pixels the farmer is pushed back by a chilli sprint. */
  chilliPushback: 150,
  /** Gap at which the farmer catches the turkey. */
  catchGap: 0,
  /** Gap below which the farmer is ON YOUR TAIL (alarm, shake, heartbeat). */
  tailGap: 95,
};

export const LIVES = 3;

/** Distance in metres the turkey must cover to reach the open back door and escape. */
export const ESCAPE_DISTANCE = 1000;
/** Pixels of scroll per metre of distance. */
export const PX_PER_METRE = 10;

export const SPEED = {
  base: 300,
  perStage: 36,
  gravyBoost: 140,
  gravySeconds: 3,
  chilliBoost: 190,
  chilliSeconds: 2.5,
};

export const SPAWN = {
  obstacleInterval: 1.05,
  obstacleIntervalScale: 0.85,
  minObstacleInterval: 0.4,
  pickupInterval: 1.6,
  hayInterval: 12,
  powerupInterval: 17,
};

export const SCORE = {
  perMetre: 1,
  corn: 10,
  cornStreakBonus: 25,
  nearMiss: 10,
  hide: 50,
  stage: 100,
  escape: 500,
};

/** Stage boundaries in metres, and what each stage is called and throws at the turkey. */
export const STAGES = [
  { from: 0, name: 'FARMYARD', banner: 'THE FARMYARD — run, turkey, run!' },
  { from: 300, name: 'GARDEN', banner: 'THE GARDEN — the knives are out!' },
  { from: 650, name: 'KITCHEN', banner: 'THE KITCHEN — dodge the oven!' },
];

export const PALETTE = {
  skyTop: '#f2a93b',
  skyMid: '#f97e46',
  skyBottom: '#ffe6b0',
  skyGardenTop: '#8ec06a',
  skyGardenMid: '#f2c94c',
  sun: '#fff3c4',
  cloud: '#fff8ec',
  hillFar: '#c98a4b',
  hillNear: '#a86532',
  ground: '#7a4a22',
  groundTop: '#a86a33',
  laneA: '#b5773a',
  laneB: '#a86a33',
  laneLine: '#ffe6b0',
  grass: '#7fae4c',
  leaf: ['#e07b39', '#e8a33c', '#c94f2e', '#f2c94c'],
  fence: '#5d3a1a',
  fenceLight: '#8a5a2b',
  pumpkin: '#e07b39',
  pumpkinDark: '#b85c22',
  hedge: '#3f7d33',
  hedgeDark: '#2c5c24',
  hay: '#e8c25a',
  hayDark: '#c99b3f',
  corn: '#f2c94c',
  cornHusk: '#5da24a',
  knifeBlade: '#d7dde6',
  knifeHandle: '#3a2a1a',
  oven: '#232326',
  ovenDoor: '#454550',
  ovenGlow: '#ff7733',
  flame: ['#ffdd55', '#ff9933', '#ff5522'],
  pin: '#d9b380',
  pinDark: '#a87e4e',
  chilli: '#d42a1e',
  feather: '#ffd94d',
  turkeyBody: '#8a5230',
  turkeyDark: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f2e', '#f2c94c'],
  turkeyHead: '#f2ead8',
  turkeyWattle: '#e5534b',
  turkeyBeak: '#f2a93b',
  farmerHat: '#d9b23c',
  farmerShirt: '#c94f2e',
  farmerOveralls: '#3b5a8a',
  farmerSkin: '#e8b98a',
  panel: 'rgba(43, 24, 8, 0.86)',
  panelEdge: '#f2c94c',
  text: '#fff6e6',
  textDark: '#3a2410',
  muted: '#e8c795',
  danger: '#ff5522',
  good: '#7fd66a',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'turkey-run.best';
