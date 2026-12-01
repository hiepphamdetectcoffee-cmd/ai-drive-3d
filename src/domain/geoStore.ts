import { create } from 'zustand';
import {
  createGeoPlaybackState,
  pauseGeoPlayback,
  resetGeoPlayback,
  setGeoPlaybackRate,
  startGeoPlayback,
  stepGeoPlayback,
} from './geoPlayback';
import type { GeoPlaybackState } from './geoPlayback';

interface GeoStore {
  playback: GeoPlaybackState;
  start: () => void;
  pause: () => void;
  reset: () => void;
  changeRate: (rate: number) => void;
  advance: (deltaSeconds: number) => void;
}

export const useGeoStore = create<GeoStore>((set) => ({
  playback: createGeoPlaybackState(),
  start: () => set((store) => ({ playback: startGeoPlayback(store.playback) })),
  pause: () => set((store) => ({ playback: pauseGeoPlayback(store.playback) })),
  reset: () => set((store) => ({ playback: resetGeoPlayback(store.playback) })),
  changeRate: (rate) => set((store) => ({ playback: setGeoPlaybackRate(store.playback, rate) })),
  advance: (deltaSeconds) => set((store) => {
    const next = stepGeoPlayback(store.playback, deltaSeconds);
    return next === store.playback ? store : { playback: next };
  }),
}));
