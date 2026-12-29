// Pebble & Lantern — every tuning number, colour and name in one place.
// The sheet is a fixed 1280x720 logical stage; the renderer letterboxes it
// to the window, so physics never depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 120; // fixed physics step: collisions stay stable

// The ice sheet, seen from above. The hack is on the left, the house right.
export const SHEET = {
  x: 56, y: 128, width: 1168, height: 448,
  centreY: 352,
  hackX: 148,
  nearHogX: 318,
  farHogX: 812,
  teeX: 1024,
  backX: 1146,
};
export const HOUSE = { x: SHEET.teeX, y: SHEET.centreY, radii: [118, 78, 42, 17] };
export const STONE_R = 15;
export const STONES_PER_END = 8; // per team, as in a real end

export const PHYSICS = {
  friction: 188,        // px/s^2 of ice drag on a sliding stone
  sweptFriction: 0.60,  // sweeping melts a film of water: far less drag
  curl: 30,             // px/s^2 of sideways bend at full spin, late in the slide
  sweptCurl: 0.42,      // sweeping also holds the stone straighter
  restitution: 0.94,    // granite on granite is lively
  stopSpeed: 7,         // below this a stone is at rest
  minSpeed: 238,        // release speed at 0% power
  speedPerPower: 7.1,   // extra px/s per point of power (draw weight ~48%)
};

export const TEAMS = [
  { id: 0, name: 'EMBER', short: 'EMB', colour: '#ff5a3c', deep: '#b92c14', glow: 'rgba(255,106,61,.55)' },
  { id: 1, name: 'AURORA', short: 'AUR', colour: '#19c2c2', deep: '#0a7d8c', glow: 'rgba(45,212,191,.55)' },
];

export const PALETTE = {
  night: '#0a1128',
  nightDeep: '#060b1d',
  iceTop: '#eaf6fb',
  iceBottom: '#cfe8f4',
  iceLine: 'rgba(70,130,170,.55)',
  ringOuter: '#2e7fb8',
  ringMid: '#f4ead8',
  ringInner: '#e4572e',
  button: '#f7f3e8',
  granite: '#8d99a6',
  graniteDark: '#5d6a76',
  panel: 'rgba(10,18,40,.88)',
  panelEdge: 'rgba(255,214,150,.45)',
  text: '#f5efe2',
  muted: '#a9b8cc',
  lantern: '#ffb347',
  lanternHot: '#ff7847',
};

export const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';
export const BEST_KEY = 'pebble-lantern.best';
