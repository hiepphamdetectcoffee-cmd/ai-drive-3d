# Repository and Engineering-Method Research

Research was performed by inspecting the public GitHub repository pages, READMEs, selected source trees/docs, and official Android for Cars pages via the web inspector. No repository was cloned, no external script was installed or executed, and no code/data was copied. Maintenance figures below are observations reported by the inspection session, not a live health guarantee; recheck before adoption. Unknown means the relevant implementation/license/source was not inspected.

## Engineering-method repositories

### obra/superpowers — <https://github.com/obra/superpowers>
- **Purpose/architecture:** agentic skills framework with repo-level `AGENTS.md`, skills, hooks, scripts, tests and multiple harness integrations. README describes a workflow from brainstorming/spec through plan, TDD, review and branch finish.
- **Actual instruction files inspected:** `README.md`; root `AGENTS.md`; `skills/brainstorming/SKILL.md`; `skills/writing-plans/SKILL.md`; `skills/test-driven-development/SKILL.md`; `skills/systematic-debugging/SKILL.md`; `skills/verification-before-completion/SKILL.md`; `skills/subagent-driven-development/SKILL.md`; `skills/writing-skills/SKILL.md`.
- **Applicable practice:** get design approval before building; use small tasks with exact interfaces/verification; red/green test cycle; root-cause investigation before fixes; fresh verification before success claims; keep a progress ledger and pass focused task briefs. Skills are behavioral code and require evaluation, not blind copying.
- **License/activity:** GitHub displayed MIT and root `LICENSE`; active repository with recent activity at inspection. License file text and all scripts/tests were not audited.
- **Reusable components/dependencies:** process templates/instructions only; no runtime dependency recommended. Do not install its harness scripts or import skill framework into production without a separately approved reason.
- **Limits/security:** skills are prescriptive and assume agent/subagent capabilities not guaranteed in every environment; scripts/hooks need source review before execution. Subagent workflow/ledger specifics are not directly available in this app.
- **Integration strategy:** adapt the principles into this project's `AGENTS.md`, task records and verification reports; do not vendor the full repository.

### mattpocock/skills — <https://github.com/mattpocock/skills>
- **Purpose/architecture:** composable engineering/productivity skills classified by user- versus model-invocation; repository has `skills/`, `CLAUDE.md`, `AGENTS.md` pointer, docs and scripts.
- **Actual files inspected:** `README.md`; `skills/engineering/to-spec/SKILL.md`; `to-tickets/SKILL.md`; `tdd/SKILL.md`; `diagnosing-bugs/SKILL.md`; `skills/productivity/writing-for-agents/SKILL.md`; `GLOSSARY.md` was referenced but not opened.
- **Applicable practice:** define public test seams; slice work as independently demoable vertical outcomes with explicit blocking edges; define task outcomes/acceptance before execution; use deterministic feedback loops for debugging; write agent docs as concise context pointers.
- **License/activity:** GitHub displayed MIT and root `LICENSE`; recent commits at inspection. License text and package scripts were not audited.
- **Dependencies/reusable components:** no runtime dependency for AI Drive; reusable process ideas only. Do not install the collection or its scripts.
- **Limits:** `to-spec`/`to-tickets` are designed around a configured issue tracker and include user quiz/publish operations not used here; skills are not evidence that the resulting software is correct.
- **Integration strategy:** use the vertical ticket model in `docs/NEXT_TASKS.md`, with blocking IDs, one demonstrable behavior per slice, and tests at external behavior boundaries.

### multica-ai/andrej-karpathy-skills — <https://github.com/multica-ai/andrej-karpathy-skills>
- **Purpose/architecture:** compact behavior guidelines distributed as `CLAUDE.md`, `CURSOR.md`, and one skill; four themes are think before coding, simplicity, surgical changes, goal-driven verification.
- **Actual files inspected:** `README.md`; `CLAUDE.md`; `EXAMPLES.md`; `skills/karpathy-guidelines/SKILL.md`; root tree.
- **License/activity:** README and skill state MIT, but no root `LICENSE` file was visible in inspected tree; treat the legal status as less robustly evidenced and do not copy text wholesale without review. Repository activity appeared lower than the other skills repos at inspection.
- **Reusable/dependencies:** no software dependency; process principles only.
- **Limits/security:** it is not a full project methodology or test harness. Repository license evidence is textual rather than a root license file.
- **Integration strategy:** keep tasks minimal, state assumptions, and require measurable success criteria; use original project wording.

