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

  it('resets scenario progress, warnings and traffic while preserving view preferences', () => {
    const store = useSimulationStore.getState();
    store.chooseScenario('S07');
    store.changeMode('overview');
    store.changeTheme('day');
    store.start();
    store.advance(1);
    expect(useSimulationStore.getState().simulation.warnings).toHaveLength(1);

    useSimulationStore.getState().reset();
    const state = useSimulationStore.getState().simulation;
    expect(state.scenario.id).toBe('S07');
    expect(state.clock).toMatchObject({ elapsedSeconds: 0, status: 'idle' });
    expect(state.vehicle.speedKmh).toBe(0);
    expect(state.vehicle.position).toEqual({ x: 0, z: 0 });
    expect(state.warnings).toEqual([]);
    expect(state.events).toEqual([]);
    expect(state.camera).toMatchObject({ visualizationMode: 'overview', theme: 'day' });
  });
});
