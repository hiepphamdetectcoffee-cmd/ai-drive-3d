import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// Vite emits the self-contained worker bundle as an asset; MapLibre's own relative worker URL breaks under
// dependency pre-bundling.
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { Protocol } from 'pmtiles';
import type { GeoPlaybackState } from '../domain/geoPlayback';
import { H01_ROUTE } from '../domain/geoPlayback';
import type { Theme, VisualizationMode } from '../domain/types';
import { LOCAL_VIEW, localViewBounds, shouldRecenterLocalView } from './localView';
import { selectMapArchive } from './mapArchive';
import type { MapArchive } from './mapArchive';
import { buildHanoiStyle, isHostedGlyphRange } from './mapStyle';
import { createVehicleLayer } from './vehicleLayer';
import type { VehicleLayer } from './vehicleLayer';

interface HanoiMapViewProps {
  playback: GeoPlaybackState;
  mode: VisualizationMode;
  theme: Theme;
}

let protocolsRegistered = false;
let missingGlyphRanges = 0;
const registerProtocols = () => {
  if (protocolsRegistered) return;
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
  maplibregl.addProtocol('pmtiles', new Protocol().tile);
  // Glyphs are self-hosted. Ranges we do not host (e.g. CJK name variants) resolve to an empty glyph set
  // instead of a remote request, so those characters are simply not drawn.
  maplibregl.addProtocol('localglyphs', async (params, abortController) => {
    const match = /^localglyphs:\/\/(.+)\/(\d+-\d+)$/.exec(params.url);
    const fontstack = match ? decodeURIComponent(match[1]) : '';
    const range = match?.[2] ?? '';
    if (!isHostedGlyphRange(fontstack, range)) {
      missingGlyphRanges += 1;
      return { data: new ArrayBuffer(0) };
    }
    const response = await fetch(`/maps/fonts/${encodeURIComponent(fontstack)}/${range}.pbf`, { signal: abortController.signal });
    if (!response.ok) throw new Error(`Glyph range ${fontstack} ${range} unavailable (${response.status})`);
    return { data: await response.arrayBuffer() };
  });
  protocolsRegistered = true;
};

const CAMERA = {
  driving: { zoom: 18.3, pitch: 70, padding: 0.34 },
  navigation: { zoom: 17.2, pitch: 55, padding: 0.18 },
} as const;

const routeBounds = () => {
  const bounds = new maplibregl.LngLatBounds();
  H01_ROUTE.points.forEach((point) => bounds.extend([point.lng, point.lat]));
  return bounds;
};

