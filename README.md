# Schedule runs (`paseo-schedules`)

A [Paseo](https://paseo.sh) plugin for browsing schedules, run summaries, and run transcripts from a dedicated screen.

![Schedule runs main view](assets/screenshot-main.png)

## Features

- Searchable sidebar with status segments (`All`, `Active`, `Paused`, `Ended`), collapsible sort and tag filters, humanized cadences, and failure indicators.
- Runs-first detail view with collapsible Markdown previews for long outputs, pause/resume/run-now controls, inline host-synced tags, and **Prompt** / **Details** modals with one-click copy.
- Built-in run transcript reader with a `Messages` / `All steps` toggle and support for viewing or unarchiving archived agent runs.
- Desktop and compact/mobile layouts using Paseo's native theme tokens and UI primitives.

To move the sidebar shortcut, open **Settings → Plugins → Schedule runs** and set **Sidebar position** to **Footer**. The setting applies to clients connected to that Paseo host.

## Installation

Install directly from GitHub:

```bash
paseo plugin add git:seeARMS/paseo-schedules
```

Or install from the Paseo plugin registry once listed:

```bash
paseo plugin add seeARMS/paseo-schedules
```

## Development

```bash
npm install
npm run typecheck
paseo plugin install /absolute/path/to/paseo-schedules
paseo plugin reload paseo-schedules
```

See [OVERVIEW.md](OVERVIEW.md) for daemon CLI requirements and data-access details.
