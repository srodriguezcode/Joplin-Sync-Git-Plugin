# Joplin Sync Git Push

Small personal Joplin plugin that commits and pushes a local backup repository whenever Joplin finishes a sync.

## What it does

After `onSyncComplete` fires, the plugin:

1. Checks the configured backup repository path
2. Runs `git status --porcelain`
3. If there are no changes, exits
4. If there are changes, runs:
   - `git add -A`
   - `git commit -m "Joplin synchronization dd-mm-yyyy hh:mm:ss"`
   - `git push`

The plugin assumes:

- the backup directory already exists
- the backup directory is already a git repository
- the repository already has the correct branch and remote configured
- `git push` works from that repository without extra prompts

## Configuration

The plugin uses Joplin's own local filesystem sync directory from `Tools` -> `Options` -> `Synchronisation`.

In `Tools` -> `Options` -> `Joplin Sync Git Push`:

- `Filesystem sync directory`: displayed for reference, sourced from Joplin synchronisation settings

The plugin only works when the Joplin synchronisation target is set to `File system`.
The current sync directory is shown as descriptive text in the plugin settings section.

## Install in Joplin

1. Build the plugin
2. In Joplin go to `Tools` -> `Options` -> `Plugins`
3. Use `Install from file`
4. Select the generated `.jpl` from `publish/`

## Build

```bash
npm install
npm run dist
```

The packaged plugin is generated at:

`publish/com.sergio.JoplinSyncGitPush.jpl`

## Notes

- This plugin is intentionally simple and personal-use oriented.
- It reacts to Joplin sync completion events, so it may also run after background syncs, not only manual toolbar clicks.
- Errors are shown through Joplin toast notifications.
