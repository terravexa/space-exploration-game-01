// The galaxy of STARWARD: 6 star systems, 30 planets, 6 resources, 4 stations,
// 24 missions, 6 crew, 8 ship upgrades, 12 anomalies and 6 pirate kinds.
// All names, flavour and numbers are original to this game.

// ---- Resources -------------------------------------------------------------
export const RESOURCES = {
  helium: { name: 'Helium-3', short: 'He-3', color: '#ffd166', base: 14 },
  titanium: { name: 'Titanium', short: 'Ti', color: '#b8c4d4', base: 22 },
  xenocryst: { name: 'Xenocryst', short: 'Xe', color: '#c77dff', base: 48 },
  ice: { name: 'Water Ice', short: 'H2O', color: '#4fc3f7', base: 9 },
  bio: { name: 'Bio Samples', short: 'Bio', color: '#7ee081', base: 31 },
  relic: { name: 'Ancient Relic', short: 'Rel', color: '#ff9f43', base: 120 },
};
export const RESOURCE_KEYS = Object.keys(RESOURCES);

// ---- Star systems ----------------------------------------------------------
/**
 * Each system: id, name, star colour, map position, danger (0-2, pirate pressure),
 * flavour, and its planets. Planet orbit radius/speed derive from index + seed.
 */
