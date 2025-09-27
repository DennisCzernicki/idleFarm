import { SEED_DEFINITIONS } from '../constants';
import { selectors, useGameStore } from '../store/gameStore';
import type { PlotState } from '../types';
import { getCropAsset, handleImageError } from '../utils/assets';

const GROWING_ASSET = '/assets/pixelart/crops/crop.png'; // shared sprout placeholder until bespoke growth art is ready
const SOIL_ASSET = '/assets/pixelart/field/soil.png'; // swap with detailed soil tile once pixel art arrives

interface PlotProps {
  plot: PlotState;
}

export const Plot = ({ plot }: PlotProps) => {
  const selectedSeed = useGameStore((state) => state.selectedSeed);
  const plantSeed = useGameStore((state) => state.plantSeed);
  const harvestCrop = useGameStore((state) => state.harvestCrop);
  const siloLevel = useGameStore((state) => state.siloLevel);
  const lastTick = useGameStore((state) => state.lastTick);

  const hasSeed = !!plot.seedType;
  const isGrowing = plot.stage === 'growing' && hasSeed;
  const isReady = plot.stage === 'ready' && hasSeed;
  const canPlant = plot.stage === 'empty' && !!selectedSeed;

  const growthProgress = (() => {
    if (isReady) {
      return 1;
    }
    if (!(isGrowing && plot.seedType && plot.plantedAt)) {
      return 0;
    }
    const def = SEED_DEFINITIONS[plot.seedType];
    const modifier = selectors.getSiloModifier(siloLevel);
    const requiredTime = (def.baseGrowTime * 1000) / modifier;
    const now = lastTick ?? Date.now();
    const elapsed = now - plot.plantedAt;
    return Math.min(1, elapsed / requiredTime);
  })();

  const cropSprite = (() => {
    if (isReady && plot.seedType) {
      return {
        src: getCropAsset(plot.seedType),
        alt: `${plot.seedType} crop`,
        className: 'plot-image crop-ready'
      };
    }
    if (isGrowing && plot.seedType) {
      return {
        src: GROWING_ASSET,
        alt: 'Growing crop',
        className: 'plot-image crop-growing'
      };
    }
    return null;
  })();

  const statusLabel = (() => {
    if (plot.stage === 'empty') {
      return selectedSeed ? `Plant ${selectedSeed}` : 'Empty plot';
    }
    if (isGrowing && plot.seedType) {
      return `Growing ${plot.seedType}`;
    }
    if (isReady && plot.seedType) {
      return `Harvest ${plot.seedType}`;
    }
    return 'Plot';
  })();

  const handleClick = () => {
    if (plot.stage === 'empty' && selectedSeed) {
      plantSeed(plot.id, selectedSeed);
      return;
    }
    if (plot.stage === 'ready') {
      harvestCrop(plot.id);
    }
  };

  return (
    <button
      className={[
        'plot',
        `plot-${plot.stage}`,
        hasSeed ? 'plot-filled' : 'plot-empty',
        isGrowing ? 'plot-growing' : '',
        isReady ? 'plot-ready' : '',
        canPlant ? 'plot-can-plant' : ''
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={handleClick}
      type="button"
      aria-label={statusLabel}
    >
      <div className="plot-content">
        <div className="plot-base" style={{ backgroundImage: `url(${SOIL_ASSET})` }} />
        {cropSprite && (
          <img src={cropSprite.src} alt={cropSprite.alt} className={cropSprite.className} onError={handleImageError} />
        )}
        {isGrowing && (
          <div className="plot-progress" aria-hidden="true">
            <div className="plot-progress-bar" style={{ width: `${Math.round(growthProgress * 100)}%` }} />
          </div>
        )}
      </div>
    </button>
  );
};
