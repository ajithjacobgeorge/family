// ============================================================
// APP STORE — React Context + useReducer
// ============================================================
import type React from 'react';
import { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import { db } from './db';
import type { Member, Relationship, Branch, HistoryEvent, AppSettings } from './types';

// ---- State shape ----
export interface AppState {
  settings: AppSettings | null;
  members: Member[];
  relationships: Relationship[];
  branches: Branch[];
  history: HistoryEvent[];
  authLevel: 'none' | 'viewer' | 'admin';
  loading: boolean;
  selectedMemberId: string | null;
}

// ---- Actions ----
export type AppAction =
  | { type: 'SET_ALL'; payload: Omit<AppState, 'authLevel' | 'loading' | 'selectedMemberId'> }
  | { type: 'SET_AUTH'; level: AppState['authLevel'] }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_SELECTED_MEMBER'; id: string | null }
  | { type: 'UPSERT_MEMBER'; member: Member }
  | { type: 'DELETE_MEMBER'; id: string }
  | { type: 'UPSERT_RELATIONSHIP'; rel: Relationship }
  | { type: 'DELETE_RELATIONSHIP'; id: string }
  | { type: 'UPSERT_BRANCH'; branch: Branch }
  | { type: 'DELETE_BRANCH'; id: string }
  | { type: 'UPSERT_HISTORY'; event: HistoryEvent }
  | { type: 'DELETE_HISTORY'; id: string }
  | { type: 'UPDATE_SETTINGS'; settings: AppSettings };

const initialState: AppState = {
  settings: null,
  members: [],
  relationships: [],
  branches: [],
  history: [],
  authLevel: 'none',
  loading: true,
  selectedMemberId: null,
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_ALL':
      return { ...state, ...action.payload, loading: false };
    case 'SET_AUTH':
      return { ...state, authLevel: action.level };
    case 'SET_LOADING':
      return { ...state, loading: action.loading };
    case 'SET_SELECTED_MEMBER':
      return { ...state, selectedMemberId: action.id };
    case 'UPSERT_MEMBER':
      return {
        ...state,
        members: state.members.some(m => m.id === action.member.id)
          ? state.members.map(m => m.id === action.member.id ? action.member : m)
          : [...state.members, action.member],
      };
    case 'DELETE_MEMBER':
      return {
        ...state,
        members: state.members.filter(m => m.id !== action.id),
        relationships: state.relationships.filter(
          r => r.personAId !== action.id && r.personBId !== action.id
        ),
      };
    case 'UPSERT_RELATIONSHIP':
      return {
        ...state,
        relationships: state.relationships.some(r => r.id === action.rel.id)
          ? state.relationships.map(r => r.id === action.rel.id ? action.rel : r)
          : [...state.relationships, action.rel],
      };
    case 'DELETE_RELATIONSHIP':
      return { ...state, relationships: state.relationships.filter(r => r.id !== action.id) };
    case 'UPSERT_BRANCH':
      return {
        ...state,
        branches: state.branches.some(b => b.id === action.branch.id)
          ? state.branches.map(b => b.id === action.branch.id ? action.branch : b)
          : [...state.branches, action.branch],
      };
    case 'DELETE_BRANCH':
      return { ...state, branches: state.branches.filter(b => b.id !== action.id) };
    case 'UPSERT_HISTORY':
      return {
        ...state,
        history: state.history.some(h => h.id === action.event.id)
          ? state.history.map(h => h.id === action.event.id ? action.event : h)
          : [...state.history, action.event],
      };
    case 'DELETE_HISTORY':
      return { ...state, history: state.history.filter(h => h.id !== action.id) };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: action.settings };
    default:
      return state;
  }
}

// ---- Context ----
const AppContext = createContext<{ state: AppState; dispatch: React.Dispatch<AppAction> } | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Load everything from IndexedDB on mount
  useEffect(() => {
    (async () => {
      const [settings, members, relationships, branches, history] = await Promise.all([
        db.settings.toArray(),
        db.members.toArray(),
        db.relationships.toArray(),
        db.branches.toArray(),
        db.history.toArray(),
      ]);
      dispatch({
        type: 'SET_ALL',
        payload: {
          settings: settings[0] ?? null,
          members,
          relationships,
          branches,
          history,
        },
      });
    })();
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

// ---- DB write helpers ----
export async function saveMember(member: Member, dispatch: React.Dispatch<AppAction>) {
  await db.members.put(member);
  dispatch({ type: 'UPSERT_MEMBER', member });
}

export async function deleteMemberFromDB(id: string, dispatch: React.Dispatch<AppAction>) {
  await db.members.delete(id);
  await db.relationships.where('personAId').equals(id).delete();
  await db.relationships.where('personBId').equals(id).delete();
  dispatch({ type: 'DELETE_MEMBER', id });
}

export async function saveRelationship(rel: Relationship, dispatch: React.Dispatch<AppAction>) {
  await db.relationships.put(rel);
  dispatch({ type: 'UPSERT_RELATIONSHIP', rel });
}

export async function deleteRelationshipFromDB(id: string, dispatch: React.Dispatch<AppAction>) {
  await db.relationships.delete(id);
  dispatch({ type: 'DELETE_RELATIONSHIP', id });
}

export async function saveBranch(branch: Branch, dispatch: React.Dispatch<AppAction>) {
  await db.branches.put(branch);
  dispatch({ type: 'UPSERT_BRANCH', branch });
}

export async function deleteBranchFromDB(id: string, dispatch: React.Dispatch<AppAction>) {
  await db.branches.delete(id);
  dispatch({ type: 'DELETE_BRANCH', id });
}

export async function saveHistoryEvent(event: HistoryEvent, dispatch: React.Dispatch<AppAction>) {
  await db.history.put(event);
  dispatch({ type: 'UPSERT_HISTORY', event });
}

export async function deleteHistoryEvent(id: string, dispatch: React.Dispatch<AppAction>) {
  await db.history.delete(id);
  dispatch({ type: 'DELETE_HISTORY', id });
}

export async function saveSettings(settings: AppSettings, dispatch: React.Dispatch<AppAction>) {
  await db.settings.clear();
  await db.settings.put(settings);
  dispatch({ type: 'UPDATE_SETTINGS', settings });
}
