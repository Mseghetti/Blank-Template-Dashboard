/**
 * Application Version Configuration
 * 
 * This file exports version info that can be displayed throughout the app.
 * Version is synced with package.json during build.
 */

export const APP_VERSION = '1.0.7';
import { CONFIG } from './config';

export const APP_NAME = CONFIG.app.name;
export const APP_DESCRIPTION = 'Operations Management System';

// Build info (populated at build time via env vars if needed)
export const BUILD_DATE = new Date().toISOString().split('T')[0];

export const VERSION_INFO = {
  version: APP_VERSION,
  name: APP_NAME,
  description: APP_DESCRIPTION,
  buildDate: BUILD_DATE,
  
  // Semantic version parts
  major: parseInt(APP_VERSION.split('.')[0]),
  minor: parseInt(APP_VERSION.split('.')[1]),
  patch: parseInt(APP_VERSION.split('.')[2]),
  
  // Display string
  display: `v${APP_VERSION}`,
  full: `${APP_NAME} v${APP_VERSION}`,
};

export default VERSION_INFO;


