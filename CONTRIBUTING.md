# Contributing

Thanks for helping improve Linear Ticket Opener.

## Development

- Keep the user-facing workflow dependency-free and local-first.
- Add or update tests for behavior changes.
- Run `sh scripts/verify.sh` on macOS, or `node test.js` and `python3 scripts/build.py` elsewhere.
- On macOS, import the built workflow in Alfred and confirm the affected behavior.
- Don't include private workspace slugs, real ticket or initiative links, API keys, stored history, or personal screenshots in a pull request.

## Manual smoke test

Use a workspace and items you have permission to access.

1. On a fresh installation, use a full issue URL and confirm it opens in the default browser.
2. Use a short issue ID, then paste a full initiative URL and use its short name.
3. Type a partial title and verify results appear.
4. Use `li recent`, then Option–Return on a result and verify it appears in `li favorites`. Unpin it.
5. Run `li me`, `li inbox`, `li cycle` (or `li cycle TEAM`), and `li new`.
6. Restart Alfred and verify saved history/favorites remain.
7. Confirm an invalid non-Linear link is not opened.

## Bug reports

Include Alfred and macOS versions, the workflow version, steps to reproduce, and what happened. Include the Alfred workflow debugger output if useful — redact private URLs, workspace names, and ticket details first.
