import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe
} from 'firebase/firestore';
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
  type Messaging
} from 'firebase/messaging';

export interface LiveLeaderboardEntry {
  uid: string;
  name: string;
  avatar: string;
  coins: number;
  rank: number;
  isMe: boolean;
}

export interface LeaderboardSyncPayload {
  name: string;
  avatar: string;
  coins: number;
}

export type LeaderboardBridgeStatus = 'connecting' | 'live' | 'error';

export interface GenzFirebaseBridge {
  getUid: () => string;
  getStatus: () => LeaderboardBridgeStatus;
  getError: () => string;
  getRows: () => LiveLeaderboardEntry[];
  syncProfile: (payload: LeaderboardSyncPayload) => Promise<void>;
  deleteCurrentEntry: () => Promise<void>;
  enablePushNotifications: () => Promise<{ granted: boolean; token: string }>;
  setNotificationsEnabled: (enabled: boolean) => Promise<void>;
  retry: () => void;
}

declare global {
  interface Window {
    GENZ_FIREBASE?: GenzFirebaseBridge;
    __getGenzLeaderboardPayload?: () => LeaderboardSyncPayload;
    __onLiveLeaderboardUpdate?: (
      rows: LiveLeaderboardEntry[],
      meta: { uid: string; status: LeaderboardBridgeStatus; error: string }
    ) => void;
    __onGenzFcmMessage?: (title: string, body: string) => void;
  }
}

const firebaseConfig = {
  apiKey: 'AIzaSyBW2G7icxOos8o0tSxliVt3t2rFLD2fuxk',
  authDomain: 'genzgame-9b983.firebaseapp.com',
  projectId: 'genzgame-9b983',
  storageBucket: 'genzgame-9b983.firebasestorage.app',
  messagingSenderId: '109760207641',
  appId: '1:109760207641:web:d7794ca22f6145f070c388',
  measurementId: 'G-5GS521CFHV'
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUid = '';
let status: LeaderboardBridgeStatus = 'connecting';
let errorMessage = '';
let latestRows: LiveLeaderboardEntry[] = [];
let unsubscribeLeaderboard: Unsubscribe | null = null;
let pendingSync: LeaderboardSyncPayload | null = null;
let authInFlight = false;

function sanitizeAvatar(raw: string): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/') && trimmed.length <= 200000) return trimmed;
  if (trimmed.startsWith('https://') && trimmed.length <= 1000) return trimmed;
  return '';
}

function sanitizeName(raw: string): string {
  const clean = typeof raw === 'string' ? raw.trim().slice(0, 24) : '';
  return clean || 'GENZ Player';
}

