import { Plot } from './Plot';
import { useGameStore } from '../store/gameStore';

export const Field = () => {
  const plots = useGameStore((state) => state.plots);

  return (
    <div className="field-grid">
      {plots.map((plot) => (
        <Plot key={plot.id} plot={plot} />
      ))}
    </div>
  );
};
