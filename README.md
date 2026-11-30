# Orrery

A custom dark spatial desktop layout for [Herdr](https://herdr.dev).

![Orrery](preview.png)

Spaces sit in a pannable, zoomable ASCII cosmos with orbiting agent spacecraft, floating markdown notes, flush resizable terminal/app windows, multi-machine SSH management, and a full-screen multi-pane focus mode.

## Features

- **Spatial canvas & touchpad UX**:
  - **Trackpad two-finger scroll**: smooth 360° 2D panning across the cosmos.
  - **Zoom (`30%`–`100%`)**: touchpad pinch (where forwarded as `Ctrl+Scroll`), `Ctrl`/`Cmd`/`Alt + Scroll`, discrete mouse wheel, or the unified bottom-right spatial instrument bar.
  - **Cosmos Overview (`Alt+Z` / `Cmd+Shift+Z`)**: smooth animated Fit-All overview framing every Space, note, and open window; press again or double-click empty space to glide back to `100%`.
- **Floating windows & snapping**: Flush architectural 8-way border/corner resizable terminals, Files, Git Changes, Fleet Monitor, and Markdown notes. Drag any titlebar to screen edges to magnetically snap **Left 50%**, **Right 50%**, or **Full Stage** (hold `Shift` to bypass). `Alt+T` / `Cmd+Shift+T` tiles all visible open windows cleanly across any resolution or aspect ratio.
- **Spaces & SSH machines**: Spaces render as sculpted ASCII planetoids with inline tabs and status indicators. Remote SSH hosts appear as grouped star systems, with an integrated machine picker when creating a new Space and full management in Fleet Monitor (`Alt+F`).
- **Notes**: Right-click anywhere in space → `Drop Note Here` (or `Alt+N`) to place a note at that spot; click to edit, drag to move.
- **Focus mode (`Alt+O` / `Cmd+Shift+U`)**: Switches to native full-screen multi-pane splits with a compact 34px topbar and collapsible Files/Changes drawers.

## Install

```sh
git clone https://github.com/jesperls/Orrery.git
cd Orrery

# Verify mods
herdr-app check ./mods/orrery
herdr-app check ./mods/orrery-toast
herdr-app check ./mods/orrery-menu

# Copy into Herdr config
mkdir -p ~/.config/herdr-app/{layouts,themes,mods}
cp layouts/orrery.json layouts/orrery.svg ~/.config/herdr-app/layouts/
cp themes/orrery.json ~/.config/herdr-app/themes/
cp -r mods/orrery mods/orrery-toast mods/orrery-menu ~/.config/herdr-app/mods/

# Activate
herdr-app do layout.switch '{"name":"orrery"}'
```

## Keybindings

Merge [keys.json](keys.json) into `~/.config/herdr-app/keys.json`:

| Linux / Windows | macOS | Action |
| --- | --- | --- |
| `Alt+Space` | `Cmd+Shift+Space` | Toggle `≡` Launcher menu |
| `Alt+Z` | `Cmd+Shift+Z` | Toggle Cosmos Overview (Fit All ↔ `100%`) |
| `Alt+T` | `Cmd+Shift+T` | Tile all visible windows side-by-side |
| `Alt+O` | `Cmd+Shift+U` | Toggle cosmos / full-screen focus mode |
| `Alt+M` | `Cmd+Shift+M` | Show / restore desktop |
| `Alt+A` | `Cmd+Shift+A` | Launch coding agent |
| `Alt+R` | `Cmd+Shift+R` | Rename focused agent / terminal |
| `Alt+F` | `Cmd+Shift+F` | Toggle Fleet Monitor |
| `Alt+E` | `Cmd+Shift+E` | Toggle Files |
| `Alt+G` / `Ctrl+Shift+G` | `Cmd+Shift+G` | Toggle Git Changes |
| `Alt+N` | `Cmd+Shift+N` | Open or drop a note |
| `Alt+-` / `Alt+=` / `Alt+0` | `Cmd+Shift+-` / `=` / `0` | Zoom cosmos out / in / reset |
| `Alt+Up` / `Alt+Down` | `Alt+Up` / `Alt+Down` | Previous / next agent (by urgency) |

Press `Ctrl+Alt+Shift+Escape` at any time to reset Herdr back to the default layout.