export default function HanoiMapView({ playback, mode, theme }: HanoiMapViewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const layerRef = useRef<VehicleLayer | null>(null);
  const playbackRef = useRef(playback);
  const modeRef = useRef(mode);
  const themeRef = useRef(theme);
  const appliedThemeRef = useRef(theme);
  const archiveRef = useRef<MapArchive | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    playbackRef.current = playback;
    modeRef.current = mode;
    themeRef.current = theme;
  }, [playback, mode, theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    registerProtocols();
    let disposed = false;
    let cleanup = () => {};
    // Prefer the full Vietnam archive when it has been fetched; otherwise the committed Hoàn Kiếm sample.
    void selectMapArchive().then((archive) => {
      if (!disposed) cleanup = startMap(host, archive);
    });
    return () => {
      disposed = true;
      cleanup();
    };

    function startMap(host: HTMLDivElement, archive: MapArchive) {
    let animationFrame = 0;
    let map: maplibregl.Map;
    archiveRef.current = archive;
    appliedThemeRef.current = themeRef.current;
    host.dataset.mapCoverage = archive.id;
    host.dataset.archiveMinZoom = String(archive.minZoom);
    // Only the area around the GPS position is viewable (never the whole country). Until the first fix,
    // the window sits on the start of the route, where the vehicle will appear.
    let viewAnchor = { lng: H01_ROUTE.points[0].lng, lat: H01_ROUTE.points[0].lat };
    const viewMinZoom = Math.max(archive.minZoom, LOCAL_VIEW.minZoom);
    const recordViewWindow = () => {
      host.dataset.viewMinZoom = String(viewMinZoom);
      host.dataset.viewRadiusM = String(LOCAL_VIEW.radiusM);
      host.dataset.viewAnchorLng = viewAnchor.lng.toFixed(6);
      host.dataset.viewAnchorLat = viewAnchor.lat.toFixed(6);
    };
    recordViewWindow();
    try {
      map = new maplibregl.Map({
        container: host,
        style: buildHanoiStyle({ archiveUrl: `${window.location.origin}${archive.path}`, theme: appliedThemeRef.current, route: H01_ROUTE.points }),
        bounds: routeBounds(),
        fitBoundsOptions: { padding: 60 },
        maxBounds: localViewBounds(viewAnchor),
        minZoom: viewMinZoom,
        maxZoom: 19.5,
        maxPitch: 75,
        attributionControl: false,
        canvasContextAttributes: { antialias: true },
      });
    } catch (error) {
      host.dataset.mapState = 'error';
      queueMicrotask(() => {
        if (disposed) return;
        setErrorMessage(error instanceof Error ? error.message : 'Map renderer could not be created.');
        setStatus('error');
      });
      return () => {};
    }
    mapRef.current = map;
    host.dataset.mapErrors = '0';
    host.dataset.webglContext = 'ok';

    const addVehicleLayer = () => {
      if (map.getLayer('vehicle-3d')) return;
      const layer = layerRef.current ?? createVehicleLayer();
      layerRef.current = layer;
      map.addLayer(layer);
      host.dataset.vehicleLayerGeneration = String(layer.generation);
    };
    map.on('style.load', addVehicleLayer);
    map.on('load', () => {
      host.dataset.mapState = 'ready';
      setStatus('ready');
      // The theme may have changed while the archive was being selected.
      if (appliedThemeRef.current !== themeRef.current) applyTheme(map, themeRef.current);
    });
    map.on('idle', () => {
      host.dataset.buildings3dRendered = String(map.queryRenderedFeatures({ layers: ['buildings-3d'] }).length);
      host.dataset.missingGlyphRanges = String(missingGlyphRanges);
    });
    map.on('error', (event) => {
      host.dataset.mapErrors = String(Number(host.dataset.mapErrors ?? '0') + 1);
      host.dataset.lastMapError = event.error?.message ?? 'unknown';
    });
    map.on('webglcontextlost', () => { host.dataset.webglContext = 'lost'; });
    // MapLibre reloads the style on a restored context; the style.load handler then re-adds the vehicle layer,
    // whose onAdd rebuilds the Three.js renderer and scene on the new context.
    map.on('webglcontextrestored', () => { host.dataset.webglContext = 'restored'; });

    let lastFrame = 0;
    let rendered: { lng: number; lat: number; heading: number } | null = null;
    let lastMode: VisualizationMode | null = null;
    const animate = (now: number) => {
      if (disposed) return;
      const dt = lastFrame === 0 ? 1 / 60 : Math.min(0.1, (now - lastFrame) / 1000);
      lastFrame = now;
      const snapshot = playbackRef.current;
      const fix = snapshot.telemetry.lastValid;
      if (!fix) {
        rendered = null;
      } else if (!rendered || snapshot.elapsedS === 0) {
        rendered = { lng: fix.longitude, lat: fix.latitude, heading: fix.heading_deg };
      } else {
        // Smooth between 1 Hz fixes on the animation frame; ingest rate is independent of render rate.
        const blend = 1 - Math.exp(-dt * 4 * snapshot.playbackRate);
        rendered.lng += (fix.longitude - rendered.lng) * blend;
        rendered.lat += (fix.latitude - rendered.lat) * blend;
        const delta = ((fix.heading_deg - rendered.heading + 540) % 360) - 180;
        rendered.heading = (rendered.heading + delta * blend + 360) % 360;
      }
      if (rendered && shouldRecenterLocalView(viewAnchor, rendered)) {
        viewAnchor = { lng: rendered.lng, lat: rendered.lat };
        map.setMaxBounds(localViewBounds(viewAnchor));
        recordViewWindow();
      }
      const current = snapshot.freshness === 'current';
      layerRef.current?.setPose(rendered ? { lng: rendered.lng, lat: rendered.lat, headingDeg: rendered.heading, current } : null);

      const activeMode = modeRef.current;
      if (activeMode === 'overview') {
        if (lastMode !== 'overview') map.fitBounds(routeBounds(), { padding: 70, bearing: 0, pitch: 30, duration: 0 });
      } else if (rendered) {
        const camera = CAMERA[activeMode];
        map.jumpTo({
          center: [rendered.lng, rendered.lat],
          bearing: rendered.heading,
          pitch: camera.pitch,
          zoom: camera.zoom,
          padding: { top: host.clientHeight * camera.padding, bottom: 0, left: 0, right: 0 },
        });
      }
      lastMode = activeMode;
      host.dataset.mode = activeMode;
      host.dataset.vehicleLayerGeneration = String(layerRef.current?.generation ?? 0);
      host.dataset.vehicleVisible = String(rendered !== null);
      host.dataset.vehicleCurrent = String(rendered !== null && current);
      host.dataset.vehicleLng = rendered ? rendered.lng.toFixed(7) : '';
      host.dataset.vehicleLat = rendered ? rendered.lat.toFixed(7) : '';
      host.dataset.cameraPitch = map.getPitch().toFixed(1);
      host.dataset.cameraBearing = map.getBearing().toFixed(1);
      host.dataset.cameraZoom = map.getZoom().toFixed(2);
      host.dataset.cameraCenterLng = map.getCenter().lng.toFixed(6);
      host.dataset.cameraCenterLat = map.getCenter().lat.toFixed(6);
      animationFrame = window.requestAnimationFrame(animate);
    };
    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      archiveRef.current = null;
    };
    }
  }, []);

  const applyTheme = (map: maplibregl.Map, nextTheme: Theme) => {
    const archive = archiveRef.current;
    if (!archive) return;
    appliedThemeRef.current = nextTheme;
    map.setStyle(buildHanoiStyle({ archiveUrl: `${window.location.origin}${archive.path}`, theme: nextTheme, route: H01_ROUTE.points }));
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedThemeRef.current === theme) return;
    applyTheme(map, theme);
  }, [theme]);

  return (
    <div className="map-shell" ref={hostRef} data-map-state={status} data-theme={theme} role="img" aria-label="Hà Nội map from OpenStreetMap data with a simulated vehicle">
      {status === 'loading' && <div className="scene-message">Loading Hà Nội map…</div>}
      {status === 'error' && (
        <div className="webgl-error" role="alert">
          <span className="error-mark" aria-hidden="true">!</span>
          <strong>Map renderer unavailable</strong>
          <span>The Hà Nội map requires a browser with WebGL enabled.</span>
          <small>{errorMessage}</small>
        </div>
      )}
    </div>
  );
}
