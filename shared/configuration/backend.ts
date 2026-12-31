/**
 * Public identifiers of the managed backend. These are not secrets: access is decided on the server
 * by backend/policies/firestore.rules, never by hiding this file.
 */
export const backend = {
  projectId: 'newyear-game-razov',
  authDomain: 'newyear-game-razov.firebaseapp.com',
  appId: '1:1090547121807:web:e5c43d5f3b983e3e47fafa',
} as const;

/** False in a copy of the project without a database: the games work, nothing is counted. */
export const backendReady: boolean = String(backend.projectId).length > 0;

/** How long visitor-level records are kept before the administrator cleans them up. */
export const retentionMonths = 18;
