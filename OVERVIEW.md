Schedule runs adds a dedicated sidebar screen and Command Center action for browsing Paseo schedules, run summaries, and conversation transcripts.

Schedules appear in a searchable, filterable list with humanized cadences, next-run or last-run relative times, and failure counts. Selecting a schedule shows its runs first with collapsible previews for long Markdown outputs, quick pause, resume, and run-now controls, inline tag editing, and modals for the full prompt and technical details (raw cron, agent target, directory, timestamps, and schedule ID). Opening a run displays its transcript with a toggle between messages and full tool steps, including runs whose agent or workspace was archived. Opening the conversation jumps to the native Paseo view and unarchives the agent first when needed.

## Setup and requirements

Requires Paseo 0.17.0-beta.1 or later and the `paseo` CLI on the daemon host. The daemon handler looks for `PASEO_BIN`, `/Applications/Paseo.app/Contents/Resources/bin/paseo`, `~/.local/bin/paseo`, and finally `paseo` on `PATH`. If your daemon uses a custom home directory, `PASEO_HOME` is forwarded to the CLI. No accounts, API keys, or external services are required.

## Data access and limitations

Because the Paseo plugin SDK does not expose a native schedule API yet, the server handler invokes the local `paseo` CLI directly without a shell (`paseo schedule ls`, `inspect`, `pause`, `resume`, and `run-once`). Transcript reading and unarchiving use the connected host's Paseo SDK.

Tags are stored in host-scoped plugin settings so every client connected to that daemon shares the same labels. The plugin makes no external network requests and does not download or install any software.
