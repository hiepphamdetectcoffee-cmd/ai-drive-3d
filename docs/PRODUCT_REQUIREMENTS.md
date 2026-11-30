# Product Requirements

Status: Phase 01 implementation authorized by the current user request. Requirements here are still subject to explicit safety constraints; see the detailed acceptance spec in [`specs/PHASE-01-PROTOTYPE.md`](specs/PHASE-01-PROTOTYPE.md).

## Product goal
An independent browser-first navigation/driving visualization for Hanoi that makes vehicle state, route guidance and sourced warnings glanceable. It is a driver-information tool, not a vehicle-control system. The 2026 Toyota Veloz Cross is a target reference for vehicle proportions and display layouts, not a confirmed hardware integration target.

## Users and environment
- Primary user: driver or parked user viewing a modern desktop/tablet browser in landscape.
- Target presentation sizes: 1280×720, 1024×600 and 1920×1080; responsive behavior at smaller screens should preserve readable essentials.
- Destination entry and complex configuration are designed primarily for parked use. Large touch targets, high contrast, restrained motion, readable typography and low visual noise are required.
- No automotive display, Android Auto, ESP32, camera or GNSS hardware is required for the first prototype.

## MVP / Phase 01 user outcomes
1. Understand that all displayed vehicle, route, speed-limit, traffic, warning and assistant values are simulated.
2. Read current simulated speed/limit, next maneuver/distance, destination, remaining distance, ETA, upcoming warning and assistant status.
3. See an actual interactive Three.js/WebGL 3D scene with original geometry, a generic procedural MPV, road/lane/intersection geometry, buildings, simulated vehicles/motorcycles/pedestrians, traffic lights and signs.
4. Switch between distinctly presented Driving Mode, Navigation Mode and Overview Mode, plus Day/Night and Fullscreen.
5. Start/pause/resume/reset and select deterministic scenarios, adjusting playback speed without network or hardware.
6. Change visualization modes without resetting simulation time, vehicle pose/speed, route progress or active warnings.
7. See a clear graceful error if WebGL cannot initialize; never substitute a static image, CSS or SVG illustration for the required 3D scene.

## Dashboard information hierarchy
- **Left:** speed, speed-limit value or `Unknown`, simulated/source indicator, next maneuver/distance, upcoming warning (fixture/mock only, visibly labeled).
- **Center:** map/3D viewport, vehicle marker/model, route treatment, camera mode.
- **Right:** destination, remaining distance, ETA (mock), assistant connection/status, next events.
- **Bottom/control row:** destination search mock, navigation toggle, map mode, voice/assistant affordance, settings/theme.
- Visual style is original: no Tesla/Vietmap branding, proprietary screenshots, icons or assets. Use restrained animation and a scalable typographic hierarchy.

## Modes
- **Driving Mode:** ego vehicle prominent in a perspective road scene; lane markings, nearby cars/motorcycles/pedestrians, traffic lights/signs and camera-follow movement; speed and simulated warning information is glanceable.
- **Navigation Mode:** synthetic 3D city view with highlighted route, vehicle location, upcoming maneuver, remaining distance, destination, illustrative ETA and simulated warning markers.
- **Overview Mode:** high/top-down scene camera and route overview; remains derived from the same simulation state.
- **Day/Night Mode:** coordinated UI, scene lighting and background contrast.
- **Fullscreen Mode:** scene/dashboard expands with an obvious exit.

Mode/theme/fullscreen changes must not reset or mutate domain simulation state.

## Data provenance rules
- Phase 01 values are fixture/simulator data and are labeled as such in the UI.
- No real-time traffic source or complete Hanoi sign coverage is verified. No live traffic claim may be made.
- Do not invent a speed limit. If unavailable, show `Unknown` rather than a guessed value.
- Do not display a generic map treatment as verified geographic navigation. Phase 02 requires approved real geographic data and attribution.
- A model is generic/original unless a particular vehicle asset and its redistribution/commercial terms are documented.

## Functional requirements for later phases
- Shared versioned telemetry validation, stale-data/signal-loss handling, smoothing/interpolation and duplicate/out-of-order policy.
- Reproducible Hanoi route simulator with start/pause/resume/stop, speed/playback controls, noise/signal loss/deviation and simulated warnings.
- Deterministic route search, alternatives, distance/time/maneuvers, route progress, off-route/reroute/arrival and map matching.
- Route-aware traffic warning filtering by segment, direction, vehicle, time, accuracy, confidence, freshness, deduplication and cooldown.
- Structured AI tools call deterministic navigation capabilities; LLM cannot invent location, speed, limits or instructions. Vietnamese TTS and audio priority are later-phase requirements.
- Future Android adapter must comply with official Android for Cars library and distraction rules; a web dashboard is not the Android Auto UI.

## Non-goals and safety constraints
- Autonomous driving, steering, acceleration, braking, safety intervention or CAN/ECU interaction.
- Modifying ESP32 firmware, Toyota infotainment/head-unit firmware or vehicle electronics.
- Claiming Veloz head-unit OS, APK installation, ADB/root or wireless projection support.
- Paid APIs, production secrets, mandatory camera hardware, or mandatory ESP32 hardware in the MVP.
- AI-generated geographic instructions or unsourced traffic alerts.
- Treating monocular computer vision as precise 3D/distance measurement.

## Quality requirements
- Driver-facing layout prioritizes glanceable information, contrast, readable type, large controls and minimal motion.
- Rendering updates are independent from telemetry ingest. No unnecessary full-scene reconstruction on GPS updates.
- Performance goals of 60 FPS desktop / 30 FPS lower-power devices are targets only; report device, browser, scene and measurement method before claiming success.
- Accessibility, keyboard/touch operation, responsive layout and day/night contrast receive automated and manual checks before a prototype task is complete.
