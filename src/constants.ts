import { SeedType, BuildingType } from './types';

export const SEED_TYPES: SeedType[] = ['wheat', 'corn', 'pumpkin'];

export interface SeedDefinition {
  name: string;
  description: string;
  cost: number;
  baseGrowTime: number; // seconds
  yield: number; // units harvested
  sellValue: number; // coins per unit
}

export const SEED_DEFINITIONS: Record<SeedType, SeedDefinition> = {
  wheat: {
    name: 'Wheat',
    description: 'Grows quickly and yields steady coins.',
    cost: 6,
    baseGrowTime: 5,
    yield: 4,
    sellValue: 2
  },
  corn: {
    name: 'Corn',
    description: 'Balanced growth with better returns.',
    cost: 10,
    baseGrowTime: 8,
    yield: 6,
    sellValue: 3
  },
  pumpkin: {
    name: 'Pumpkin',
    description: 'Slow to mature but highly profitable.',
    cost: 16,
    baseGrowTime: 12,
    yield: 10,
    sellValue: 4
  }
};

export const BUILDING_MAX_LEVEL = 3;

export interface BuildingDefinition {
  name: string;
  description: string;
  upgradeCosts: number[]; // index 0 => upgrade to level 2
}

export const BUILDING_DEFINITIONS: Record<BuildingType, BuildingDefinition> = {
  barn: {
    name: 'Barn',
    description: 'Increases crop storage capacity.',
    upgradeCosts: [60, 120]
  },
  silo: {
    name: 'Silo',
    description: 'Speeds up crop growth.',
    upgradeCosts: [80, 160]
  },
  well: {
    name: 'Well',
    description: 'Reduces seed purchase costs.',
    upgradeCosts: [70, 140]
  }
};

export const BARN_CAPACITY_BY_LEVEL = [40, 60, 90];
export const SILO_SPEED_MODIFIERS = [1, 1.2, 1.4];
export const WELL_COST_MODIFIERS = [1, 0.9, 0.8];

export const SKINS = ['default', 'skin1', 'skin2'] as const;
export const SKIN_COST = 150;

export const SAVE_KEY = 'pixelpal-idle-save-v1';
