import { afterEach, describe, expect, it } from 'vitest';
import { createInitialState } from './simulation';
import { useSimulationStore } from './store';

const resetStore = () => {
  useSimulationStore.setState({ simulation: createInitialState('S01') });
};

afterEach(resetStore);

describe('public simulation store actions', () => {
  it('coordinates start, tick, pause and resume actions', () => {
    const store = useSimulationStore.getState();
    store.start();
    useSimulationStore.getState().advance(0.5);
    expect(useSimulationStore.getState().simulation.clock.elapsedSeconds).toBe(0.5);
    useSimulationStore.getState().pause();
    const pausedTime = useSimulationStore.getState().simulation.clock.elapsedSeconds;
    useSimulationStore.getState().advance(1);
    expect(useSimulationStore.getState().simulation.clock.elapsedSeconds).toBe(pausedTime);
    useSimulationStore.getState().resume();
    expect(useSimulationStore.getState().simulation.clock.status).toBe('running');
  });

  it('keeps renderer preferences while choosing a fresh scenario', () => {
    const store = useSimulationStore.getState();
    store.changeMode('overview');
    store.changeTheme('day');
    store.chooseScenario('S04');
    const state = useSimulationStore.getState().simulation;
    expect(state.scenario.id).toBe('S04');
    expect(state.camera.visualizationMode).toBe('overview');
    expect(state.camera.theme).toBe('day');
    expect(state.clock.elapsedSeconds).toBe(0);
  });
});
