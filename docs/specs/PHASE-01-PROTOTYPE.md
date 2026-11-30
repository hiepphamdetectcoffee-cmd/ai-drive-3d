# Phase 01 — Standalone Browser Prototype Specification

Status: **proposed; approval required before implementation.** This spec covers a visual/interaction prototype, not a production navigation service.

## Problem
A driver-oriented interface needs to demonstrate how speed, next maneuver, destination, assistant state and a vehicle/map visualization fit into a clear automotive dashboard before hardware, live traffic or routing services are connected.

## Solution
Create an original standalone browser dashboard with deterministic fixture/simulator state. The central viewport is a 3D-style map treatment with a replaceable generic MPV representation. Every fixture/simulated value is clearly identified. The prototype makes no live navigation, traffic, vehicle compatibility or AI-connection claim.

## In scope
- Web app scaffold, responsive automotive dashboard, dark/light themes, navigation/3D/overview modes and fullscreen.
- Speed, speed-limit or unknown state, next maneuver/distance, destination, remaining distance, illustrative ETA and upcoming fixture warning.
- Assistant panel/status and a non-connected mock interaction state.
- Deterministic simulated driving controls sufficient to reproduce the displayed state.
- Automated UI/domain tests and repeatable screenshots.

## Out of scope
Real GPS, real route search, production tiles, public tile API, real traffic/signs/speed limits, external LLM/TTS, API keys, backend/database, ESP32 or other hardware, cameras/vision, Android Auto, Toyota head-unit support, vehicle control, firmware changes, and exact Toyota model assets.

## User-visible behavior
1. Dashboard starts in a stable demo state and visibly labels simulation/mock mode.
2. Unknown speed limit appears as `Unknown`; do not synthesize a real-world value.
3. Maneuver, distance, destination, remaining distance, ETA and warning are fixture values and visually identified accordingly.
4. Start/pause/resume/stop controls update the demo deterministically; replaying the same scenario produces the same states.
5. Navigation, 3D Driving and Overview controls update camera/layout treatment; Day/Night changes contrast/theme; Fullscreen toggles with a clear exit path.
6. The assistant panel reports disconnected/demo state and cannot fabricate route, location or traffic facts.
7. Destination/search controls are mock-only; no network request is made.

## Layout and visual requirements
- Original premium automotive style; no Tesla/Vietmap branding, copied assets or visual imitation beyond high-level product concepts.
- Main hierarchy: left driving facts; center map/vehicle; right destination and assistant; bottom controls.
- Landscape viewports: 1280×720, 1024×600, 1920×1080. No clipped essential controls or text at these sizes.
- Use large readable type, high contrast, restrained animation and generous controls; adapt to tablet/desktop browser.
- Fullscreen should preserve an obvious way to exit and all essential information.

## Architecture constraints
- Domain/demo state does not import React, MapLibre, Three.js or browser APIs.
- Replaceable vehicle model interface; generic original placeholder only.
- Prototype may use a non-geographic visual treatment if necessary; it must not be described as actual geographic navigation. Real map data is Phase 02.
- No API keys, paid services, remote telemetry, persistent sensitive data or firmware modifications.

## Acceptance criteria
- [ ] Clean browser load with no server/API/hardware dependency.
- [ ] All required dashboard information is visible; unknown and mock provenance are explicit.
- [ ] Simulation controls produce deterministic, testable state changes.
- [ ] All six modes listed in product requirements are reachable and their state is visible.
- [ ] Responsive checks and screenshots exist at each target landscape viewport.
- [ ] Day/night contrast and keyboard/touch interaction are manually checked.
- [ ] Automated tests cover dashboard rendering, controls, theme/modes and mock warning status.
- [ ] Lint, strict typecheck and production build pass using actual scripts; failures are recorded.
- [ ] No paid API, hardware/firmware changes, unlicensed assets, real traffic claims, or public OSM tile production reliance.

## Dependencies and unresolved choices
- User approval of this spec and architecture.
- Dependency versions/browser baseline selected from current official compatibility docs at implementation time.
- Whether the map viewport uses a purpose-built mock or a locally supplied approved fixture; do not fetch external tiles until their terms/hosting are reviewed.
- Source and license for any non-code visual asset; default is original CSS/SVG/simple geometry and no third-party vehicle model.

## Verification plan
Use domain/component tests for deterministic state, Playwright for controls and responsive rendering, and screenshots at the three specified viewports. Capture browser/version and viewport dimensions. Do not claim geographic map, traffic, AI, vehicle fit or performance capabilities from this prototype.
