<h1 align="center">Joplin Sync Git Push</h1>

<p align="center">
  <em>Joplin plugin that commits and pushes your sync folder to git after each sync.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Joplin-2.13%2B-1071d3?logo=joplin&logoColor=white" alt="Joplin 2.13 or later">
  <img src="https://img.shields.io/badge/version-1.1.0-3b82f6" alt="Version 1.1.0">
  <img src="https://img.shields.io/badge/license-MIT-8b5cf6" alt="MIT license">
</p>

<p align="center">
  <a href="#what-it-does">What it does</a> -
  <a href="#requirements">Requirements</a> -
  <a href="#set-up-the-backup-repo">Set up the backup repo</a> -
  <a href="#install">Install</a> -
  <a href="#configuration">Configuration</a> -
  <a href="#notes">Notes</a>
</p>

## What it does

Joplin can sync your notes to a folder on disk. This plugin keeps that folder in git. Each time a sync ends, the plugin:

1. Gets the sync folder from Joplin's settings.
2. Runs `git status --porcelain`. If nothing changed, it stops.
3. Runs `git add -A`.
4. Runs `git commit -m "Joplin synchronization dd-mm-yyyy hh:mm:ss"`.
5. Runs `git push`.

A toast shows the result: a message when the push succeeds, or an error when a step fails.

## Requirements

- Joplin 2.13 or later.
- The sync target set to **File system**, in `Tools` > `Options` > `Synchronisation`. Other targets don't work.
- [`git`](https://git-scm.com) on the `PATH` that Joplin sees.
- A sync folder that is a git repo, with a branch and a remote. See [Set up the backup repo](#set-up-the-backup-repo).
- A `git push` that needs no input. Use an SSH key or a credential helper. Nobody is there to answer a password prompt.

## Set up the backup repo

Do this once, in the sync folder:

```sh
cd /path/to/joplin-sync-folder
git init
git add -A
git commit -m "First Joplin backup"
git remote add origin git@github.com:<you>/<backup-repo>.git
git push -u origin HEAD
```

Use a private repo. The sync folder holds all your notes.

## Install

Build the plugin:

```sh
git clone git@github.com:srodriguezcode/Joplin-Sync-Git-Plugin.git
cd Joplin-Sync-Git-Plugin
npm install
npm run dist
```

The build writes `publish/com.sergio.JoplinSyncGitPush.jpl`.

Then install it in Joplin:

1. Go to `Tools` > `Options` > `Plugins`.
2. Select `Install from file`.
3. Select the `.jpl` file from `publish/`.
4. Restart Joplin.

## Configuration

The plugin has no settings. It uses the sync folder from `Tools` > `Options` > `Synchronisation`. To change the folder, change it there.

The `Joplin Sync Git Push` section in `Tools` > `Options` shows the current folder. Each sync updates it.

## Notes

- It runs after every sync, background syncs included, not only when you select Synchronise.
- If a sync ends while a push is still running, the plugin skips that sync. The next sync commits the changes.
- Made for personal use. It stays small on purpose.

---

<p align="center">
  <sub>MIT licensed</sub>
</p>
