import { CoastalSpot, SpotId } from '../types';

export const COASTAL_SPOTS: CoastalSpot[] = [
  {
    id: 'driftwood_pier',
    name: 'Driftwood Pier',
    subtitle: 'Sheltered Harbor Pilings',
    unlockCost: 0,
    maxDepthMeters: 12,
    difficultyLabel: 'Gentle Waters',
    waterTopColor: '#3f8a96',
    waterMidColor: '#296370',
    waterDeepColor: '#193e4a',
    seabedColor: '#b99c72',
    accentTint: '#d89b48',
    structureType: 'pier',
    description:
      'Sun-bleached cedar planks, barnacle pilings, and gentle harbor swells alive with schooling silverfish and curious pier perch.',
  },
  {
    id: 'kelp_arch_reef',
    name: 'Kelp Arch Reef',
    subtitle: 'Sunlit Sea-Stack Forest',
    unlockCost: 140,
    maxDepthMeters: 20,
    difficultyLabel: 'Lively Currents',
    waterTopColor: '#2c8c84',
    waterMidColor: '#1c6565',
    waterDeepColor: '#123e42',
    seabedColor: '#9c8b67',
    accentTint: '#48a179',
    structureType: 'kelp_arch',
    description:
      'Swaying emerald kelp ribbons weave through natural limestone arches where colorful reef fish dart and ambush predators prowl.',
  },
  {
    id: 'saltmarsh_flats',
    name: 'Saltmarsh Flats',
    subtitle: 'Brackish Reed Channels',
    unlockCost: 340,
    maxDepthMeters: 15,
    difficultyLabel: 'Tide-Driven',
    waterTopColor: '#568c7a',
    waterMidColor: '#386459',
    waterDeepColor: '#224039',
    seabedColor: '#8d7a5b',
    accentTint: '#c29b4d',
    structureType: 'saltmarsh',
    description:
      'Golden cordgrass reeds and winding tidal channels where rising floodwaters carry silver runners, flatfish, and estuary giants.',
  },
  {
    id: 'sunken_wreck',
    name: 'Sunken Wreck',
    subtitle: 'Ribs of the Old Brigantine',
    unlockCost: 680,
    maxDepthMeters: 30,
    difficultyLabel: 'Heavy Tackle',
    waterTopColor: '#386f85',
    waterMidColor: '#224d64',
    waterDeepColor: '#122c3d',
    seabedColor: '#6f6454',
    accentTint: '#9a6845',
    structureType: 'wreck',
    description:
      'Splintered oak ribs and a barnacle-clad mast jut above misty swells. Massive grouper, morays, and wreck hunters guard the hold.',
  },
  {
    id: 'sea_cave_grotto',
    name: 'Sea-Cave Grotto',
    subtitle: 'Basalt Vault & Lantern Pool',
    unlockCost: 1150,
    maxDepthMeters: 38,
    difficultyLabel: 'Deep Shadows',
    waterTopColor: '#256c7e',
    waterMidColor: '#174759',
    waterDeepColor: '#0c2633',
    seabedColor: '#484d56',
    accentTint: '#5ac4c2',
    structureType: 'grotto',
    description:
      'An echoing vaulted sea cavern washed in turquoise refractions where lantern-lit octopuses, crystal eels, and abyssal strays rise on high tides.',
  },
  {
    id: 'lighthouse_trench',
    name: 'Lighthouse Trench',
    subtitle: 'Outer Cliff Drop-Off',
    unlockCost: 1850,
    maxDepthMeters: 55,
    difficultyLabel: 'Master Angler',
    waterTopColor: '#2a5a7b',
    waterMidColor: '#193a57',
    waterDeepColor: '#0b1d30',
    seabedColor: '#3a424d',
    accentTint: '#e3a845',
    structureType: 'lighthouse',
    description:
      'Beneath the sweeping amber beacon of Cape Oakhaven, the seabed plunges into cobalt ocean trenches patrolled by marlins, oarfish, and living fossils.',
  },
];

export const SPOT_BY_ID: Record<SpotId, CoastalSpot> = COASTAL_SPOTS.reduce(
  (acc, spot) => {
    acc[spot.id] = spot;
    return acc;
  },
  {} as Record<SpotId, CoastalSpot>
);
