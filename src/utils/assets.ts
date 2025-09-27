import type { SyntheticEvent } from 'react';
import { BuildingType, SeedType } from '../types';

const BASE = '/assets/pixelart';
const FALLBACK = `${BASE}/fallback.png`;

export const getCropAsset = (seed: SeedType) => `${BASE}/crops/${seed}.png`;
export const getFarmerAsset = (skin: string) => `${BASE}/farmer/${skin}.png`;
export const getBuildingAsset = (building: BuildingType) => `${BASE}/buildings/${building}.png`;

export const handleImageError = (event: SyntheticEvent<HTMLImageElement>) => {
  const target = event.currentTarget;
  if (target.src.endsWith('fallback.png')) {
    return;
  }
  target.src = FALLBACK;
};
