import { create } from 'zustand';
import {
  BARN_CAPACITY_BY_LEVEL,
  BUILDING_DEFINITIONS,
  BUILDING_MAX_LEVEL,
  SEED_DEFINITIONS,
  SEED_TYPES,
  SILO_SPEED_MODIFIERS,
  SKIN_COST,
  SKINS,
  SAVE_KEY,
  WELL_COST_MODIFIERS
} from '../constants';
import type { BuildingType, GameSnapshot, PlotState, PlotStage, SeedType } from '../types';

interface GameState extends GameSnapshot {
  plantSeed: (plotId: number, seed: SeedType) => void;
  harvestCrop: (plotId: number) => void;
  selectSeed: (seed: SeedType | null) => void;
  upgradeBuilding: (building: BuildingType) => void;
  tick: () => void;
  buySkin: (skin: string) => void;
  setSkin: (skin: string) => void;
  sellCrops: (seed: SeedType) => void;
  sellAllCrops: () => void;
  saveGame: () => void;
  loadGame: () => void;
  resetGame: () => void;
}

const createEmptyInventory = (): Record<SeedType, number> =>
  SEED_TYPES.reduce(
    (acc, seed) => {
      acc[seed] = 0;
      return acc;
    },
    {} as Record<SeedType, number>
  );

const sumInventory = (inventory: Record<SeedType, number>) =>
  SEED_TYPES.reduce((total, seed) => total + Math.max(0, Math.floor(inventory[seed] ?? 0)), 0);

const getInventoryValue = (inventory: Record<SeedType, number>) =>
  SEED_TYPES.reduce((total, seed) => total + Math.max(0, Math.floor(inventory[seed] ?? 0)) * SEED_DEFINITIONS[seed].sellValue, 0);

// Nine plots arranged into a 3×3 board.
const createDefaultPlots = (): PlotState[] =>
  Array.from({ length: 9 }, (_, id) => ({
    id,
    seedType: null,
    plantedAt: null,
    stage: 'empty' as const
  }));

const createDefaultSnapshot = (): GameSnapshot => ({
  coins: 120,
  storedCrops: 0,
  inventory: createEmptyInventory(),
  plots: createDefaultPlots(),
  barnLevel: 1,
  siloLevel: 1,
  wellLevel: 1,
  unlockedSkins: ['default'],
  activeSkin: 'default',
  lastTick: Date.now(),
  selectedSeed: null
});

const getBarnCapacity = (level: number) => BARN_CAPACITY_BY_LEVEL[Math.max(0, level - 1)] ?? BARN_CAPACITY_BY_LEVEL[0];
const getSiloModifier = (level: number) => SILO_SPEED_MODIFIERS[Math.max(0, level - 1)] ?? 1;
const getWellModifier = (level: number) => WELL_COST_MODIFIERS[Math.max(0, level - 1)] ?? 1;

const coerceStage = (stage: PlotStage | null | undefined): PlotStage => {
  if (stage === 'growing' || stage === 'ready') {
    return stage;
  }
  return 'empty';
};

// Applies current well discount to the base seed cost.
const getSeedCost = (seed: SeedType, wellLevel: number) => {
  const base = SEED_DEFINITIONS[seed].cost;
  const modifier = getWellModifier(wellLevel);
  return Math.max(1, Math.floor(base * modifier));
};

const buildSnapshot = (state: GameState): GameSnapshot => ({
  coins: state.coins,
  storedCrops: state.storedCrops,
  inventory: state.inventory,
  plots: state.plots,
  barnLevel: state.barnLevel,
  siloLevel: state.siloLevel,
  wellLevel: state.wellLevel,
  unlockedSkins: state.unlockedSkins,
  activeSkin: state.activeSkin,
  lastTick: state.lastTick,
  selectedSeed: state.selectedSeed
});

// Ensures data loaded from storage is valid and fills in any missing fields.
const sanitizeSnapshot = (incoming: Partial<GameSnapshot> | null | undefined): GameSnapshot => {
  const snapshot = createDefaultSnapshot();
  if (!incoming) {
    return snapshot;
  }

  const unlockedSkins = Array.from(new Set(incoming.unlockedSkins ?? snapshot.unlockedSkins)).filter((skin) =>
    SKINS.includes(skin as (typeof SKINS)[number])
  );

  const legacyStored = Math.max(0, Math.floor(incoming.storedCrops ?? snapshot.storedCrops));
  const sanitizedInventory = createEmptyInventory();
  const incomingInventory = incoming.inventory as Partial<Record<SeedType, number>> | undefined;
  if (incomingInventory) {
    SEED_TYPES.forEach((seed) => {
      const value = incomingInventory[seed];
      const numeric = typeof value === 'number' ? value : Number(value);
      sanitizedInventory[seed] = Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
    });
  } else if (legacyStored > 0) {
    // Legacy saves only tracked a total count; assume wheat so progress is preserved until crops are sold manually.
    sanitizedInventory.wheat = legacyStored;
  }
  const sanitizedStoredCrops = sumInventory(sanitizedInventory);

  const sanitized: GameSnapshot = {
    ...snapshot,
    ...incoming,
    plots:
      incoming.plots && incoming.plots.length === 9
        ? incoming.plots.map((plot, idx) => ({
            id: idx,
            seedType: plot.seedType ?? null,
            plantedAt: plot.plantedAt ?? null,
            stage: coerceStage(plot.stage as PlotStage | null | undefined)
          }))
        : snapshot.plots,
    unlockedSkins: unlockedSkins.length > 0 ? unlockedSkins : snapshot.unlockedSkins,
    activeSkin: SKINS.includes((incoming.activeSkin as (typeof SKINS)[number]) ?? '')
      ? (incoming.activeSkin as string)
      : snapshot.activeSkin,
    selectedSeed: incoming.selectedSeed && SEED_DEFINITIONS[incoming.selectedSeed] ? incoming.selectedSeed : null,
    inventory: sanitizedInventory,
    storedCrops: sanitizedStoredCrops
  };

  return sanitized;
};