function sanitizeCoins(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

function emitUpdate(): void {
  if (typeof window.__onLiveLeaderboardUpdate === 'function') {
    window.__onLiveLeaderboardUpdate(latestRows, {
      uid: currentUid,
      status,
      error: errorMessage
    });
  }
}

async function writeEntry(uid: string, payload: LeaderboardSyncPayload): Promise<void> {
  const ref = doc(db, 'leaderboard', uid);
  await setDoc(
    ref,
    {
      uid,
      name: sanitizeName(payload.name),
      avatar: sanitizeAvatar(payload.avatar),
      coins: sanitizeCoins(payload.coins),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

async function syncProfile(payload: LeaderboardSyncPayload): Promise<void> {
  pendingSync = {
    name: sanitizeName(payload.name),
    avatar: sanitizeAvatar(payload.avatar),
    coins: sanitizeCoins(payload.coins)
  };
  if (!currentUid) {
    if (!authInFlight) ensureAnonymousAuth();
    return;
  }
  const toWrite = pendingSync;
  pendingSync = null;
  try {
    await writeEntry(currentUid, toWrite);
  } catch (err) {
    console.warn('Leaderboard profile sync failed:', err);
  }
}

async function deleteCurrentEntry(): Promise<void> {
  if (!currentUid) return;
  try {
    await deleteDoc(doc(db, 'leaderboard', currentUid));
  } catch (err) {
    console.warn('Leaderboard entry deletion failed:', err);
  }
}

function subscribeTop100(): void {
  if (unsubscribeLeaderboard) {
    unsubscribeLeaderboard();
    unsubscribeLeaderboard = null;
  }
  const q = query(
    collection(db, 'leaderboard'),
    orderBy('coins', 'desc'),
    limit(100)
  );

  unsubscribeLeaderboard = onSnapshot(
    q,
    (snapshot) => {
      const nextRows: LiveLeaderboardEntry[] = [];
      snapshot.forEach((snapDoc) => {
        const data = snapDoc.data() as Record<string, unknown>;
        const uid = typeof data.uid === 'string' && data.uid ? data.uid : snapDoc.id;
        nextRows.push({
          uid,
          name: sanitizeName(String(data.name ?? '')),
          avatar: sanitizeAvatar(String(data.avatar ?? '')),
          coins: sanitizeCoins(data.coins),
          rank: 0,
          isMe: Boolean(currentUid && uid === currentUid)
        });
      });
      nextRows.forEach((row, idx) => {
        row.rank = idx + 1;
      });
      latestRows = nextRows;
      status = 'live';
      errorMessage = '';
      emitUpdate();
    },
    (err) => {
      status = 'error';
      errorMessage = err?.message || 'Unable to load live rankings right now.';
      emitUpdate();
    }
  );
}

const DEVICE_PLAYER_ID_KEY = 'genzgame_device_player_id_v1';

function getOrCreateDevicePlayerId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_PLAYER_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '')
        : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    const generated = `dev_${rand}`;
    localStorage.setItem(DEVICE_PLAYER_ID_KEY, generated);
    return generated;
  } catch {
    return `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

let usingFallbackId = false;

function handleAuthenticatedUser(uid: string, isFallback = false): void {
  if (currentUid === uid && unsubscribeLeaderboard) return;
  currentUid = uid;
  usingFallbackId = isFallback;

  const initialPayload =
    pendingSync ||
    (typeof window.__getGenzLeaderboardPayload === 'function'
      ? window.__getGenzLeaderboardPayload()
      : null);

  if (initialPayload) {
    void syncProfile(initialPayload);
  }

  // Refresh isMe flags immediately if snapshot already arrived before auth settled
  if (latestRows.length > 0) {
    latestRows = latestRows.map((row) => ({ ...row, isMe: row.uid === currentUid }));
    emitUpdate();
  }
  subscribeTop100();
}

function activateFallbackPlayer(): void {
  const fallbackUid = getOrCreateDevicePlayerId();
  handleAuthenticatedUser(fallbackUid, true);
}

function ensureAnonymousAuth(): void {
  if (authInFlight) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    status = 'error';
    errorMessage = 'No internet connection.';
    emitUpdate();
    return;
  }

  authInFlight = true;
  status = 'connecting';
  errorMessage = '';
  emitUpdate();

  signInAnonymously(auth)
    .then((cred) => {
      if (cred?.user?.uid) {
        handleAuthenticatedUser(cred.user.uid, false);
      } else {
        activateFallbackPlayer();
      }
    })
    .catch((err) => {
      // Anonymous Auth may be disabled or blocked in Firebase Console — fall back cleanly
      // to a persistent device playerId so Firestore live rankings keep syncing ONLINE.
      console.warn('Anonymous sign-in unavailable, using persistent device ID:', err?.code || err?.message);
      activateFallbackPlayer();
    })
    .finally(() => {
      authInFlight = false;
    });
}

onAuthStateChanged(auth, (user) => {
  if (user?.uid) {
    // Prefer real Firebase Auth UID if it arrives after initialization
    if (usingFallbackId) {
      unsubscribeLeaderboard?.();
      unsubscribeLeaderboard = null;
    }
    handleAuthenticatedUser(user.uid, false);
  } else if (!currentUid) {
    ensureAnonymousAuth();
  }
});

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (!currentUid) {
      ensureAnonymousAuth();
    } else {
      subscribeTop100();
      const payload =
        typeof window.__getGenzLeaderboardPayload === 'function'
          ? window.__getGenzLeaderboardPayload()
          : null;
      if (payload) void syncProfile(payload);
    }
  });
}

let messagingInstance: Messaging | null = null;
let fcmListenerAttached = false;
let latestFcmToken = '';

async function initMessagingIfSupported(): Promise<Messaging | null> {
  if (messagingInstance) return messagingInstance;
  try {
    const supported = await isSupported();
    if (!supported) return null;
    messagingInstance = getMessaging(app);
    if (!fcmListenerAttached) {
      fcmListenerAttached = true;
      onMessage(messagingInstance, (payload) => {
        const title =
          payload?.notification?.title ||
          (typeof payload?.data?.title === 'string' ? payload.data.title : '') ||
          'GENZGAME';
        const body =
          payload?.notification?.body ||
          (typeof payload?.data?.body === 'string' ? payload.data.body : '') ||
          '';
        if (typeof window.__onGenzFcmMessage === 'function') {
          window.__onGenzFcmMessage(title, body);
        }
      });
    }
    return messagingInstance;
  } catch (err) {
    console.warn('FCM messaging unavailable in this browser:', err);
    return null;
  }
}

async function saveNotificationStateToFirestore(
  enabled: boolean,
  fcmToken = ''
): Promise<void> {
  const uid = currentUid || getOrCreateDevicePlayerId();
  const data: Record<string, unknown> = {
    uid,
    notificationsEnabled: enabled,
    updatedAt: serverTimestamp()
  };
  if (fcmToken) {
    data.fcmToken = fcmToken;
  }
  await Promise.allSettled([
    setDoc(doc(db, 'users', uid), data, { merge: true }),
    setDoc(doc(db, 'leaderboard', uid), data, { merge: true })
  ]);
}

async function enablePushNotifications(): Promise<{ granted: boolean; token: string }> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { granted: false, token: '' };
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    try {
      perm = await Notification.requestPermission();
    } catch {
      perm = 'denied';
    }
  }
  if (perm !== 'granted') {
    await saveNotificationStateToFirestore(false);
    return { granted: false, token: '' };
  }

  let token = latestFcmToken;
  try {
    const messaging = await initMessagingIfSupported();
    if (messaging) {
      const retrieved = await getToken(messaging);
      if (retrieved) {
        token = retrieved;
        latestFcmToken = retrieved;
      }
    }
  } catch (err) {
    console.warn('FCM token retrieval skipped:', err);
  }

  await saveNotificationStateToFirestore(true, token);
  return { granted: true, token };
}

async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  if (enabled) {
    await enablePushNotifications();
  } else {
    await saveNotificationStateToFirestore(false);
  }
}

if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
  void initMessagingIfSupported();
}

// Expose global bridge for the arcade portal UI
window.GENZ_FIREBASE = {
  getUid: () => currentUid,
  getStatus: () => status,
  getError: () => errorMessage,
  getRows: () => latestRows,
  syncProfile,
  deleteCurrentEntry,
  enablePushNotifications,
  setNotificationsEnabled,
  retry: () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      status = 'error';
      errorMessage = 'No internet connection.';
      emitUpdate();
      return;
    }
    if (currentUid) {
      status = 'connecting';
      errorMessage = '';
      emitUpdate();
      subscribeTop100();
      const payload =
        typeof window.__getGenzLeaderboardPayload === 'function'
          ? window.__getGenzLeaderboardPayload()
          : null;
      if (payload) void syncProfile(payload);
    } else {
      ensureAnonymousAuth();
    }
  }
};
