# Phase 01 — Interactive 3D Automotive Simulation Prototype

Status: **authorized for implementation by the current user request.** Phase 00 architecture is preserved; review findings are captured in `docs/reviews/PHASE-00-REMEDIATION.md`.

## Objective
Deliver a runnable, standalone browser prototype whose main focus is an actual interactive Three.js/WebGL driving environment with deterministic simulated state. This is not a static dashboard mockup, real Hanoi navigation, safety advice or vehicle-control system.

## Scope
- React, strict TypeScript, Vite, Tailwind CSS, Zustand, Three.js.
- Original procedural generic MPV and synthetic 3D environment; no proprietary vehicle assets.
- Separate Driving Mode, Navigation Mode and Overview Mode, plus Day/Night and Fullscreen.
- Renderer-independent deterministic scenario engine and ten reproducible scenarios.
- Clear `SIMULATION` labeling for vehicle/route/speed/sign/traffic/warning/assistant information.
- Runnable lint, typecheck, unit, browser E2E and production build commands; GitHub Actions CI.
- Assistant demo UI only, with no external LLM/TTS/device connection.

## Out of scope
Actual Hanoi tiles/MapLibre, route/geocode providers, real traffic/sign imports, physical GPS/ESP32/camera, firmware/CAN/ECU, backend/database, paid APIs, external LLM/TTS, computer vision, Android Auto, Toyota head-unit integration and autonomous control. These stay in later phases.

## Actual 3D scene requirements (REVIEW-001)
Three.js must initialize a real WebGL renderer and perspective camera and create/update actual geometry. A canvas-only assertion is insufficient. Required scene components:
- Original procedural generic MPV geometry inspired only by broad MPV proportions; heading, pose, wheels and shadow are visible.
- Perspective third-person vehicle-follow camera and separate overview camera.
- Road surface, lane markings, intersections, roadside buildings, traffic-light and traffic-sign geometry.
- Reusable simulated vehicle/motorcycle/pedestrian objects, with visible movement/state changes.
- Scene lighting and shadows; day/night changes scene presentation.
- Smooth vehicle position and heading interpolation; scene updates reuse geometry and do not rebuild the scene each frame.
- Explicit WebGL unavailable/error state; never replace the 3D viewport with a CSS/SVG/static picture.

Coordinates and roads are synthetic, not mapped to Hanoi. Actual geographic geometry and MapLibre are Phase 02.

## Distinct modes and shared-state invariant (REVIEW-002)
- **Driving Mode:** prominent ego vehicle in a perspective road view with lane markings, nearby traffic, motorcycles, pedestrians, traffic lights/signs, follow-camera, speed and simulated warnings.
- **Navigation Mode:** synthetic 3D city framing, highlighted route, vehicle position, upcoming maneuver, remaining distance, destination, illustrative ETA and warning markers.
- **Overview Mode:** elevated/top-down oblique framing of route and destination.
- **Day/Night:** coordinate UI and scene lighting.
- **Fullscreen:** expand viewport with clear exit.
- Both primary modes consume the same authoritative simulation/navigation store. Changing mode, theme or fullscreen must preserve simulation time, vehicle position/heading/speed, route progress and active warnings.

## Renderer-independent state and scenario engine (REVIEW-004)
Typed state contains:
- `SimulationClock`: elapsed seconds, running/paused status, playback rate.
- `VehicleState`: position, heading, speed, optional synthetic speed limit and signal state.
- `NavigationState`: status, route progress, next maneuver, destination, remaining distance, illustrative ETA.
- `TrafficObject[]`: stable id/type/position/heading/velocity/provenance.
- `TrafficWarning[]`: stable id/type/severity/message/start time/deduplication key/provenance.
- `ScenarioState`: scenario ID/title/status and deterministic elapsed time.
- `CameraState`: visualization mode, theme and camera preset.

The simulation engine is a pure deterministic reducer/stepper supplied fixed time deltas; it owns no React/Three/browser object. Renderer reads state snapshots and updates reusable scene objects. Start, Pause, Resume, Reset, Scenario Select and Playback Rate are explicit actions. Mode switching may update camera/view state only.

