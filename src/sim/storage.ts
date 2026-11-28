import { z } from 'zod';
import { pack } from './content';
import { commandSchema, engineVersion, profileSchema, replay } from './engine';

const saveSchema = z.object({
  format: z.literal(1),
  engine: z.string(),
  content: z.string(),
  profile: profileSchema,
  commands: z.array(commandSchema).max(20_000),
});
export type Save = z.infer<typeof saveSchema>;
export type Stored = { revision: number; save: Save };

export function validateSave(input: unknown) {
  const save = saveSchema.parse(input);
  if (save.engine !== engineVersion || save.content !== pack.id) {
    throw new Error('This save belongs to a different release. Open its matching archived game build to continue.');
  }
  return { save, state: replay(save.profile, save.commands) };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('office-to-oath', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('careers');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other game tabs and reload to open the save.'));
  });
}

export async function readCareer(): Promise<Stored | undefined> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = database.transaction('careers').objectStore('careers').get('active');
      request.onsuccess = () => resolve(request.result as Stored | undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export async function writeCareer(save: Save, expectedRevision: number): Promise<number> {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('careers', 'readwrite');
      const store = transaction.objectStore('careers');
      const current = store.get('active');
      const revision = expectedRevision + 1;
      let conflict = false;
      current.onsuccess = () => {
        if ((current.result?.revision ?? 0) !== expectedRevision) {
          conflict = true;
          transaction.abort();
        } else {
          store.put({ revision, save }, 'active');
        }
      };
      transaction.oncomplete = () => resolve(revision);
      transaction.onabort = () => reject(conflict
        ? new Error('Another tab saved a newer career. Reload this tab before continuing.')
        : transaction.error ?? new Error('The save transaction was interrupted.'));
    });
  } finally {
    database.close();
  }
}