export const SYSTEMS = [
  {
    id: 'solara', name: 'Solara', star: 'G-class star', color: '#ffd166',
    map: { x: 210, y: 470 }, danger: 0,
    flavor: 'Home system. Haven Orbital watches over the lanes.',
    planets: [
      { name: 'Haven', type: 'Terran', color: '#4fae5f', radius: 34, station: 'Haven Orbital',
        resources: { ice: 3, bio: 2 }, hazard: 'None', survey: 40,
        flavor: 'Blue-green home world. The expedition began here.' },
      { name: 'Ferrum', type: 'Desert', color: '#c98a4b', radius: 26, station: null,
        resources: { titanium: 4, helium: 1 }, hazard: 'Dust storms', survey: 60,
        flavor: 'Rust-red dunes hide rich titanium seams.' },
      { name: 'Glaciem', type: 'Ice', color: '#a8d8ea', radius: 30, station: null,
        resources: { ice: 5, helium: 1 }, hazard: 'White-out blizzards', survey: 55,
        flavor: 'A frozen ocean world, its ice worth more than gold out here.' },
      { name: 'Vespera', type: 'Volcanic', color: '#e5534b', radius: 24, station: null,
        resources: { titanium: 2, xenocryst: 2 }, hazard: 'Lava flows', survey: 80,
        flavor: 'Rivers of lava, and crystals that hum in the dark.' },
    ],
  },
  {
    id: 'kepler', name: 'Kepler Verge', star: 'K-class star', color: '#ff9f43',
    map: { x: 430, y: 250 }, danger: 1,
    flavor: 'A crowded verge of miners, traders and opportunists.',
    planets: [
      { name: 'K-9b', type: 'Gas Giant', color: '#d8b36a', radius: 44, station: null,
        resources: { helium: 5, ice: 1 }, hazard: 'Storm bands', survey: 70,
        flavor: 'A banded giant. Scoop helium from its upper clouds.' },
      { name: 'Rustfall', type: 'Barren', color: '#8a6f5c', radius: 28, station: null,
        resources: { titanium: 3, relic: 1 }, hazard: 'Meteor showers', survey: 75,
        flavor: 'Craters upon craters — and something old beneath them.' },
      { name: 'Mire', type: 'Swamp', color: '#5f8a4f', radius: 26, station: null,
        resources: { bio: 4, ice: 1 }, hazard: 'Spore fog', survey: 65,
        flavor: 'Thick green fog. The samples here sell well.' },
      { name: 'Thalassa', type: 'Ocean', color: '#2f7fc1', radius: 32, station: null,
        resources: { ice: 4, bio: 2 }, hazard: 'Tidal surges', survey: 60,
        flavor: 'One endless ocean, no land at all.' },
      { name: 'Ember', type: 'Volcanic', color: '#c14b2f', radius: 24, station: 'Kepler Hub',
        resources: { xenocryst: 3, titanium: 2 }, hazard: 'Ash falls', survey: 85,
        flavor: 'Kepler Hub hangs above the ash. Crystals, cheap here.' },
    ],
  },
  {
    id: 'cygnus', name: 'Cygnus Deep', star: 'B-class star', color: '#7fb3ff',
    map: { x: 640, y: 480 }, danger: 1,
    flavor: 'Deep blue space. The Freeport asks no questions.',
    planets: [
      { name: 'Nyx', type: 'Dark', color: '#3a3f5c', radius: 28, station: null,
        resources: { xenocryst: 3, relic: 1 }, hazard: 'Sensor blackout', survey: 90,
        flavor: 'A world that drinks light. Scanners go blind here.' },
      { name: 'Halcyon', type: 'Terran', color: '#6fbf7f', radius: 32, station: null,
        resources: { bio: 4, ice: 2 }, hazard: 'None', survey: 50,
        flavor: 'Gentle weather, rich soil — a second Haven, almost.' },
      { name: 'Bonefield', type: 'Barren', color: '#d8d0c0', radius: 26, station: null,
        resources: { relic: 2, titanium: 2 }, hazard: 'Bone storms', survey: 95,
        flavor: 'White plains of something that was once alive.' },
      { name: 'Sable', type: 'Toxic', color: '#7a5f9e', radius: 26, station: 'Cygnus Freeport',
        resources: { bio: 2, xenocryst: 2 }, hazard: 'Acid rain', survey: 80,
        flavor: 'The Freeport floats above the acid clouds.' },
      { name: 'Icarus', type: 'Desert', color: '#e8a34c', radius: 24, station: null,
        resources: { helium: 3, titanium: 2 }, hazard: 'Heat waves', survey: 60,
        flavor: 'Too close to the star. Only drones land here.' },
    ],
  },
  {
    id: 'vela', name: 'Vela Drift', star: 'A-class star', color: '#e8f4ff',
    map: { x: 850, y: 260 }, danger: 2,
    flavor: 'Fast lanes, faster pirates. Fly armed.',
    planets: [
      { name: 'Zephyr', type: 'Gas Giant', color: '#cfe8ff', radius: 42, station: null,
        resources: { helium: 4, ice: 2 }, hazard: 'Shear winds', survey: 70,
        flavor: 'Winds here can strip a hull in minutes.' },
      { name: 'Cinder', type: 'Volcanic', color: '#a83c2a', radius: 24, station: null,
        resources: { xenocryst: 4, titanium: 1 }, hazard: 'Eruptions', survey: 90,
        flavor: 'The whole crust is one slow eruption.' },
      { name: 'Ossuary', type: 'Barren', color: '#b8b0a0', radius: 28, station: null,
        resources: { relic: 3, titanium: 1 }, hazard: 'Ghost signals', survey: 110,
        flavor: 'Every radio picks up voices. None of them answer.' },
      { name: 'Lumen', type: 'Crystal', color: '#9fe8ff', radius: 26, station: null,
        resources: { xenocryst: 5, bio: 1 }, hazard: 'Light refractions', survey: 85,
        flavor: 'A world of living crystal that sings at dawn.' },
      { name: 'Tide', type: 'Ocean', color: '#2f9fc1', radius: 30, station: null,
        resources: { ice: 3, bio: 3 }, hazard: 'Rogue waves', survey: 65,
        flavor: 'Two moons pull the sea into mountains.' },
    ],
  },
  {
    id: 'andromeda', name: 'Andromeda Reach', star: 'F-class star', color: '#fff3c4',
    map: { x: 1050, y: 480 }, danger: 1,
    flavor: 'The far reach. Old charts end here; yours begin.',
    planets: [
      { name: 'Aurora', type: 'Ice', color: '#bfe8d8', radius: 30, station: null,
        resources: { ice: 4, xenocryst: 1 }, hazard: 'Aurora storms', survey: 70,
        flavor: 'Skies of green fire, all night, every night.' },
      { name: 'Bastion', type: 'Terran', color: '#5f9e6a', radius: 32, station: null,
        resources: { bio: 3, titanium: 2 }, hazard: 'None', survey: 55,
        flavor: 'An abandoned colony, overgrown but intact.' },
      { name: 'Hollow', type: 'Barren', color: '#6f6a7a', radius: 26, station: null,
        resources: { relic: 2, helium: 2 }, hazard: 'Sinkholes', survey: 100,
        flavor: 'The ground is a shell. Something moves below.' },
      { name: 'Pyre', type: 'Volcanic', color: '#d84b2f', radius: 24, station: null,
        resources: { xenocryst: 3, titanium: 3 }, hazard: 'Magma seas', survey: 85,
        flavor: 'A sea of fire with islands of black glass.' },
      { name: 'Serene', type: 'Jungle', color: '#3f8a4f', radius: 30, station: null,
        resources: { bio: 5, ice: 1 }, hazard: 'Predator calls', survey: 75,
        flavor: 'The jungle is loud, even from orbit.' },
      { name: 'Wraith', type: 'Dark', color: '#2f3348', radius: 26, station: null,
        resources: { relic: 3, xenocryst: 2 }, hazard: 'Sensor ghosts', survey: 120,
        flavor: 'It is not on any chart. It should not be here.' },
    ],
  },
  {
    id: 'pale', name: 'The Pale', star: 'White dwarf', color: '#d8e8ff',
    map: { x: 640, y: 150 }, danger: 2,
    flavor: 'A dying star, a last beacon, and the flagship that guards it.',
    planets: [
      { name: 'Pale One', type: 'Ice', color: '#d8e8f4', radius: 30, station: 'Pale Beacon',
        resources: { ice: 3, helium: 3 }, hazard: 'Hard radiation', survey: 80,
        flavor: 'The Beacon is the last light before the dark.' },
      { name: 'Eidolon', type: 'Crystal', color: '#c4b8ff', radius: 26, station: null,
        resources: { xenocryst: 4, relic: 1 }, hazard: 'Hallucinations', survey: 105,
        flavor: 'Crews report seeing their own ships. Twice.' },
      { name: 'Grave', type: 'Barren', color: '#7a7488', radius: 28, station: null,
        resources: { relic: 4, titanium: 1 }, hazard: 'Dead signals', survey: 115,
        flavor: 'A graveyard of ships, centuries old, unlooted.' },
      { name: 'Lantern', type: 'Gas Giant', color: '#e8d8a8', radius: 40, station: null,
        resources: { helium: 5, relic: 1 }, hazard: 'Static storms', survey: 75,
        flavor: 'It glows from within, like a lamp left on.' },
      { name: 'Null', type: 'Dark', color: '#1f2233', radius: 24, station: null,
        resources: { relic: 2, xenocryst: 3 }, hazard: 'Void exposure', survey: 130,
        flavor: 'The flagship of the Void Marauder waits here.' },
    ],
  },
];

