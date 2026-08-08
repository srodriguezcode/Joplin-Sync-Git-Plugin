export const GIT_BIN = 'git';
export const FILESYSTEM_SYNC_TARGET = 2;

export const SETTINGS_SECTION = 'syncGitPush';
export const SETTINGS_KEYS = {
  currentSyncDirectory: 'currentSyncDirectory',
} as const;

export async function registerPluginSettings(joplin: any): Promise<void> {
  await joplin.settings.registerSection(SETTINGS_SECTION, {
    label: 'Joplin Sync Git Push',
    iconName: 'fas fa-code-branch',
  });

  await joplin.settings.registerSettings({
    [SETTINGS_KEYS.currentSyncDirectory]: {
      value: '',
      type: 2,
      public: true,
      section: SETTINGS_SECTION,
      label: 'Filesystem sync directory',
      description: 'Managed by Joplin Synchronisation settings. Change it in Tools > Options > Synchronisation.',
    },
  });
}
