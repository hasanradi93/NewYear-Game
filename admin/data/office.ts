import { addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type Firestore } from 'firebase/firestore/lite';
import { clearCache } from './cache';
import type { Message, MessageStatus } from './records';

export type Deed = 'sign-in' | 'export' | 'delete' | 'clean-up' | 'archive' | 'pause' | 'resume' | 'feedback';

export interface DiaryEntry {
  what: string;
  detail: string;
  at: number;
}

/** Everything the administrator can change. Each change leaves an entry in the diary, which nobody can edit. */
export interface Office {
  note(what: Deed, detail: string): Promise<void>;
  diary(): Promise<DiaryEntry[]>;
  setStatus(year: number, message: Message, status: MessageStatus): Promise<void>;
  deleteMessages(year: number, messages: readonly Message[]): Promise<void>;
  isCollecting(year: number): Promise<boolean>;
  setCollecting(year: number, open: boolean): Promise<void>;
  /** Remove all visits, plays and messages between two moments. Returns how many were removed. */
  cleanUp(year: number, from: number, to: number, onProgress: (done: number) => void): Promise<number>;
  saveArchive(year: number, summary: string): Promise<void>;
  archives(): Promise<{ year: number; summary: string; at: number }[]>;
}

const BATCH = 400;

const moment = (time: number): string => new Date(time).toISOString().slice(0, 16).replace('T', ' ');

export function createOffice(store: Firestore, who: string): Office {
  const note: Office['note'] = async (what, detail) => {
    await addDoc(collection(store, 'audit'), { who, what, detail: detail.slice(0, 300), at: serverTimestamp() });
  };
  const edition = (year: number): ReturnType<typeof doc> => doc(store, 'editions', String(year));

  return {
    note,
    async diary() {
      const entries = await getDocs(query(collection(store, 'audit'), orderBy('at', 'desc'), limit(60)));
      return entries.docs.map((entry) => {
        const data = entry.data();
        return { what: String(data['what']), detail: String(data['detail']), at: (data['at'] as Timestamp).toMillis() };
      });
    },
    async setStatus(year, message, status) {
      await updateDoc(doc(store, `editions/${year}/comments`, message.id), { status });
      await note('feedback', `Message ${message.id} is now ${status}`);
    },
    async deleteMessages(year, messages) {
      for (let first = 0; first < messages.length; first += BATCH) {
        const batch = writeBatch(store);
        for (const message of messages.slice(first, first + BATCH)) batch.delete(doc(store, `editions/${year}/comments`, message.id));
        await batch.commit();
      }
      await note('delete', messages.length === 1 ? `Message ${messages[0]?.id ?? ''} of ${year}` : `${messages.length} messages of ${year}`);
    },
    async isCollecting(year) {
      return (await getDoc(edition(year))).data()?.['open'] === true;
    },
    async setCollecting(year, open) {
      await updateDoc(edition(year), { open });
      await note(open ? 'resume' : 'pause', `Collecting statistics for ${year}`);
    },
    async cleanUp(year, from, to, onProgress) {
      let removed = 0;
      for (const kind of ['plays', 'sessions', 'comments']) {
        for (;;) {
          const old = await getDocs(query(collection(store, `editions/${year}/${kind}`), where('at', '>=', Timestamp.fromMillis(from)), where('at', '<', Timestamp.fromMillis(to)), limit(BATCH)));
          if (old.empty) break;
          const batch = writeBatch(store);
          for (const entry of old.docs) batch.delete(entry.ref);
          await batch.commit();
          removed += old.size;
          onProgress(removed);
        }
      }
      await clearCache();
      await note('clean-up', `${removed} records of ${year}, ${moment(from)} to ${moment(to)}`);
      return removed;
    },
    async saveArchive(year, summary) {
      await setDoc(doc(store, 'archives', String(year)), { year, summary, at: serverTimestamp() });
      await note('archive', `Summary of ${year}`);
    },
    async archives() {
      const entries = await getDocs(collection(store, 'archives'));
      return entries.docs.map((entry) => {
        const data = entry.data();
        return { year: Number(data['year']), summary: String(data['summary']), at: (data['at'] as Timestamp).toMillis() };
      });
    },
  };
}