// ---- Stations: buy/sell price multipliers per resource ---------------------
export const STATIONS = {
  'Haven Orbital': { helium: 1.0, titanium: 1.1, xenocryst: 1.2, ice: 0.9, bio: 1.0, relic: 1.3 },
  'Kepler Hub': { helium: 0.9, titanium: 0.9, xenocryst: 0.8, ice: 1.1, bio: 1.0, relic: 1.1 },
  'Cygnus Freeport': { helium: 1.1, titanium: 1.0, xenocryst: 1.0, ice: 1.2, bio: 0.8, relic: 0.9 },
  'Pale Beacon': { helium: 1.2, titanium: 1.2, xenocryst: 1.1, ice: 1.0, bio: 1.3, relic: 0.8 },
};

// ---- Ship upgrades ----------------------------------------------------------
export const UPGRADES = [
  { id: 'engine2', name: 'Ion Engine Mk II', cost: 600, desc: '+25% thrust, +15% top speed' },
  { id: 'engine3', name: 'Ion Engine Mk III', cost: 1800, desc: '+25% thrust, +15% top speed', needs: 'engine2' },
  { id: 'tank', name: 'Aux Fuel Tank', cost: 500, desc: '+50 max fuel' },
  { id: 'hull', name: 'Ablative Hull Plating', cost: 700, desc: '+50 max hull' },
  { id: 'drill', name: 'Deep-Core Drill', cost: 900, desc: 'Mining is twice as fast' },
  { id: 'scanner', name: 'Long-Range Scanner', cost: 800, desc: 'Survey pays +50% and reveals anomalies' },
  { id: 'cargo', name: 'Expanded Cargo Bay', cost: 650, desc: '+40 max cargo' },
  { id: 'laser', name: 'Twin Pulse Laser', cost: 1200, desc: 'Lasers fire twice as fast, +50% damage' },
  { id: 'shield', name: 'Deflector Shield', cost: 1500, desc: 'Blocks the first 20 damage of every hit' },
];

