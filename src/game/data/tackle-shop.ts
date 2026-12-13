import { BaitId, BaitItem, ReelItem, RodItem } from '../types';

export const ROD_CATALOG: RodItem[] = [
  {
    id: 'bamboo_cane',
    name: 'Split Bamboo Cane',
    cost: 0,
    castPower: 1.0,
    tensionTolerance: 1.0,
    counterWindowBonus: 0,
    rodColor: '#b7894a',
    description: 'Supple harbor cane with wrapped linen ferrules. Honest and nimble for pier waters.',
  },
  {
    id: 'ashwood_cast',
    name: 'Ashwood Coastal Cast',
    cost: 130,
    castPower: 1.15,
    tensionTolerance: 1.18,
    counterWindowBonus: 0.08,
    rodColor: '#8d5b34',
    description: 'Steamed ash blank that reaches mid-reef ledges and absorbs sudden head-shakes.',
  },
  {
    id: 'brass_ferrule_cedar',
    name: 'Brass-Ferrule Sea Cedar',
    cost: 360,
    castPower: 1.28,
    tensionTolerance: 1.38,
    counterWindowBonus: 0.16,
    rodColor: '#6f4027',
    description: 'Hand-planed cedar with milled brass guides built for heavy tidal currents.',
  },
  {
    id: 'ironwood_trench',
    name: 'Ironwood Wreck Pole',
    cost: 780,
    castPower: 1.42,
    tensionTolerance: 1.62,
    counterWindowBonus: 0.24,
    rodColor: '#3f342d',
    description: 'High-backbone boat rod engineered to haul trophy wreck dwellers from the ribs.',
  },
  {
    id: 'captains_sovereign',
    name: "Captain's Sovereign",
    cost: 1550,
    castPower: 1.58,
    tensionTolerance: 1.95,
    counterWindowBonus: 0.34,
    rodColor: '#1f3644',
    description: 'Master-crafted whalebone and lacquered walnut rod capable of taming trench leviathans.',
  },
];

export const REEL_CATALOG: ReelItem[] = [
  {
    id: 'hemp_spool',
    name: 'Wooden Hemp Spool',
    cost: 0,
    reelSpeed: 1.0,
    dragCooling: 1.0,
    lineStrength: 1.0,
    description: 'Turned birch spool with tarred twine. Watch surges carefully!',
  },
  {
    id: 'waxed_linen_winch',
    name: 'Waxed Linen Brass Reel',
    cost: 120,
    reelSpeed: 1.16,
    dragCooling: 1.22,
    lineStrength: 1.18,
    description: 'Smooth brass clicker drag that bleeds off heat cleanly when fish bolt.',
  },
  {
    id: 'braided_silk_drum',
    name: 'Braided Silk Harbor Drum',
    cost: 340,
    reelSpeed: 1.32,
    dragCooling: 1.44,
    lineStrength: 1.4,
    description: 'Tightly woven silk line with minimal stretch and crisp counter-pull feedback.',
  },
  {
    id: 'salt_fluorocarbon',
    name: 'Saltwater Star-Drag',
    cost: 740,
    reelSpeed: 1.5,
    dragCooling: 1.72,
    lineStrength: 1.68,
    description: 'Sealed bronze star-drag with clear fluorocarbon leader for wary grotto hunters.',
  },
  {
    id: 'abyssal_wire',
    name: 'Abyssal Brass Winch',
    cost: 1480,
    reelSpeed: 1.72,
    dragCooling: 2.05,
    lineStrength: 2.05,
    description: 'Deep-sea geared winch spooled with braided phosphor-wire for mythic trench battles.',
  },
];

export const BAIT_CATALOG: BaitItem[] = [
  {
    id: 'bread_crumb',
    name: 'Sourdough Crumb',
    costPerPack: 0,
    packSize: 999,
    biteSpeedBonus: 1.0,
    rarityBonus: 1.0,
    color: '#e5cf9e',
    description: 'Always free from the harbor bakery. Attracts schooling harbor and flatwater fish.',
  },
  {
    id: 'sandworm',
    name: 'Tidal Sandworm',
    costPerPack: 28,
    packSize: 10,
    biteSpeedBonus: 1.2,
    rarityBonus: 1.25,
    color: '#c96f55',
    description: 'Dug at low tide. Prized by reef nibblers, flatfish, and saltmarsh cruisers.',
  },
  {
    id: 'silver_minnow',
    name: 'Live Silver Minnow',
    costPerPack: 55,
    packSize: 8,
    biteSpeedBonus: 1.32,
    rarityBonus: 1.55,
    color: '#9dbbd1',
    description: 'Flashing live bait that draws swift pelagic hunters and stalking predators.',
  },
  {
    id: 'kelp_crab',
    name: 'Speckled Kelp Crab',
    costPerPack: 85,
    packSize: 8,
    biteSpeedBonus: 1.28,
    rarityBonus: 1.8,
    color: '#b85633',
    description: 'Sinks straight to wreck ribs and rocky ledges where heavy bottom-dwellers lurk.',
  },
  {
    id: 'glowing_squid',
    name: 'Lantern Squid Jig',
    costPerPack: 135,
    packSize: 6,
    biteSpeedBonus: 1.4,
    rarityBonus: 2.25,
    color: '#5ad1cc',
    description: 'Hand-painted phosphorescent squid lure irresistible in sea caves and dusk waters.',
  },
  {
    id: 'storm_feather',
    name: 'Gilded Storm Feather',
    costPerPack: 210,
    packSize: 5,
    biteSpeedBonus: 1.5,
    rarityBonus: 2.9,
    color: '#e0a538',
    description: 'Tied with gull hackle and copper wire—summons trophy and mythic coastal legends.',
  },
];

export function getRodById(id: string): RodItem {
  return ROD_CATALOG.find((r) => r.id === id) ?? ROD_CATALOG[0];
}

export function getReelById(id: string): ReelItem {
  return REEL_CATALOG.find((r) => r.id === id) ?? REEL_CATALOG[0];
}

export function getBaitById(id: BaitId): BaitItem {
  return BAIT_CATALOG.find((b) => b.id === id) ?? BAIT_CATALOG[0];
}
