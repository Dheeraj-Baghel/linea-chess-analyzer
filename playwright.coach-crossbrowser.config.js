import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import base from './playwright.explanations.config.js';

// The coaching workflows (review, coach card, exercise, practice, restore after a
// reload) in Firefox and WebKit, with the shipped engine. Chromium runs them in
// playwright.explanations.config.js. Firefox keeps the isolated app-data setup
// of playwright.crossbrowser.config.js.
const appData = path.join(os.tmpdir(), 'linea-firefox-appdata'), localData = path.join(os.tmpdir(), 'linea-firefox-localdata');
fs.mkdirSync(appData, { recursive: true });
fs.mkdirSync(localData, { recursive: true });
export default defineConfig({
  ...base,
  testMatch: ['**/retry-practice.spec.js', '**/reliability.spec.js', '**/endgame-coach.spec.js', '**/coach-continuity.spec.js'],
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 1000 }, launchOptions: { env: { ...process.env, MOZ_APP_DATA: appData, MOZ_LOCAL_APP_DATA: localData } } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 1000 } } },
  ],
});
