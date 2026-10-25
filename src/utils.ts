// ============================================================
// UTILITY HELPERS
// ============================================================
import { v4 as uuidv4 } from 'uuid';

export const newId = () => uuidv4();
export const now = () => new Date().toISOString();

/** Get initials from a member name */
export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/** Format a date string for display */
export function formatDate(iso?: string): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

/** Simple passcode hash (XOR+base64) — good enough for local client-only storage */
export function hashPin(pin: string): string {
  const salt = 'FHP_2024';
  let result = '';
  for (let i = 0; i < pin.length; i++) {
    result += String.fromCharCode(pin.charCodeAt(i) ^ salt.charCodeAt(i % salt.length));
  }
  return btoa(result);
}

export function verifyPin(pin: string, hashed: string): boolean {
  return hashPin(pin) === hashed;
}

/** Branch color palette */
export const BRANCH_COLORS = [
  '#6c8ebf', '#82b366', '#b85450', '#9673a6',
  '#d6b656', '#23a8a8', '#e07a5f', '#3d405b',
];

export function getNextBranchColor(existing: string[]): string {
  const used = new Set(existing);
  return BRANCH_COLORS.find(c => !used.has(c)) ?? BRANCH_COLORS[existing.length % BRANCH_COLORS.length];
}

/** Member avatar colors (warm palette) */
export const AVATAR_COLORS = [
  '#c27b3e', '#6c8ebf', '#82b366', '#9673a6',
  '#d6b656', '#b85450', '#23a8a8', '#e07a5f',
];
export function randomAvatarColor(): string {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

/** Get human-readable relationship label */
export function getRelationLabel(type: string, gender: string): string {
  const map: Record<string, Record<string, string>> = {
    parent_child: { male: 'Son', female: 'Daughter', other: 'Child', unknown: 'Child' },
    spouse:       { male: 'Husband', female: 'Wife', other: 'Spouse', unknown: 'Spouse' },
    adopted_child:{ male: 'Adopted Son', female: 'Adopted Daughter', other: 'Adopted Child', unknown: 'Adopted Child' },
    sibling:      { male: 'Brother', female: 'Sister', other: 'Sibling', unknown: 'Sibling' },
  };
  return map[type]?.[gender] ?? type;
}

/** Export members as CSV */
export function exportCSV(members: import('./types').Member[], isAdmin: boolean): void {
  const headers = ['First Name', 'Last Name', 'Gender', 'Birth Date', 'Death Date', 'Living', 'Branch', 'Occupation'];
  if (isAdmin) headers.push('Email', 'Phone', 'City', 'Country');

  const rows = members.map(m => {
    const row = [
      m.firstName, m.lastName, m.gender,
      m.birthDate ?? '', m.deathDate ?? '',
      m.isLiving ? 'Yes' : 'No',
      m.branchId, m.occupation ?? '',
    ];
    if (isAdmin) {
      row.push(m.contact?.email ?? '', m.contact?.phone ?? '', m.contact?.city ?? '', m.contact?.country ?? '');
    }
    return row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `family_directory_${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export full data as JSON backup */
export function exportJSON(data: object, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Kinship calculator — BFS shortest path between two members */
export interface KinshipPath {
  path: string[];
  description: string;
}

export function findKinshipPath(
  fromId: string,
  toId: string,
  relationships: import('./types').Relationship[],
  members: import('./types').Member[]
): KinshipPath | null {
  if (fromId === toId) return { path: [fromId], description: 'Same person' };

  const memberMap = new Map(members.map(m => [m.id, m]));
  // Build adjacency list
  const adj = new Map<string, { id: string; rel: string }[]>();
  for (const rel of relationships) {
    if (!adj.has(rel.personAId)) adj.set(rel.personAId, []);
    if (!adj.has(rel.personBId)) adj.set(rel.personBId, []);
    adj.get(rel.personAId)!.push({ id: rel.personBId, rel: rel.type });
    adj.get(rel.personBId)!.push({ id: rel.personAId, rel: rel.type });
  }

  // BFS
  const visited = new Set<string>([fromId]);
  const queue: { id: string; path: string[] }[] = [{ id: fromId, path: [fromId] }];
  while (queue.length) {
    const { id, path } = queue.shift()!;
    const neighbors = adj.get(id) ?? [];
    for (const n of neighbors) {
      if (visited.has(n.id)) continue;
      visited.add(n.id);
      const newPath = [...path, n.id];
      if (n.id === toId) {
        const names = newPath.map(pid => {
          const m = memberMap.get(pid);
          return m ? `${m.firstName} ${m.lastName}` : pid;
        });
        return { path: newPath, description: `Connected through: ${names.join(' → ')}` };
      }
      queue.push({ id: n.id, path: newPath });
    }
  }
  return null;
}
