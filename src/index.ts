import joplin from 'api';
import { execFileSync } from 'child_process';
import { existsSync } from 'fs';
import { join } from 'path';
import { FILESYSTEM_SYNC_TARGET, GIT_BIN, SETTINGS_KEYS, registerPluginSettings } from './settings';

let syncInProgress = false;

function formatTimestamp(date: Date): string {
  const pad = (value: number) => value.toString().padStart(2, '0');

  return [
    pad(date.getDate()),
    pad(date.getMonth() + 1),
    date.getFullYear(),
  ].join('-') + ' ' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join(':');
}

async function repositoryPath(): Promise<string> {
  const syncTarget = await joplin.settings.globalValue('sync.target');
  if (syncTarget !== FILESYSTEM_SYNC_TARGET) {
    await joplin.settings.setValue(SETTINGS_KEYS.currentSyncDirectory, '');
    throw new Error('Joplin synchronisation target must be set to local filesystem');
  }

  const path = await joplin.settings.globalValue('sync.2.path');
  const trimmedPath = typeof path === 'string' ? path.trim() : '';
  await joplin.settings.setValue(SETTINGS_KEYS.currentSyncDirectory, trimmedPath);
  return trimmedPath;
}

function runGit(repoPath: string, args: string[]): string {
  return execFileSync(GIT_BIN, args, {
    cwd: repoPath,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

async function showInfo(message: string): Promise<void> {
  await joplin.views.dialogs.showToast({
    message,
  });
}

async function showSuccess(): Promise<void> {
  await showInfo('Joplin backup pushed to git');
}

async function showError(prefix: string, error: unknown): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  await joplin.views.dialogs.showToast({
    message: `${prefix}: ${message}`,
    type: 'error',
  });
}

async function pushBackupRepo(): Promise<void> {
  if (syncInProgress) {
    return;
  }

  syncInProgress = true;

  try {
    const repoPath = await repositoryPath();
    if (!repoPath) {
      await showError('Joplin git push', 'Joplin local filesystem sync directory is not configured');
      return;
    }

    if (!existsSync(join(repoPath, '.git'))) {
      await showError('Joplin git push', `No git repository found at ${repoPath}`);
      return;
    }

    const status = runGit(repoPath, ['status', '--porcelain']);
    if (!status) {
      return;
    }

    runGit(repoPath, ['add', '-A']);
    runGit(repoPath, ['commit', '-m', `Joplin synchronization ${formatTimestamp(new Date())}`]);
    runGit(repoPath, ['push']);

    await showSuccess();
  } catch (error) {
    await showError('Joplin git push failed', error);
  } finally {
    syncInProgress = false;
  }
}

async function main(): Promise<void> {
  await registerPluginSettings(joplin);
  await joplin.workspace.onSyncComplete(async () => {
    await pushBackupRepo();
  });
}

joplin.plugins.register({
  onStart: main,
});
