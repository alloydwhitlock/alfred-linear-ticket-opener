<img src="icon.png" alt="Linear Ticket Opener icon" width="112" align="left">

# Linear Ticket Opener

**Go straight to Linear from Alfred.** Jump to issues, initiatives, recent links, and pinned favorites with a few keystrokes. No API key, account setup, or additional runtime.

<br clear="left">

An independent workflow for [Alfred](https://www.alfredapp.com/) and [Linear](https://linear.app/), not affiliated with either product.

## Installation

1. Download `Linear-Ticket-Opener.alfredworkflow` from the [latest release](https://github.com/alloydwhitlock/alfred-linear-ticket-opener/releases/latest).
2. Double-click it to import into Alfred (Powerpack required).
3. Type `li` and paste your first Linear URL. The workflow remembers your workspace automatically.

To check the download, save the `.sha256` file from the same release beside it and run this in that folder:

```sh
shasum -a 256 -c Linear-Ticket-Opener.alfredworkflow.sha256
```

Version 2.1.0 was tested with Alfred 6.0.6 on macOS 26.7.5. Other versions may work but haven't been tested.

If upgrading from an earlier release, choose **Replace** in Alfred to preserve your local data.

## Commands

| Command | Action |
| --- | --- |
| `li ENG-123` | Open an issue by ID |
| `li example-roadmap-abcdef123456` | Open an initiative by full slug |
| `li example-roadmap` | Open a previously learned initiative name |
| `li p` | Browse projects, pinned first, then recent |
| `li p <name or slug>` | Find or open a project |
| `li i` | Browse initiatives, pinned first, then recent |
| `li i <name or slug>` | Find or open an initiative |
| `li <full Linear URL>` | Open any Linear page |
| `li <partial name>` | Filter saved and recent items |
| `li` + Return | Open the copied Linear URL, ID, or slug |
| `li recent` | Browse the last 100 opened links |
| `li favorites` | Browse pinned favorites |
| `li pin ENG-123` | Pin an issue, initiative, or URL |
| `li unpin <name>` | Remove a favorite |
| `li me` | Open My Issues |
| `li inbox` | Open your Linear inbox |
| `li cycle` | Open the current cycle for the last inferred or configured team |
| `li cycle ENG` | Open a specific team's current cycle |
| `li new` | Open the new issue form |

**Tip:** Hold Option and press Return on a result to pin or unpin it. Press Tab to autocomplete the selected result.

A project or initiative slug must include its unique 12-character hexadecimal suffix the first time. After that, the short name works from local history or favorites. If a name isn't known yet, the workflow asks for the full link or slug.

A slug without `p` or `i` opens as an initiative, so use `li p <slug>` for projects. `li i <slug>` opens the initiative's **Projects** tab. The slug is the part of the link after `/project/` or `/initiative/`, and it doesn't show which kind of page it is. If you're not sure, paste the full URL with `li`: it always opens the right page, and the workflow remembers what kind it is. Paste full URLs for views too.

## Configuration

Paste any full Linear workspace URL to set your workspace, or enter its slug when prompted. The workflow can infer a team from an issue ID or team link.

You can optionally configure these workflow environment variables in Alfred:

| Variable | Purpose | Default |
| --- | --- | --- |
| `LINEAR_WORKSPACE` | Override the workspace for short references and navigation | Last learned workspace |
| `LINEAR_TEAM` | Override the team key for `li cycle` | Last inferred team |

`li new` uses the browser's signed-in Linear account and the documented new-issue URL. Navigation URLs can change if Linear changes its web app.

## Privacy

Everything is stored locally in Alfred's workflow data directory: only opened links, favorites, and workspace/team preferences.

Opening `li` with no text, or choosing **Open from clipboard**, reads your clipboard. Clipboard contents aren't saved unless you open a Linear reference from them, which adds that link to your history.

The workflow does not read ticket contents, call the Linear API, send analytics, or ask for credentials. Your existing browser session handles sign-in.

The distribution and source include no personal workspace configuration, history, or favorites. Never publish your Alfred workflow data directory.

### Reset or remove your data

To clear history, favorites, and the remembered workspace and team, delete `state.json` from the workflow's data folder, which is normally:

```text
~/Library/Application Support/Alfred/Workflow Data/com.adam.linear-ticket-opener
```

To remove everything, delete the workflow in Alfred, then delete that folder if it remains.

## Troubleshooting

- **Menu entries such as Recent history don't open:** these entries ask Alfred to start a new search. If macOS asks for permission to control Alfred, allow it, or check **System Settings > Privacy & Security > Automation**. You can also type the command directly, such as `li recent`.
- **The wrong workspace opens:** check whether `LINEAR_WORKSPACE` is set. It overrides the last learned workspace.
- **Something else:** open Alfred's workflow debugger, repeat the action, and include the redacted output in a bug report.

## Development

### Requirements

- macOS with Alfred Powerpack to run the workflow.
- Node.js 22+ to run development tests; Node.js is **not** required to use the workflow.
- Python 3.9+ to build the release; Python is **not** required to use it.

```sh
git clone https://github.com/alloydwhitlock/alfred-linear-ticket-opener.git
cd alfred-linear-ticket-opener
sh scripts/verify.sh
```

`verify.sh` needs macOS. It runs every automated check, builds the package, and tests the packaged files. To run the steps separately:

```sh
node test.js                  # portable tests
sh scripts/smoke-macos.sh     # real JXA Script Filter test (macOS)
python3 scripts/build.py      # build into dist/
```

The build writes an importable `.alfredworkflow` and SHA-256 checksum into `dist/`. The source is plain JavaScript with a macOS JXA adapter. `assets/icon.svg` is the editable original artwork and `icon.png` is the workflow icon.

GitHub Actions runs the portable tests and build on Linux, and `verify.sh` on macOS. No external pages are opened by these checks.

## Releasing

1. Update the version in `info.plist` and add a matching `CHANGELOG.md` entry, which becomes the release notes.
2. Run `sh scripts/verify.sh v2.1.0`, using the new version.
3. Commit and push the changes to `main`, and wait for CI to pass.
4. Create and push the matching version tag (for example, `v2.1.0`). The release workflow verifies the package and creates a **draft GitHub Release**.
5. Download both files from the draft, verify the checksum, import the workflow into Alfred, and run the [manual smoke tests](CONTRIBUTING.md#manual-smoke-test).
6. Publish the draft.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and bug reporting.

## License

[MIT](LICENSE).
