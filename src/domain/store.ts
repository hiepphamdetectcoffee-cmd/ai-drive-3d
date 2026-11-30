import { create } from 'zustand';
import {
  createInitialState,
  pauseSimulation,
  resumeSimulation,
  selectScenario,
  setFullscreen,
  setPlaybackRate,
  setTheme,
  setVisualizationMode,
  startSimulation,
  stepSimulation,
} from './simulation';
import type { ScenarioId, SimulationState, Theme, VisualizationMode } from './types';

interface SimulationStore {
  simulation: SimulationState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  advance: (deltaSeconds: number) => void;
  chooseScenario: (scenarioId: ScenarioId) => void;
  changeRate: (rate: number) => void;
  changeMode: (mode: VisualizationMode) => void;
  changeTheme: (theme: Theme) => void;
  changeFullscreen: (fullscreen: boolean) => void;
}

export const useSimulationStore = create<SimulationStore>((set) => ({
  simulation: createInitialState('S01'),
  start: () => set((state) => ({ simulation: startSimulation(state.simulation) })),
  pause: () => set((state) => ({ simulation: pauseSimulation(state.simulation) })),
  resume: () => set((state) => ({ simulation: resumeSimulation(state.simulation) })),
  reset: () => set((state) => ({ simulation: selectScenario(state.simulation, state.simulation.scenario.id) })),
  advance: (deltaSeconds) => set((state) => ({ simulation: stepSimulation(state.simulation, deltaSeconds) })),
  chooseScenario: (scenarioId) => set((state) => ({ simulation: selectScenario(state.simulation, scenarioId) })),
  changeRate: (rate) => set((state) => ({ simulation: setPlaybackRate(state.simulation, rate) })),
  changeMode: (mode) => set((state) => ({ simulation: setVisualizationMode(state.simulation, mode) })),
  changeTheme: (theme) => set((state) => ({ simulation: setTheme(state.simulation, theme) })),
  changeFullscreen: (fullscreen) => set((state) => ({ simulation: setFullscreen(state.simulation, fullscreen) })),
}));
