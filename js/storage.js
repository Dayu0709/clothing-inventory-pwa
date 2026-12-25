// js/storage.js - LocalStorage + Firebase Firestore Real-time Sync Engine

const ITEMS_KEY = 'clothing_inventory_items_v1';
const SYNC_KEY = 'clothing_inventory_sync_v1';

let unsubscribeSnapshot = null;
let firestoreApi = null; // { db, doc, setDoc, deleteDoc, writeBatch, collection, getDocs }
let syncSettings = loadSyncSettings();

export function getSyncSettings() {
  return { ...syncSettings };
}

export function loadSyncSettings() {
  try {
    const raw = localStorage.getItem(SYNC_KEY);
    if (raw) {
      return {
        enabled: false,
        roomId: 'default-shop',
        deviceName: '我的手機',
        firebaseConfig: null,
        ...JSON.parse(raw),
      };
    }
  } catch (e) {
    console.warn('Failed to parse sync settings:', e);
  }
  return {
    enabled: false,
    roomId: 'default-shop',
    deviceName: '我的手機',
    firebaseConfig: null,
  };
}

export function saveSyncSettings(next) {
  syncSettings = { ...syncSettings, ...next };
  localStorage.setItem(SYNC_KEY, JSON.stringify(syncSettings));
}

export function loadLocalItems() {
  try {
    const raw = localStorage.getItem(ITEMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.warn('Failed to parse local items:', e);
    return [];
  }
}

export function saveLocalItems(items) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}

/**
 * Parse ?sync=... query param so a second phone can join via one tap.
 */
export function checkUrlSyncInvite() {
  try {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('sync');
    if (!encoded) return false;
    const json = decodeURIComponent(escape(atob(encoded)));
    const payload = JSON.parse(json);
    if (payload && payload.firebaseConfig && payload.roomId) {
      saveSyncSettings({
        enabled: true,
        roomId: payload.roomId,
        firebaseConfig: payload.firebaseConfig,
      });
      // Clean URL without reloading
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      return true;
    }
  } catch (e) {
    console.warn('Invalid sync invite link:', e);
  }
  return false;
}

export function buildSyncInviteUrl() {
  if (!syncSettings.firebaseConfig || !syncSettings.roomId) {
    throw new Error('請先填寫群組代碼與 Firebase 設定');
  }
  const payload = {
    roomId: syncSettings.roomId,
    firebaseConfig: syncSettings.firebaseConfig,
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  return `${window.location.origin}${window.location.pathname}?sync=${encoded}`;
}

export function disconnectCloudSync() {
  if (unsubscribeSnapshot) {
    unsubscribeSnapshot();
    unsubscribeSnapshot = null;
  }
  firestoreApi = null;
  saveSyncSettings({ enabled: false });
}

/**
 * Initialize Firebase Firestore and subscribe to real-time updates for roomId.
 */
export async function connectCloudSync({ firebaseConfig, roomId, onItems, onStatus }) {
  if (unsubscribeSnapshot) {
    unsubscribeSnapshot();
    unsubscribeSnapshot = null;
  }

  if (!firebaseConfig || !firebaseConfig.projectId || !firebaseConfig.apiKey) {
    throw new Error('Firebase 設定缺少 apiKey 或 projectId');
  }
  const cleanRoom = (roomId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  if (!cleanRoom) {
    throw new Error('請輸入有效的盤點群組代碼（英數字、底線或連字號）');
  }

  onStatus?.('connecting', '連線雲端中...');

  const [appMod, fsMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'),
  ]);

  const existingApps = appMod.getApps();
  const app = existingApps.length
    ? existingApps[0]
    : appMod.initializeApp(firebaseConfig);

  let db;
  try {
    db = fsMod.initializeFirestore(app, {
      localCache: fsMod.persistentLocalCache(),
    });
  } catch {
    db = fsMod.getFirestore(app);
  }

  firestoreApi = {
    db,
    roomId: cleanRoom,
    doc: fsMod.doc,
    setDoc: fsMod.setDoc,
    deleteDoc: fsMod.deleteDoc,
    writeBatch: fsMod.writeBatch,
    collection: fsMod.collection,
    getDocs: fsMod.getDocs,
  };

  const colRef = fsMod.collection(db, 'inventories', cleanRoom, 'items');

  // If cloud collection is empty but local has items, push local items up
  const localItems = loadLocalItems();
  const initialSnap = await fsMod.getDocs(colRef);
  if (initialSnap.empty && localItems.length > 0) {
    const batch = fsMod.writeBatch(db);
    for (const item of localItems) {
      batch.setDoc(fsMod.doc(db, 'inventories', cleanRoom, 'items', item.id), item);
    }
    await batch.commit();
  }

  unsubscribeSnapshot = fsMod.onSnapshot(
    colRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items = [];
      snapshot.forEach((d) => items.push(d.data()));
      saveLocalItems(items);
      onItems?.(items);
      const fromCache = snapshot.metadata.fromCache;
      onStatus?.(
        'cloud',
        fromCache ? `離線快取 (${cleanRoom})` : `雲端同步中 (${cleanRoom})`
      );
    },
    (err) => {
      console.error('Firestore snapshot error:', err);
      onStatus?.('error', '雲端連線失敗，已切換本機');
    }
  );
}

export async function upsertItem(item, currentItems) {
  const next = [...currentItems];
  const idx = next.findIndex((i) => i.id === item.id);
  if (idx >= 0) next[idx] = item;
  else next.unshift(item);

  saveLocalItems(next);

  if (firestoreApi && syncSettings.enabled) {
    const { db, roomId, doc, setDoc } = firestoreApi;
    await setDoc(doc(db, 'inventories', roomId, 'items', item.id), item);
  }
  return next;
}

export async function removeItem(id, currentItems) {
  const next = currentItems.filter((i) => i.id !== id);
  saveLocalItems(next);

  if (firestoreApi && syncSettings.enabled) {
    const { db, roomId, doc, deleteDoc } = firestoreApi;
    await deleteDoc(doc(db, 'inventories', roomId, 'items', id));
  }
  return next;
}

export async function zeroAllQuantities(currentItems, deviceName) {
  const now = Date.now();
  const next = currentItems.map((it) => ({
    ...it,
    quantity: 0,
    updatedAt: now,
    updatedBy: deviceName || '本機',
  }));
  saveLocalItems(next);

  if (firestoreApi && syncSettings.enabled) {
    const { db, roomId, doc, writeBatch } = firestoreApi;
    const batch = writeBatch(db);
    for (const item of next) {
      batch.setDoc(doc(db, 'inventories', roomId, 'items', item.id), item);
    }
    await batch.commit();
  }
  return next;
}

export async function clearAllItems(currentItems) {
  saveLocalItems([]);
  if (firestoreApi && syncSettings.enabled) {
    const { db, roomId, doc, writeBatch } = firestoreApi;
    const batch = writeBatch(db);
    for (const item of currentItems) {
      batch.delete(doc(db, 'inventories', roomId, 'items', item.id));
    }
    await batch.commit();
  }
  return [];
}