### walkinglabs/learn-harness-engineering — <https://github.com/walkinglabs/learn-harness-engineering>
- **Purpose/architecture:** educational course about agent environment, state, verification, scope and session lifecycle; contains lecture/project docs, templates, shared examples, audit tooling and harness skill.
- **Actual instructions inspected:** repository `README.md`, `CLAUDE.md`, and `skills/harness-creator/SKILL.md`. The skill defines five subsystems—instructions, state, verification, scope and lifecycle—recommends a minimal harness, explicit runnable checks, evidence before completion, one active feature, and user approval before overwrites. The `CLAUDE.md` describes the sample Electron course architecture and commands; those are not applicable runtime commands for this project.
- **License/activity:** README/sidebar indicated MIT and recent activity at inspection; skill front matter states MIT; root license text was not opened.
- **Reusable ideas:** short instructions routing to focused docs; state that survives chat context; feature dependencies and acceptance criteria; exact verification evidence; only add handoff/bootstrap artifacts when useful.
- **Dependencies/limits/security:** content/course rather than runtime library. The skill offers Node scripts for harness generation/audit/benchmark, including an overwrite option; no script was executed or copied, and any future use would require source review and explicit overwrite approval.
- **Integration strategy:** adapt the five-subsystem model with `AGENTS.md`, implementation status, `docs/NEXT_TASKS.md`, and `docs/task-status.json`. Do not add `init.sh`/scripts that cannot run in this documentation-only baseline; define real commands after the app scaffold exists.

### Methodology synthesis used here
Combine design/spec approval, one independently verifiable task per slice, behavioral tests first, systematic debugging, and fresh evidence before completion. The inspected TDD references disagree about whether refactoring is inside the red/green cycle; project policy is: make the smallest production change to pass the test, then refactor separately after green with tests rerun. This preserves test-first behavior while keeping each task auditable. No skill framework was installed.

## Technical repositories

### MapLibre GL JS — <https://github.com/maplibre/maplibre-gl-js>
- **Purpose/architecture:** GPU-accelerated browser vector-map renderer; TypeScript modules include camera, geo, source/tile, style, symbol, render/shader, WebGL and UI.
- **Inspected:** repo README/tree, `src` tree, 3D buildings example and `CustomLayerInterface` API docs.
- **License/maintenance:** BSD-3-Clause shown in `LICENSE.txt`/README; active at inspection (release and commit recency reported by inspector). Confirm the exact version/license before pinning.
- **Integration/reuse:** `fill-extrusion` for source building heights; custom layer with `renderingMode: '3d'` for shared depth/Three rendering; PMTiles via protocol registration.
- **Dependencies/limits/security:** WebGL2-oriented; custom layer must manage GL state/context loss/repaint and cannot assume existing state. Map and style do not provide the data or its rights. Tile credentials and host security are external concerns.
- **Strategy:** use as the web geographic map adapter after approved tile source/style is selected; isolate map library objects from domain state and test lifecycle.

### Three.js — <https://github.com/mrdoob/three.js>
- **Purpose/architecture:** general 3D library; core modules cover cameras, geometry, materials, loaders, animation, scenes, objects and WebGL/WebGPU renderers; add-ons include GLTFLoader.
- **Inspected:** repository README and `src` tree.
- **License/maintenance:** MIT; active at inspection.
- **Integration/reuse:** render replaceable vehicle/traffic/perception objects through MapLibre custom layer; load only appropriately licensed GLB/glTF assets.
- **Dependencies/limits/security:** no geographic coordinates/projection, map-matched camera or data LOD built in; mobile GPU, thermal/resource budgets are application responsibilities. Untrusted large/complex GLB assets can exhaust memory/GPU.
- **Strategy:** use only in the renderer adapter; avoid coupling navigation logic to a Three scene and test explicit disposal/context restore.

