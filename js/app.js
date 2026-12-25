// js/app.js - Main Application Controller

import {
  loadLocalItems,
  getSyncSettings,
  saveSyncSettings,
  checkUrlSyncInvite,
  buildSyncInviteUrl,
  connectCloudSync,
  disconnectCloudSync,
  upsertItem,
  removeItem,
  zeroAllQuantities,
  clearAllItems,
} from './storage.js';
import { startBarcodeScanner, stopBarcodeScanner, compressImageFile } from './scanner.js';
import { exportToCsv, exportToXlsx, shareCsvReport } from './export.js';

const CATEGORIES = ['全部', '上衣', '褲子', '外套', '洋裝', '裙子', '配件', '其他'];
const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', 'Free'];
const NUMERIC_SIZES = ['26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50'];
const CUSTOM_SIZES_KEY = 'clothing_custom_sizes_v1';

function loadCustomSizes() {
  try {
    const raw = localStorage.getItem(CUSTOM_SIZES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const DEFAULT_SCHOOLS = [
  '明道中學',
  '新民高中',
  '台中一中',
  '大明高中',
  '立人高中',
  '明台高中',
  '宜寧高中',
  '明德中學',
  '普霖斯頓小學',
  '慎齋小學',
  '中壢高商',
  '華盛頓中學',
  '華盛頓小學',
  '東大高中',
  '東大高中(國中部)',
  '土庫商工',
  '均頭國小',
  '新民高中(國中部)',
  '東泰高中',
  '東泰國中',
  '東大小學',
  '明德中學(國中部)',
];

const CUSTOM_SCHOOLS_KEY = 'clothing_custom_schools_v1';

function loadCustomSchools() {
  try {
    const raw = localStorage.getItem(CUSTOM_SCHOOLS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function getAllSchools() {
  const set = new Set([...DEFAULT_SCHOOLS, ...loadCustomSchools()]);
  for (const it of state.items) {
    if (it.school) set.add(it.school);
  }
  return Array.from(set);
}

const state = {
  items: [],
  selectedSchool: null, // null = show school gate, 'ALL' = all schools, or school name
  schoolSearch: '',
  filterCategory: '全部',
  searchQuery: '',
  sortBy: 'updatedDesc',
  viewMode: localStorage.getItem('clothing_view_mode_v2') || 'matrix',
  draftPhoto: '',
  scanTarget: 'lookup', // 'lookup' | 'form'
  sizeMode: 'multi', // 'multi' | 'single'
  matrixSizeSet: localStorage.getItem('clothing_matrix_size_set') || 'alpha', // 'alpha' | 'num' | 'both'
  customSizes: loadCustomSizes(),
  multiSizeList: [...STANDARD_SIZES, ...NUMERIC_SIZES],
  multiSizeQty: {},
};

// DOM References
const $ = (id) => document.getElementById(id);

const els = {
  schoolGate: $('schoolGate'),
  schoolGrid: $('schoolGrid'),
  schoolSearchInput: $('schoolSearchInput'),
  appShell: $('app'),
  btnSwitchSchool: $('btnSwitchSchool'),
  currentSchoolName: $('currentSchoolName'),
  syncStatusBtn: $('syncStatusBtn'),
  syncStatusText: $('syncStatusText'),
  totalQty: $('totalQty'),
  totalItems: $('totalItems'),
  filteredQty: $('filteredQty'),
  categoryFilterBar: $('categoryFilterBar'),
  searchInput: $('searchInput'),
  btnClearSearch: $('btnClearSearch'),
  sortSelect: $('sortSelect'),
  btnViewMatrix: $('btnViewMatrix'),
  btnViewTable: $('btnViewTable'),
  btnViewCard: $('btnViewCard'),
  quickAddForm: $('quickAddForm'),
  qaName: $('qaName'),
  qaCategory: $('qaCategory'),
  qaColor: $('qaColor'),
  qaNote: $('qaNote'),
  emptyState: $('emptyState'),
  matrixView: $('matrixView'),
  btnSizeSetAlpha: $('btnSizeSetAlpha'),
  btnSizeSetNum: $('btnSizeSetNum'),
  btnSizeSetBoth: $('btnSizeSetBoth'),
  matrixCustomColInput: $('matrixCustomColInput'),
  btnMatrixAddCol: $('btnMatrixAddCol'),
  matrixHead: $('matrixHead'),
  matrixBody: $('matrixBody'),
  matrixFoot: $('matrixFoot'),
  tableView: $('tableView'),
  tableBody: $('tableBody'),
  tableFootQty: $('tableFootQty'),
  tableFootItems: $('tableFootItems'),
  cardView: $('cardView'),
  // Modals
  itemModal: $('itemModal'),
  itemModalTitle: $('itemModalTitle'),
  itemForm: $('itemForm'),
  fieldId: $('fieldId'),
  fieldSchool: $('fieldSchool'),
  fieldBarcode: $('fieldBarcode'),
  fieldName: $('fieldName'),
  fieldCategory: $('fieldCategory'),
  fieldColor: $('fieldColor'),
  fieldSize: $('fieldSize'),
  fieldQty: $('fieldQty'),
  fieldNote: $('fieldNote'),
  photoPreviewWrap: $('photoPreviewWrap'),
  photoCameraInput: $('photoCameraInput'),
  photoGalleryInput: $('photoGalleryInput'),
  btnRemovePhoto: $('btnRemovePhoto'),
  sizeChips: $('sizeChips'),
  sizeModeRow: $('sizeModeRow'),
  btnModeMultiSize: $('btnModeMultiSize'),
  btnModeSingleSize: $('btnModeSingleSize'),
  singleSizeSection: $('singleSizeSection'),
  multiSizeSection: $('multiSizeSection'),
  multiSizePicker: $('multiSizePicker'),
  multiSizeGrid: $('multiSizeGrid'),
  customSizeInput: $('customSizeInput'),
  btnAddCustomSize: $('btnAddCustomSize'),
  // Scanner
  scanModal: $('scanModal'),
  scanStatusMsg: $('scanStatusMsg'),
  manualBarcodeInput: $('manualBarcodeInput'),
  // Export
  exportModal: $('exportModal'),
  exportScopeSelect: $('exportScopeSelect'),
  // Sync
  syncModal: $('syncModal'),
  syncDeviceName: $('syncDeviceName'),
  syncRoomId: $('syncRoomId'),
  syncFirebaseConfig: $('syncFirebaseConfig'),
  syncConnectMsg: $('syncConnectMsg'),
  // Lightbox & Toast
  photoLightbox: $('photoLightbox'),
  lightboxImg: $('lightboxImg'),
  toast: $('toast'),
};

let toastTimer = null;
function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2600);
}

function generateId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'item_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setSyncPill(mode, text) {
  els.syncStatusBtn.className = `sync-pill ${mode}`;
  els.syncStatusText.textContent = text;
}

// School Gate & Scoping
function renderSchoolGate() {
  const schools = getAllSchools();
  const q = state.schoolSearch.trim().toLowerCase();
  const visible = q ? schools.filter((s) => s.toLowerCase().includes(q)) : schools;

  if (!visible.length) {
    els.schoolGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>找不到符合「${escapeHtml(state.schoolSearch)}」的學校</p></div>`;
    return;
  }

  els.schoolGrid.innerHTML = visible.map((school) => {
    const schoolItems = state.items.filter((i) => i.school === school);
    const totalQty = schoolItems.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
    return `
      <button type="button" class="school-card" data-school="${escapeHtml(school)}">
        <div class="school-card-name">${escapeHtml(school)}</div>
        <div class="school-card-meta">
          <span>${schoolItems.length} 款</span>
          <span class="school-card-qty">${totalQty} 件</span>
        </div>
      </button>
    `;
  }).join('');
}

function selectSchool(school) {
  state.selectedSchool = school;
  state.filterCategory = '全部';
  state.searchQuery = '';
  els.searchInput.value = '';
  els.btnClearSearch.classList.add('hidden');
  els.currentSchoolName.textContent = school === 'ALL' ? '全部學校總覽' : school;
  els.schoolGate.classList.add('hidden');
  els.appShell.classList.remove('hidden');
  render();
}

function showSchoolGate() {
  state.selectedSchool = null;
  els.appShell.classList.add('hidden');
  els.schoolGate.classList.remove('hidden');
  renderSchoolGate();
}

function getSchoolScopedItems() {
  if (!state.selectedSchool || state.selectedSchool === 'ALL') {
    return state.items;
  }
  return state.items.filter((i) => i.school === state.selectedSchool);
}

// Filtering & Sorting
function getFilteredItems() {
  const q = state.searchQuery.trim().toLowerCase();
  let list = getSchoolScopedItems().filter((item) => {
    if (state.filterCategory !== '全部' && item.category !== state.filterCategory) {
      return false;
    }
    if (!q) return true;
    return [item.school, item.name, item.barcode, item.color, item.size, item.note, item.category]
      .some((f) => String(f || '').toLowerCase().includes(q));
  });

  list = [...list];
  switch (state.sortBy) {
    case 'nameAsc':
      list.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'zh-Hant'));
      break;
    case 'qtyDesc':
      list.sort((a, b) => (Number(b.quantity) || 0) - (Number(a.quantity) || 0));
      break;
    case 'qtyAsc':
      list.sort((a, b) => (Number(a.quantity) || 0) - (Number(b.quantity) || 0));
      break;
    case 'updatedDesc':
    default:
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      break;
  }
  return list;
}

function renderStats(filtered) {
  const scoped = getSchoolScopedItems();
  const totalQty = scoped.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const filteredQty = filtered.reduce((s, i) => s + (Number(i.quantity) || 0), 0);

  els.totalQty.textContent = totalQty.toLocaleString();
  els.totalItems.textContent = scoped.length.toLocaleString();
  els.filteredQty.textContent = filteredQty.toLocaleString();
  els.tableFootQty.textContent = `${filteredQty.toLocaleString()} 件`;
  els.tableFootItems.textContent = `共 ${filtered.length} 款`;
}

function renderCategories() {
  const counts = {};
  let allQty = 0;
  for (const item of getSchoolScopedItems()) {
    const qty = Number(item.quantity) || 0;
    allQty += qty;
    counts[item.category] = (counts[item.category] || 0) + qty;
  }

  els.categoryFilterBar.innerHTML = CATEGORIES.map((cat) => {
    const active = state.filterCategory === cat ? 'active' : '';
    const count = cat === '全部' ? allQty : (counts[cat] || 0);
    return `<button type="button" class="cat-pill ${active}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} (${count})</button>`;
  }).join('');
}

function renderViewToggle() {
  const isMatrix = state.viewMode === 'matrix';
  const isTable = state.viewMode === 'table';
  const isCard = state.viewMode === 'card';
  els.btnViewMatrix.classList.toggle('active', isMatrix);
  els.btnViewTable.classList.toggle('active', isTable);
  els.btnViewCard.classList.toggle('active', isCard);
  localStorage.setItem('clothing_view_mode_v2', state.viewMode);
}

function render() {
  if (!state.selectedSchool) {
    renderSchoolGate();
    return;
  }

  const scoped = getSchoolScopedItems();
  const filtered = getFilteredItems();
  renderStats(filtered);
  renderCategories();
  renderViewToggle();

  if (scoped.length === 0) {
    els.emptyState.classList.remove('hidden');
    els.matrixView.classList.add('hidden');
    els.tableView.classList.add('hidden');
    els.cardView.classList.add('hidden');
    return;
  }

  els.emptyState.classList.add('hidden');
  els.matrixView.classList.toggle('hidden', state.viewMode !== 'matrix');
  els.tableView.classList.toggle('hidden', state.viewMode !== 'table');
  els.cardView.classList.toggle('hidden', state.viewMode !== 'card');

  if (state.viewMode === 'matrix') {
    renderMatrix(filtered);
  } else if (state.viewMode === 'table') {
    renderTable(filtered);
  } else {
    renderCards(filtered);
  }
}

function getMatrixGroups(list) {
  const map = new Map();
  let baseCols = STANDARD_SIZES;
  if (state.matrixSizeSet === 'num') baseCols = NUMERIC_SIZES;
  else if (state.matrixSizeSet === 'both') baseCols = [...STANDARD_SIZES, ...NUMERIC_SIZES];

  const colSet = new Set([...baseCols, ...state.customSizes]);

  for (const it of list) {
    const school = it.school || '';
    const name = it.name || '';
    const color = it.color || '';
    const key = `${school}|||${name}|||${color}`;
    if (!map.has(key)) {
      map.set(key, {
        key,
        school,
        name,
        category: it.category || '其他',
        color,
        note: it.note || '',
        sizeItems: {},
        totalQty: 0,
      });
    }
    const g = map.get(key);
    const sz = (it.size || 'Free').trim();
    if (!STANDARD_SIZES.includes(sz) && !NUMERIC_SIZES.includes(sz)) {
      colSet.add(sz);
    }
    g.sizeItems[sz] = it;
    g.totalQty += Number(it.quantity) || 0;
    if (!g.note && it.note) g.note = it.note;
  }

  return {
    groups: Array.from(map.values()),
    columns: Array.from(colSet),
  };
}

function renderSizeSetToggle() {
  els.btnSizeSetAlpha.classList.toggle('active', state.matrixSizeSet === 'alpha');
  els.btnSizeSetNum.classList.toggle('active', state.matrixSizeSet === 'num');
  els.btnSizeSetBoth.classList.toggle('active', state.matrixSizeSet === 'both');
  localStorage.setItem('clothing_matrix_size_set', state.matrixSizeSet);
}

function renderMatrix(list) {
  renderSizeSetToggle();
  if (!list.length) {
    els.matrixHead.innerHTML = '';
    els.matrixBody.innerHTML = `<tr><td style="text-align:center;padding:28px;color:var(--text-muted);">沒有符合搜尋條件的衣物</td></tr>`;
    els.matrixFoot.innerHTML = '';
    return;
  }

  const { groups, columns } = getMatrixGroups(list);
  const colTotals = {};
  for (const c of columns) colTotals[c] = 0;
  let grandTotal = 0;

  els.matrixHead.innerHTML = `
    <tr>
      <th class="sticky-col">款式 / 顏色</th>
      ${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}
      <th>小計</th>
      <th>備註</th>
      <th>操作</th>
    </tr>
  `;

  els.matrixBody.innerHTML = groups.map((g) => {
    grandTotal += g.totalQty;
    const cells = columns.map((sz) => {
      const it = g.sizeItems[sz];
      const q = it ? (Number(it.quantity) || 0) : 0;
      colTotals[sz] += q;
      return `
        <td>
          <input
            type="number"
            min="0"
            inputmode="numeric"
            class="matrix-qty-input ${q > 0 ? 'nonzero' : ''}"
            data-group-key="${escapeHtml(g.key)}"
            data-size="${escapeHtml(sz)}"
            value="${q > 0 ? q : ''}"
            placeholder="0"
            aria-label="${escapeHtml(g.name)} ${escapeHtml(sz)}"
          />
        </td>
      `;
    }).join('');

    return `
      <tr data-group-key="${escapeHtml(g.key)}">
        <td class="sticky-col">
          <div class="item-title">${escapeHtml(g.name)}</div>
          <div class="item-card-badges" style="margin-top:3px;">
            ${state.selectedSchool === 'ALL' && g.school ? `<span class="badge neutral">🏫 ${escapeHtml(g.school)}</span>` : ''}
            <span class="badge">${escapeHtml(g.category)}</span>
            ${g.color ? `<span class="badge neutral">${escapeHtml(g.color)}</span>` : ''}
          </div>
        </td>
        ${cells}
        <td class="matrix-subtotal">${g.totalQty}</td>
        <td>
          <input type="text" class="matrix-note-input" data-group-key="${escapeHtml(g.key)}" value="${escapeHtml(g.note)}" placeholder="備註..." />
        </td>
        <td>
          <button type="button" class="mini-btn danger" data-matrix-delete="${escapeHtml(g.key)}">刪除</button>
        </td>
      </tr>
    `;
  }).join('');

  els.matrixFoot.innerHTML = `
    <tr>
      <td class="sticky-col foot-label">合計（共 ${groups.length} 款）</td>
      ${columns.map((c) => `<td>${colTotals[c] || 0}</td>`).join('')}
      <td class="foot-qty">${grandTotal}</td>
      <td colspan="2"></td>
    </tr>
  `;
}

function renderTable(list) {
  if (!list.length) {
    els.tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">沒有符合搜尋條件的衣物</td></tr>`;
    return;
  }

  els.tableBody.innerHTML = list.map((it) => {
    const thumb = it.photo
      ? `<img src="${it.photo}" alt="${escapeHtml(it.name)}" />`
      : '👕';
    const attrText = [it.color, it.size].filter(Boolean).map(escapeHtml).join(' / ') || '—';
    return `
      <tr data-id="${escapeHtml(it.id)}">
        <td>
          <button type="button" class="thumb-btn" data-action="photo" title="檢視照片">${thumb}</button>
        </td>
        <td>
          <div class="item-title">${escapeHtml(it.name)}</div>
          ${state.selectedSchool === 'ALL' && it.school ? `<div class="item-barcode">🏫 ${escapeHtml(it.school)}</div>` : ''}
          ${it.barcode ? `<div class="item-barcode">#${escapeHtml(it.barcode)}</div>` : ''}
        </td>
        <td><span class="badge">${escapeHtml(it.category || '其他')}</span></td>
        <td>${attrText}</td>
        <td>
          <div class="qty-stepper">
            <button type="button" class="step-btn" data-action="minus" aria-label="減一">−</button>
            <input type="number" min="0" inputmode="numeric" class="qty-input" value="${Number(it.quantity) || 0}" aria-label="數量" />
            <button type="button" class="step-btn" data-action="plus" aria-label="加一">＋</button>
          </div>
        </td>
        <td class="note-cell">${escapeHtml(it.note || '')}</td>
        <td>
          <div class="row-actions">
            <button type="button" class="mini-btn" data-action="addSize" title="新增此款其他尺寸">＋尺寸</button>
            <button type="button" class="mini-btn" data-action="edit">編輯</button>
            <button type="button" class="mini-btn danger" data-action="delete">刪除</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderCards(list) {
  if (!list.length) {
    els.cardView.innerHTML = `<div class="empty-state"><p>沒有符合搜尋條件的衣物</p></div>`;
    return;
  }

  els.cardView.innerHTML = list.map((it) => {
    const thumb = it.photo
      ? `<img src="${it.photo}" alt="${escapeHtml(it.name)}" />`
      : '👕';
    return `
      <article class="item-card" data-id="${escapeHtml(it.id)}">
        <div class="item-card-top">
          <button type="button" class="thumb-btn" data-action="photo">${thumb}</button>
          <div class="item-card-info">
            <div class="item-title">${escapeHtml(it.name)}</div>
            ${it.barcode ? `<div class="item-barcode">#${escapeHtml(it.barcode)}</div>` : ''}
            <div class="item-card-badges">
              ${state.selectedSchool === 'ALL' && it.school ? `<span class="badge neutral">🏫 ${escapeHtml(it.school)}</span>` : ''}
              <span class="badge">${escapeHtml(it.category || '其他')}</span>
              ${it.color ? `<span class="badge neutral">${escapeHtml(it.color)}</span>` : ''}
              ${it.size ? `<span class="badge neutral">${escapeHtml(it.size)}</span>` : ''}
            </div>
          </div>
        </div>
        ${it.note ? `<div class="note-cell">📝 ${escapeHtml(it.note)}</div>` : ''}
        <div class="item-card-bottom">
          <div class="row-actions">
            <button type="button" class="mini-btn" data-action="addSize">＋尺寸</button>
            <button type="button" class="mini-btn" data-action="edit">編輯</button>
            <button type="button" class="mini-btn danger" data-action="delete">刪除</button>
          </div>
          <div class="qty-stepper">
            <button type="button" class="step-btn" data-action="minus">−</button>
            <input type="number" min="0" inputmode="numeric" class="qty-input" value="${Number(it.quantity) || 0}" />
            <button type="button" class="step-btn" data-action="plus">＋</button>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// Item Mutations
async function updateItemQuantity(id, newQty) {
  const qty = Math.max(0, Math.floor(Number(newQty) || 0));
  const existing = state.items.find((i) => i.id === id);
  if (!existing) return;

  const updated = {
    ...existing,
    quantity: qty,
    updatedAt: Date.now(),
    updatedBy: getSyncSettings().deviceName || '本機',
  };
  state.items = await upsertItem(updated, state.items);
  render();
}

async function handleDeleteItem(id) {
  const item = state.items.find((i) => i.id === id);
  if (!item) return;
  if (!confirm(`確定要刪除「${item.name}」嗎？`)) return;
  state.items = await removeItem(id, state.items);
  render();
  showToast('已刪除衣物');
}

// Modal Helpers
function openModal(id) {
  $(id).classList.remove('hidden');
}

function closeModal(id) {
  $(id).classList.add('hidden');
  if (id === 'scanModal') {
    stopBarcodeScanner();
  }
}

function updatePhotoPreview(dataUrl) {
  state.draftPhoto = dataUrl || '';
  if (state.draftPhoto) {
    els.photoPreviewWrap.innerHTML = `<img src="${state.draftPhoto}" alt="預覽" />`;
    els.btnRemovePhoto.classList.remove('hidden');
  } else {
    els.photoPreviewWrap.innerHTML = `<span class="photo-placeholder">👕<small>無照片</small></span>`;
    els.btnRemovePhoto.classList.add('hidden');
  }
}

function syncSizeChips(sizeVal) {
  els.sizeChips.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.size === sizeVal);
  });
}

function populateSchoolSelect(selectedVal) {
  const schools = getAllSchools();
  els.fieldSchool.innerHTML = schools
    .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
    .join('');
  if (selectedVal && schools.includes(selectedVal)) {
    els.fieldSchool.value = selectedVal;
  } else if (state.selectedSchool && state.selectedSchool !== 'ALL') {
    els.fieldSchool.value = state.selectedSchool;
  }
}

function setSizeMode(mode) {
  state.sizeMode = mode;
  const isMulti = mode === 'multi';
  els.btnModeMultiSize.classList.toggle('active', isMulti);
  els.btnModeSingleSize.classList.toggle('active', !isMulti);
  els.multiSizeSection.classList.toggle('hidden', !isMulti);
  els.singleSizeSection.classList.toggle('hidden', isMulti);
}

const LAST_PICKED_SIZES_KEY = 'clothing_last_picked_sizes_v1';

function loadLastPickedSizes() {
  try {
    const raw = localStorage.getItem(LAST_PICKED_SIZES_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr) && arr.length) return arr;
    }
  } catch {}
  return ['XS', 'S', 'M', 'L', 'XL'];
}

function resetMultiSizeGrid() {
  state.multiSizeList = loadLastPickedSizes();
  state.multiSizeQty = {};
  for (const s of state.multiSizeList) state.multiSizeQty[s] = 0;
  renderMultiSizePicker();
  renderMultiSizeGrid();
}

function renderMultiSizePicker() {
  const allOptions = Array.from(new Set([...STANDARD_SIZES, ...NUMERIC_SIZES, ...state.customSizes, ...state.multiSizeList]));
  els.multiSizePicker.innerHTML = allOptions.map((sz) => {
    const active = state.multiSizeList.includes(sz) ? 'active' : '';
    return `<button type="button" class="chip ${active}" data-pick-sz="${escapeHtml(sz)}">${escapeHtml(sz)}</button>`;
  }).join('');
}

function setPickedSizes(nextList) {
  state.multiSizeList = [...nextList];
  localStorage.setItem(LAST_PICKED_SIZES_KEY, JSON.stringify(state.multiSizeList));
  for (const s of state.multiSizeList) {
    if (state.multiSizeQty[s] === undefined) state.multiSizeQty[s] = 0;
  }
  renderMultiSizePicker();
  renderMultiSizeGrid();
}

function renderMultiSizeGrid() {
  if (!state.multiSizeList.length) {
    els.multiSizeGrid.innerHTML = `<div class="helper-text" style="grid-column:1/-1;margin:4px 0;">尚未選擇尺寸，請點選上方尺寸按鈕加入。</div>`;
    return;
  }
  els.multiSizeGrid.innerHTML = state.multiSizeList.map((sz) => {
    const q = Number(state.multiSizeQty[sz]) || 0;
    return `
      <div class="multi-size-cell ${q > 0 ? 'has-qty' : ''}" data-sz="${escapeHtml(sz)}">
        <span class="multi-size-label">${escapeHtml(sz)}</span>
        <div class="qty-stepper compact">
          <button type="button" class="step-btn" data-ms-action="minus">−</button>
          <input type="number" min="0" inputmode="numeric" class="ms-qty-input" value="${q}" />
          <button type="button" class="step-btn" data-ms-action="plus">＋</button>
        </div>
      </div>
    `;
  }).join('');
}

function openItemModal(item = null, presetBarcode = '', templateItem = null) {
  if (item) {
    els.itemModalTitle.textContent = '編輯衣物';
    els.fieldId.value = item.id;
    populateSchoolSelect(item.school);
    els.fieldBarcode.value = item.barcode || '';
    els.fieldName.value = item.name || '';
    els.fieldCategory.value = item.category || '上衣';
    els.fieldColor.value = item.color || '';
    els.fieldSize.value = item.size || '';
    els.fieldQty.value = Number(item.quantity) || 0;
    els.fieldNote.value = item.note || '';
    updatePhotoPreview(item.photo || '');
    syncSizeChips(item.size || '');
    els.sizeModeRow.classList.add('hidden');
    setSizeMode('single');
  } else {
    els.itemModalTitle.textContent = templateItem ? `新增「${templateItem.name}」其他尺寸` : '新增衣物';
    els.itemForm.reset();
    els.fieldId.value = '';
    populateSchoolSelect(
      templateItem?.school || (state.selectedSchool !== 'ALL' ? state.selectedSchool : DEFAULT_SCHOOLS[0])
    );
    els.fieldBarcode.value = presetBarcode;
    if (templateItem) {
      els.fieldName.value = templateItem.name || '';
      els.fieldCategory.value = templateItem.category || '上衣';
      els.fieldColor.value = templateItem.color || '';
      els.fieldNote.value = templateItem.note || '';
      updatePhotoPreview(templateItem.photo || '');
    } else {
      updatePhotoPreview('');
    }
    els.fieldQty.value = 1;
    syncSizeChips('');
    els.sizeModeRow.classList.remove('hidden');
    resetMultiSizeGrid();
    setSizeMode('multi');
  }
  openModal('itemModal');
}

// Barcode Scanner Flow
function handleBarcodeResult(code) {
  if (!code) return;
  closeModal('scanModal');

  if (state.scanTarget === 'form') {
    els.fieldBarcode.value = code;
    showToast(`已帶入條碼：${code}`);
    return;
  }

  // Lookup existing item by barcode (scoped to selected school when applicable)
  const pool = getSchoolScopedItems();
  const found = pool.find(
    (i) => (i.barcode || '').trim().toLowerCase() === code.toLowerCase()
  );
  if (found) {
    openItemModal(found);
    showToast(`找到「${found.name}」，目前數量 ${found.quantity}`);
  } else {
    openItemModal(null, code);
    showToast(`新條碼 ${code}，請填寫衣物資料`);
  }
}

function openScanner(target = 'lookup') {
  state.scanTarget = target;
  els.manualBarcodeInput.value = '';
  openModal('scanModal');
  startBarcodeScanner(
    'scannerReader',
    (code) => handleBarcodeResult(code),
    (msg) => { els.scanStatusMsg.textContent = msg; }
  );
}

// Sample Data
async function loadSampleData() {
  const targetSchool = state.selectedSchool && state.selectedSchool !== 'ALL'
    ? state.selectedSchool
    : DEFAULT_SCHOOLS[0];
  const now = Date.now();
  const samples = [
    { id: generateId(), school: targetSchool, barcode: 'UNF-001', name: '夏季短袖運動服上衣', category: '上衣', color: '白色', size: 'M', quantity: 24, note: 'A區架上', photo: '', updatedAt: now, updatedBy: '範例' },
    { id: generateId(), school: targetSchool, barcode: 'UNF-002', name: '夏季運動短褲', category: '褲子', color: '深藍', size: 'L', quantity: 18, note: 'A區架上', photo: '', updatedAt: now - 1000, updatedBy: '範例' },
    { id: generateId(), school: targetSchool, barcode: 'UNF-003', name: '冬季長袖制服襯衫', category: '上衣', color: '白色', size: 'M', quantity: 12, note: '倉庫 B2 架', photo: '', updatedAt: now - 2000, updatedBy: '範例' },
    { id: generateId(), school: targetSchool, barcode: 'UNF-004', name: '冬季防風運動外套', category: '外套', color: '深藍', size: 'XL', quantity: 7, note: '新品上架', photo: '', updatedAt: now - 3000, updatedBy: '範例' },
  ];
  for (const s of samples) {
    state.items = await upsertItem(s, state.items);
  }
  render();
  showToast(`已為「${targetSchool}」載入 4 筆範例衣物`);
}

// Cloud Sync Flow
async function tryConnectSyncFromSettings() {
  const cfg = getSyncSettings();
  if (!cfg.enabled || !cfg.firebaseConfig) {
    setSyncPill('local', '本機模式');
    return;
  }
  try {
    await connectCloudSync({
      firebaseConfig: cfg.firebaseConfig,
      roomId: cfg.roomId,
      onItems: (items) => {
        state.items = items;
        render();
      },
      onStatus: (mode, text) => setSyncPill(mode, text),
    });
  } catch (err) {
    console.error(err);
    setSyncPill('error', '同步設定錯誤');
    showToast(err.message || '雲端同步連線失敗');
  }
}

function openSyncModal() {
  const cfg = getSyncSettings();
  els.syncDeviceName.value = cfg.deviceName || '我的手機';
  els.syncRoomId.value = cfg.roomId || 'default-shop';
  els.syncFirebaseConfig.value = cfg.firebaseConfig
    ? JSON.stringify(cfg.firebaseConfig, null, 2)
    : '';
  els.syncConnectMsg.classList.add('hidden');
  openModal('syncModal');
}

// Event Bindings
function bindEvents() {
  // School Gate events
  els.schoolGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.school-card');
    if (!card) return;
    selectSchool(card.dataset.school);
  });
  els.schoolSearchInput.addEventListener('input', () => {
    state.schoolSearch = els.schoolSearchInput.value;
    renderSchoolGate();
  });
  $('btnAllSchools').addEventListener('click', () => selectSchool('ALL'));
  $('btnGateSync').addEventListener('click', openSyncModal);
  els.btnSwitchSchool.addEventListener('click', showSchoolGate);
  $('btnAddCustomSchool').addEventListener('click', () => {
    const name = prompt('請輸入要新增的學校名稱：');
    if (!name || !name.trim()) return;
    const clean = name.trim();
    const custom = loadCustomSchools();
    if (!custom.includes(clean) && !DEFAULT_SCHOOLS.includes(clean)) {
      custom.push(clean);
      localStorage.setItem(CUSTOM_SCHOOLS_KEY, JSON.stringify(custom));
    }
    renderSchoolGate();
    selectSchool(clean);
    showToast(`已新增並進入「${clean}」`);
  });

  // Close modals
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  // Category filter
  els.categoryFilterBar.addEventListener('click', (e) => {
    const pill = e.target.closest('.cat-pill');
    if (!pill) return;
    state.filterCategory = pill.dataset.cat;
    render();
  });

  // Search & Sort & View
  els.searchInput.addEventListener('input', () => {
    state.searchQuery = els.searchInput.value;
    els.btnClearSearch.classList.toggle('hidden', !state.searchQuery);
    render();
  });
  els.btnClearSearch.addEventListener('click', () => {
    els.searchInput.value = '';
    state.searchQuery = '';
    els.btnClearSearch.classList.add('hidden');
    render();
  });
  els.sortSelect.addEventListener('change', () => {
    state.sortBy = els.sortSelect.value;
    render();
  });
  els.btnViewMatrix.addEventListener('click', () => {
    state.viewMode = 'matrix';
    render();
  });
  els.btnViewTable.addEventListener('click', () => {
    state.viewMode = 'table';
    render();
  });
  els.btnViewCard.addEventListener('click', () => {
    state.viewMode = 'card';
    render();
  });

  // Matrix Size Set Switcher & Custom Column Adder
  els.btnSizeSetAlpha.addEventListener('click', () => {
    state.matrixSizeSet = 'alpha';
    render();
  });
  els.btnSizeSetNum.addEventListener('click', () => {
    state.matrixSizeSet = 'num';
    render();
  });
  els.btnSizeSetBoth.addEventListener('click', () => {
    state.matrixSizeSet = 'both';
    render();
  });
  els.btnMatrixAddCol.addEventListener('click', () => {
    const col = els.matrixCustomColInput.value.trim();
    if (!col) return;
    if (!STANDARD_SIZES.includes(col) && !NUMERIC_SIZES.includes(col) && !state.customSizes.includes(col)) {
      state.customSizes.push(col);
      localStorage.setItem(CUSTOM_SIZES_KEY, JSON.stringify(state.customSizes));
    }
    els.matrixCustomColInput.value = '';
    render();
    showToast(`已新增尺碼欄「${col}」`);
  });

  // Inline Quick Add Style Bar (No Modal)
  els.quickAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.qaName.value.trim();
    if (!name) return;
    const school = state.selectedSchool && state.selectedSchool !== 'ALL'
      ? state.selectedSchool
      : DEFAULT_SCHOOLS[0];
    const category = els.qaCategory.value || '上衣';
    const color = els.qaColor.value.trim();
    const note = els.qaNote.value.trim();

    const exists = state.items.some(
      (i) => i.school === school && i.name === name && (i.color || '') === color
    );
    if (exists) {
      showToast(`「${name}」已存在，請直接在表格格子內填寫數量`);
      return;
    }

    const starter = {
      id: generateId(),
      school,
      barcode: '',
      name,
      category,
      color,
      size: 'XS',
      quantity: 0,
      note,
      photo: '',
      updatedAt: Date.now(),
      updatedBy: getSyncSettings().deviceName || '本機',
    };
    state.items = await upsertItem(starter, state.items);
    els.qaName.value = '';
    els.qaColor.value = '';
    els.qaNote.value = '';
    state.viewMode = 'matrix';
    render();
    showToast(`已新增「${name}」，請直接在格子內輸入各尺寸數量`);
  });

  // Inline Matrix Table Editing
  els.matrixView.addEventListener('input', (e) => {
    if (!e.target.classList.contains('matrix-qty-input')) return;
    const val = Math.max(0, Math.floor(Number(e.target.value) || 0));
    e.target.classList.toggle('nonzero', val > 0);
  });

  els.matrixView.addEventListener('change', async (e) => {
    if (e.target.classList.contains('matrix-qty-input')) {
      const key = e.target.dataset.groupKey;
      const sz = e.target.dataset.size;
      const qty = Math.max(0, Math.floor(Number(e.target.value) || 0));
      const [school, name, color] = key.split('|||');

      const existing = state.items.find(
        (i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color && (i.size || 'Free') === sz
      );
      const groupSample = state.items.find(
        (i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color
      );
      if (!existing && qty === 0) return;

      const updatedBy = getSyncSettings().deviceName || '本機';
      const item = existing
        ? { ...existing, quantity: qty, updatedAt: Date.now(), updatedBy }
        : {
            id: generateId(),
            school: school || (state.selectedSchool !== 'ALL' ? state.selectedSchool : DEFAULT_SCHOOLS[0]),
            barcode: '',
            name,
            category: groupSample?.category || '上衣',
            color,
            size: sz,
            quantity: qty,
            note: groupSample?.note || '',
            photo: groupSample?.photo || '',
            updatedAt: Date.now(),
            updatedBy,
          };

      state.items = await upsertItem(item, state.items);
      render();
      return;
    }

    if (e.target.classList.contains('matrix-note-input')) {
      const key = e.target.dataset.groupKey;
      const note = e.target.value.trim();
      const [school, name, color] = key.split('|||');
      const matches = state.items.filter(
        (i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color
      );
      const updatedBy = getSyncSettings().deviceName || '本機';
      for (const m of matches) {
        state.items = await upsertItem({ ...m, note, updatedAt: Date.now(), updatedBy }, state.items);
      }
      showToast('已更新備註');
    }
  });

  els.matrixView.addEventListener('click', async (e) => {
    const delBtn = e.target.closest('[data-matrix-delete]');
    if (!delBtn) return;
    const key = delBtn.dataset.matrixDelete;
    const [school, name, color] = key.split('|||');
    if (!confirm(`確定要刪除「${name}${color ? ' (' + color + ')' : ''}」的所有尺寸資料嗎？`)) return;
    const matches = state.items.filter(
      (i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color
    );
    for (const m of matches) {
      state.items = await removeItem(m.id, state.items);
    }
    render();
    showToast(`已刪除「${name}」`);
  });

  // Delegated Row / Card actions
  const handleListClick = (e) => {
    const container = e.target.closest('[data-id]');
    if (!container) return;
    const id = container.dataset.id;
    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const item = state.items.find((i) => i.id === id);
    if (!item) return;

    if (action === 'plus') updateItemQuantity(id, (Number(item.quantity) || 0) + 1);
    else if (action === 'minus') updateItemQuantity(id, (Number(item.quantity) || 0) - 1);
    else if (action === 'addSize') openItemModal(null, '', item);
    else if (action === 'edit') openItemModal(item);
    else if (action === 'delete') handleDeleteItem(id);
    else if (action === 'photo' && item.photo) {
      els.lightboxImg.src = item.photo;
      openModal('photoLightbox');
    }
  };

  const handleQtyInputChange = (e) => {
    if (!e.target.classList.contains('qty-input')) return;
    const container = e.target.closest('[data-id]');
    if (!container) return;
    updateItemQuantity(container.dataset.id, e.target.value);
  };

  els.tableBody.addEventListener('click', handleListClick);
  els.cardView.addEventListener('click', handleListClick);
  els.tableBody.addEventListener('change', handleQtyInputChange);
  els.cardView.addEventListener('change', handleQtyInputChange);

  // Add / Scan buttons
  $('fabAdd').addEventListener('click', () => openItemModal());
  $('btnEmptyAdd').addEventListener('click', () => openItemModal());
  $('btnAddSample').addEventListener('click', loadSampleData);
  $('fabScan').addEventListener('click', () => openScanner('lookup'));
  $('btnScanTop').addEventListener('click', () => openScanner('lookup'));
  $('btnFormScan').addEventListener('click', () => openScanner('form'));

  $('btnManualBarcodeGo').addEventListener('click', () => {
    handleBarcodeResult(els.manualBarcodeInput.value.trim());
  });

  // Form controls
  els.btnModeMultiSize.addEventListener('click', () => setSizeMode('multi'));
  els.btnModeSingleSize.addEventListener('click', () => setSizeMode('single'));

  $('btnPickCommon').addEventListener('click', () => setPickedSizes(['XS', 'S', 'M', 'L', 'XL']));
  $('btnPickAlpha').addEventListener('click', () => setPickedSizes([...STANDARD_SIZES]));
  $('btnPickNum').addEventListener('click', () => setPickedSizes([...NUMERIC_SIZES]));
  $('btnPickClear').addEventListener('click', () => setPickedSizes([]));

  els.multiSizePicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pick-sz]');
    if (!btn) return;
    const sz = btn.dataset.pickSz;
    if (state.multiSizeList.includes(sz)) {
      setPickedSizes(state.multiSizeList.filter((s) => s !== sz));
    } else {
      setPickedSizes([...state.multiSizeList, sz]);
    }
  });

  els.multiSizeGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ms-action]');
    if (!btn) return;
    const cell = btn.closest('[data-sz]');
    const sz = cell.dataset.sz;
    const cur = Number(state.multiSizeQty[sz]) || 0;
    const next = btn.dataset.msAction === 'plus' ? cur + 1 : Math.max(0, cur - 1);
    state.multiSizeQty[sz] = next;
    cell.querySelector('.ms-qty-input').value = next;
    cell.classList.toggle('has-qty', next > 0);
  });

  els.multiSizeGrid.addEventListener('input', (e) => {
    if (!e.target.classList.contains('ms-qty-input')) return;
    const cell = e.target.closest('[data-sz]');
    const sz = cell.dataset.sz;
    const next = Math.max(0, Math.floor(Number(e.target.value) || 0));
    state.multiSizeQty[sz] = next;
    cell.classList.toggle('has-qty', next > 0);
  });

  els.btnAddCustomSize.addEventListener('click', () => {
    const sz = els.customSizeInput.value.trim();
    if (!sz) return;
    if (!STANDARD_SIZES.includes(sz) && !NUMERIC_SIZES.includes(sz) && !state.customSizes.includes(sz)) {
      state.customSizes.push(sz);
      localStorage.setItem(CUSTOM_SIZES_KEY, JSON.stringify(state.customSizes));
    }
    state.multiSizeQty[sz] = (Number(state.multiSizeQty[sz]) || 0) + 1;
    if (!state.multiSizeList.includes(sz)) {
      setPickedSizes([...state.multiSizeList, sz]);
    } else {
      renderMultiSizePicker();
      renderMultiSizeGrid();
    }
    els.customSizeInput.value = '';
  });

  els.sizeChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    els.fieldSize.value = chip.dataset.size;
    syncSizeChips(chip.dataset.size);
  });
  els.fieldSize.addEventListener('input', () => syncSizeChips(els.fieldSize.value.trim()));

  $('btnFormQtyMinus').addEventListener('click', () => {
    els.fieldQty.value = Math.max(0, (Number(els.fieldQty.value) || 0) - 1);
  });
  $('btnFormQtyPlus').addEventListener('click', () => {
    els.fieldQty.value = (Number(els.fieldQty.value) || 0) + 1;
  });

  const handlePhotoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      updatePhotoPreview(compressed);
    } catch (err) {
      showToast(err.message || '圖片處理失敗');
    }
    e.target.value = '';
  };
  els.photoCameraInput.addEventListener('change', handlePhotoFile);
  els.photoGalleryInput.addEventListener('change', handlePhotoFile);
  els.btnRemovePhoto.addEventListener('click', () => updatePhotoPreview(''));

  els.itemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = els.fieldName.value.trim();
    if (!name) {
      showToast('請輸入款式 / 品名');
      return;
    }

    const school = els.fieldSchool.value || (state.selectedSchool !== 'ALL' ? state.selectedSchool : DEFAULT_SCHOOLS[0]);
    const barcode = els.fieldBarcode.value.trim();
    const category = els.fieldCategory.value || '其他';
    const color = els.fieldColor.value.trim();
    const note = els.fieldNote.value.trim();
    const photo = state.draftPhoto || '';
    const updatedBy = getSyncSettings().deviceName || '本機';

    if (!els.fieldId.value && state.sizeMode === 'multi') {
      const entries = state.multiSizeList
        .map((sz) => ({ sz, qty: Math.max(0, Math.floor(Number(state.multiSizeQty[sz]) || 0)) }))
        .filter((x) => x.qty > 0);

      if (!entries.length) {
        showToast('請至少填寫一個尺寸的數量（或切換為「單一尺寸」）');
        return;
      }

      let totalAdded = 0;
      const now = Date.now();
      for (let idx = 0; idx < entries.length; idx++) {
        const { sz, qty } = entries[idx];
        totalAdded += qty;
        const existing = state.items.find(
          (i) => i.school === school && i.name === name && (i.color || '') === color && (i.size || '') === sz
        );
        const item = existing
          ? {
              ...existing,
              barcode: barcode || existing.barcode || '',
              category,
              quantity: qty,
              note: note || existing.note || '',
              photo: photo || existing.photo || '',
              updatedAt: now + idx,
              updatedBy,
            }
          : {
              id: generateId(),
              school,
              barcode,
              name,
              category,
              color,
              size: sz,
              quantity: qty,
              note,
              photo,
              updatedAt: now + idx,
              updatedBy,
            };
        state.items = await upsertItem(item, state.items);
      }
      closeModal('itemModal');
      render();
      showToast(`已儲存「${name}」共 ${entries.length} 個尺寸（合計 ${totalAdded} 件）`);
      return;
    }

    const item = {
      id: els.fieldId.value || generateId(),
      school,
      barcode,
      name,
      category,
      color,
      size: els.fieldSize.value.trim(),
      quantity: Math.max(0, Math.floor(Number(els.fieldQty.value) || 0)),
      note,
      photo,
      updatedAt: Date.now(),
      updatedBy,
    };

    state.items = await upsertItem(item, state.items);
    closeModal('itemModal');
    render();
    showToast(els.fieldId.value ? '已更新衣物' : '已新增衣物');
  });

  // Export Modal
  const getExportTarget = () => {
    const scope = els.exportScopeSelect.value;
    if (scope === 'all' || state.selectedSchool === 'ALL') {
      return { list: state.items, label: '全部學校' };
    }
    return { list: getSchoolScopedItems(), label: state.selectedSchool || '' };
  };

  $('btnExportModal').addEventListener('click', () => {
    els.exportScopeSelect.value = state.selectedSchool === 'ALL' ? 'all' : 'current';
    openModal('exportModal');
  });
  $('btnExportXlsx').addEventListener('click', () => {
    try {
      const { list, label } = getExportTarget();
      exportToXlsx(list, label);
      showToast('已匯出 Excel (.xlsx)');
    } catch (err) { showToast(err.message); }
  });
  $('btnExportCsv').addEventListener('click', () => {
    try {
      const { list, label } = getExportTarget();
      exportToCsv(list, label);
      showToast('已匯出 CSV 表格');
    } catch (err) { showToast(err.message); }
  });
  $('btnShareFile').addEventListener('click', async () => {
    try {
      const { list, label } = getExportTarget();
      const shared = await shareCsvReport(list, label);
      showToast(shared ? '已開啟分享選單' : '已下載 CSV 報表');
    } catch (err) {
      if (err.name !== 'AbortError') showToast(err.message || '分享失敗');
    }
  });
  $('btnZeroAllQty').addEventListener('click', async () => {
    if (!state.items.length) return;
    if (!confirm('確定要將所有衣物的盤點數量歸零嗎？（品項名稱與資料會保留）')) return;
    state.items = await zeroAllQuantities(state.items, getSyncSettings().deviceName);
    closeModal('exportModal');
    render();
    showToast('已將全部數量歸零');
  });
  $('btnClearAllItems').addEventListener('click', async () => {
    if (!state.items.length) return;
    if (!confirm('警告：這會清空所有衣物與數量資料，確定嗎？')) return;
    state.items = await clearAllItems(state.items);
    closeModal('exportModal');
    render();
    showToast('已清空所有資料');
  });

  // Sync Modal
  $('btnSyncModal').addEventListener('click', openSyncModal);
  els.syncStatusBtn.addEventListener('click', openSyncModal);

  $('btnSaveSync').addEventListener('click', async () => {
    const deviceName = els.syncDeviceName.value.trim() || '我的手機';
    const roomId = els.syncRoomId.value.trim();
    const rawCfg = els.syncFirebaseConfig.value.trim();

    let parsedCfg;
    try {
      // Allow pasting either pure JSON or JS object snippet from Firebase Console
      const normalized = rawCfg
        .replace(/const\s+firebaseConfig\s*=\s*/, '')
        .replace(/;\s*$/, '')
        .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"');
      parsedCfg = JSON.parse(normalized);
    } catch {
      els.syncConnectMsg.textContent = 'Firebase 設定格式有誤，請貼上完整的 firebaseConfig JSON。';
      els.syncConnectMsg.classList.remove('hidden');
      return;
    }

    saveSyncSettings({
      enabled: true,
      deviceName,
      roomId,
      firebaseConfig: parsedCfg,
    });
    closeModal('syncModal');
    await tryConnectSyncFromSettings();
    showToast('已啟用雲端即時同步');
  });

  $('btnDisableSync').addEventListener('click', () => {
    disconnectCloudSync();
    setSyncPill('local', '本機模式');
    closeModal('syncModal');
    showToast('已切回本機儲存模式');
  });

  $('btnCopySyncLink').addEventListener('click', async () => {
    try {
      const url = buildSyncInviteUrl();
      await navigator.clipboard.writeText(url);
      showToast('已複製同步連結！傳給其他手機開啟即可加入');
    } catch (err) {
      showToast(err.message || '請先儲存有效的雲端設定');
    }
  });
}

// Init
async function init() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const joinedViaUrl = checkUrlSyncInvite();
  state.items = loadLocalItems();
  bindEvents();
  render();

  await tryConnectSyncFromSettings();
  if (joinedViaUrl) {
    showToast('已透過邀請連結加入雲端盤點群組！');
  }
}

init();
