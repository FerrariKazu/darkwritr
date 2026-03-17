/**
 * Development reload configuration for Electron
 * Enables automatic reloading of the main process and renderer when files change
 */

import { app } from 'electron';
import * as path from 'path';
import { is } from '@electron-toolkit/utils';

/**
 * Set up electron-reload for development mode
 * This will reload the main process when its files change
 */
export function setupDevReload() {
  if (is.dev) {
    try {
      import('electron-reload').then(({ default: electronReload }) => {
        const appPath = app.getAppPath();
        const electronPath = path.join(process.execPath);

        const watchPaths = [
          path.join(appPath, 'dist-electron'),
          path.join(appPath, 'src', 'electron')
        ];
        
        electronReload(watchPaths, {
          electron: electronPath,
          hardResetMethod: 'exit',
          forceHardReset: false,
          awaitWriteFinish: true
        });
        
        console.log('Electron reload configured for development', watchPaths);
      }).catch(err => {
        console.error('Failed to initialize electron-reload:', err);
      });
    } catch (error) {
      console.error('Error setting up development reload:', error);
    }
  }
}