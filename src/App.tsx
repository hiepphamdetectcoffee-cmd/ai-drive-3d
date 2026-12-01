import { lazy, Suspense, useEffect, useState } from 'react';
import { SCENARIOS, sortWarningsByPriority } from './domain/simulation';
import { useSimulationStore } from './domain/store';
import { useGeoStore } from './domain/geoStore';
import { H01_ROUTE, H01_SPEED_KMH } from './domain/geoPlayback';
import type { GeoPlaybackState } from './domain/geoPlayback';
import { DrivingScene } from './scene/DrivingScene';
import type { SimulationState, VisualizationMode, WarningSeverity } from './domain/types';

// MapLibre is only downloaded when the Hà Nội map is opened.
const HanoiMapView = lazy(() => import('./map/HanoiMapView'));

const modeOptions: { id: VisualizationMode; label: string }[] = [
  { id: 'driving', label: 'Driving' },
  { id: 'navigation', label: 'Navigation' },
  { id: 'overview', label: 'Overview' },
];

const scenarioSelectLabels: Record<string, string> = {
  S01: 'Cruise',
  S02: 'Turn',
  S03: 'Slow lead',
  S04: 'Moto',
  S05: 'Red light',
  S06: 'Limit sign',
  S07: 'Over limit',
  S08: 'GPS loss',
  S09: 'Off route',
  S10: 'Arrival',
};

const formatDistance = (kilometres: number) => kilometres < 1
  ? `${Math.max(0, Math.round(kilometres * 1000))} m`
  : `${kilometres.toFixed(1)} km`;

