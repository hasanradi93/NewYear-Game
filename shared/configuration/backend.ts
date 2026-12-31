/**
 * Public identifiers of the managed backend. These are not secrets: access is
 * decided by backend/firestore.rules on the server, never by hiding this file.
 */
export const backend = {
  projectId: '',
  apiKey: '',
  authDomain: '',
  appId: '',
} as const;

export const backendReady: boolean = String(backend.projectId).length > 0;

/** How long visitor-level records are kept before the administrator tool removes them. */
export const retentionMonths = 18;
