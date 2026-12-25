// js/export.js - CSV (UTF-8 BOM), Excel (.xlsx), and Mobile Share

function formatDateTag() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function formatTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString('zh-TW', { hour12: false });
}

const MATRIX_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', '9L', 'Free'];
const NUMERIC_SIZES = ['26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50'];
const COLLAR_SIZES = ['13', '13½', '14', '14½', '15', '15½', '16', '16½', '17', '17½', '18', '18½', '19', '19½'];

function buildRows(items) {
  const map = new Map();
  const extraSizes = new Set();
  let hasNumeric = false;
  let hasCollar = false;

  for (const it of items) {
    const school = it.school || '未指定';
    const name = it.name || '';
    const color = it.color || '';
    const key = `${school}|||${name}|||${color}`;
    if (!map.has(key)) {
      map.set(key, {
        school,
        name,
        category: it.category || '',
        color,
        note: it.note || '',
        sizes: {},
        total: 0,
      });
    }
    const g = map.get(key);
    const sz = (it.size || 'Free').trim();
    if (NUMERIC_SIZES.includes(sz)) {
      hasNumeric = true;
    } else if (COLLAR_SIZES.includes(sz)) {
      hasCollar = true;
    } else if (!MATRIX_SIZES.includes(sz)) {
      extraSizes.add(sz);
    }
    const qty = Number(it.quantity) || 0;
    g.sizes[sz] = (g.sizes[sz] || 0) + qty;
    g.total += qty;
    if (!g.note && it.note) g.note = it.note;
  }

  const allSizes = [
    ...MATRIX_SIZES,
    ...(hasNumeric ? NUMERIC_SIZES : []),
    ...(hasCollar ? COLLAR_SIZES : []),
    ...Array.from(extraSizes),
  ];
  const colTotals = {};
  for (const s of allSizes) colTotals[s] = 0;
  let grandTotal = 0;

  const rows = Array.from(map.values()).map((g) => {
    grandTotal += g.total;
    const row = {
      '所屬學校': g.school,
      '款式/品名': g.name,
      '類別': g.category,
      '顏色': g.color,
    };
    for (const s of allSizes) {
      const q = g.sizes[s] || 0;
      colTotals[s] += q;
      row[s] = q;
    }
    row['合計'] = g.total;
    row['備註'] = g.note;
    return row;
  });

  const totalRow = {
    '所屬學校': '總計',
    '款式/品名': `共 ${rows.length} 款`,
    '類別': '',
    '顏色': '',
  };
  for (const s of allSizes) totalRow[s] = colTotals[s];
  totalRow['合計'] = grandTotal;
  totalRow['備註'] = '';
  rows.push(totalRow);

  return rows;
}

function buildCsvBlob(items) {
  const rows = buildRows(items);
  const headers = Object.keys(rows[0] || {});
  const escape = (val) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [
    headers.map(escape).join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ];
  // Prepend UTF-8 BOM so Excel opens Chinese characters cleanly
  return new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildFilePrefix(scopeLabel) {
  const clean = (scopeLabel || '').replace(/[\\/:*?"<>|]/g, '_');
  return clean ? `${clean}_衣服盤點表` : '衣服盤點表';
}

export function exportToCsv(items, scopeLabel = '') {
  if (!items.length) throw new Error('目前沒有可匯出的衣物資料');
  const blob = buildCsvBlob(items);
  triggerDownload(blob, `${buildFilePrefix(scopeLabel)}_${formatDateTag()}.csv`);
}

export function exportToXlsx(items, scopeLabel = '') {
  if (!items.length) throw new Error('目前沒有可匯出的衣物資料');
  if (typeof window.XLSX === 'undefined') {
    throw new Error('Excel 匯出元件尚未載入，請改用 CSV 匯出或確認網路連線');
  }
  const rows = buildRows(items);
  const ws = window.XLSX.utils.json_to_sheet(rows);
  const headers = Object.keys(rows[0] || {});
  ws['!cols'] = headers.map((h) => {
    if (h === '所屬學校') return { wch: 18 };
    if (h === '款式/品名') return { wch: 24 };
    if (h === '備註') return { wch: 22 };
    if (h === '類別' || h === '顏色' || h === '合計') return { wch: 10 };
    return { wch: 7 };
  });
  const wb = window.XLSX.utils.book_new();
  window.XLSX.utils.book_append_sheet(wb, ws, '衣服盤點表');
  window.XLSX.writeFile(wb, `${buildFilePrefix(scopeLabel)}_${formatDateTag()}.xlsx`);
}

export async function shareCsvReport(items, scopeLabel = '') {
  if (!items.length) throw new Error('目前沒有可分享的衣物資料');
  const filename = `${buildFilePrefix(scopeLabel)}_${formatDateTag()}.csv`;
  const blob = buildCsvBlob(items);
  const file = new File([blob], filename, { type: 'text/csv' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      title: `${scopeLabel ? scopeLabel + ' ' : ''}衣服盤點表`,
      text: `共 ${items.length} 款衣物，合計 ${items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)} 件`,
      files: [file],
    });
    return true;
  }
  // Fallback to direct download if Web Share with files is unsupported (e.g. desktop browser)
  triggerDownload(blob, filename);
  return false;
}
