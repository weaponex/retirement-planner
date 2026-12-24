// The browser entry point: one plan store connected to the engine Worker,
// loaded from and autosaved to the browser (stage 7; design: Persistence), and
// the app shell.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { askToKeep, browserStorage, readSaved, startAutosave } from './state/persistence/storage';
import { PlanStoreContext } from './state/react';
import { createPlanStore } from './state/store';
import { App } from './ui/App';
import { bundledConfig } from './ui/config';
import { startTheme } from './ui/theme';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/space-grotesk/600.css';
import './ui/theme.css';
import './ui/styles.css';
import './ui/dark.css';
import { createEngineClient } from './worker/client';
import { createWorker } from './worker/createWorker';

startTheme();
const storage = browserStorage();
const saved = readSaved(storage, { appVersion: __APP_VERSION__, now: new Date() });
const store = createPlanStore({
  cfg: bundledConfig(),
  connect: (callbacks) => createEngineClient(createWorker, __APP_VERSION__, callbacks),
  ...(saved.file && { initial: saved.file }),
  ...(saved.recovered && { recovered: saved.recovered }),
});
startAutosave(store, { storage, appVersion: __APP_VERSION__, events: window });
if (!storage) store.getState().setSaveProblem({ kind: 'failed' });
else
  void askToKeep(navigator.storage).then((kept) => {
    if (!kept) store.getState().setSaveProblem({ kind: 'not_kept' });
  });

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <PlanStoreContext.Provider value={store}>
        <App />
      </PlanStoreContext.Provider>
    </StrictMode>,
  );
}
