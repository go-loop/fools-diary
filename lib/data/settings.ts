import { DEFAULT_SETTINGS } from '../defaults';
import { deepMerge } from '../utils';
import type { SiteSettings } from '../types';

export const mergeSettings = (stored: any): SiteSettings => deepMerge(DEFAULT_SETTINGS, stored || {});
