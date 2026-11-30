# Automotive UI Design System

Status: Phase 01 implementation contract. Visual language is original; product inspiration is limited to glanceable 3D driving visualization and clear navigation information. Do not copy Tesla/Vietmap brand marks, layouts, assets or proprietary graphics.

## Visual principles
- The 3D environment is the dominant canvas; UI is a compact instrument layer, not an administration dashboard.
- Show only what supports the current driving/navigation glance. Put scenario selection and playback tuning in a clearly separated demo-controls drawer/strip.
- Use restrained color, typography, lighting and motion. No ornamental cards, stacked borders, gratuitous gradients, glass effects, particle effects or icon-only controls.
- The environment and every warning/value are marked as **SIMULATION**; synthetic signs are never presented as real road advice.

## Color tokens
### Night theme
| Token | Value | Use |
|---|---|---|
| `--bg` | `#080D12` | Overall frame/background |
| `--surface` | `#111A22` | Low-emphasis panel surface |
| `--surface-raised` | `#18232D` | Active/raised controls only |
| `--text` | `#F4F7FA` | Primary text |
| `--text-muted` | `#A7B4C0` | Secondary labels |
| `--accent` | `#67D7F5` | Active mode, route, focus |
| `--success` | `#55D6A0` | Informational/normal status |
| `--warning` | `#FFC65C` | Caution / approaching event |
| `--danger` | `#FF6B6B` | Urgent simulated hazard |
| `--line` | `#34414C` | Subtle separators only |

### Day theme
| Token | Value | Use |
|---|---|---|
| `--bg` | `#E8EEF1` | Overall frame/background |
| `--surface` | `#F7FAFB` | Low-emphasis panel surface |
| `--surface-raised` | `#FFFFFF` | Raised controls |
| `--text` | `#101820` | Primary text |
| `--text-muted` | `#465662` | Secondary labels |
| `--accent` | `#087F9A` | Active mode, route, focus |
| `--success` | `#087B55` | Informational/normal status |
| `--warning` | `#8A5200` | Caution / approaching event |
| `--danger` | `#B4232C` | Urgent simulated hazard |
| `--line` | `#C7D2D9` | Subtle separators only |

Warning severity uses both color and explicit text/icon/shape; never color alone. Add a `SIMULATION` provenance label adjacent to synthetic warnings. Do not use emergency red for routine active states.

## Typography
- Use a system sans-serif stack; no externally fetched fonts in Phase 01.
- Speed numeral: 56–72 px at 1280×720; units 16–20 px. Maneuver title 20–24 px; key destination/ETA 18–22 px; secondary metadata not below 14 px at desktop targets.
- Use tabular numerals for speed, distance and time; use sentence case; labels are short and unambiguous.
- Scale sizes with viewport only within the readable ranges. Avoid all-caps paragraphs and long scrolling text.

## Spacing and shape
- Base spacing: 4 px; tokens 4, 8, 12, 16, 24, 32, 48 px.
- Main controls have 8–14 px corner radius; panel boundaries rely on spacing and tonal difference, not nested cards.
- Use one subtle divider only where needed. Keep the central scene visually open.

## Layout hierarchy
- Scene occupies at least ~68% of usable viewport area in 1280×720 and larger landscape layouts.
- Left instrument rail: speed, limit/unknown, next maneuver/distance, top-priority warning.
- Right compact destination/assistant/route-event area; collapse to a single overlay/drawer at 1024×600 rather than shrinking the scene into a narrow column.
- Bottom edge: primary mode, theme, fullscreen, and simulation affordance; detailed scenario controls stay visually secondary and clearly separated.
- No essential information may be clipped at 1280×720, 1024×600 or 1920×1080. Keep safe padding from browser/fullscreen edges.

## Component styles
- Primary mode controls are segmented, text-labelled and show one active state.
- Speed readout is typographic, not a decorative gauge. Speed limit is a distinct smaller value or `Unknown`.
- Warnings use a compact severity strip with text, type, and simulation provenance.
- Assistant uses a quiet status indicator and short transcript preview; no fake microphone activity animation. Voice affordance is marked demo/unconnected.
- Scenario selector and playback speed are grouped under `DEMO CONTROLS`; avoid showing developer tools as navigation actions.
- Search/destination fields are usable parked controls, not pretend live search.

## Camera behavior
- Driving Mode: perspective follow-camera behind and above the ego vehicle; vehicle remains in lower-centre safe area and road horizon stays visible. Smooth damped follow, no abrupt teleport or cinematic roll.
- Navigation Mode: wider perspective over synthetic city, vehicle stays visible, route line and upcoming turn are emphasized; camera follows without altering route progress.
- Overview Mode: elevated/top-down oblique camera that frames route and destination.
- Camera mode changes only presentation state; all simulation state remains unchanged.

## Animation and performance rules
- One render loop. Reuse scene objects and geometries; update transforms/material states from snapshots; do not reconstruct geometry each frame.
- Vehicle movement uses interpolation and smoothed heading. Camera damping is restrained and predictable.
- Avoid flashing, pulsing, parallax, auto-scrolling, camera shake and unnecessary continuous animation. Respect `prefers-reduced-motion`.
- Warning transitions may use one short fade/slide; no repetitive animation or sound.
- Dispose Three.js geometries, materials and renderer listeners on unmount. Do not claim frame-rate targets without measurements.

## Interaction and accessibility
- Touch targets: minimum 48×48 CSS px; primary automotive actions preferably 56×56 px or larger. Provide visible text labels for primary modes.
- Full keyboard access, visible focus, semantic buttons/labels, meaningful canvas description and status announcements for mode/simulation changes.
- Target WCAG contrast: at least 4.5:1 for ordinary text and 3:1 for large text and non-text UI boundaries; test actual token pairs rather than assume.
- Never communicate warning severity, simulation provenance or active mode through color alone.
- Keep interaction choices few while simulating driving. Destination entry, scenario tuning and complex settings are intended primarily for parked use.

## Responsive acceptance viewports
- 1280×720: full 3-zone glanceable layout.
- 1024×600: preserve speed/maneuver and scene; collapse right information and demo controls as needed without clipping.
- 1920×1080: expand scene; keep instrument rails bounded in width and type sizes controlled.
- Playwright screenshots are required at all three sizes and manually checked for clipping, readability, scene framing, vehicle visibility, and excessive ornament.