### Required reproducible scenarios
| ID | Scenario | Required state/event behavior |
|---|---|---|
| S01 | Straight-road driving | Stable heading, smooth forward movement and lane geometry |
| S02 | Turning at an intersection | Turn event, heading interpolation and route/maneuver progress |
| S03 | Slowing vehicle ahead | Lead vehicle slows; ego speed follows deterministic response |
| S04 | Motorcycle moving alongside | Motorcycle object moves alongside ego without scene recreation |
| S05 | Red traffic light | Red-light object/event and deterministic slowing/stopping |
| S06 | Upcoming speed-limit sign | Sign becomes visible and synthetic limit transition is emitted |
| S07 | Simulated overspeed | Speed exceeds synthetic limit and deduplicated warning appears |
| S08 | GPS signal loss | Signal state becomes lost, warning emitted, stale pose not presented as fresh GPS |
| S09 | Route deviation | Off-route state/warning and deterministic route progress behavior |
| S10 | Arrival at destination | Arrival event/state and destination completion |

Each scenario emits structured state/events and replays identically with fixed deltas. Scenario switching resets to its initial state; visualization mode switching does not.

## Dashboard and design system (REVIEW-003)
Follow `docs/specs/UI-DESIGN-SYSTEM.md`. Scene is the primary visual focus. Show speed, synthetic speed limit/Unknown, top warning, maneuver/distance, destination/remaining distance/illustrative ETA, assistant disconnected/demo status and simulation status. Controls: Driving, Navigation, Overview, Day/Night, Fullscreen, scenario selector, playback controls and settings. Primary automotive controls and readouts stay visually distinct from secondary demo controls. Avoid an administration-dashboard layout.

## Traffic warning simulation
Provide illustrative simulated warnings for speed-limit transition, overspeed, red light, upcoming sign, GPS signal loss and route deviation. Include severity/priority and deduplication. Every warning remains visibly simulated; never imply verified road-safety data.

## AI Copilot demo
Show minimal assistant status, disconnected/demo label, command examples, a voice placeholder and simulated event preview. No real model, TTS, microphone capture, ESP32 or firmware change. Assistant messages cannot authoritatively invent navigation/traffic facts.

## Quality gates (REVIEW-006)
- Strict TypeScript; executable npm scripts: `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `build`.
- GitHub Actions installs dependencies and runs lint, typecheck, unit tests, Chromium E2E, and production build.
- Unit tests cover simulation lifecycle/rate, deterministic scenarios, position/heading, navigation transitions, warning priority/deduplication, GPS loss/deviation/arrival and state preservation.
- Playwright verifies app startup, dashboard controls, real renderer initialization, scene transform changes during playback, scenario selection, all modes, theme, fullscreen where supported, warning display and responsive layout. It must check app/console errors, not only canvas existence.
- Capture screenshots at 1280×720, 1024×600 and 1920×1080 and inspect them for clipping, readability, model/camera visibility, hierarchy and excessive decoration.
- Do not claim FPS results unless measured on a named device/browser. CI software-WebGL is a functional rendering check, not a desktop performance benchmark.

## Acceptance / definition of done
- [ ] App starts locally without hardware, external services, paid APIs or backend.
- [ ] Real Three.js/WebGL scene initializes and contains actual procedural 3D geometry; no flat illustration substitute.
- [ ] Ego vehicle moves and turns smoothly; camera follow and overview work.
- [ ] Driving and Navigation modes are behaviorally distinct and consume the same state.
- [ ] Switching mode/theme/fullscreen preserves all required simulation state.
- [ ] All ten scenarios exist and are deterministic with structured events.
- [ ] Speed, maneuver, destination, route progress and simulated warning information are visible and correctly labeled.
- [ ] Day/night, fullscreen and scenario/playback controls work.
- [ ] Responsive content fits 1280×720, 1024×600 and 1920×1080; screenshots are captured and visually inspected.
- [ ] Lint, typecheck, unit tests, Playwright E2E and production build pass in CI; evidence is recorded.
- [ ] WebGL failure is graceful, no console errors, dependencies/scripts/startup are documented.
- [ ] Known limitations are documented; Phase 02 has not started.

## Remaining limits
This prototype uses synthetic road/city geometry and simulated vehicle, signs, traffic, GPS, route and assistant state. It is not georeferenced, not a live navigation product and not validated for real-world road use. Performance targets remain unverified unless separately benchmarked.