### Danglamtung/navbridge — <https://github.com/DangLamTung/navbridge>
- **Purpose/architecture:** Flutter/Dart OSM navigation and BLE turn-by-turn display project; README describes GPS filtering, route snapping, simulation, offline sign/speed data, exporters and display protocols.
- **Inspected:** README, root tree, `web/` tree and first commit-feed page. Source implementations/protocol layouts were not inspected.
- **License/maintenance:** README says code is MIT; recent activity reported at inspection. README expressly says its bundled datasets have separate upstream terms and names OSM, Waze and police-derived sources.
- **Dependencies/integration opportunities:** README names OSRM, Photon/Nominatim, Overpass, GraphHopper, optional Google, weather/AI providers and Flutter services. Potentially useful as research leads for Vietnam data and filtering, but not a reusable JavaScript SDK.
- **Limits/security:** data provenance/redistribution rights for some bundled or aggregated online datasets are not cleared here; vendor/cloud keys and third-party AI are not suitable defaults. Code-level behavior and dataset licenses remain unverified.
- **Strategy:** do not copy the app or datasets. Inspect exact source, protocol and provenance only if a later task needs a specific concept; require legal/source review before using any dataset.

### Valhalla — <https://github.com/valhalla/valhalla>
- **Purpose/architecture:** open routing engine with tiled graph. README describes `mjolnir` OSM graph build, `sif` costing, `loki` correlation, `meili` map matching, `thor` routing, `odin` maneuvers, `skadi` elevation, and `tyr` HTTP service.
- **Inspected:** README, root tree and license indicator.
- **License/maintenance:** MIT for code (`COPYING`); active at inspection. Test OSM data has its own ODbL terms.
- **Integration/reuse:** deterministic route, matrix/isochrone/elevation and map-matching APIs; replaceable routing provider. Can be self-hosted when deployment resources are available.
- **Dependencies/limits/security:** native C++ build and regional graph-data operations are operationally substantial. Public demo is rate-limited/not a production dependency. Exact Vietnamese narration and vehicle-restriction profile settings were not verified. Production instance needs authentication/rate limits/network controls.
- **Strategy:** keep behind a routing adapter; first test local Hanoi extract, vehicle profile restrictions and maneuvers before product adoption.

### Photon — <https://github.com/komoot/photon>
- **Purpose/architecture:** OSM geocoder built on OpenSearch; Java application, OSM/Nominatim-based import/update and HTTP search/reverse geocoding.
- **Inspected:** README and root tree; API docs were not opened.
- **License/maintenance:** Apache-2.0; active at inspection.
- **Dependencies/integration:** Java 21+ and embedded or external OpenSearch 3.x were reported by inspected README; self-host candidate behind a geocoder adapter.
- **Limits/security:** planet data is large and resource-intensive; public demo is throttled/no availability guarantee. Vietnamese tokenization/address quality and exact API behavior need an evaluation corpus; protect self-hosted service with limits/auth where appropriate.
- **Strategy:** assess with Hanoi/Vietnamese destination fixtures and self-hosting capacity before selecting; don't make public demo a production SLA.

### PMTiles — <https://github.com/protomaps/PMTiles>
- **Purpose/architecture:** single-file archive for tiled data with range reads; spec v3; implementations include JS, C++, Python and integrations.
- **Inspected:** README, `js/README.md`, file tree. Related official <https://github.com/protomaps/basemaps> README and `LICENSE_DATA.md` were fetched separately.
- **License/maintenance:** PMTiles implementations BSD-3-Clause; spec stated public domain/CC0 as applicable. Protomaps basemap README states software BSD-3-Clause, visual map design CC0, default OSM-derived tiles ODbL/attribution, Natural Earth public domain, optional ESA WorldCover landcover CC-BY 4.0, and Mapzen/Tangram icons MIT; exact archive content depends on build inputs.
- **Integration/reuse:** JavaScript `Protocol` registers `pmtiles://` sources in MapLibre. Static hosting requires byte-range support and CORS; no write/update path.
- **Limits/security:** format license does not clear a particular archive’s contents; inspect actual enabled layers/input provenance. The basemap README asks that modified fork/service use a different product name and says retain license notices for code derived from it. Update/rebuild and hosting remain deployment decisions.
- **Strategy:** PMTiles remains a format candidate. If Protomaps basemaps are chosen, pin the build recipe and preserve visible OSM attribution and required code/data notices.

### commaai/openpilot — <https://github.com/commaai/openpilot>
- **Purpose/architecture:** robotics/driver-assistance operating system; areas include `cereal`, `common`, `selfdrive`, `system`, tools and submodules such as opendbc/panda.
- **Inspected:** README and root/`openpilot/` trees; car support list and internal perception code were not inspected.
- **License/maintenance:** README says MIT with indemnity language and calls the software alpha/research-only; active at inspection. Some portions may have separate terms.
- **Integration/reuse:** no navigation map/geocoder/3D browser component identified; safety/CAN code is outside project scope.
- **Limits/security:** README describes collection/upload of driving telemetry with a broad data license. Toyota Veloz support is unverified and must not be inferred.
- **Strategy:** do not integrate into MVP or touch vehicle systems. Treat only as a later separate research reference if a specifically approved, non-safety-critical need arises.

