import { useEffect, useState } from 'react';
import { SCENARIOS, sortWarningsByPriority } from './domain/simulation';
import { useSimulationStore } from './domain/store';
import { DrivingScene } from './scene/DrivingScene';
import type { VisualizationMode } from './domain/types';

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
  if (label.includes('arriv')) return '◆';
  return '↑';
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
  const [copilotExpanded, setCopilotExpanded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showRouteDuringDrive, setShowRouteDuringDrive] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => advance(0.05), 50);
    return () => window.clearInterval(timer);
  }, [advance]);

  const activeWarnings = sortWarningsByPriority(simulation.warnings);
  const currentWarning = activeWarnings[0];
  const routeProgressPercent = simulation.navigation.status === 'ARRIVED'
    ? 100
    : Math.min(99, Math.floor(simulation.navigation.routeProgress * 100));
  const isRunning = simulation.clock.status === 'running';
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

  return (
    <div
      className={`app-shell${simulation.camera.fullscreen ? ' is-fullscreen' : ''}`}
      data-theme={simulation.camera.theme}
      data-mode={simulation.camera.visualizationMode}
      data-sim-time={simulation.clock.elapsedSeconds.toFixed(2)}
      data-scenario={simulation.scenario.id}
      data-navigation-status={simulation.navigation.status}
      data-route-progress={simulation.navigation.routeProgress.toFixed(4)}
      data-remaining-distance-km={simulation.navigation.remainingDistanceKm.toFixed(4)}
      data-speed-kmh={simulation.vehicle.speedKmh.toFixed(2)}
      data-gps-available={simulation.vehicle.gpsAvailable}
      data-active-warning-count={activeWarnings.length}
      data-arrival-event-count={simulation.events.filter((event) => event.kind === 'arrival').length}
      data-route-in-driving={showRouteDuringDrive}
    >
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
          <div>
            <h1>AI DRIVE <span>3D</span></h1>
            <p>SIMULATION LAB <i aria-hidden="true" /></p>
          </div>
        </div>
        <div className="topbar-center"><span className="live-dot" /> SYNTHETIC ENVIRONMENT</div>
        <div className="topbar-right">
          <span className="simulation-pill"><span>SIMULATION</span><b>NOT FOR ROAD USE</b></span>
          <span className="session-clock" aria-label="Simulation time">{formatClock(simulation.clock.elapsedSeconds)}</span>
          <div className="settings-wrap">
            <button className="settings-button" type="button" aria-expanded={settingsOpen} aria-controls="view-settings" onClick={() => setSettingsOpen((open) => !open)}>Settings</button>
            <div className="settings-popover" id="view-settings" role="dialog" aria-label="View settings" hidden={!settingsOpen}>
              <b>VIEW SETTINGS</b>
              <label><input type="checkbox" checked={showRouteDuringDrive} onChange={(event) => setShowRouteDuringDrive(event.target.checked)} /><span>Show route in Driving mode</span></label>
              <p>Roads, speed and traffic are synthetic. No live data is connected.</p>
            </div>
          </div>
        </div>
      </header>

      <main className="drive-area" aria-label="AI Drive simulation dashboard">
        <DrivingScene simulation={simulation} showRouteDuringDrive={showRouteDuringDrive} />
        <div className="scene-vignette" aria-hidden="true" />

        <section className="instrument-panel" aria-label="Vehicle instruments">
          <div className="eyebrow"><span className="eyebrow-rule" /> VEHICLE STATUS</div>
          <div className="speed-readout" aria-label={`Speed ${Math.round(simulation.vehicle.speedKmh)} kilometres per hour`}>
            <strong>{Math.round(simulation.vehicle.speedKmh)}</strong>
            <span>km/h</span>
          </div>
          <div className="speed-meta">
            <div className="limit-badge"><span className="limit-ring">{simulation.vehicle.speedLimitKmh ?? '—'}</span><span>LIMIT<br /><b>{simulation.vehicle.speedLimitKmh === null ? 'UNKNOWN' : 'SIMULATED'}</b></span></div>
            <span className={`gps-indicator${simulation.vehicle.gpsAvailable ? '' : ' is-lost'}`} title={simulation.vehicle.gpsAvailable ? 'Synthetic GPS position is current' : 'Position is stale after simulated GPS loss'}><i /> {simulation.vehicle.gpsAvailable ? 'GPS SIM' : 'GPS LOST · STALE POSITION'}</span>
          </div>
          <div className="instrument-divider" />
          <div className="status-caption">VEHICLE DATA <b>SIMULATED</b></div>
        </section>

        <section className="route-panel" aria-label="Route and destination information">
          <div className="eyebrow"><span className="eyebrow-rule" /> ROUTE PREVIEW <span className="sim-tag">SIM</span></div>
          <h2>{simulation.navigation.destination}</h2>
          <div className="route-stats">
            <div><b>{formatDistance(simulation.navigation.remainingDistanceKm)}</b><span>REMAINING</span></div>
            <div className="route-stat-divider" />
            <div><b>{simulation.navigation.etaMinutes}<small> min</small></b><span>ILLUSTRATIVE ETA</span></div>
          </div>
          <div className="route-progress-track" aria-label={`Route progress ${routeProgressPercent} percent`}>
            <span style={{ width: `${routeProgressPercent}%` }} />
          </div>
          <div className="route-footer"><span>{simulation.navigation.status.replace('_', ' ')}</span><span>{routeProgressPercent}% COMPLETE</span></div>
          {currentWarning && (
            <div className={`warning-strip severity-${currentWarning.severity}`} role="status" aria-live="polite">
              <span className="warning-symbol" aria-hidden="true">!</span>
              <span><b>{currentWarning.severity.toUpperCase()} · SIMULATION</b><small>{currentWarning.message}</small></span>
            </div>
          )}
          <div className="copilot-divider" />
          <div className="copilot-head"><span className="copilot-orbit" aria-hidden="true"><i /></span><div><b>AI COPILOT</b><span>DISCONNECTED · DEMO ONLY</span></div></div>
          <p className="copilot-copy">{copilotExpanded ? `Demo: ${simulation.events.at(-1)?.label ?? 'Route information is simulated for this scenario.'}` : 'No microphone or AI service connected.'}</p>
          <button className="text-action" type="button" onClick={() => setCopilotExpanded((expanded) => !expanded)}>
            {copilotExpanded ? 'Hide demo response' : 'Preview demo response'} <span aria-hidden="true">↗</span>
          </button>
        </section>

        <section className="maneuver-panel" aria-label="Next maneuver">
          <span className="maneuver-arrow" aria-hidden="true">{maneuverGlyph(simulation.navigation.nextManeuver)}</span>
          <div><span className="eyebrow"><span>NEXT MANEUVER</span><b>SIMULATION</b></span><strong>{simulation.navigation.nextManeuver}</strong><small>{Math.round(simulation.navigation.distanceToManeuverM)} m ahead · illustrative route</small></div>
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
        <div className="demo-label"><span className="demo-indicator" /><div><b>DEMO CONTROLS</b><small>{simulation.scenario.title}</small></div></div>
        <label className="scenario-control">
          <span>SCENARIO</span>
          <select aria-label="Simulation scenario" value={simulation.scenario.id} onChange={(event) => chooseScenario(event.target.value as typeof simulation.scenario.id)}>
            {SCENARIOS.map((scenario) => <option key={scenario.id} value={scenario.id} title={scenario.title}>{scenario.id} · {scenarioSelectLabels[scenario.id] ?? scenario.title}</option>)}
          </select>
        </label>
        <div className="playback-controls">
          {simulation.clock.status === 'running' ? (
            <button type="button" className="play-button" onClick={pause} aria-label="Pause simulation"><span className="pause-icon" /> Pause</button>
          ) : (
            <button type="button" className="play-button" onClick={simulation.clock.status === 'paused' ? resume : start} aria-label={simulation.clock.status === 'paused' ? 'Resume simulation' : 'Start simulation'}><span className="play-icon" />{simulation.clock.status === 'paused' ? 'Resume' : 'Start simulation'}</button>
          )}
          <button type="button" className="reset-button" onClick={reset} aria-label="Reset scenario">Reset</button>
        </div>
        <label className="rate-control">
          <span>PLAYBACK</span>
          <select aria-label="Playback rate" value={simulation.clock.playbackRate} onChange={(event) => changeRate(Number(event.target.value))}>
            <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
          </select>
        </label>
        <div className={`simulation-state${isRunning ? ' is-running' : ''}`}><span />{simulation.clock.status.toUpperCase()}<small>{simulation.scenario.id}</small></div>
      </footer>
    </div>
  );
}
