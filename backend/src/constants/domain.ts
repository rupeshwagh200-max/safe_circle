export const PSEUDONYM_POOL = [
  'QuietCedar-42',
  'StillMeadow-18',
  'SoftWillow-64',
  'ClearPebble-29',
  'NorthLantern-51',
  'KindBrook-73',
  'WarmHarbor-19',
  'CalmRiver-07',
  'GentleOak-55',
  'SilverPine-31',
  'BrightCove-84',
];

export const PSEUDONYM_ADJECTIVES = [
  'Quiet',
  'Still',
  'Soft',
  'Clear',
  'North',
  'Kind',
  'Warm',
  'Calm',
  'Gentle',
  'Silver',
  'Bright',
];

export const PSEUDONYM_NOUNS = [
  'Cedar',
  'Meadow',
  'Willow',
  'Pebble',
  'Lantern',
  'Brook',
  'Harbor',
  'River',
  'Oak',
  'Pine',
  'Cove',
];

export const STAFF_ROLES = [
  'support-admin',
  'trust-safety-admin',
  'operations-admin',
  'listener-reviewer',
  'platform-super-admin',
  'analyst',
] as const;

export const SAFETY_CATEGORIES = [
  'Boundary violation or clinical advice',
  'Harassment or disrespectful language',
  'Requesting personal contact details',
  'Urgent safety concern',
] as const;

export const TRAINING_VERSION = 'v1.2';
export const CONSENT_VERSION = 'v1.0';
export const SESSION_COMPLETION_POINTS = 20;
export const MAX_AUTH_FAILURES = 5;
export const AUTH_LOCKOUT_MS = 15 * 60 * 1000;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const RECOVERY_TTL_MS = 15 * 60 * 1000;
export const REQUEST_EXPIRY_MS = 30 * 60 * 1000;