### Ultralytics — <https://github.com/ultralytics/ultralytics>
- **Purpose/architecture:** Python/PyTorch YOLO vision framework for detection, segmentation, classification, pose, tracking and related tasks.
- **Inspected:** README/model and licensing sections, package tree and commit feed.
- **License/maintenance:** AGPL-3.0 or paid Enterprise option stated in README; highly active at inspection. Model-weight and training-data licenses were not verified.
- **Integration/reuse:** candidate later perception adapter; export options exist, but a supported browser inference path was not established by inspected pages.
- **Limits/security:** AGPL obligations create a product licensing gate; model metrics are not safety or metric-distance guarantees. Monocular depth is not reliable exact 3D positioning. Python/PyTorch runtime has substantial resource/security surface.
- **Strategy:** no dependency or weights in MVP. Before Phase 06, perform legal review of code, weight and data licenses and benchmark an approved model/runtime with recorded fixtures.

### Xiaozhi ESP32 — <https://github.com/78/xiaozhi-esp32>
- **Purpose/architecture:** ESP32 voice chatbot firmware; README lists voice/audio, UI, optional camera and MCP tool capabilities.
- **Inspected:** README and root tree. Protocol documents named in `docs/` were not opened; no wire-level contract is claimed.
- **License/maintenance:** MIT stated in README; active at inspection.
- **Dependencies/integration:** README names WebSocket and MQTT+UDP transports, MCP and OTA docs, and ESP-IDF 6.0.1+/6.1 recommendation. These are leads only; exact handshake, auth, message schema and current firmware version must be inspected before adapter design. Do not assume Bluetooth Classic A2DP.
- **Limits/security:** default ecosystem may send audio to a vendor/cloud service; privacy, consent, service endpoint and credentials need review. ESP32 should not render the 3D map. SDK requirement may conflict with existing firmware; local firmware was not available in this workspace.
- **Strategy:** no firmware changes. Later build a mock adapter first, then inspect the exact user firmware and upstream protocol docs, pin a reviewed revision, and obtain approval before any firmware work.

### ESP-IDF — <https://github.com/espressif/esp-idf>
- **Purpose/architecture:** Espressif official SDK with components, examples, build tools, per-chip config and support/security docs.
- **Inspected:** README and repository tree.
- **License/maintenance:** Apache-2.0; actively maintained at inspection.
- **Integration/reuse:** future firmware-side build tool only, not a browser runtime dependency.
- **Limits/security:** version/chip compatibility and EOL policy are release-specific; submodules/toolchain are substantial. Xiaozhi's reported minimum IDF version must be reconciled with the actual firmware before considering reuse.
- **Strategy:** out of Phase 00/01 scope; no SDK setup, flash or firmware changes.

## Official Android for Cars material
Inspected official Android developer overview, navigation app/library pages, `NavigationTemplate`, `SurfaceCallback`, glossary and car quality guidelines. Finding: Android Auto uses Car App Library templated/native app surfaces; browser projection is not the navigation-app integration. `MapWithContentTemplate`/navigation templates and host-provided surfaces are relevant; quality rules constrain UI, voice/audio and cluster use. Recheck current API level, permission constants, and quality checklist in a dedicated native-adapter task. Toyota head-unit support remains unknown.

## Research limits and source gaps
The web inspector failed twice for official OSM/Mapillary pages. Follow-up text fetch successfully inspected the official OSMF raster Tile Usage Policy and Protomaps basemaps README/`LICENSE_DATA.md`; the `openstreetmap.org/copyright` fetch failed TLS, and Mapillary terms remain unverified. The selected archive/build recipe is not chosen, so its precise inputs still require audit. We also did not inspect NavBridge code/data provenance, Photon API/locale details, Valhalla vehicle profile configuration, exact Xiaozhi protocol documents, local firmware, or the Toyota head unit. See `DATA_SOURCES.md` and `KNOWN_ISSUES.md`. No claim of exhaustive legal clearance or live traffic coverage is made.
