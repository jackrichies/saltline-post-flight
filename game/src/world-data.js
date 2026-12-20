// SALTLINE POST world data: one seeded river delta, fixed forever.
// 14 named islands, 7 letter-rings in delivery order, Runway 27, 4 shear zones.
// World units are metres; x east, z north, altitude in feet on the HUD.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD = {
  seed: 20261220,
  size: 12000, // delta spans 12 km square
  runway: { name: 'RUNWAY 27', x: 0, z: -4200, headingDeg: 270, length: 1500, width: 90 },
};

// The 14 islands of the delta, each with a mail name the chart prints.
export const ISLANDS = [
  { name: 'Kite',        x: -2600, z: -1800, r: 620, h: 90,  tint: '#5d9440' },
  { name: 'Brine',       x:  1900, z: -2400, r: 540, h: 70,  tint: '#6ba047' },
  { name: 'Postmark',    x: -900,  z: -600,  r: 700, h: 120, tint: '#4f8a38' },
  { name: 'Ledger',      x:  1500, z: -300,  r: 480, h: 65,  tint: '#74a84c' },
  { name: 'Sackcloth',   x: -3200, z:  700,  r: 760, h: 140, tint: '#558c3c' },
  { name: 'Tern',        x:  400,  z:  900,  r: 420, h: 55,  tint: '#7fb052' },
  { name: 'Canvas',      x:  2800, z:  1100, r: 680, h: 110, tint: '#5f9842' },
  { name: 'Inkwell',     x: -1700, z:  2100, r: 560, h: 95,  tint: '#679c45' },
  { name: 'Stitch',      x:  900,  z:  2300, r: 640, h: 105, tint: '#4e8836' },
  { name: 'Parcel',      x:  3400, z:  2900, r: 590, h: 85,  tint: '#6fa34a' },
  { name: 'Waxseal',     x: -2900, z:  3500, r: 720, h: 130, tint: '#5a9240' },
  { name: 'Twine',       x: -300,  z:  3800, r: 500, h: 75,  tint: '#77ac4e' },
  { name: 'Airmail',     x:  1800, z:  4200, r: 780, h: 150, tint: '#538a3a' },
  { name: 'Lastlight',   x:  4200, z:  4600, r: 520, h: 80,  tint: '#69a047' },
]; // deep delta greens so islands read against white salt at a glance

// 7 letter-rings, flown in order; each carries one addressed letter.
export const LETTER_RINGS = [
  { n: 1, to: 'KITE KEEPERS',   x: -1500, z: -1400, altFt: 520,  r: 150 },
  { n: 2, to: 'BRINE CO-OP',    x:  900,  z: -1500, altFt: 640,  r: 145 },
  { n: 3, to: 'LEDGER OFFICE',  x:  2100, z:  200,  altFt: 760,  r: 140 },
  { n: 4, to: 'TERN LIGHT',     x:  200,  z:  1500, altFt: 880,  r: 135 },
  { n: 5, to: 'INKWELL SCHOOL', x: -1600, z:  2800, altFt: 980,  r: 130 },
  { n: 6, to: 'TWINE FERRY',    x:  600,  z:  3600, altFt: 1080, r: 125 },
  { n: 7, to: 'AIRMAIL TOWER',  x:  2300, z:  4400, altFt: 1180, r: 120 },
];

// Wind-shear columns: crossing one kicks the nose and shoves the plane sideways.
export const SHEAR_ZONES = [
  { name: 'SHEAR A', x: -600,  z: -1000, r: 650, strengthKt: 16 },
  { name: 'SHEAR B', x:  1600, z:  900,  r: 720, strengthKt: 20 },
  { name: 'SHEAR C', x: -900,  z:  3200, r: 680, strengthKt: 18 },
  { name: 'SHEAR D', x:  1500, z:  3900, r: 760, strengthKt: 24 },
];

// The turquoise river: a braided polyline the terrain ribbon follows.
export const RIVER = [
  [-5200, -5200], [-3400, -3800], [-2100, -2600], [-2300, -1200],
  [-1100, -300], [-1400, 900], [-500, 1900], [-900, 3000],
  [100, 3900], [700, 5000], [500, 6200],
];
export const RIVER_BRANCH = [
  [-1100, -300], [300, 100], [1500, 500], [2600, 1500], [3300, 2600], [4200, 3800],
];

// Seeded salt-flat polygons + scrub dots, generated once from the world seed
// so every pilot flies the identical delta (deterministic world).
export function buildGroundDetail() {
  const rng = mulberry32(WORLD.seed);
  const pans = [];
  for (let i = 0; i < 260; i++) {
    pans.push({
      x: (rng() - 0.5) * WORLD.size,
      z: (rng() - 0.5) * WORLD.size,
      r: 180 + rng() * 420,
      sides: 5 + Math.floor(rng() * 3),
      rot: rng() * Math.PI,
      tone: rng(),
    });
  }
  const scrub = [];
  for (let i = 0; i < 900; i++) {
    scrub.push({ x: (rng() - 0.5) * WORLD.size, z: (rng() - 0.5) * WORLD.size, s: 6 + rng() * 16, tone: rng() });
  }
  return { pans, scrub };
}

export const INVENTORY = {
  islands: ISLANDS.length,       // 14
  letterRings: LETTER_RINGS.length, // 7
  ballastBags: 9,
  sorties: 3,
  runway: WORLD.runway.name,     // RUNWAY 27
};
