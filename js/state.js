// ============ DARK NIGHT — game state & persistence ============

export const TOKEN_ORDER = ['star', 'bell', 'tree', 'snowflake'];
export const TOKEN_GLYPH = { star: '✶', bell: '🔔', tree: '🎄', snowflake: '❄' };
export const TOKEN_NAME  = { star: 'Star', bell: 'Bell', tree: 'Tree', snowflake: 'Snowflake' };

const KEY = 'darknight_save_v1';

export const state = {
  started: false,
  // puzzle flags
  clockHalfHours: 0,        // 0 = 12:00 stopped; each interact adds 30 min
  clockSolved: false,
  treeProgress: 0,          // index into TREE_SEQUENCE
  treeLit: false,
  booksPulled: [],          // ids of books pulled, in order
  booksSolved: false,
  drawerOpen: false,
  hasSmallKey: false,
  tokens: { star: false, bell: false, tree: false, snowflake: false },
  doorOpen: false,
  loreFound: [],            // lore note ids
  // meta
  playTime: 0,
};

export const LORE_TOTAL = 6;

export function tokensHeld() {
  return TOKEN_ORDER.filter(t => state.tokens[t]).length;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      clockHalfHours: state.clockHalfHours,
      clockSolved: state.clockSolved,
      treeProgress: state.treeProgress,
      treeLit: state.treeLit,
      booksPulled: state.booksPulled,
      booksSolved: state.booksSolved,
      drawerOpen: state.drawerOpen,
      hasSmallKey: state.hasSmallKey,
      tokens: state.tokens,
      doorOpen: state.doorOpen,
      loreFound: state.loreFound,
      playTime: state.playTime,
    }));
  } catch (e) { /* storage unavailable — play without saves */ }
}

export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch (e) { return false; }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    for (const k of Object.keys(d)) if (k in state) state[k] = d[k];
    return true;
  } catch (e) { return false; }
}

export function resetProgress() {
  try { localStorage.removeItem(KEY); } catch (e) {}
  state.clockHalfHours = 0; state.clockSolved = false;
  state.treeProgress = 0; state.treeLit = false;
  state.booksPulled = []; state.booksSolved = false;
  state.drawerOpen = false; state.hasSmallKey = false;
  state.tokens = { star: false, bell: false, tree: false, snowflake: false };
  state.doorOpen = false; state.loreFound = []; state.playTime = 0;
}