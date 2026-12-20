// The 3 sorties of SALTLINE POST: same delta, three different decisions.
// Wind, fuel and ring altitude change what the ballast ledger is worth.

export const SORTIES = [
  {
    id: 1,
    name: 'SORTIE 1 · CALM DELIVERY',
    goal: 'Deliver 7 letters, land Runway 27. Gentle air — learn the ledger.',
    windKt: 4,
    windFromDeg: 250,
    fuelPct: 100,
    fuelBurn: 1.0,
    ringAltScale: 1.0,
    shearScale: 0.5,
    parScore: 1400,
  },
  {
    id: 2,
    name: 'SORTIE 2 · SHEAR CROSSING',
    goal: 'Deliver 7 letters through 4 shear columns. Every dropped bag drifts more.',
    windKt: 14,
    windFromDeg: 285,
    fuelPct: 85,
    fuelBurn: 1.15,
    ringAltScale: 1.05,
    shearScale: 1.0,
    parScore: 1750,
  },
  {
    id: 3,
    name: 'SORTIE 3 · HEAVY-FUEL LONG LEG',
    goal: 'High rings, thin fuel. Drop ballast to climb — then land a light, drifting plane.',
    windKt: 9,
    windFromDeg: 265,
    fuelPct: 68,
    fuelBurn: 1.45,
    ringAltScale: 1.35,
    shearScale: 0.8,
    parScore: 2100,
  },
];

export function sortieById(id) {
  return SORTIES.find((s) => s.id === id) ?? SORTIES[0];
}
