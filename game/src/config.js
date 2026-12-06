// Game configuration and constants for Aether Survey: Deep Space Odyssey.

export const MAP = {
  width: 4800,
  height: 3600
};

export const SHIP = {
  radius: 14,
  maxSpeed: 380,
  thrust: 320,
  friction: 0.985,
  rotationSpeed: Math.PI * 1.8,
  maxFuel: 100,
  fuelBurnRate: 3.2, // fuel units per second of active thrust
  scanRange: 85,     // proximity distance to scan/land on planet
  scanHoldTime: 1.2  // seconds required holding scan key/click
};

export const PLANET_TYPES = [
  { type: 'Terrestrial', color: '#4a90e2', ring: false, minMinerals: 20, maxMinerals: 45, desc: 'Lush world with stable atmosphere and rich mineral crust.' },
  { type: 'Gas Giant', color: '#e28743', ring: true, minMinerals: 35, maxMinerals: 70, desc: 'Massive atmospheric titan swirling with heavy hydrogen isotopes.' },
  { type: 'Ice World', color: '#a0e7e5', ring: false, minMinerals: 15, maxMinerals: 30, desc: 'Frozen sphere of cryo-minerals and ancient subsurface oceans.' },
  { type: 'Volcanic', color: '#d9534f', ring: false, minMinerals: 40, maxMinerals: 90, desc: 'Magma-scourged crust rich in rare heavy elements and thermal energy.' },
  { type: 'Derelict Ship', color: '#f0ad4e', ring: false, minMinerals: 50, maxMinerals: 100, desc: 'Abandoned deep-space vessel containing intact cargo holds and data logs.' },
  { type: 'Crystal Remnant', color: '#b19cd9', ring: true, minMinerals: 45, maxMinerals: 85, desc: 'Anomalous crystalline matrix resonating with exotic energy signatures.' }
];

export const STEP = 1 / 60;
export const BEST_KEY = 'aether_survey_best_surveyed';
