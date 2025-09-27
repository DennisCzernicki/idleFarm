import { BUILDING_DEFINITIONS, BUILDING_MAX_LEVEL, SEED_DEFINITIONS, SEED_TYPES, SKIN_COST, SKINS } from '../constants';
import { useGameStore, selectors } from '../store/gameStore';
import type { BuildingType, SeedType } from '../types';
import { getBuildingAsset, getCropAsset, handleImageError } from '../utils/assets';

const BUILDINGS: BuildingType[] = ['barn', 'silo', 'well'];

export const HUD = () => {
  const coins = useGameStore((state) => state.coins);
  const storedCrops = useGameStore((state) => state.storedCrops);
  const inventory = useGameStore((state) => state.inventory);
  const barnLevel = useGameStore((state) => state.barnLevel);
  const siloLevel = useGameStore((state) => state.siloLevel);
  const wellLevel = useGameStore((state) => state.wellLevel);
  const selectedSeed = useGameStore((state) => state.selectedSeed);
  const unlockedSkins = useGameStore((state) => state.unlockedSkins);
  const activeSkin = useGameStore((state) => state.activeSkin);
  const selectSeed = useGameStore((state) => state.selectSeed);
  const upgradeBuilding = useGameStore((state) => state.upgradeBuilding);
  const buySkin = useGameStore((state) => state.buySkin);
  const setSkin = useGameStore((state) => state.setSkin);
  const sellCrops = useGameStore((state) => state.sellCrops);
  const sellAllCrops = useGameStore((state) => state.sellAllCrops);

  const barnCapacity = selectors.getBarnCapacity(barnLevel);
  const growthBoost = selectors.getSiloModifier(siloLevel);
  const costModifier = selectors.getWellModifier(wellLevel);
  const growthBoostPercent = Math.round((growthBoost - 1) * 100);
  const seedDiscountPercent = Math.max(0, Math.round((1 - costModifier) * 100));
  const totalInventoryValue = selectors.getInventoryValue(inventory);
  const hasStoredCrops = storedCrops > 0;

  const handleSeedClick = (seed: SeedType) => {
    selectSeed(selectedSeed === seed ? null : seed);
  };

  return (
    <aside className="hud">
      <section className="hud-panel hud-status">
        <h2>Status</h2>
        <div className="status-grid">
          <div className="status-card">
            <span className="status-label">Coins</span>
            <span className="status-value">{coins}</span>
          </div>
          <div className="status-card">
            <span className="status-label">Storage</span>
            <span className="status-value">{storedCrops} / {barnCapacity}</span>
          </div>
          <div className="status-card">
            <span className="status-label">Growth Boost</span>
            <span className="status-value">{growthBoostPercent}%</span>
          </div>
          <div className="status-card">
            <span className="status-label">Seed Discount</span>
            <span className="status-value">{seedDiscountPercent}%</span>
          </div>
        </div>
      </section>

      <section className="hud-panel hud-storage">
        <div className="panel-heading">
          <h2>Storage</h2>
          <button
            type="button"
            className="storage-sell-all"
            onClick={sellAllCrops}
            disabled={!hasStoredCrops}
          >
            Sell All · {totalInventoryValue} coins
          </button>
        </div>
        <div className="storage-grid">
          {SEED_TYPES.map((seed) => {
            const def = SEED_DEFINITIONS[seed];
            const count = inventory[seed] ?? 0;
            const value = count * def.sellValue;
            return (
              <article className="storage-card" key={seed}>
                <div className="storage-art">
                  <img src={getCropAsset(seed)} alt={`${def.name} crop icon`} onError={handleImageError} />
                </div>
                <div className="storage-details">
                  <div className="storage-header">
                    <strong>{def.name}</strong>
                    <span className="storage-count">{count}</span>
                  </div>
                  <div className="storage-value">Value: {value}</div>
                  <button
                    type="button"
                    className="storage-sell-button"
                    onClick={() => sellCrops(seed)}
                    disabled={count === 0}
                  >
                    Sell All
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        {!hasStoredCrops && <small className="hud-note">Harvest crops to fill your barns, then sell them here.</small>}
      </section>

      <section className="hud-panel hud-seeds">
        <div className="panel-heading">
          <h2>Seed Shop</h2>
          <span>Select a seed, then click an empty plot</span>
        </div>
        <div className="seed-grid">
          {SEED_TYPES.map((seed) => {
            const def = SEED_DEFINITIONS[seed];
            const cost = selectors.getSeedCost(seed, wellLevel);
            const isSelected = selectedSeed === seed;
            const canAfford = coins >= cost;
            return (
              <button
                key={seed}
                className={`seed-card ${isSelected ? 'selected' : ''} ${!canAfford ? 'disabled' : ''}`}
                type="button"
                onClick={() => handleSeedClick(seed)}
              >
                <div className="seed-art">
                  <img src={getCropAsset(seed)} alt={`${def.name} crop`} onError={handleImageError} />
                </div>
                <div className="seed-details">
                  <strong>{def.name}</strong>
                  <span className="seed-description">{def.description}</span>
                  <div className="seed-stats">
                    <span>Cost: {cost}</span>
                    <span>Grow: {def.baseGrowTime}s</span>
                    <span>Yield: {def.yield}</span>
                    <span>Sell: {def.sellValue}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="hud-panel hud-buildings">
        <h2>Upgrades</h2>
        <div className="building-grid">
          {BUILDINGS.map((building) => {
            const definition = BUILDING_DEFINITIONS[building];
            const currentLevel =
              building === 'barn' ? barnLevel : building === 'silo' ? siloLevel : wellLevel;
            const nextCost =
              currentLevel < BUILDING_MAX_LEVEL
                ? definition.upgradeCosts[currentLevel - 1]
                : null;
            const canUpgrade = nextCost !== null && coins >= (nextCost ?? Infinity);
            return (
              <article className="building-card" key={building}>
                <div className="building-art">
                  <img
                    src={getBuildingAsset(building)}
                    alt={`${definition.name} building`}
                    onError={handleImageError}
                  />
                </div>
                <div className="building-info">
                  <header>
                    <strong>{definition.name}</strong>
                    <span className="building-level">Lv {currentLevel}</span>
                  </header>
                  <p>{definition.description}</p>
                  {nextCost === null ? (
                    <span className="building-maxed">Max level reached</span>
                  ) : (
                    <button
                      type="button"
                      className="upgrade-button"
                      onClick={() => upgradeBuilding(building)}
                      disabled={!canUpgrade}
                    >
                      Upgrade · {nextCost} coins
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="hud-panel hud-skins">
        <h2>Farmer Skins</h2>
        <div className="skins-grid">
          {SKINS.map((skin) => {
            const unlocked = unlockedSkins.includes(skin);
            const isActive = activeSkin === skin;
            return (
              <div key={skin} className={`skin-card ${unlocked ? 'unlocked' : 'locked'} ${isActive ? 'active' : ''}`}>
                <span className="skin-name">{skin}</span>
                {unlocked ? (
                  <button
                    type="button"
                    className="skin-button"
                    onClick={() => setSkin(skin)}
                  >
                    {isActive ? 'Equipped' : 'Equip'}
                  </button>
                ) : (
                  <button type="button" className="skin-button" onClick={() => buySkin(skin)}>
                    Buy · {SKIN_COST}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <small className="hud-note">Skins are cosmetic only — swap sprites later.</small>
      </section>
    </aside>
  );
};