// ---- Crew -------------------------------------------------------------------
export const CREW = [
  { id: 'ira', name: 'Ira Voss', role: 'Pilot', cost: 400, bonus: '+10% thrust', apply: 'thrust' },
  { id: 'milo', name: 'Milo Chen', role: 'Engineer', cost: 450, bonus: 'Fuel use -20%', apply: 'fuel' },
  { id: 'sana', name: 'Sana Okafor', role: 'Xenobiologist', cost: 500, bonus: 'Bio samples worth +25%', apply: 'bio' },
  { id: 'dmitri', name: 'Dmitri Kovac', role: 'Gunner', cost: 550, bonus: 'Laser damage +25%', apply: 'damage' },
  { id: 'yuki', name: 'Yuki Tanaka', role: 'Navigator', cost: 350, bonus: 'Jump fuel -5', apply: 'jump' },
  { id: 'ezra', name: 'Ezra Hale', role: 'Quartermaster', cost: 600, bonus: 'Trade prices +10% in your favour', apply: 'trade' },
];

// ---- Missions: 24 named contracts ------------------------------------------
export const MISSIONS = [
  { id: 'm01', title: 'Ice for Haven', type: 'deliver', from: 'Haven Orbital', to: 'Haven', resource: 'ice', amount: 6, reward: 320, deadline: 6, text: 'Haven needs water ice for the hydroponics bays.' },
  { id: 'm02', title: 'Titanium Run', type: 'deliver', from: 'Haven Orbital', to: 'Ferrum', resource: 'titanium', amount: 5, reward: 380, deadline: 5, text: 'Haul titanium to the Ferrum foundry.' },
  { id: 'm03', title: 'Chart Ferrum', type: 'survey', from: 'Haven Orbital', to: 'Ferrum', resource: null, amount: 0, reward: 260, deadline: 8, text: 'Survey Ferrum and bring back a full chart.' },
  { id: 'm04', title: 'Helium Harvest', type: 'deliver', from: 'Kepler Hub', to: 'K-9b', resource: 'helium', amount: 8, reward: 520, deadline: 6, text: 'Scoop helium from K-9b for the Hub reactors.' },
  { id: 'm05', title: 'Relics of Rustfall', type: 'deliver', from: 'Kepler Hub', to: 'Rustfall', resource: 'relic', amount: 2, reward: 900, deadline: 9, text: 'Something old is buried in Rustfall. Dig it up.' },
  { id: 'm06', title: 'Chart the Mire', type: 'survey', from: 'Kepler Hub', to: 'Mire', resource: null, amount: 0, reward: 300, deadline: 7, text: 'The Mire fog hides good samples. Map it.' },
  { id: 'm07', title: 'Pirate Cull: Kepler', type: 'bounty', from: 'Kepler Hub', to: 'Kepler Verge', resource: null, amount: 3, reward: 700, deadline: 8, text: 'Three pirate kills in Kepler Verge. No questions.' },
  { id: 'm08', title: 'Thalassa Samples', type: 'deliver', from: 'Kepler Hub', to: 'Thalassa', resource: 'bio', amount: 6, reward: 480, deadline: 6, text: 'Ocean bio-samples for the Kepler labs.' },
  { id: 'm09', title: 'Nyx Blackout', type: 'survey', from: 'Cygnus Freeport', to: 'Nyx', resource: null, amount: 0, reward: 420, deadline: 7, text: 'Survey Nyx despite the sensor blackout.' },
  { id: 'm10', title: 'Bonefield Dig', type: 'deliver', from: 'Cygnus Freeport', to: 'Bonefield', resource: 'relic', amount: 3, reward: 1100, deadline: 10, text: 'The Bonefield holds relics. Bring three home.' },
  { id: 'm11', title: 'Sable Medicine', type: 'deliver', from: 'Cygnus Freeport', to: 'Sable', resource: 'bio', amount: 5, reward: 460, deadline: 5, text: 'Bio-samples for the Freeport clinic.' },
  { id: 'm12', title: 'Pirate Cull: Cygnus', type: 'bounty', from: 'Cygnus Freeport', to: 'Cygnus Deep', resource: null, amount: 4, reward: 950, deadline: 9, text: 'Four pirate kills in Cygnus Deep.' },
  { id: 'm13', title: 'Cinder Crystals', type: 'deliver', from: 'Haven Orbital', to: 'Cinder', resource: 'xenocryst', amount: 4, reward: 720, deadline: 8, text: 'Cinder crystals for the Haven engineers.' },
  { id: 'm14', title: 'Lumen Song', type: 'survey', from: 'Haven Orbital', to: 'Lumen', resource: null, amount: 0, reward: 380, deadline: 7, text: 'Record the singing crystals of Lumen.' },
  { id: 'm15', title: 'Ossuary Voices', type: 'survey', from: 'Kepler Hub', to: 'Ossuary', resource: null, amount: 0, reward: 520, deadline: 8, text: 'Record the voices of Ossuary. Do not answer them.' },
  { id: 'm16', title: 'Pirate Cull: Vela', type: 'bounty', from: 'Cygnus Freeport', to: 'Vela Drift', resource: null, amount: 5, reward: 1200, deadline: 10, text: 'Five pirate kills in Vela Drift. They are getting bold.' },
  { id: 'm17', title: 'Aurora Lights', type: 'survey', from: 'Pale Beacon', to: 'Aurora', resource: null, amount: 0, reward: 400, deadline: 7, text: 'Chart the aurora storms of Aurora.' },
  { id: 'm18', title: 'Hollow Below', type: 'survey', from: 'Pale Beacon', to: 'Hollow', resource: null, amount: 0, reward: 560, deadline: 8, text: 'Map what moves beneath Hollow.' },
  { id: 'm19', title: 'Wraith Proof', type: 'survey', from: 'Pale Beacon', to: 'Wraith', resource: null, amount: 0, reward: 700, deadline: 9, text: 'Prove Wraith exists. Bring back a chart.' },
  { id: 'm20', title: 'Grave Salvage', type: 'deliver', from: 'Pale Beacon', to: 'Grave', resource: 'relic', amount: 4, reward: 1500, deadline: 10, text: 'Salvage four relics from the Grave shipyards.' },
  { id: 'm21', title: 'Lantern Gas', type: 'deliver', from: 'Pale Beacon', to: 'Lantern', resource: 'helium', amount: 10, reward: 650, deadline: 6, text: 'Lantern gas for the Beacon lamps.' },
  { id: 'm22', title: 'Null Run', type: 'survey', from: 'Pale Beacon', to: 'Null', resource: null, amount: 0, reward: 800, deadline: 9, text: 'Survey Null, where the flagship waits.' },
  { id: 'm23', title: 'The Flagship', type: 'flagship', from: 'Pale Beacon', to: 'The Pale', resource: null, amount: 1, reward: 5000, deadline: 12, text: 'Destroy the Void Marauder flagship at Null. End it.' },
  { id: 'm24', title: 'Serene Harvest', type: 'deliver', from: 'Cygnus Freeport', to: 'Serene', resource: 'bio', amount: 8, reward: 620, deadline: 6, text: 'Jungle bio-samples for the Freeport market.' },
];

