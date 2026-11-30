# AI Drive 3D

A browser-first, modular automotive navigation and driving-visualization platform, initially scoped to Hanoi, Vietnam and the Toyota Veloz Cross 2026 as a visual target. This repository is currently in **Phase 00: research and architecture**. It contains no runnable application, vehicle firmware, or real-time traffic feed.

## Project guardrails
- Web-first UI; deterministic navigation and traffic logic; replaceable map, routing, telemetry, and device adapters.
- Simulated information must be visibly identified. No unverified traffic or speed limit may be shown as authoritative.
- No vehicle control and no changes to ESP32, CAN, ECU, safety, or infotainment firmware without separate approval.
- Open data and open-source software are preferred, but each code, dataset, map style, and model license must be checked independently.

## Start here
1. [`AGENTS.md`](AGENTS.md)
2. [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md)
3. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
4. [`docs/NEXT_TASKS.md`](docs/NEXT_TASKS.md)

See [`docs/specs/PHASE-01-PROTOTYPE.md`](docs/specs/PHASE-01-PROTOTYPE.md) for the proposed first implementation slice. Phase 01 requires approval; do not treat this documentation repository as a runnable app. Commands and stack versions remain proposals until a scaffold is approved and created.
