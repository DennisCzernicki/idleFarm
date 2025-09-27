export type SeedType = 'wheat' | 'corn' | 'pumpkin';
export type BuildingType = 'barn' | 'silo' | 'well';

export type PlotStage = 'empty' | 'growing' | 'ready';

export interface PlotState {
  id: number;
  seedType: SeedType | null;
  plantedAt: number | null;
  stage: PlotStage;
}

export interface GameSnapshot {
  coins: number;
  storedCrops: number;
  inventory: Record<SeedType, number>;
  plots: PlotState[];
  barnLevel: number;
  siloLevel: number;
  wellLevel: number;
  unlockedSkins: string[];
  activeSkin: string;
  lastTick: number;
  selectedSeed: SeedType | null;
}