// ---- Anomalies: 12 deep-space events, each with two choices ----------------
export const ANOMALIES = [
  { id: 'a01', title: 'Derelict Freighter', text: 'A silent freighter drifts, airlock open. Its hold is sealed.',
    a: 'Board it and crack the hold', b: 'Leave it drifting',
    aText: 'Salvage! +3 Titanium, +1 Relic.', bText: 'You fly on. Something watches you go.' },
  { id: 'a02', title: 'Solar Flare', text: 'A flare washes over the ship. The shields spark.',
    a: 'Ride it out, shields up', b: 'Dive behind the nearest planet',
    aText: 'Hull -8, but the flare charges the cells: +10 fuel.', bText: 'Safe, but the detour costs 5 fuel.' },
  { id: 'a03', title: 'Distress Call', text: '"Mayday… reactor failing…" A pod tumbles nearby.',
    a: 'Dock and rescue the crew', b: 'Ignore the call',
    aText: 'Three survivors join you. +1 crew slot goodwill, +200 cr reward.', bText: 'The signal fades. The log notes it.' },
  { id: 'a04', title: 'Crystal Bloom', text: 'A xenocryst bloom pulses on the hull, beautiful and hungry.',
    a: 'Harvest the bloom', b: 'Burn it off with the thrusters',
    aText: '+4 Xenocryst, hull -5 from the cutting.', bText: 'Hull -3, but the ship is clean again.' },
  { id: 'a05', title: 'Ghost Signal', text: 'A signal repeats your own call sign, three seconds late.',
    a: 'Answer it', b: 'Cut all transmissions',
    aText: 'A voice thanks you — and a cache appears: +300 cr.', bText: 'Silence. The signal stops mid-word.' },
  { id: 'a06', title: 'Ice Comet', text: 'A comet crosses your path, trailing glittering ice.',
    a: 'Scoop its tail', b: 'Let it pass',
    aText: '+6 Water Ice, no damage.', bText: 'It sails on, glittering.' },
  { id: 'a07', title: 'Stowaway', text: 'A stowaway is found in the cargo bay, asleep on the relics.',
    a: 'Put them to work', b: 'Drop them at the next station',
    aText: 'A willing hand: mining is faster now.', bText: 'The station pays a 100 cr finder fee.' },
  { id: 'a08', title: 'Minefield', text: 'Old war mines drift in a loose field ahead.',
    a: 'Thread through slowly', b: 'Blast a path with the laser',
    aText: 'Through clean. +1 Relic from a cracked mine.', bText: 'Hull -10, but the way is clear.' },
  { id: 'a09', title: 'Alien Monolith', text: 'A black monolith turns slowly, older than any chart.',
    a: 'Scan it deeply', b: 'Mark it and move on',
    aText: 'Discovery logged! +500 cr from the survey guild.', bText: 'Its coordinates are worth 150 cr alone.' },
  { id: 'a10', title: 'Fuel Leak', text: 'A valve hisses. Fuel is venting into the void.',
    a: 'Seal it by hand (EVA)', b: 'Vent the tank section',
    aText: 'Sealed, but you lose 8 fuel in the fix.', bText: 'You lose 15 fuel, hull -4.' },
  { id: 'a11', title: 'Trader Convoy', text: 'A convoy offers a quick deal: cheap xenocryst, no questions.',
    a: 'Buy 3 Xenocryst for 90 cr', b: 'Wave them on',
    aText: 'Crystals in the hold, credits gone. Fair trade.', bText: 'The convoy jumps away.' },
  { id: 'a12', title: 'Time Capsule', text: 'A capsule from the first expedition, dated 2089.',
    a: 'Open it', b: 'Deliver it to Haven unopened',
    aText: 'Inside: a star chart and +2 Relics.', bText: 'Haven pays 400 cr for the unopened capsule.' },
];