export const useGameStore = create<GameState>((set, get) => ({
  ...createDefaultSnapshot(),
  plantSeed: (plotId, seed) => {
    const state = get();
    const plot = state.plots.find((p) => p.id === plotId);
    if (!plot || plot.stage !== 'empty') {
      return;
    }

    const cost = getSeedCost(seed, state.wellLevel);
    if (state.coins < cost) {
      return;
    }

    const updatedPlots = state.plots.map((p) =>
      p.id === plotId
        ? {
            ...p,
            seedType: seed,
            plantedAt: Date.now(),
            stage: 'growing' as const
          }
        : p
    );

    set({
      coins: state.coins - cost,
      plots: updatedPlots
    });
  },
  harvestCrop: (plotId) => {
    const state = get();
    const plot = state.plots.find((p) => p.id === plotId);
    if (!plot || plot.stage !== 'ready' || !plot.seedType) {
      return;
    }

    const def = SEED_DEFINITIONS[plot.seedType];
    const maxStorage = getBarnCapacity(state.barnLevel);
    const availableSpace = Math.max(0, maxStorage - state.storedCrops);
    if (availableSpace <= 0) {
      return;
    }

    const harvestAmount = Math.min(def.yield, availableSpace);

    const updatedPlots = state.plots.map((p) =>
      p.id === plotId
        ? {
            ...p,
            seedType: null,
            plantedAt: null,
            stage: 'empty' as const
          }
        : p
    );

    const currentInventory = state.inventory ?? createEmptyInventory();
    const updatedInventory = {
      ...currentInventory,
      [plot.seedType]: (currentInventory[plot.seedType] ?? 0) + harvestAmount
    };
    const totalStored = sumInventory(updatedInventory);

    set({
      plots: updatedPlots,
      inventory: updatedInventory,
      storedCrops: totalStored
    });
  },
  selectSeed: (seed) => {
    set({ selectedSeed: seed });
  },
  upgradeBuilding: (building) => {
    const state = get();
    const currentLevels = {
      barn: state.barnLevel,
      silo: state.siloLevel,
      well: state.wellLevel
    };

    const currentLevel = currentLevels[building];
    if (currentLevel >= BUILDING_MAX_LEVEL) {
      return;
    }

    const definition = BUILDING_DEFINITIONS[building];
    const upgradeCost = definition.upgradeCosts[currentLevel - 1];
    if (state.coins < upgradeCost) {
      return;
    }

    const nextLevels = { ...currentLevels, [building]: currentLevel + 1 };

    set({
      coins: state.coins - upgradeCost,
      barnLevel: nextLevels.barn,
      siloLevel: nextLevels.silo,
      wellLevel: nextLevels.well
    });
  },
  tick: () => {
    const state = get();
    const now = Date.now();
    const modifier = getSiloModifier(state.siloLevel);

    const updatedPlots = state.plots.map((plot) => {
      if (plot.stage !== 'growing' || !plot.seedType || !plot.plantedAt) {
        return plot;
      }

      const def = SEED_DEFINITIONS[plot.seedType];
      const requiredTime = (def.baseGrowTime * 1000) / modifier;
      const elapsed = now - plot.plantedAt;
      if (elapsed >= requiredTime) {
        return {
          ...plot,
          stage: 'ready' as const
        };
      }

      return plot;
    });

    set({ plots: updatedPlots, lastTick: now });
  },
  buySkin: (skin) => {
    const state = get();
    if (!SKINS.includes(skin as (typeof SKINS)[number])) {
      return;
    }
    if (state.unlockedSkins.includes(skin)) {
      set({ activeSkin: skin });
      return;
    }
    if (state.coins < SKIN_COST) {
      return;
    }
    set({
      coins: state.coins - SKIN_COST,
      unlockedSkins: [...state.unlockedSkins, skin],
      activeSkin: skin
    });
  },
  setSkin: (skin) => {
    const state = get();
    if (state.unlockedSkins.includes(skin)) {
      set({ activeSkin: skin });
    }
  },
  sellCrops: (seed) => {
    const state = get();
    const currentInventory = state.inventory ?? createEmptyInventory();
    const available = currentInventory[seed] ?? 0;
    if (available <= 0) {
      return;
    }
    const def = SEED_DEFINITIONS[seed];
    const updatedInventory = {
      ...currentInventory,
      [seed]: 0
    };
    const totalStored = sumInventory(updatedInventory);
    const earnedCoins = available * def.sellValue;

    set({
      coins: state.coins + earnedCoins,
      inventory: updatedInventory,
      storedCrops: totalStored
    });
  },
  sellAllCrops: () => {
    const state = get();
    const totalValue = getInventoryValue(state.inventory ?? createEmptyInventory());
    if (totalValue <= 0) {
      return;
    }
    set({
      coins: state.coins + totalValue,
      inventory: createEmptyInventory(),
      storedCrops: 0
    });
  },
  saveGame: () => {
    if (typeof window === 'undefined') {
      return;
    }
    const snapshot = buildSnapshot(get());
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
  },
  loadGame: () => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as Partial<GameSnapshot>;
      const sanitized = sanitizeSnapshot(parsed);
      set({ ...sanitized });
    } catch (error) {
      console.error('Failed to load save', error);
    }
  },
  resetGame: () => {
    set({ ...createDefaultSnapshot() });
  }
}));

export const selectors = {
  getBarnCapacity,
  getSeedCost,
  getSiloModifier,
  getWellModifier,
  getInventoryValue
};
