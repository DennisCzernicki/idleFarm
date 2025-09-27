import { Field } from './components/Field';
import { Farmer } from './components/Farmer';
import { HUD } from './components/HUD';
import { useGameLoop } from './hooks/useGameLoop';
import './App.css';

const App = () => {
  useGameLoop();

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>TheIdleFarm</h1>
        <p>Plant, harvest, upgrade, and relax while your farm thrives.</p>
      </header>
      <main className="app-main">
        <section className="field-wrapper">
          <div className="field-surface">
            <Field />
            <Farmer />
          </div>
        </section>
        <aside className="hud-wrapper">
          <HUD />
        </aside>
      </main>
    </div>
  );
};

export default App;
