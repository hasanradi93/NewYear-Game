import { backend } from '../configuration/backend';

/** Plain values that can be stored. */
export type Fields = Record<string, string | number | boolean>;

export interface Write {
  /** Path inside the database, such as "editions/2027/plays/abc_0". */
  readonly path: string;
  readonly fields: Fields;
  /** Fields the server fills with its own clock, so nobody can invent a time. */
  readonly stamps: readonly string[];
  /** True for a new record, false to change an existing one. */
  readonly create: boolean;
}

const root = (projectId: string): string => `projects/${projectId}/databases/(default)/documents`;

function encodeValue(value: string | number | boolean): Record<string, unknown> {
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  return { integerValue: String(Math.round(value)) };
}

export function encodeWrite(write: Write, projectId: string = backend.projectId): Record<string, unknown> {
  const fields = Object.fromEntries(Object.entries(write.fields).map(([name, value]) => [name, encodeValue(value)]));
  return {
    update: { name: `${root(projectId)}/${write.path}`, fields },
    ...(write.create ? {} : { updateMask: { fieldPaths: Object.keys(write.fields) } }),
    currentDocument: { exists: !write.create },
    updateTransforms: write.stamps.map((fieldPath) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })),
  };
}

/**
 * Store records with one small request. No SDK is loaded for players, and the
 * server rules decide what is accepted. Returns the HTTP status, or 0 offline.
 */
export async function commit(writes: readonly Write[], leaving = false): Promise<number> {
  try {
    const response = await fetch(`https://firestore.googleapis.com/v1/${root(backend.projectId)}:commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: writes.map((write) => encodeWrite(write)) }),
      keepalive: leaving,
      credentials: 'omit',
      referrerPolicy: 'origin',
    });
    return response.status;
  } catch {
    return 0;
  }
}