const formatClock = (seconds: number) => {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainingSeconds}`;
};

const maneuverGlyph = (maneuver: string) => {
  const label = maneuver.toLowerCase();
  if (label.includes('left')) return '↰';
  if (label.includes('right')) return '↱';
  if (label.includes('stop')) return '■';
  if (label.includes('speed')) return '↓';
  if (label.includes('arriv') || label.includes('reached')) return '◆';
  return '↑';
};

type ClockStatus = 'idle' | 'running' | 'paused' | 'completed';

/** Everything the dashboard panels show, from whichever world is active. */
interface DashboardView {
  speedKmh: number | null;
  speedLimitKmh: number | null;
  gpsLost: boolean;
  gpsLabel: string;
  gpsTitle: string;
  destination: string;
  remainingKm: number;
  etaMinutes: number;
  progressPercent: number;
  navigationStatus: string;
  warning: { severity: WarningSeverity; message: string } | null;
  maneuver: string;
  maneuverDetail: string;
  elapsedSeconds: number;
  clockStatus: ClockStatus;
  playbackRate: number;
  scenarioTitle: string;
  scenarioId: string;
}

const syntheticView = (simulation: SimulationState): DashboardView => {
  const currentWarning = sortWarningsByPriority(simulation.warnings)[0];
  return {
    speedKmh: simulation.vehicle.speedKmh,
    speedLimitKmh: simulation.vehicle.speedLimitKmh,
    gpsLost: !simulation.vehicle.gpsAvailable,
    gpsLabel: simulation.vehicle.gpsAvailable ? 'GPS SIM' : 'GPS LOST · STALE POSITION',
    gpsTitle: simulation.vehicle.gpsAvailable ? 'Synthetic GPS position is current' : 'Position is stale after simulated GPS loss',
    destination: simulation.navigation.destination,
    remainingKm: simulation.navigation.remainingDistanceKm,
    etaMinutes: simulation.navigation.etaMinutes,
    progressPercent: simulation.navigation.status === 'ARRIVED' ? 100 : Math.min(99, Math.floor(simulation.navigation.routeProgress * 100)),
    navigationStatus: simulation.navigation.status.replace('_', ' '),
    warning: currentWarning ? { severity: currentWarning.severity, message: currentWarning.message } : null,
    maneuver: simulation.navigation.nextManeuver,
    maneuverDetail: `${Math.round(simulation.navigation.distanceToManeuverM)} m ahead · illustrative route`,
    elapsedSeconds: simulation.clock.elapsedSeconds,
    clockStatus: simulation.clock.status,
    playbackRate: simulation.clock.playbackRate,
    scenarioTitle: simulation.scenario.title,
    scenarioId: simulation.scenario.id,
  };
};

const hanoiView = (playback: GeoPlaybackState): DashboardView => {
  const fix = playback.telemetry.lastValid;
  const { freshness, navigation } = playback;
  const arrived = navigation.status === 'ARRIVED';
  const fixAgeS = fix ? Math.max(0, Math.floor(playback.elapsedS - (Date.parse(fix.timestamp) - Date.parse('2026-12-01T03:00:00.000Z')) / 1000)) : 0;
  const gpsLabel = !fix
    ? 'GPS SIM · NO FIX YET'
    : freshness === 'current' ? 'GPS SIM · OSM ROUTE' : freshness === 'stale' ? `GPS STALE · LAST FIX ${fixAgeS}s` : 'GPS LOST · STALE POSITION';
  return {
    // Never show a speed derived from a fix that is no longer current.
    speedKmh: fix && freshness === 'current' ? fix.speed_kmh : null,
    // No verified Hà Nội speed-limit source exists (R-01), so the limit stays unknown.
    speedLimitKmh: null,
    gpsLost: fix !== null && freshness !== 'current',
    gpsLabel,
    gpsTitle: 'Simulated 1 Hz GPS fixes along OpenStreetMap road geometry',
    destination: H01_ROUTE.destination,
    remainingKm: navigation.remainingM / 1000,
    etaMinutes: arrived ? 0 : Math.ceil(navigation.remainingM / 1000 / H01_SPEED_KMH * 60),
    progressPercent: arrived ? 100 : Math.min(99, Math.floor(navigation.progress * 100)),
    navigationStatus: navigation.status.replace('_', ' '),
    warning: fix && freshness !== 'current' && !arrived
      ? { severity: freshness === 'lost' ? 'critical' : 'caution', message: freshness === 'lost' ? 'SIMULATION GPS signal lost; showing last known position' : 'SIMULATION GPS fix is stale; position may be behind' }
      : null,
    maneuver: arrived ? 'Destination reached' : `Follow ${H01_ROUTE.label}`,
    maneuverDetail: `${Math.round(navigation.remainingM)} m to end · OSM geometry, not a computed route`,
    elapsedSeconds: playback.elapsedS,
    clockStatus: playback.status,
    playbackRate: playback.playbackRate,
    scenarioTitle: 'Hà Nội route playback',
    scenarioId: 'H01',
  };
};

export default function App() {
  const simulation = useSimulationStore((store) => store.simulation);
  const start = useSimulationStore((store) => store.start);
  const pause = useSimulationStore((store) => store.pause);
  const resume = useSimulationStore((store) => store.resume);
  const reset = useSimulationStore((store) => store.reset);
  const advance = useSimulationStore((store) => store.advance);
  const chooseScenario = useSimulationStore((store) => store.chooseScenario);
  const changeRate = useSimulationStore((store) => store.changeRate);
  const changeMode = useSimulationStore((store) => store.changeMode);
  const changeTheme = useSimulationStore((store) => store.changeTheme);
  const changeFullscreen = useSimulationStore((store) => store.changeFullscreen);
  const geoPlayback = useGeoStore((store) => store.playback);
  const geoStart = useGeoStore((store) => store.start);
  const geoPause = useGeoStore((store) => store.pause);
  const geoReset = useGeoStore((store) => store.reset);
  const geoChangeRate = useGeoStore((store) => store.changeRate);
  const geoAdvance = useGeoStore((store) => store.advance);
  const [world, setWorld] = useState<'synthetic' | 'hanoi'>('synthetic');
  const [copilotExpanded, setCopilotExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showRouteDuringDrive, setShowRouteDuringDrive] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      advance(0.05);
      geoAdvance(0.05);
    }, 50);
    return () => window.clearInterval(timer);
  }, [advance, geoAdvance]);

  const hanoi = world === 'hanoi';
  const view = hanoi ? hanoiView(geoPlayback) : syntheticView(simulation);
  const isRunning = view.clockStatus === 'running';
  const themeLabel = simulation.camera.theme === 'night' ? 'Day theme' : 'Night theme';
  const toggleFullscreen = () => {
    const next = !simulation.camera.fullscreen;
    changeFullscreen(next);
    if (next) {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    } else if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  };
  const chooseWorldOrScenario = (value: string) => {
    if (value === 'H01') {
      setWorld('hanoi');
      return;
    }
    setWorld('synthetic');
    chooseScenario(value as typeof simulation.scenario.id);
  };
  const playLabel = view.clockStatus === 'paused' ? 'Resume' : view.clockStatus === 'completed' ? 'Replay' : 'Start simulation';
  const onPlay = hanoi
    ? (view.clockStatus === 'completed' ? () => { geoReset(); geoStart(); } : geoStart)
    : simulation.clock.status === 'paused' ? resume : start;

  return (
    <div
      className={`app-shell${simulation.camera.fullscreen ? ' is-fullscreen' : ''}`}
      data-world={world}
      data-theme={simulation.camera.theme}
      data-mode={simulation.camera.visualizationMode}
      data-sim-time={simulation.clock.elapsedSeconds.toFixed(2)}
      data-scenario={simulation.scenario.id}
      data-navigation-status={simulation.navigation.status}
      data-route-progress={simulation.navigation.routeProgress.toFixed(4)}
      data-remaining-distance-km={simulation.navigation.remainingDistanceKm.toFixed(4)}
      data-speed-kmh={simulation.vehicle.speedKmh.toFixed(2)}
      data-gps-available={simulation.vehicle.gpsAvailable}
      data-active-warning-count={sortWarningsByPriority(simulation.warnings).length}
      data-arrival-event-count={simulation.events.filter((event) => event.kind === 'arrival').length}
      data-route-in-driving={showRouteDuringDrive}
      data-geo-elapsed={geoPlayback.elapsedS.toFixed(2)}
      data-geo-status={geoPlayback.status}
      data-geo-navigation-status={geoPlayback.navigation.status}
      data-geo-progress={geoPlayback.navigation.progress.toFixed(4)}
      data-telemetry-freshness={geoPlayback.freshness}
    >
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
          <div>
            <h1>AI DRIVE <span>3D</span></h1>
            <p>SIMULATION LAB <i aria-hidden="true" /></p>
          </div>
        </div>
        <div className="topbar-center"><span className="live-dot" /> {hanoi ? 'OSM MAP · SIMULATED VEHICLE' : 'SYNTHETIC ENVIRONMENT'}</div>
        <div className="topbar-right">
          <span className="simulation-pill"><span>SIMULATION</span><b>NOT FOR ROAD USE</b></span>
          <span className="session-clock" aria-label="Simulation time">{formatClock(view.elapsedSeconds)}</span>
          <div className="settings-wrap">
            <button className="settings-button" type="button" aria-expanded={settingsOpen} aria-controls="view-settings" onClick={() => setSettingsOpen((open) => !open)}>Settings</button>
            <div className="settings-popover" id="view-settings" role="dialog" aria-label="View settings" hidden={!settingsOpen}>
              <b>VIEW SETTINGS</b>
              <label><input type="checkbox" checked={showRouteDuringDrive} onChange={(event) => setShowRouteDuringDrive(event.target.checked)} /><span>Show route in Driving mode</span></label>
              <p>{hanoi
                ? 'Map data © OpenStreetMap contributors (ODbL). The map only shows about 2 km around the vehicle\'s GPS position. Vehicle, GPS fixes and timing are simulated. No live data is connected.'
                : 'Roads, speed and traffic are synthetic. No live data is connected.'}</p>
            </div>
          </div>
        </div>
      </header>

      <main className="drive-area" aria-label="AI Drive simulation dashboard">
        {hanoi ? (
          <Suspense fallback={<div className="map-shell" data-map-state="loading"><div className="scene-message">Loading Hà Nội map…</div></div>}>
            <HanoiMapView playback={geoPlayback} mode={simulation.camera.visualizationMode} theme={simulation.camera.theme} />
          </Suspense>
        ) : (
          <DrivingScene simulation={simulation} showRouteDuringDrive={showRouteDuringDrive} />
        )}
        <div className="scene-vignette" aria-hidden="true" />

        <section className="instrument-panel" aria-label="Vehicle instruments">
          <div className="eyebrow"><span className="eyebrow-rule" /> VEHICLE STATUS</div>
          <div className="speed-readout" aria-label={view.speedKmh === null ? 'Speed unavailable' : `Speed ${Math.round(view.speedKmh)} kilometres per hour`}>
            <strong>{view.speedKmh === null ? '—' : Math.round(view.speedKmh)}</strong>
            <span>km/h</span>
          </div>
          <div className="speed-meta">
            <div className="limit-badge"><span className="limit-ring">{view.speedLimitKmh ?? '—'}</span><span>LIMIT<br /><b>{view.speedLimitKmh === null ? 'UNKNOWN' : 'SIMULATED'}</b></span></div>
            <span className={`gps-indicator${view.gpsLost ? ' is-lost' : ''}`} title={view.gpsTitle}><i /> {view.gpsLabel}</span>
          </div>
          <div className="instrument-divider" />
          <div className="status-caption">VEHICLE DATA <b>SIMULATED</b></div>
        </section>

        <section className="route-panel" aria-label="Route and destination information">
          <div className="eyebrow"><span className="eyebrow-rule" /> {hanoi ? 'ROUTE PLAYBACK' : 'ROUTE PREVIEW'} <span className="sim-tag">SIM</span></div>
          <h2>{view.destination}</h2>
          <div className="route-stats">
            <div><b>{formatDistance(view.remainingKm)}</b><span>REMAINING</span></div>
            <div className="route-stat-divider" />
            <div><b>{view.etaMinutes}<small> min</small></b><span>ILLUSTRATIVE ETA</span></div>
          </div>
          <div className="route-progress-track" aria-label={`Route progress ${view.progressPercent} percent`}>
            <span style={{ width: `${view.progressPercent}%` }} />
          </div>
          <div className="route-footer"><span>{view.navigationStatus}</span><span>{view.progressPercent}% COMPLETE</span></div>
          {hanoi && (
            <p className="map-attribution">Map data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a> · ODbL</p>
          )}
          {view.warning && (
            <div className={`warning-strip severity-${view.warning.severity}`} role="status" aria-live="polite">
              <span className="warning-symbol" aria-hidden="true">!</span>
              <span><b>{view.warning.severity.toUpperCase()} · SIMULATION</b><small>{view.warning.message}</small></span>
            </div>
          )}
          <div className="copilot-divider" />
          <div className="copilot-head"><span className="copilot-orbit" aria-hidden="true"><i /></span><div><b>AI COPILOT</b><span>DISCONNECTED · DEMO ONLY</span></div></div>
          <p className="copilot-copy">{copilotExpanded ? `Demo: ${hanoi ? 'Route geometry comes from OpenStreetMap; the vehicle and its GPS fixes are simulated.' : simulation.events.at(-1)?.label ?? 'Route information is simulated for this scenario.'}` : 'No microphone or AI service connected.'}</p>
          <button className="text-action" type="button" onClick={() => setCopilotExpanded((expanded) => !expanded)}>
            {copilotExpanded ? 'Hide demo response' : 'Preview demo response'} <span aria-hidden="true">↗</span>
          </button>
        </section>

        <section className="maneuver-panel" aria-label="Next maneuver">
          <span className="maneuver-arrow" aria-hidden="true">{maneuverGlyph(view.maneuver)}</span>
          <div><span className="eyebrow"><span>NEXT MANEUVER</span><b>SIMULATION</b></span><strong>{view.maneuver}</strong><small>{view.maneuverDetail}</small></div>
        </section>

        <nav className="mode-controls" aria-label="Visualization mode">
          {modeOptions.map((mode) => (
            <button key={mode.id} type="button" aria-pressed={simulation.camera.visualizationMode === mode.id} onClick={() => changeMode(mode.id)}>
              <span className={`mode-glyph mode-${mode.id}`} aria-hidden="true"><i /></span>{mode.label}
            </button>
          ))}
          <span className="control-separator" aria-hidden="true" />
          <button type="button" className="icon-text-control" onClick={() => changeTheme(simulation.camera.theme === 'night' ? 'day' : 'night')} aria-label={themeLabel}>
            <span className="theme-glyph" aria-hidden="true">{simulation.camera.theme === 'night' ? '◐' : '◑'}</span>{simulation.camera.theme === 'night' ? 'Night' : 'Day'}
          </button>
          <button type="button" className="icon-text-control" onClick={toggleFullscreen} aria-label={simulation.camera.fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}>
            <span className="fullscreen-glyph" aria-hidden="true">{simulation.camera.fullscreen ? '↙' : '⛶'}</span>{simulation.camera.fullscreen ? 'Exit' : 'Full screen'}
          </button>
        </nav>
      </main>

      <footer className="demo-bar" aria-label="Simulation demo controls">
        <div className="demo-label"><span className="demo-indicator" /><div><b>DEMO CONTROLS</b><small>{view.scenarioTitle}</small></div></div>
        <label className="scenario-control">
          <span>SCENARIO</span>
          <select aria-label="Simulation scenario" value={hanoi ? 'H01' : simulation.scenario.id} onChange={(event) => chooseWorldOrScenario(event.target.value)}>
            <optgroup label="Synthetic city">
              {SCENARIOS.map((scenario) => <option key={scenario.id} value={scenario.id} title={scenario.title}>{scenario.id} · {scenarioSelectLabels[scenario.id] ?? scenario.title}</option>)}
            </optgroup>
            <optgroup label="Hà Nội map (OSM)">
              <option value="H01" title="Simulated vehicle on OpenStreetMap road geometry">H01 · Hà Nội map</option>
            </optgroup>
          </select>
        </label>
        <div className="playback-controls">
          {isRunning ? (
            <button type="button" className="play-button" onClick={hanoi ? geoPause : pause} aria-label="Pause simulation"><span className="pause-icon" /> Pause</button>
          ) : (
            <button type="button" className="play-button" onClick={onPlay} aria-label={view.clockStatus === 'paused' ? 'Resume simulation' : view.clockStatus === 'completed' ? 'Replay simulation' : 'Start simulation'}><span className="play-icon" />{playLabel}</button>
          )}
          <button type="button" className="reset-button" onClick={hanoi ? geoReset : reset} aria-label="Reset scenario">Reset</button>
        </div>
        <label className="rate-control">
          <span>PLAYBACK</span>
          <select aria-label="Playback rate" value={view.playbackRate} onChange={(event) => (hanoi ? geoChangeRate : changeRate)(Number(event.target.value))}>
            <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
          </select>
        </label>
        <div className={`simulation-state${isRunning ? ' is-running' : ''}`}><span />{view.clockStatus.toUpperCase()}<small>{view.scenarioId}</small></div>
      </footer>
    </div>
  );
}
