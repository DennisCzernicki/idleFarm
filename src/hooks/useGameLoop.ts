import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export const useGameLoop = () => {
  const tick = useGameStore((state) => state.tick);
  const loadGame = useGameStore((state) => state.loadGame);
  const saveGame = useGameStore((state) => state.saveGame);

  useEffect(() => {
    loadGame();
  }, [loadGame]);

  useEffect(() => {
    const interval = window.setInterval(() => tick(), 1000);
    return () => window.clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    // Mirror idle-game persistence expectations.
    const autosaveInterval = window.setInterval(() => saveGame(), 10000);
    const handleUnload = () => saveGame();
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      window.clearInterval(autosaveInterval);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [saveGame]);
};
