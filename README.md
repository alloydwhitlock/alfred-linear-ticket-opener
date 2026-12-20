<img src="icon.png" alt="Linear Ticket Opener icon" width="112" align="left">

# Linear Ticket Opener

**Go straight to Linear from Alfred.** Jump to issues, initiatives, recent links, and pinned favorites with a few keystrokes. No API key, account setup, or additional runtime.

<br clear="left">

An independent workflow for [Alfred](https://www.alfredapp.com/) and [Linear](https://linear.app/), not affiliated with either product.

## Installation

1. Open this repository's **Releases** section and download the latest `.alfredworkflow` asset.
2. Double-click it to import into Alfred (Powerpack required).
3. Type `li` and paste your first Linear URL. The workflow remembers your workspace automatically.

If upgrading from an earlier release, choose **Replace** in Alfred to preserve your local data.

## Commands

| Command | Action |
| --- | --- |
| `li ENG-123` | Open an issue by ID |
| `li example-roadmap-abcdef123456` | Open an initiative by full slug |
| `li example-roadmap` | Open a previously learned initiative name |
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

A bare initiative slug must include its unique 12-character hexadecimal suffix the first time. After that, the short name works from local history or favorites. If a name isn't known yet, the workflow asks for the full link or slug. Paste full URLs for projects and views.

## Configuration

Paste any full Linear workspace URL to set your workspace, or enter its slug when prompted. The workflow can infer a team from an issue ID or team link.

You can optionally configure these workflow environment variables in Alfred:

| Variable | Purpose | Default |
| --- | --- | --- |
| `LINEAR_WORKSPACE` | Override the workspace for short references and navigation | Last learned workspace |
| `LINEAR_TEAM` | Override the team key for `li cycle` | Last inferred team |

`li new` uses the browser's signed-in Linear account and the documented new-issue URL. Navigation URLs can change if Linear changes its web app.

## Privacy

Everything is stored locally in Alfred's workflow data directory: only opened links, favorites, and workspace/team preferences. The workflow does not read ticket contents, call the Linear API, send analytics, or ask for credentials. Your existing browser session handles sign-in.

The distribution and source include no personal workspace configuration, history, or favorites. Never publish your Alfred workflow data directory.

## Development

### Requirements

- macOS with Alfred Powerpack to run the workflow.
- Node.js 22+ to run development tests; Node.js is **not** required to use the workflow.
- Python 3.9+ to build the release; Python is **not** required to use it.

```sh
node test.js
python3 scripts/build.py
```

The build writes an importable `.alfredworkflow` and SHA-256 checksum into `dist/`. The source is plain JavaScript with a macOS JXA adapter. `assets/icon.svg` is the editable original artwork and `icon.png` is the workflow icon.

GitHub Actions runs the portable tests on Linux and macOS, with an additional real JXA Script Filter smoke test on macOS. The adapter tests simulate browser launching so no external pages are opened during CI.

## Releasing

1. Update the version in `info.plist` and update the changelog.
2. Run the tests and build.
3. Import the generated workflow on a Mac and run the [manual smoke tests](CONTRIBUTING.md#manual-smoke-test).
4. Commit the changes, create and push a matching version tag (for example, `v2.1.0`).
5. The release workflow builds the asset and creates a **draft GitHub Release**. Review the draft and publish it when ready.

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and bug reporting.

## License

[MIT](LICENSE).
