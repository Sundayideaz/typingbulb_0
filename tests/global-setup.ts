import 'dotenv/config';
import { chromium } from '@playwright/test';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function globalSetup() {
  console.log('ℹ️ Skipping automated login - please log in manually first');
  console.log('✅ Global setup complete - tests will use your current browser session');
  // No automated login - tests will run with whatever authentication state exists
}

export default globalSetup;