// ---- Pirates ----------------------------------------------------------------
export const PIRATES = [
  { kind: 'Scavenger', hull: 20, speed: 90, fireEvery: 2.6, color: '#c9a86a', reward: 80 },
  { kind: 'Raider', hull: 30, speed: 120, fireEvery: 2.2, color: '#e5534b', reward: 120 },
  { kind: 'Corsair', hull: 40, speed: 150, fireEvery: 1.9, color: '#ff9f43', reward: 180 },
  { kind: 'Marauder', hull: 55, speed: 130, fireEvery: 1.7, color: '#c77dff', reward: 260 },
  { kind: 'Void Reaper', hull: 75, speed: 160, fireEvery: 1.5, color: '#7fb3ff', reward: 400 },
  { kind: 'Dread Captain', hull: 220, speed: 110, fireEvery: 1.2, color: '#ff2d55', reward: 2500, flagship: true },
];

/** Planet lookup: "System/Planet" -> { system, planet, index }. */
export function findPlanet(name) {
  for (const system of SYSTEMS) {
    for (let i = 0; i < system.planets.length; i += 1) {
      if (system.planets[i].name === name) return { system, planet: system.planets[i], index: i };
    }
  }
  return null;
}

/** Total planets in the galaxy. */
export const PLANET_COUNT = SYSTEMS.reduce((n, s) => n + s.planets.length, 0);
