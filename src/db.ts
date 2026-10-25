// ============================================================
// DATABASE — Dexie.js (IndexedDB wrapper)
// ============================================================
import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { Member, Relationship, Branch, HistoryEvent, AppSettings } from './types';

export class FamilyDB extends Dexie {
  members!: Table<Member>;
  relationships!: Table<Relationship>;
  branches!: Table<Branch>;
  history!: Table<HistoryEvent>;
  settings!: Table<AppSettings>;

  constructor() {
    super('FamilyHeritageDB');
    this.version(1).stores({
      members:       '&id, firstName, lastName, branchId, gender, isLiving, role',
      relationships: '&id, personAId, personBId, type',
      branches:      '&id, name',
      history:       '&id, targetId, targetType',
      settings:      '&familyName',
    });
  }
}

export const db = new FamilyDB();
