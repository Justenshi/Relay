# Contributing to Relay

You can help even if you don't write code. Search [existing issues](https://github.com/Justenshi/Relay/issues) first, then [choose a report type](https://github.com/Justenshi/Relay/issues/new/choose).

## Report a playback or layout problem

Include your Relay version, Windows version, platform and the shortest steps that reproduce it. For example, “Open two streams, pop one out, then close it. Audio resumes twice.” For layout issues, include display scaling and monitor count.

Public reports are visible to everyone. Use sample channel names. Crop screenshots and remove account details, chat messages, notifications and local paths. Never attach raw logs, browser profiles, keys or tokens. See the [security policy](SECURITY.md) for sensitive reports.

## Suggest a feature

Describe what you were trying to do and how the change would help. A small example is enough.

## Submit a change

1. Read the [build guide](../src/BUILD.md). The public source snapshot may differ from the installed app.
2. Work on a branch and keep each pull request focused on one change.
3. Test the affected Windows workflow. For player changes, check one stream, multiple streams, mute and pop-out recovery.
4. Describe what passed and what you couldn't test. Review the diff for private files, generated installers and credentials.

Please follow the [code of conduct](CODE_OF_CONDUCT.md).
