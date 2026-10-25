// ============================================================
// DATA MODELS — Family Heritage Portal
// ============================================================

export type Gender = 'male' | 'female' | 'other' | 'unknown';
export type RelationType = 'parent_child' | 'spouse' | 'adopted_child' | 'sibling';
export type MemberRole = 'admin' | 'member';

export interface ContactInfo {
  email?: string;
  phone?: string;
  city?: string;
  country?: string;
}

export interface Member {
  id: string;
  firstName: string;
  lastName: string;
  maidenName?: string;
  gender: Gender;
  birthDate?: string;          // ISO date string
  birthPlace?: string;
  deathDate?: string;
  isLiving: boolean;
  branchId: string;
  bio?: string;
  occupation?: string;
  education?: string;
  bloodGroup?: string;
  avatarColor: string;         // fallback color for avatar initials
  avatarUrl?: string;
  contact?: ContactInfo;       // hidden from public
  role: MemberRole;
  createdAt: string;
  updatedAt: string;
}

export interface Relationship {
  id: string;
  personAId: string;
  personBId: string;
  type: RelationType;          // personA is [type] of personB
  startDate?: string;          // e.g., marriage date
  endDate?: string;
  notes?: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  name: string;
  description?: string;
  originLocation?: string;
  colorCode: string;
  rootPersonId?: string;
  createdAt: string;
}

export interface HistoryEvent {
  id: string;
  targetId: string;            // either a branchId or 'global'
  targetType: 'branch' | 'global';
  title: string;
  content: string;
  periodDate?: string;
  mediaUrls?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  familyName: string;
  familyViewPasscode: string;  // hashed or plain for local
  adminPin: string;            // hashed or plain
  isSetup: boolean;
  createdAt: string;
}

// ---- Tree layout helpers ----
export interface TreeNode {
  member: Member;
  x: number;
  y: number;
  children: TreeNode[];
  parents: TreeNode[];
  spouses: TreeNode[];
}

export interface TreeCluster {
  branchId: string;
  branchName: string;
  branchColor: string;
  rootNodes: TreeNode[];        // nodes with no parent in this cluster
  allNodes: TreeNode[];
  offsetX: number;
  offsetY: number;
}
