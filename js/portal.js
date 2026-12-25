// js/portal.js - 正忠服飾系統整合版 (本機儲存測試版)
import { exportToXlsx } from './export.js';

const STORAGE_KEYS = {
  ITEMS: 'clothing_inventory_items_v1',
  LOGS: 'zz_stocktake_logs_v1',
  CUSTOM_SCHOOLS: 'clothing_custom_schools_v1',
  CUSTOM_SIZES: 'clothing_custom_sizes_v1',
  RESTAURANTS: 'zz_restaurants_v1',
  MEALS: 'zz_meal_orders_v1',
  DRINK_BRANDS: 'zz_drink_brands_v24_xinjing',
  DRINK_FAVS: 'zz_drink_favs_v1',
  DRINKS: 'zz_drink_orders_v1',
  CALENDAR: 'zz_calendar_v1',
};

const DEFAULT_SCHOOLS = [
  '明道中學', '新民高中', '台中一中', '大明高中', '立人高中',
  '明台高中', '宜寧高中', '明德中學', '普霖斯頓小學', '慎齋小學',
  '中壢高商', '華盛頓中學', '華盛頓小學', '東大高中', '東大高中(國中部)',
  '土庫商工', '均頭國小', '新民高中(國中部)', '東泰高中', '東泰國中',
  '東大小學', '明德中學(國中部)', '常春藤', '常春藤(國際部)', '育仁小學'
];

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', '9L', 'Free'];
const NUMERIC_SIZES = ['26', '28', '30', '32', '34', '36', '38', '40', '42', '44', '46', '48', '50'];
const CHEST_SIZES = ['32', '34', '36', '38', '40', '42', '44', '46', '48', '50'];
const DRESS_SIZES = ['5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'];
const COLLAR_SIZES = ['13', '13½', '14', '14½', '15', '15½', '16', '16½', '17', '17½', '18', '18½', '19', '19½'];

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function generateId() {
  return crypto.randomUUID ? crypto.randomUUID() : 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden', 'toast-enter');
  void el.offsetWidth;
  el.classList.add('toast-enter');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('toast-enter');
  }, 2400);
}

// ================= 全域狀態 =================
let currentUser = '';
let currentRole = '';

let items = loadJson(STORAGE_KEYS.ITEMS, []);
let stocktakeLogs = loadJson(STORAGE_KEYS.LOGS, []);
let customSchools = loadJson(STORAGE_KEYS.CUSTOM_SCHOOLS, []);
let customSizes = loadJson(STORAGE_KEYS.CUSTOM_SIZES, []);
let selectedSchool = DEFAULT_SCHOOLS[0];
let sheetStyle = Number(localStorage.getItem('zz_sheet_style_v1') || 1); // 1 | 2 | 3 | 4
let printOrientation = 'landscape';
let sheetProductName = '';
let sheetUnitPrice = '';
let customWaistHeaders = {};
let customLenHeaders = {};
let matrixSizeSet = localStorage.getItem('clothing_matrix_size_set') || 'alpha';
let invSearch = '';

let restaurantDatabase = loadJson(STORAGE_KEYS.RESTAURANTS, {
  '正忠排骨飯': { phone: '04-26562222', menu: [{ name: '正忠排骨飯', price: 95 }, { name: '雞腿飯', price: 110 }], images: [] },
  '八方雲集': { phone: '04-22223333', menu: [{ name: '招牌鍋貼10顆', price: 65 }, { name: '酸辣湯', price: 35 }], images: [] },
});
let activeStore = Object.keys(restaurantDatabase)[0] || '';
let mealOrders = loadJson(STORAGE_KEYS.MEALS, []);

let teaSearchBrandDatabase = loadJson(STORAGE_KEYS.DRINK_BRANDS, [
  {
    name: '50嵐（中部）', tag: '純茶推薦', star: '4.8',
    menu: [
      { name: '茉莉綠茶', priceM: 30, priceL: 35 },
      { name: '阿薩姆紅茶', priceM: 30, priceL: 35 },
      { name: '四季春青茶 ★官方推薦', priceM: 30, priceL: 35 },
      { name: '黃金烏龍', priceM: 30, priceL: 35 },
      { name: '珍波椰青茶 ★官方推薦', priceM: 35, priceL: 45 },
      { name: '波霸紅', priceM: 35, priceL: 45 },
      { name: '波霸綠', priceM: 35, priceL: 45 },
      { name: '燕麥紅', priceM: 35, priceL: 45 },
      { name: '燕麥綠', priceM: 35, priceL: 45 },
      { name: '微檸檬紅', priceM: 35, priceL: 45 },
      { name: '微檸檬青', priceM: 35, priceL: 45 },
      { name: '麵茶紅', priceM: 40, priceL: 55 },
      { name: '麵茶烏', priceM: 40, priceL: 55 },
      { name: '檸檬綠', priceM: 40, priceL: 55 },
      { name: '梅の綠', priceM: 40, priceL: 55 },
      { name: '8冰綠 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '情人茶 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '多多綠 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '蜂蜜綠 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '旺來紅 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '旺來青 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '柚子紅', priceM: 40, priceL: 55 },
      { name: '柚子烏', priceM: 40, priceL: 55 },
      { name: '鮮柚綠 (季節限定/不做溫熱)', priceM: 50, priceL: 65 },
      { name: '奶茶 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '奶綠', priceM: 40, priceL: 55 },
      { name: '烏龍奶 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '椰果奶茶', priceM: 40, priceL: 55 },
      { name: '珍珠奶茶', priceM: 40, priceL: 55 },
      { name: '波霸奶茶 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '燕麥奶茶 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '蜂蜜奶茶 (不做溫熱)', priceM: 50, priceL: 65 },
      { name: '布丁奶茶', priceM: 50, priceL: 65 },
      { name: '紅茶瑪奇朵 ★官方推薦', priceM: 40, priceL: 55 },
      { name: '青茶瑪奇朵', priceM: 40, priceL: 55 },
      { name: '阿華田', priceM: 40, priceL: 55 },
      { name: '紅茶拿鐵 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '綠茶拿鐵', priceM: 50, priceL: 65 },
      { name: '重焙烏龍拿鐵 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '珍珠紅茶拿鐵 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '波霸紅茶拿鐵', priceM: 50, priceL: 65 },
      { name: '燕麥紅茶拿鐵 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '波霸綠茶拿鐵', priceM: 50, priceL: 65 },
      { name: '燕麥重焙烏龍拿鐵 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '布丁紅茶拿鐵', priceM: 55, priceL: 75 },
      { name: '阿華田拿鐵', priceM: 50, priceL: 65 },
      { name: '燕麥阿華田拿鐵', priceM: 50, priceL: 65 },
      { name: '麵茶紅茶拿鐵', priceM: 55, priceL: 75 },
      { name: '蜜茶 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '8冰茶', priceM: 40, priceL: 55 },
      { name: '柚子茶', priceM: 40, priceL: 55 },
      { name: '檸檬汁', priceM: 50, priceL: 65 },
      { name: '葡萄柚汁 (季節限定/不做溫熱)', priceM: 50, priceL: 65 },
      { name: '金桔檸檬 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '檸檬梅汁 ★官方推薦', priceM: 50, priceL: 65 },
      { name: '檸檬多多 (不做溫熱)', priceM: 55, priceL: 75 },
      { name: '葡萄柚多多 (季節限定/不做溫熱)', priceM: 55, priceL: 75 },
      { name: '冰淇淋紅茶 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '芒果青 ★官方推薦 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '荔枝烏龍 ★官方推薦 (不做溫熱)', priceM: 40, priceL: 55 },
      { name: '冰淇淋奶茶 (不做溫熱)', priceM: 50, priceL: 65 },
      { name: '冰淇淋紅茶拿鐵 (不做溫熱)', priceM: 55, priceL: 75 },
      { name: '冰淇淋麵茶紅茶拿鐵 (不做溫熱)', priceM: 60, priceL: 80 }
    ]
  },
  {
    name: '得正（中部）', tag: '純茶推薦', star: '4.9',
    menu: [
      { name: '紅茶', priceM: 25, priceL: 30 },
      { name: '綠茶', priceM: 25, priceL: 30 },
      { name: '春烏龍 ★招牌', priceM: 30, priceL: 35 },
      { name: '輕烏龍 ★招牌', priceM: 30, priceL: 35 },
      { name: '焙烏龍 ★招牌', priceM: 30, priceL: 35 },
      { name: '奶茶', priceM: 45, priceL: 50 },
      { name: '焙烏龍奶茶 ★招牌', priceM: 45, priceL: 50 },
      { name: '珍珠奶茶', priceM: 55, priceL: 60 },
      { name: '黃金珍珠奶綠 ★招牌', priceM: 55, priceL: 60 },
      { name: '烘吉奶茶 (僅M杯)', priceM: 50, priceL: 50 },
      { name: '檸檬春烏龍 ★招牌', priceM: 50, priceL: 60 },
      { name: '香橙春烏龍 ★招牌', priceM: 60, priceL: 70 },
      { name: '甘蔗春烏龍 ★招牌', priceM: 60, priceL: 70 },
      { name: '青梅春烏龍', priceM: 50, priceL: 60 },
      { name: '優酪春烏龍', priceM: 55, priceL: 65 },
      { name: '雙柚金烏龍', priceM: 55, priceL: 65 },
      { name: '紅茶鮮奶 ★招牌', priceM: 55, priceL: 65 },
      { name: '輕烏龍鮮奶 ★招牌', priceM: 55, priceL: 65 },
      { name: '焙烏龍鮮奶', priceM: 55, priceL: 65 },
      { name: '烘吉鮮奶 (僅M杯)', priceM: 70, priceL: 70 },
      { name: '芝士奶蓋春烏龍 ★招牌', priceM: 50, priceL: 60 },
      { name: '芝士奶蓋焙烏龍 ★招牌', priceM: 50, priceL: 60 },
      { name: '芝士奶蓋阿華田', priceM: 55, priceL: 65 },
      { name: '芝士奶蓋烘吉茶', priceM: 55, priceL: 65 }
    ]
  },
  {
    name: '一沐日（中部）', tag: '果茶與特調', star: '4.9',
    menu: [
      { name: '輕香烏龍綠', price: 45 },
      { name: '糯米香茶', price: 45 },
      { name: '島韻紅茶', price: 40 },
      { name: '炭培烏龍', price: 40 },
      { name: '油切蕎麥茶 (無咖啡因)', price: 40 },
      { name: '手採高山青', price: 40 },
      { name: '牡丹紅柚 (固定糖度)', price: 70 },
      { name: '粉粿牡丹紅柚 (固定糖度)', price: 85 },
      { name: '牡丹高山青 (僅正常/半糖)', price: 60 },
      { name: '牡丹蕎麥茶 (僅正常/半糖/無咖啡因)', price: 60 },
      { name: '粉粿牡丹檸檬 (僅正常/半糖)', price: 70 },
      { name: '酸梅湯烏龍綠 (甜度冰量固定)', price: 65 },
      { name: '輕檸烏龍綠', price: 65 },
      { name: '糯香檸檬茶', price: 65 },
      { name: '粉粿桂花檸檬 (僅正常/半糖)', price: 70 },
      { name: '粉粿黑糖檸檬 (僅正常/半糖)', price: 70 },
      { name: '荔枝烏龍', price: 60 },
      { name: '荔枝蘆薈 (甜度冰量固定)', price: 65 },
      { name: '檸檬紅茶', price: 60 },
      { name: '檸檬高山青', price: 60 },
      { name: '桂花蕎麥茶 (僅正常/半糖/無咖啡因)', price: 60 },
      { name: '虎米Q桃', price: 90 },
      { name: '虎蜜荔枝', price: 90 },
      { name: '烏龍綠奶茶', price: 60 },
      { name: '糯香奶茶', price: 60 },
      { name: '粉粿黑糖奶茶 (僅正常/半糖)', price: 70 },
      { name: '黃金蕎麥奶茶 (無咖啡因)', price: 55 },
      { name: '逮丸奶茶', price: 75 },
      { name: '極黑芝麻奶茶', price: 70 },
      { name: '島韻紅奶茶', price: 55 },
      { name: '烏龍奶茶', price: 55 },
      { name: '高山青奶茶', price: 55 },
      { name: '嫩仙草奶茶', price: 65 },
      { name: '奶蓋烏龍綠', price: 75 },
      { name: '奶蓋糯香茶', price: 75 },
      { name: '奶蓋島韻紅', price: 70 },
      { name: '奶蓋烏龍茶', price: 70 },
      { name: '奶蓋蕎麥茶 (無咖啡因)', price: 70 },
      { name: '奶蓋高山青', price: 70 },
      { name: '烏龍綠鮮奶茶', price: 80 },
      { name: '糯香鮮奶茶', price: 80 },
      { name: '蕎麥鮮奶茶 (無咖啡因)', price: 75 },
      { name: '烏龍鮮奶茶', price: 75 },
      { name: '島韻紅鮮奶茶', price: 75 },
      { name: '極黑芝麻鮮奶茶', price: 85 },
      { name: '粉粿黑糖鮮奶茶 (僅正常/半糖)', price: 85 },
      { name: '高山青鮮奶茶', price: 75 },
      { name: '冬瓜紅茶', price: 50 },
      { name: '冬瓜青茶', price: 50 },
      { name: '冬瓜檸檬 (無咖啡因)', price: 55 },
      { name: '冬瓜仙草蜜 (冰量固定)', price: 55 },
      { name: '冬瓜蕎麥茶 (無咖啡因)', price: 50 },
      { name: '冬瓜烏龍茶', price: 50 },
      { name: '4公升的一沐日原味茶桶', price: 300 },
      { name: '4公升的一沐日冬瓜茶桶', price: 360 },
      { name: '4公升的一沐日風味茶桶', price: 420 },
      { name: '4公升的一沐日奶茶桶', price: 420 },
      { name: '4公升的一沐日鮮奶茶桶', price: 500 }
    ]
  },
  {
    name: '五桐號（中部）', tag: '濃醇鮮奶', star: '4.8',
    menu: [
      { name: '哈密瓜烏龍凍飲 (最低去冰)', price: 79 },
      { name: '哈密瓜蕎麥拿鐵 (最低去冰)', price: 85 },
      { name: '金箔可可泰奶雪沙 500ml (固定糖冰)', price: 99 },
      { name: '焦糖脆餅泰奶雪沙 500ml (固定糖冰)', price: 99 },
      { name: '杏仁凍泰奶雪沙 500ml (固定糖冰)', price: 99 },
      { name: '藍莓優格蜜桃雪泥 (固定糖冰)', price: 99 },
      { name: '藍莓茉莉厚奶 (最低去冰)', price: 79 },
      { name: '經典五桐茶 (固定糖冰)', price: 40 },
      { name: '杏仁凍五桐茶 (固定糖冰)', price: 55 },
      { name: '一把青茶', price: 35 },
      { name: '茉莉香片', price: 35 },
      { name: '老實人紅茶', price: 35 },
      { name: '清香烏龍', price: 35 },
      { name: '玄米蕎麥 (無咖啡因)', price: 40 },
      { name: '五桐奶霜 (僅限冰飲/固定糖冰)', price: 60 },
      { name: '老實人奶霜紅茶 (僅限冰飲)', price: 55 },
      { name: '蕎麥奶霜 (僅限冰飲/無咖啡因)', price: 60 },
      { name: '茉莉奶霜 (僅限冰飲)', price: 55 },
      { name: '烏龍奶霜 (僅限冰飲)', price: 55 },
      { name: '濃煮拿鐵', price: 60 },
      { name: '黑糖粉粿濃煮拿鐵', price: 70 },
      { name: '綠茶凍濃煮拿鐵', price: 70 },
      { name: '珍珠濃煮拿鐵', price: 60 },
      { name: '玄米蕎麥拿鐵 (無咖啡因)', price: 65 },
      { name: '茉莉綠茶拿鐵', price: 60 },
      { name: '鐵觀音拿鐵', price: 60 },
      { name: '濃煮奶茶', price: 55 },
      { name: '黑糖粉粿濃煮奶茶', price: 65 },
      { name: '綠茶凍濃煮奶茶', price: 65 },
      { name: '鐵觀音奶茶', price: 55 },
      { name: '最完美手沖泰奶 (固定糖冰)', price: 79 },
      { name: '珍珠手沖泰奶 (固定糖冰)', price: 69 },
      { name: '玄米蕎麥奶茶 (無咖啡因)', price: 60 },
      { name: '茉莉奶綠', price: 55 },
      { name: '珍珠奶茶', price: 55 },
      { name: '粉粿青檸冬瓜 (僅限冰飲/固定甜度)', price: 60 },
      { name: '農榨青檸冬瓜 (僅限冰飲/固定甜度)', price: 55 },
      { name: '老鹽梅子 (僅限冰飲)', price: 60 },
      { name: '青梅烏龍凍飲 (僅限冰飲/最低微冰)', price: 55 },
      { name: '麝香葡萄粉粿烏龍 (僅限冰飲/最低去冰)', price: 79 },
      { name: '柚香荔枝凍飲 (僅限冰飲)', price: 70 },
      { name: '山形蜜桃凍飲 (僅限冰飲)', price: 70 },
      { name: '桂花烏龍凍飲 (僅限冰飲)', price: 65 },
      { name: '青檸青茶 (僅限冰飲/最低微糖微冰)', price: 50 },
      { name: '桂花梨青 (僅限冰飲/最低微糖去冰)', price: 65 },
      { name: '鹹梨青茶 (僅限冰飲/最低微糖去冰)', price: 65 },
      { name: '紅心芭樂綠茶 (僅限冰飲/最低微冰)', price: 65 },
      { name: '紅心芭樂烏龍 (僅限冰飲/最低微冰)', price: 65 }
    ]
  },
  {
    name: '清心福全（中部）', tag: '純茶推薦', star: '4.6',
    menu: [
      { name: '烏龍綠茶 ★招牌', priceM: 25, priceL: 30 },
      { name: '特級綠茶 ★招牌', priceM: 25, priceL: 30 },
      { name: '錫蘭紅茶 ★招牌', priceM: 25, priceL: 30 },
      { name: '極品菁茶 ★招牌', priceM: 25, priceL: 30 },
      { name: '原鄉四季', priceM: 25, priceL: 30 },
      { name: '特選普洱', priceM: 25, priceL: 30 },
      { name: '嚴選高山茶', priceM: 25, priceL: 30 },
      { name: '冬瓜茶', price: 30 },
      { name: '冬瓜菁茶 ★招牌', price: 40 },
      { name: '冬瓜檸檬 ★招牌', price: 50 },
      { name: '百香果綠茶', price: 55 },
      { name: '雙Q百香果綠茶 ★招牌', price: 65 },
      { name: '紅心芭樂檸檬 (僅冷飲) ★招牌', price: 70 },
      { name: '蜜桃凍紅茶 (僅冷飲/季節限定) ★招牌', price: 65 },
      { name: '甘蔗四季 ★招牌', price: 65 },
      { name: '甘蔗菁茶 ★招牌', price: 65 },
      { name: '甘蔗金桔', price: 75 },
      { name: '鳳梨紅茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '蜂蜜檸檬 ★招牌', priceM: 45, priceL: 60 },
      { name: '檸檬汁', priceM: 40, priceL: 50 },
      { name: '金桔檸檬', priceM: 45, priceL: 55 },
      { name: '桔茶', priceM: 45, priceL: 55 },
      { name: '檸檬紅茶', priceM: 40, priceL: 50 },
      { name: '檸檬綠茶', priceM: 40, priceL: 50 },
      { name: '蘆薈蜂蜜檸檬', priceM: 60, priceL: 75 },
      { name: '柳橙綠', priceM: 55, priceL: 65 },
      { name: '粉戀莓莓 (草莓果粒鮮奶綠) ★招牌', price: 85 },
      { name: '茉綠茶凍拿鐵 ★招牌', price: 65 },
      { name: '雙凍拿鐵', price: 70 },
      { name: '鮮奶茶 ★招牌', priceM: 45, priceL: 60 },
      { name: '珍珠鮮奶茶 ★招牌', priceM: 45, priceL: 60 },
      { name: '粉圓鮮奶茶', priceM: 45, priceL: 60 },
      { name: '隱藏版 珍珠蜂蜜鮮奶普洱 ★招牌', priceM: 50, priceL: 70 },
      { name: '頂級可可拿鐵', priceM: 60, priceL: 75 },
      { name: '鮮奶冬瓜', price: 60 },
      { name: '珍珠芝麻拿鐵', price: 65 },
      { name: '甘蔗鮮奶', price: 85 },
      { name: '珍珠琥珀黑糖鮮奶 ★招牌', priceM: 65, priceL: 75 },
      { name: '茶凍奶綠 ★招牌', price: 55 },
      { name: '珍珠奶茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '粉圓奶茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '錫蘭奶紅 ★招牌', priceM: 40, priceL: 50 },
      { name: '烏龍奶茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '特級奶綠', priceM: 40, priceL: 50 },
      { name: '仙草凍奶茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '椰果奶茶', priceM: 40, priceL: 50 },
      { name: '布丁奶茶', priceM: 45, priceL: 55 },
      { name: '咖啡凍奶茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '蜂蜜奶茶', priceM: 45, priceL: 60 },
      { name: '芝麻奶茶', price: 60 },
      { name: '琥珀黑糖奶茶 ★招牌', priceM: 50, priceL: 60 },
      { name: '紅心芭樂優多 ★招牌', price: 70 },
      { name: '優多莓莓 (草莓果粒紅茶) ★招牌', price: 85 },
      { name: '優多百香果綠茶 ★招牌', price: 60 },
      { name: '優多檸檬', price: 60 },
      { name: '優多綠茶 ★招牌', price: 45 },
      { name: '蘆薈優多綠茶', price: 60 },
      { name: '優多柳橙', price: 80 },
      { name: '蘋果醋', priceM: 40, priceL: 50 },
      { name: '蘋果醋紅茶', priceM: 45, priceL: 55 },
      { name: '蜂蜜蘋果醋 ★招牌', priceM: 45, priceL: 60 },
      { name: '藍莓醋 ★招牌', priceM: 45, priceL: 55 },
      { name: '蜂蜜藍莓醋', priceM: 50, priceL: 65 },
      { name: '蘆薈藍莓醋', price: 70 },
      { name: '梅子綠茶 ★招牌', priceM: 30, priceL: 40 },
      { name: '蜂蜜烏龍 ★招牌', priceM: 40, priceL: 50 },
      { name: '蜂蜜綠茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '頂級可可', priceM: 45, priceL: 55 },
      { name: '濃情巧克力', priceM: 35, priceL: 45 },
      { name: '蜜茶', priceM: 30, priceL: 40 },
      { name: '情人茶', priceM: 40, priceL: 50 },
      { name: 'Red Bull紅牛能量多多', price: 80 },
      { name: 'Red Bull紅牛能量紅茶', price: 80 },
      { name: 'Red Bull紅牛能量藍莓蜜', price: 80 },
      { name: 'Red Bull巨峰葡萄能量優多', price: 80 },
      { name: 'Red Bull巨峰葡萄能量果醋', price: 80 },
      { name: '冰淇淋紅茶 ★招牌', priceM: 40, priceL: 50 },
      { name: '冰淇淋奶茶', priceM: 45, priceL: 65 },
      { name: '紅茶三兄弟 (珍珠冰淇淋布丁紅茶)', price: 65 },
      { name: '桂圓茶', priceM: 35, priceL: 45 },
      { name: '桂圓鮮奶茶 ★招牌', priceM: 55, priceL: 70 },
      { name: '薑薑好茶', priceM: 35, priceL: 45 },
      { name: '薑薑奶茶', priceM: 45, priceL: 60 },
      { name: '益生菌纖維綠茶', priceM: 55, priceL: 60 },
      { name: '益生菌纖維紅茶', priceM: 55, priceL: 60 },
      { name: '益生菌纖維奶茶', priceM: 70, priceL: 80 },
      { name: '珍珠巧克力艾思', price: 75 },
      { name: '芭樂百香果艾思', price: 75 },
      { name: '鳳梨百香椰果艾思', price: 85 },
      { name: '黑糖珍珠仙草艾思', price: 55 },
      { name: '厚芋頭鮮奶', priceM: 70, priceL: 85 },
      { name: '仙草厚芋頭鮮奶', priceM: 70, priceL: 85 }
    ]
  },
  {
    name: '大苑子（中部）', tag: '果茶與特調', star: '4.7',
    menu: [
      { name: '柳丁茉莉凍飲 ★招牌', price: 80 },
      { name: '刺波鮮奶茶 ★招牌', price: 75 },
      { name: '刺波輕檸 ★招牌', price: 75 },
      { name: '刺波芭樂 ★招牌', price: 90 },
      { name: '台灣鮮榨柳丁綠', price: 70 },
      { name: '許慶良酪梨布丁鮮奶 (僅M杯)', priceM: 80, priceL: 80 },
      { name: '巨峰葡萄芭樂', price: 80 },
      { name: '巨峰葡萄冰茶', price: 70 },
      { name: '巨峰葡萄雪沙 (蘆薈果肉)', price: 90 },
      { name: '繽紛雙Q茶 ★招牌', price: 70 },
      { name: '大苑子水果茶 ★招牌', price: 75 },
      { name: '台灣檸檬春烏龍 ★招牌', price: 60 },
      { name: '翡翠檸檬', price: 60 },
      { name: '翡翠檸檬 (分享瓶)', price: 95 },
      { name: '埔里百香果綠', price: 60 },
      { name: '埔里百香果綠 (分享瓶)', price: 95 },
      { name: '鮮搾葡萄柚綠', price: 70 },
      { name: '鮮搾葡萄柚綠 (分享瓶)', price: 105 },
      { name: '冰釀蜜朵朵 (期間限定) ★招牌', price: 75 },
      { name: '鮮搾蘋果蜜朵朵', price: 75 },
      { name: '錫蘭紅茶蜜朵朵', price: 60 },
      { name: '古早味冬瓜茶', price: 35 },
      { name: '古早味冬瓜茶 (分享瓶)', price: 60 },
      { name: '蘋果醋冰茶 ★招牌', price: 55 },
      { name: '蘋果醋冰茶 (分享瓶)', price: 90 },
      { name: '百年蜜仙草', price: 55 },
      { name: '百年蜜仙草 (分享瓶)', price: 90 },
      { name: '百香愛玉', price: 60 },
      { name: '檸檬愛玉', price: 60 },
      { name: '冬瓜檸檬', price: 60 },
      { name: '冬瓜檸檬奇亞籽', price: 60 },
      { name: '養樂多綠茶', price: 55 },
      { name: '養樂多綠茶 (分享瓶)', price: 90 },
      { name: '蘋果多輕飲', price: 65 },
      { name: '蜂蜜檸檬 ★招牌', price: 70 },
      { name: '蜂蜜檸檬奇亞籽 ★招牌', price: 70 },
      { name: '真蜜桂花凍飲 ★招牌', price: 70 },
      { name: '柚美粒 (蘆薈果肉) ★招牌', price: 70 },
      { name: '柚美粒 (分享瓶)', price: 105 },
      { name: '超級綠綜合果蔬汁 (250ml瓶)', price: 100 },
      { name: '六顆柳丁汁 (250ml瓶)', price: 70 },
      { name: '荔枝玫瑰在一起 (250ml瓶)', price: 70 },
      { name: '蘋果蜜桃在一起 (250ml瓶)', price: 80 },
      { name: '芭樂檸檬在一起 (850ml瓶)', price: 160 },
      { name: '旺來芭樂在一起 (850ml瓶)', price: 160 },
      { name: '蜂蜜檸檬在一起 (850ml瓶)', price: 160 },
      { name: '西瓜椰子在一起 (850ml瓶)', price: 160 },
      { name: '大苑子水果茶 (850ml瓶) ★招牌', price: 160 },
      { name: '四季春烏龍茶 (850ml瓶)', price: 120 },
      { name: '阿里山高山茶 (850ml瓶)', price: 120 },
      { name: '嵐萃台灣高山烏龍 (900ml瓶)', price: 60 },
      { name: '祇作茶 梨山紅烏龍 (1050ml瓶)', price: 180 },
      { name: '百年仙草 仙草甘茶 (960ml瓶)', price: 120 },
      { name: '茉莉花不知春 (500ml罐)', price: 100 },
      { name: '蜜香花蓮紅茶 (500ml罐)', price: 100 },
      { name: '窯燒桂圓茶 ★招牌', price: 70 },
      { name: '許慶良窯燒桂圓鮮奶茶 ★招牌', price: 75 },
      { name: '窯燒桂圓蜜朵朵 ★招牌', price: 75 },
      { name: '許慶良紫米紅豆鮮奶', priceM: 70, priceL: 90 },
      { name: '紫米紅豆奶茶', priceM: 65, priceL: 85 },
      { name: '羽衣甘藍5蔬果汁 (僅M杯) ★招牌', priceM: 79, priceL: 79 },
      { name: '天天5蔬果汁 (僅M杯) ★招牌', priceM: 69, priceL: 69 },
      { name: '芭樂甘草', price: 70 },
      { name: '芭樂甘草 (分享瓶)', price: 105 },
      { name: '芭樂檸檬 ★招牌', price: 70 },
      { name: '芭樂檸檬 (分享瓶)', price: 105 },
      { name: '芭樂梅', price: 70 },
      { name: '芭樂梅 (分享瓶)', price: 105 },
      { name: '番茄梅', price: 70 },
      { name: '番茄梅 (分享瓶)', price: 105 },
      { name: '台灣春烏龍 ★招牌', price: 39 },
      { name: '台灣春烏龍 (分享瓶)', price: 70 },
      { name: '古城錫蘭紅茶 ★招牌', price: 30 },
      { name: '古城錫蘭紅茶 (分享瓶)', price: 55 },
      { name: '文山青茶 ★招牌', price: 30 },
      { name: '文山青茶 (分享瓶)', price: 55 },
      { name: '纖活綠茶', price: 30 },
      { name: '纖活綠茶 (分享瓶)', price: 55 },
      { name: '百年仙草干茶', price: 35 },
      { name: '百年仙草干茶 (分享瓶)', price: 60 },
      { name: '許慶良珍珠鮮奶茶 ★招牌', priceM: 55, priceL: 65 },
      { name: '許慶良珍珠鮮奶綠 ★招牌', priceM: 55, priceL: 65 },
      { name: '許慶良鮮奶茶', priceM: 55, priceL: 65 },
      { name: '許慶良鮮奶綠', priceM: 55, priceL: 65 },
      { name: '許慶良鮮奶冬瓜', priceM: 55, priceL: 65 },
      { name: '許慶良觀音拿鐵 ★招牌', priceM: 55, priceL: 65 },
      { name: '許慶良布丁鮮奶茶 ★招牌', price: 75 },
      { name: '珍珠奶茶 ★招牌', priceM: 45, priceL: 55 },
      { name: '奶茶', priceM: 45, priceL: 55 },
      { name: '纖活奶綠', priceM: 45, priceL: 55 },
      { name: '布丁奶茶 ★招牌', price: 65 },
      { name: 'Red Bull能量大吉利', price: 99 },
      { name: 'Red Bull能量小菊丁', price: 99 },
      { name: 'Red Bull能量大巨峰', price: 99 },
      { name: 'Red Bull能量小巨峰', price: 99 }
    ]
  },
  {
    name: '鶴茶樓（中部）', tag: '濃醇鮮奶', star: '4.8',
    menu: [
      { name: '鶴頂紅茶 ★招牌', priceM: 30, priceL: 35 },
      { name: '綺夢紅茶', priceM: 35, priceL: 40 },
      { name: '舶來紅茶', priceM: 30, priceL: 35 },
      { name: '藝伎紅茶 ★招牌', priceM: 35, priceL: 40 },
      { name: '蘭香綠茶', priceM: 25, priceL: 30 },
      { name: '桂香烏龍茶 ★招牌', priceM: 35, priceL: 40 },
      { name: '金萱青茶', priceM: 30, priceL: 35 },
      { name: '鶴記杏仁凍桂香烏龍茶 ★招牌', priceM: 50, priceL: 55 },
      { name: '鶴記紅茶凍奶茶', priceM: 55, priceL: 65 },
      { name: '鶴記鴛鴦凍奶茶 ★招牌', priceM: 65, priceL: 75 },
      { name: '鶴記芝麻糊凍鶴頂那堤 ★招牌', priceM: 75, priceL: 85 },
      { name: '冬瓜菊花粉粿桂香烏龍茶 ★招牌', priceM: 50, priceL: 55 },
      { name: '蕎麥粉粿蕎麥茶 (無咖啡因) ★招牌', priceM: 50, priceL: 55 },
      { name: '古早味紅茶粉粿奶茶', priceM: 55, priceL: 65 },
      { name: '塩選牛奶糖奶蓋綠茶 ★招牌', priceM: 50, priceL: 55 },
      { name: '塩選牛奶糖奶蓋鶴頂紅茶', priceM: 55, priceL: 60 },
      { name: '塩選牛奶糖奶蓋蕎麥茶 (無咖啡因)', priceM: 60, priceL: 65 },
      { name: '883蕎麥茶王 (無咖啡因)', priceM: 35, priceL: 40 },
      { name: '883蕎麥茶王杏仁凍 (無咖啡因)', priceM: 50, priceL: 55 },
      { name: '883蕎麥茶王那堤 (無咖啡因) ★招牌', priceM: 60, priceL: 70 },
      { name: '青檸蘭香綠茶 (含果片)', priceM: 50, priceL: 60 },
      { name: '蘋果鶴頂紅茶 ★招牌', priceM: 55, priceL: 60 },
      { name: '柳丁蘭香綠茶 (含果片) ★招牌', priceM: 55, priceL: 65 },
      { name: '荔枝鶴頂紅茶 (含蘆薈) ★招牌', priceM: 60, priceL: 70 },
      { name: '鶴氏姥姥水果茶 (含果片)', priceM: 60, priceL: 70 },
      { name: '蜜桃藝伎紅茶 (含果肉)', priceM: 70, priceL: 75 },
      { name: '復刻奶茶 (僅L杯)', price: 55 },
      { name: '復刻波霸奶茶 ★招牌', priceM: 55, priceL: 65 },
      { name: '鶴頂那堤', priceM: 55, priceL: 65 },
      { name: '舶來那堤 ★招牌', priceM: 55, priceL: 65 },
      { name: '藝伎那堤', priceM: 60, priceL: 70 },
      { name: '桂香烏龍那堤', priceM: 60, priceL: 70 },
      { name: '綺夢那堤 ★招牌', priceM: 60, priceL: 70 },
      { name: '綺夢珍珠那堤 ★招牌', priceM: 70, priceL: 80 },
      { name: '神濃氏那堤 (僅少冰/僅M杯) ★招牌', priceM: 60, priceL: 60 },
      { name: '鶴頂紅茶燕麥奶 ★招牌', priceM: 65, priceL: 80 },
      { name: '經典綠茶多多 (僅L杯)', price: 55 },
      { name: '桂香烏龍多多 (僅L杯)', price: 60 },
      { name: '鶴記紅茶多多-藝伎 (僅L杯) ★招牌', price: 60 },
      { name: '鶴記紅茶多多-鶴頂 (僅L杯)', price: 60 },
      { name: '鶴記紅茶多多-舶來 (僅L杯)', price: 60 },
      { name: '鶴記紅茶多多-綺夢 (僅L杯)', price: 60 }
    ]
  },
  {
    name: '萬波（中部）', tag: '果茶與特調', star: '4.7',
    menu: [
      { name: '島嶼紅茶 ★招牌', priceM: 25, priceL: 30 },
      { name: '普通紅茶', priceM: 25, priceL: 30 },
      { name: '宣橋綠茶', priceM: 25, priceL: 30 },
      { name: '麗雅烏龍 ★招牌', priceM: 30, priceL: 35 },
      { name: '金萱青茶 ★招牌', priceM: 30, priceL: 35 },
      { name: '烏龍鐵觀音', priceM: 25, priceL: 30 },
      { name: '蜂蜜金萱 (糖固/僅冷飲) ★招牌', priceM: 45, priceL: 50 },
      { name: '蜂蜜麗雅 (糖固/僅冷飲) ★招牌', priceM: 45, priceL: 50 },
      { name: '金萱珍波粉 (僅冷飲) ★招牌', priceM: 45, priceL: 50 },
      { name: '金牌愛玉檸檬 (不含茶/僅冷飲)', priceM: 50, priceL: 60 },
      { name: '杏花雨露 (糖固/不含茶/僅冷飲) ★招牌', priceM: 40, priceL: 50 },
      { name: '萬波奶茶', priceM: 40, priceL: 50 },
      { name: '普通奶茶', priceM: 40, priceL: 50 },
      { name: '芋圓茉香奶綠 ★招牌', priceM: 50, priceL: 60 },
      { name: '鐵觀音奶茶', priceM: 40, priceL: 50 },
      { name: '波霸奶茶 ★招牌', priceM: 50, priceL: 60 },
      { name: '宣橋奶綠', priceM: 40, priceL: 50 },
      { name: '永良冬瓜露 (糖固/不含茶)', priceM: 25, priceL: 35 },
      { name: '冬瓜金萱青 ★招牌', priceM: 30, priceL: 40 },
      { name: '冬瓜鮮奶 (不含茶)', priceM: 45, priceL: 55 },
      { name: '冬瓜檸檬 (不含茶)', priceM: 40, priceL: 50 },
      { name: '蘭葉那堤 ★招牌', priceM: 50, priceL: 60 },
      { name: '鐵觀音那堤', priceM: 50, priceL: 60 },
      { name: '茉莉那堤', priceM: 50, priceL: 60 },
      { name: '黑糖珍珠鮮奶 (冰固/不含茶/僅M杯)', priceM: 60, priceL: 60 },
      { name: '紅豆粉粿鮮奶 (冰固/不含茶/僅冷飲/僅M杯) ★招牌', priceM: 60, priceL: 60 },
      { name: '燕麥蘭葉那堤', priceM: 65, priceL: 75 },
      { name: '島嶼檸檬茶王 ★招牌', priceM: 45, priceL: 55 },
      { name: '白柚烏龍 (僅冷飲) ★招牌', priceM: 65, priceL: 75 },
      { name: '白柚翡翠 (僅冷飲) ★招牌', priceM: 65, priceL: 75 },
      { name: '白柚金萱 (僅冷飲) ★招牌', priceM: 65, priceL: 75 },
      { name: '紅蘋島嶼 ★招牌', priceM: 50, priceL: 60 },
      { name: '埔里甘蔗青 (僅冷飲)', priceM: 50, priceL: 60 },
      { name: '翠涎香檸綠', priceM: 45, priceL: 55 },
      { name: '大青梅果綠', priceM: 45, priceL: 55 },
      { name: '蔗香煙燻烏梅 (不含茶)', priceM: 45, priceL: 55 },
      { name: '甘蔗檸檬 (不含茶/僅冷飲)', priceM: 55, priceL: 65 },
      { name: '芋頭鮮奶 (冰固)', priceM: 70, priceL: 80 },
      { name: '芋頭波霸鮮奶 (冰固)', priceM: 75, priceL: 85 },
      { name: '芋芋三混圓 (冰固)', priceM: 75, priceL: 85 },
      { name: '春橙翡翠 (僅冷飲) ★招牌', priceM: 65, priceL: 75 },
      { name: '春橙烏龍 (僅冷飲) ★招牌', priceM: 65, priceL: 75 },
      { name: '春橙愛玉 (不含茶/僅冷飲)', priceM: 65, priceL: 75 }
    ]
  },
  {
    name: '八曜和茶（中部）', tag: '純茶推薦', star: '4.9',
    menu: [
      { name: '八曜和茶 (無咖啡因)', price: 35 },
      { name: '和風308 (無咖啡因) ★招牌', price: 50 },
      { name: '83蜂凝露 (固定冰量/約半糖)', price: 55 },
      { name: '和風307 (輕焙烏龍)', price: 50 },
      { name: '究極308 (固定無糖)', price: 42 },
      { name: '朝日覺醒紅茶', price: 40 },
      { name: '83蜂兒茶-紅茶 (固定冰量/約半糖)', price: 60 },
      { name: '83蜂兒茶-307 (固定冰量/約半糖)', price: 60 },
      { name: '極上307-清香 (輕焙烏龍)', price: 37 },
      { name: '極上307-濃厚 (輕焙烏龍)', price: 37 },
      { name: '舞伎406紅茶', price: 46 },
      { name: '大地覺醒紅茶', price: 35 },
      { name: '明日清爽茶 (綠)', price: 35 },
      { name: '焙煎黑烏龍', price: 35 },
      { name: '茉妃505-清香 (綠)', price: 40 },
      { name: '茉妃505-濃厚 (綠)', price: 40 },
      { name: '柚香覺醒307 ★招牌', price: 67 },
      { name: '柚香覺醒紅茶', price: 65 },
      { name: '八曜雙C纖檸露 (無咖啡因)', price: 50 },
      { name: '寧夏307 (輕焙烏龍)', price: 60 },
      { name: '明日清爽檸檬茶 (綠)', price: 55 },
      { name: '京楓檸檬紅茶', price: 50 },
      { name: '八曜黑檸檬茶 (無咖啡因)', price: 55 },
      { name: '83蜂檸爽爽 (5分糖/固定冰量)', price: 65 },
      { name: '8YO極韻白奶茶 (無咖啡因)', price: 79 },
      { name: '308極韻白奶茶 (無咖啡因)', price: 79 },
      { name: '307極韻白奶茶 (輕焙烏龍)', price: 89 },
      { name: '406極韻白奶茶 (果香紅)', price: 89 },
      { name: '茉心極韻白奶茶 (綠)', price: 89 },
      { name: '覺醒奶茶', price: 55 },
      { name: '匠心奶茶', price: 60 },
      { name: '深煎黑龍奶茶', price: 55 },
      { name: '京彩舞伎奶茶 ★招牌', price: 66 },
      { name: '冬戀奶茶 (無咖啡因)', price: 66 },
      { name: '308炙燒濃乳 (無咖啡因)', price: 66 },
      { name: '83蜂潮奶茶 (無咖啡因/固定冰量) ★招牌', price: 69 },
      { name: '雪匠奶茶 (無咖啡因/1分糖/固定冰量)', price: 69 },
      { name: '茉妃雪奶 (綠)', price: 60 },
      { name: '八曜和風-茶乳 (茶味濃/無咖啡因)', price: 55 },
      { name: '八曜和風-乳茶 (奶味濃/無咖啡因)', price: 65 },
      { name: '牧場覺醒-茶乳 (茶味濃)', price: 55 },
      { name: '牧場覺醒-乳茶 (奶味濃)', price: 65 },
      { name: '牧場黑烏龍-茶乳 (茶味濃)', price: 60 },
      { name: '牧場黑烏龍-乳茶 (奶味濃)', price: 70 },
      { name: '牧場307-茶乳 (茶味濃)', price: 65 },
      { name: '牧場307-乳茶 (奶味濃)', price: 75 },
      { name: '牧場308-茶乳 (茶味濃/無咖啡因)', price: 65 },
      { name: '牧場308-乳茶 (奶味濃/無咖啡因)', price: 75 },
      { name: '贊澤香焙歐蕾-茶乳 (茶味濃)', price: 66 },
      { name: '贊澤香焙歐蕾-乳茶 (奶味濃)', price: 76 },
      { name: '茉妃牧場505-茶乳 (茶味濃)', price: 65 },
      { name: '茉妃牧場505-乳茶 (奶味濃)', price: 75 },
      { name: '樂多307 (輕焙烏龍)', price: 70 },
      { name: '樂多308 (無咖啡因)', price: 70 },
      { name: '八曜樂多 (無咖啡因)', price: 60 },
      { name: '明日樂多 (綠)', price: 60 },
      { name: '茉語樂多 (綠)', price: 70 },
      { name: '激酵ㄦㄦ-蜂凝菌乳茶', price: 79 },
      { name: '順解ㄦㄦ-柚香菌乳茶', price: 79 },
      { name: '308極韻花生白奶茶 (無咖啡因)', price: 99 },
      { name: '406極韻花生白奶茶', price: 99 },
      { name: '505極韻花生白奶茶', price: 99 }
    ]
  },
  {
    name: '老賴茶棧（中部）', tag: '純茶推薦', star: '4.7',
    menu: [
      { name: '白桃烏龍 (純茶/僅冷飲)', price: 45 },
      { name: '桃桃烏龍 (僅冷飲)', price: 70 },
      { name: '桃桃烏龍奶茶 (僅冷飲)', price: 75 },
      { name: '奶蓋桃桃烏龍 (僅冷飲)', price: 75 },
      { name: '蘋果香青 (僅冷飲)', price: 70 },
      { name: '蘋果烏龍 (僅冷飲)', price: 70 },
      { name: '蘋果青凍飲 (僅冷飲)', price: 75 },
      { name: '奶蓋蘋果青 (僅冷飲)', price: 80 },
      { name: '老賴紅茶 ★招牌', price: 35 },
      { name: '老賴紅茶 (瓶)', price: 115 },
      { name: '老賴豆漿 (無咖啡因)', price: 50 },
      { name: '老賴豆漿 (瓶)', price: 160 },
      { name: '豆香紅茶 ★招牌', price: 55 },
      { name: '豆香紅茶 (瓶)', price: 175 },
      { name: '太后牛乳 ★招牌', price: 60 },
      { name: '太后牛乳 (瓶)', price: 190 },
      { name: '珍珠紅茶', price: 40 },
      { name: '珍珠奶茶', price: 50 },
      { name: '烏梅紅茶 (僅冷飲)', price: 50 },
      { name: '烏梅紅茶 (瓶)', price: 160 },
      { name: '冬瓜檸檬 (甜度固定) ★招牌', price: 50 },
      { name: '冬瓜檸檬 (瓶)', price: 160 },
      { name: '冷香青茶', price: 35 },
      { name: '冷香青茶 (瓶)', price: 115 },
      { name: '茉翠香綠', price: 35 },
      { name: '茉翠香綠 (瓶)', price: 115 },
      { name: '文清烏龍', price: 35 },
      { name: '文清烏龍 (瓶)', price: 115 },
      { name: '招牌奶茶', price: 50 },
      { name: '招牌奶茶 (瓶)', price: 160 },
      { name: '香綠奶茶', price: 50 },
      { name: '香綠奶茶 (瓶)', price: 160 },
      { name: '烏龍奶茶', price: 50 },
      { name: '烏龍奶茶 (瓶)', price: 160 },
      { name: '蜂蜜奶茶 (甜度固定/僅冷飲)', price: 65 },
      { name: '胚芽奶茶', price: 60 },
      { name: '椰果奶茶', price: 60 },
      { name: '布丁奶茶', price: 60 },
      { name: '珍珠綠奶', price: 50 },
      { name: '布丁綠奶', price: 60 },
      { name: '珍珠烏龍奶茶', price: 50 },
      { name: '熬煮冬瓜茶 (甜度固定/無咖啡因)', price: 35 },
      { name: '熬煮冬瓜茶 (瓶)', price: 115 },
      { name: '玄米穀麥茶 (無咖啡因)', price: 40 },
      { name: '玄米穀麥茶 (瓶)', price: 130 },
      { name: '冬檸穀麥 (無咖啡因)', price: 55 },
      { name: '冬檸穀麥 (瓶)', price: 175 },
      { name: '穀麥豆香 (無咖啡因)', price: 55 },
      { name: '穀麥豆香 (瓶)', price: 175 },
      { name: '穀麥奶茶 (無咖啡因)', price: 55 },
      { name: '穀麥奶茶 (瓶)', price: 175 },
      { name: '穀麥太后牛乳 (無咖啡因)', price: 65 },
      { name: '穀麥太后牛乳 (瓶)', price: 205 },
      { name: '冬瓜紅茶', price: 35 },
      { name: '冬瓜紅茶 (瓶)', price: 115 },
      { name: '鮮檸紅茶', price: 50 },
      { name: '鮮檸紅茶 (瓶)', price: 160 },
      { name: '樂多香綠 (僅冷飲)', price: 55 },
      { name: '蜂蜜烏龍 (甜度固定/僅冷飲)', price: 55 },
      { name: '冬瓜太后牛乳 (無咖啡因/甜度固定)', price: 60 },
      { name: '冬瓜太后牛乳 (瓶)', price: 190 },
      { name: '香綠太后牛乳', price: 60 },
      { name: '香綠太后牛乳 (瓶)', price: 190 },
      { name: '烏龍太后牛乳', price: 60 },
      { name: '烏龍太后牛乳 (瓶)', price: 190 },
      { name: '珍珠太后牛乳', price: 65 },
      { name: '布丁太后牛乳', price: 70 },
      { name: '黑芝麻豆漿 (無咖啡因)', price: 60 },
      { name: '黑芝麻奶茶', price: 60 },
      { name: '黑芝麻珍珠奶茶', price: 65 },
      { name: '黑芝麻胚芽奶茶', price: 70 },
      { name: '黑芝麻太后牛乳', price: 75 },
      { name: '鮮柳橙香綠 (僅冷飲)', price: 65 },
      { name: '鮮百香果綠 (僅冷飲)', price: 65 },
      { name: '鮮百香雙Q (僅冷飲)', price: 70 },
      { name: '冬檸冰粿飲 (無咖啡因/甜度固定/僅冷飲)', price: 60 },
      { name: '烏龍冰粿奶茶 (僅冷飲)', price: 60 },
      { name: '珍珠冰粿奶茶 (僅冷飲)', price: 60 },
      { name: '冰淇淋紅茶 (僅冷飲)', price: 55 },
      { name: '凍香冰淇淋紅茶 (僅冷飲)', price: 60 },
      { name: '冰淇淋奶茶 (僅冷飲)', price: 65 },
      { name: '凍香冰淇淋奶茶 (僅冷飲)', price: 70 },
      { name: '海鹽奶蓋紅茶 (僅冷飲)', price: 60 },
      { name: '烤糖奶蓋紅 (僅冷飲)', price: 70 }
    ]
  },
  {
    name: '烏弄（中北部）', tag: '純茶推薦', star: '4.7',
    menu: [
      { name: '手採阿里山金萱 ★招牌', price: 50 },
      { name: '名間鄉冬片仔 ★招牌', price: 35 },
      { name: '台茶十八號・紅玉 ★招牌', price: 35 },
      { name: '碧螺春・綠', price: 35 },
      { name: '金萱烏龍', price: 35 },
      { name: '冬露冬片仔 (固定甜) ★招牌', price: 45 },
      { name: '杏仁凍冬片仔 ★招牌', price: 50 },
      { name: '春枝梅綠', price: 55 },
      { name: '養樂多綠茶', price: 60 },
      { name: '檸檬冬片仔 ★招牌', price: 60 },
      { name: '檸檬梅綠', price: 60 },
      { name: '柚香金萱 ★招牌', price: 65 },
      { name: '柚粒金萱', price: 75 },
      { name: '鮮橙冬片 ★招牌', price: 70 },
      { name: '桑莓紅玉', price: 70 },
      { name: '不苦蕎麥茶 (無咖啡因) ★招牌', price: 50 },
      { name: '蕎麥冬露 (無咖啡因/固定甜)', price: 60 },
      { name: '不苦蕎麥鮮奶 (無咖啡因) ★招牌', price: 70 },
      { name: '黃金菊花茶 (無咖啡因/3-11月) ★招牌', price: 50 },
      { name: '菊花冬露 (無咖啡因/固定甜)', price: 60 },
      { name: '抱抱冬瓜露 (無咖啡因/固定甜)', price: 35 },
      { name: '檸檬冬露 (無咖啡因/固定甜)', price: 55 },
      { name: '黑糖鮮奶珍珠 (無咖啡因/固定甜)', priceM: 70, priceL: 90 },
      { name: '桑莓鮮奶 (無咖啡因)', priceM: 75, priceL: 95 },
      { name: '玉霞紅茶拿鐵 ★招牌', priceM: 55, priceL: 70 },
      { name: '金萱烏龍拿鐵 ★招牌', priceM: 55, priceL: 70 },
      { name: '珍珠紅茶拿鐵', priceM: 55, priceL: 70 },
      { name: '杏仁凍紅茶拿鐵 ★招牌', priceM: 60, priceL: 75 },
      { name: '金糖粿紅茶拿鐵 ★招牌', priceM: 60, priceL: 75 },
      { name: '玉霞醇奶茶 ★招牌', priceM: 40, priceL: 55 },
      { name: '珍珠醇奶茶', priceM: 40, priceL: 55 },
      { name: '杏仁凍醇奶茶', priceM: 45, priceL: 60 },
      { name: '金糖粿醇奶茶 ★招牌', priceM: 45, priceL: 60 },
      { name: '金萱烏龍朵朵 ★招牌', price: 60 },
      { name: '紅玉朵朵 ★招牌', price: 60 },
      { name: '可可脆片莎莎 (冰沙/固定甜)', price: 110 },
      { name: '可可脆片朵朵 (冰沙/固定甜) ★招牌', price: 120 },
      { name: '大人的可可拿鐵 (固定甜) ★招牌', priceM: 80, priceL: 95 }
    ]
  },
  {
    name: '再睡5分鐘（中部）', tag: '濃醇鮮奶', star: '4.7',
    menu: [
      { name: '棉被日安紅 (僅冷飲)', price: 75 },
      { name: '棉被午茉綠 (僅冷飲) ★招牌', price: 75 },
      { name: '棉被四季金萱 (僅冷飲)', price: 75 },
      { name: '棉被深焙烏龍 (僅冷飲)', price: 75 },
      { name: '棉被熟八蕎麥 (僅冷飲)', price: 80 },
      { name: '日安紅', price: 40 },
      { name: '午茉綠', price: 40 },
      { name: '四季金萱 ★招牌', price: 40 },
      { name: '金萱午茉', price: 40 },
      { name: '深焙烏龍', price: 40 },
      { name: '熟八蕎麥 (無咖啡因)', price: 45 },
      { name: '檸檬日安 (僅冷飲)', price: 60 },
      { name: '檸檬午茉 (僅冷飲)', price: 60 },
      { name: '檸檬金萱 (僅冷飲)', price: 60 },
      { name: '四季桃氣 (僅冷飲)', price: 70 },
      { name: '富士令果 (僅冷飲)', price: 75 },
      { name: '果然桃氣 (僅冷飲) ★招牌', price: 80 },
      { name: '柚紅柚綠 (僅冷飲)', price: 75 },
      { name: '黑糖珍珠厚奶 (甜度固定) ★招牌', price: 75 },
      { name: '嫩仙草厚奶 (僅冷飲/甜度固定)', price: 85 },
      { name: '香芋啵啵厚奶 (甜度固定)', price: 95 },
      { name: '黑糖珍珠啵啵厚奶 (甜度固定)', price: 95 },
      { name: '日安紅奶茶 ★招牌', price: 55 },
      { name: '午茉綠奶茶', price: 55 },
      { name: '四季金萱奶茶', price: 55 },
      { name: '深焙烏龍奶茶', price: 55 },
      { name: '熟八蕎麥奶茶', price: 60 },
      { name: '檸檬梅梅 (僅冷飲)', price: 25 },
      { name: '午茉多多 (僅冷飲)', price: 55 },
      { name: '金萱多多 (僅冷飲) ★招牌', price: 55 },
      { name: '桃氣多多 (僅冷飲)', price: 75 },
      { name: '富士令果多多 (僅冷飲)', price: 80 },
      { name: '小咖喝飽飽 (僅冷飲/甜度冰量固定)', price: 80 },
      { name: '葡萄沙沙 (僅冷飲) ★招牌', price: 85 },
      { name: '日安紅歐蕾', price: 75 },
      { name: '午茉綠歐蕾', price: 75 },
      { name: '四季金萱歐蕾', price: 75 },
      { name: '深焙烏龍歐蕾 ★招牌', price: 75 },
      { name: '熟八蕎麥歐蕾', price: 80 }
    ]
  },
  {
    name: '麻古茶坊（中部）', tag: '果茶與特調', star: '4.8',
    menu: [
      { name: '絨絨芋泥鮮奶 (僅M杯/無咖啡因) ★招牌', priceM: 80, priceL: 80 },
      { name: '芋泥波波鮮奶 2.0 (僅M杯/無咖啡因) ★招牌', priceM: 70, priceL: 70 },
      { name: '濃厚芋泥鮮奶 (僅M杯/無咖啡因) ★招牌', priceM: 70, priceL: 70 },
      { name: '芝芝葡萄果粒 (僅冷飲) ★招牌', price: 95 },
      { name: '葡萄果粒波波 (僅冷飲) ★招牌', price: 95 },
      { name: '酪梨草莓甘露 (僅冷飲)', price: 95 },
      { name: '芝芝草莓果粒 (僅冷飲)', price: 95 },
      { name: '草莓果粒波波 (僅冷飲)', price: 95 },
      { name: '蕃茄梅蜜 (僅冷飲/無咖啡因)', price: 75 },
      { name: '蕃茄梅蜜 (瓶)', price: 105 },
      { name: '楊枝甘露 2.0 (僅冷飲)', price: 90 },
      { name: '芝芝芒果果粒 (僅冷飲)', price: 95 },
      { name: '芒果果粒波波 (僅冷飲)', price: 90 },
      { name: '酪梨芒果甘露 (僅冷飲)', price: 90 },
      { name: '香橙果粒茶 (僅冷飲) ★招牌', price: 75 },
      { name: '香橙果粒茶 (瓶)', price: 105 },
      { name: '柳橙果粒茶 (僅冷飲) ★招牌', price: 70 },
      { name: '柳橙果粒茶 (瓶)', price: 100 },
      { name: '葡萄柚果粒茶 (僅冷飲) ★招牌', price: 75 },
      { name: '葡萄柚果粒茶 (瓶)', price: 105 },
      { name: '葡萄柚果粒蜜茶 (僅冷飲) ★招牌', price: 70 },
      { name: '葡萄柚果粒蜜茶 (瓶)', price: 100 },
      { name: '柳橙芒果果粒茶 (僅冷飲) ★招牌', price: 80 },
      { name: '高山金萱茶 ★招牌', price: 30 },
      { name: '高山金萱茶 (瓶)', price: 45 },
      { name: '粉粿金萱 (僅冷飲) ★招牌', price: 40 },
      { name: '粉粿金萱 (瓶)', price: 55 },
      { name: '金萱雙Q (僅冷飲) ★招牌', price: 40 },
      { name: '金萱雙Q (瓶)', price: 55 },
      { name: '紅萱烏龍 ★招牌', price: 35 },
      { name: '紅萱烏龍 (瓶)', price: 50 },
      { name: '翡翠綠茶 ★招牌', price: 30 },
      { name: '翡翠綠茶 (瓶)', price: 45 },
      { name: '錫蘭紅茶', price: 30 },
      { name: '錫蘭紅茶 (瓶)', price: 45 },
      { name: '文山青茶', price: 30 },
      { name: '文山青茶 (瓶)', price: 45 },
      { name: '古早味紅茶', price: 30 },
      { name: '古早味紅茶 (瓶)', price: 45 },
      { name: '錫蘭奶茶 ★招牌', price: 50 },
      { name: '錫蘭奶茶 (瓶)', price: 75 },
      { name: '鐵觀音奶茶 ★招牌', price: 50 },
      { name: '鐵觀音奶茶 (瓶)', price: 75 },
      { name: '波霸奶茶 ★招牌', price: 50 },
      { name: '波霸奶茶 (瓶)', price: 75 },
      { name: '梅子冰茶 (無咖啡因) ★招牌', price: 35 },
      { name: '梅子冰茶 (瓶)', price: 50 },
      { name: '梅子綠茶 (僅冷飲) ★招牌', price: 50 },
      { name: '養樂多綠茶 (僅冷飲) ★招牌', price: 50 },
      { name: '養樂多綠茶 (瓶)', price: 80 },
      { name: '橙香紅萱 (僅冷飲) ★招牌', price: 65 },
      { name: '橙香紅萱 (瓶)', price: 95 },
      { name: '柚香紅萱 (僅冷飲) ★招牌', price: 70 },
      { name: '柚香紅萱 (瓶)', price: 100 },
      { name: '百香雙Q果 (僅冷飲) ★招牌', price: 60 },
      { name: '百香雙Q果 (瓶)', price: 80 },
      { name: '百香綠茶 (僅冷飲)', price: 55 },
      { name: '百香綠茶 (瓶)', price: 75 },
      { name: '翡翠檸檬 (僅冷飲) ★招牌', price: 60 },
      { name: '翡翠檸檬 (瓶)', price: 90 },
      { name: '蜂蜜檸檬 (僅冷飲) ★招牌', price: 65 },
      { name: '柚香翡翠 (僅冷飲) ★招牌', price: 65 },
      { name: '柚香翡翠 (瓶)', price: 95 },
      { name: '芝芝金萱 (僅冷飲)', price: 50 },
      { name: '芝芝金萱雙Q (僅冷飲) ★招牌', price: 60 },
      { name: '開心果椰果水 (僅冷飲) ★招牌', price: 85 },
      { name: '開心果可可 (僅冷飲) ★招牌', price: 85 },
      { name: '蕎麥綠寶石 (無咖啡因) ★招牌', price: 40 },
      { name: '蕎麥綠寶石 (瓶)', price: 55 },
      { name: '粉粿紅茶拿鐵 (僅冷飲) ★招牌', price: 65 },
      { name: '粉粿紅茶拿鐵 (瓶)', price: 95 },
      { name: '紅茶拿鐵 ★招牌', price: 65 },
      { name: '紅茶拿鐵 (瓶)', price: 95 },
      { name: '鐵觀音拿鐵 ★招牌', price: 65 },
      { name: '鐵觀音拿鐵 (瓶)', price: 95 },
      { name: '波霸紅茶拿鐵 ★招牌', price: 65 },
      { name: '波霸紅茶拿鐵 (瓶)', price: 95 }
    ]
  },
  {
    name: '可不可（中部）', tag: '純茶推薦', star: '4.7',
    menu: [
      { name: '熟成紅茶 ★招牌', priceM: 30, priceL: 35 },
      { name: '麗春紅茶', priceM: 30, priceL: 35 },
      { name: '春芽綠茶', priceM: 30, priceL: 35 },
      { name: '胭脂紅茶 ★招牌', priceM: 40, priceL: 45 },
      { name: '雪花冷露 (無咖啡因)', priceM: 30, priceL: 35 },
      { name: '熟成冷露', priceM: 35, priceL: 40 },
      { name: '春芽冷露 ★招牌', priceM: 35, priceL: 40 },
      { name: '胭脂冷露', priceM: 40, priceL: 45 },
      { name: '檸檬冷露 (無咖啡因)', priceM: 45, priceL: 55 },
      { name: '熟檸紅茶', priceM: 40, priceL: 50 },
      { name: '春檸綠茶', priceM: 40, priceL: 50 },
      { name: '春梅冰茶 (無咖啡因) ★招牌', priceM: 45, priceL: 55 },
      { name: '太妃熟成', priceM: 45, priceL: 55 },
      { name: '金蜜熟成', priceM: 48, priceL: 58 },
      { name: '胭脂多多 (僅冷飲)', priceM: 50, priceL: 60 },
      { name: '輕纖穀奈茶 (無咖啡因) ★招牌', priceM: 35, priceL: 45 },
      { name: '穀奈冷露 (無咖啡因) ★招牌', priceM: 40, priceL: 50 },
      { name: '穀奈歐蕾 (無咖啡因) ★招牌', priceM: 59, priceL: 69 },
      { name: '金蜜檸檬 (無咖啡因)', priceM: 48, priceL: 58 },
      { name: '熟成奶茶', priceM: 45, priceL: 55 },
      { name: '春芽奶茶', priceM: 45, priceL: 55 },
      { name: '胭脂奶茶', priceM: 50, priceL: 60 },
      { name: '白玉奶茶', priceM: 50, priceL: 60 },
      { name: '熟成歐蕾', priceM: 55, priceL: 65 },
      { name: '冷露歐蕾 (無咖啡因)', priceM: 55, priceL: 65 },
      { name: '金蜜歐蕾', priceM: 60, priceL: 70 },
      { name: '胭脂歐蕾 ★招牌', priceM: 59, priceL: 69 },
      { name: '白玉歐蕾 ★招牌', priceM: 60, priceL: 70 },
      { name: '鴛鴦歐蕾', priceM: 60, priceL: 70 },
      { name: '熟成榛果歐蕾', priceM: 60, priceL: 70 },
      { name: '墨玉鴛鴦歐蕾 (僅冷飲)', priceM: 70, priceL: 80 },
      { name: '雪藏紅茶 (僅冷飲/僅L杯)', price: 60 },
      { name: '雪藏奶茶 (僅冷飲/僅L杯)', price: 69 },
      { name: '咖啡雪藏胭脂 (僅冷飲)', priceM: 65, priceL: 75 }
    ]
  },
  {
    name: '迷客夏（中部）', tag: '濃醇鮮奶', star: '4.8',
    menu: [
      { name: '娜杯太妃QQ (冷飲限定)', price: 60 },
      { name: '太妃烏龍拿鐵 ★招牌', price: 75 },
      { name: '太妃伯爵布朗拿鐵 ★招牌', price: 80 },
      { name: '太妃伯爵布朗拿鐵 (瓶)', price: 110 },
      { name: '太妃焙焙拿鐵', price: 85 },
      { name: '太妃焙焙拿鐵 (瓶)', price: 120 },
      { name: '京都極選抹茶', priceM: 60, priceL: 70 },
      { name: '京都極選抹茶鮮奶 (僅M杯) ★招牌', priceM: 100, priceL: 100 },
      { name: '靜岡焙焙鮮奶 ★招牌', priceM: 70, priceL: 90 },
      { name: '靜岡焙焙烏龍拿鐵', priceM: 65, priceL: 75 },
      { name: '伯爵可可拿鐵', priceM: 70, priceL: 80 },
      { name: '法芙娜可可鮮奶 ★招牌', priceM: 80, priceL: 100 },
      { name: '桂香原片青 ★招牌', price: 50 },
      { name: '桂香原片青 (瓶)', price: 70 },
      { name: '桂香青檸蜂蜜粉粿 (冷飲限定) ★招牌', price: 65 },
      { name: '柳丁綠茶 (冷飲限定) ★招牌', price: 65 },
      { name: '柳丁青茶 (冷飲限定) ★招牌', price: 65 },
      { name: '白甘蔗青茶 ★招牌', price: 70 },
      { name: '青檸香茶 (冷飲限定) ★招牌', price: 70 },
      { name: '蜂蜜檸檬晶凍 (冷飲限定)', price: 60 },
      { name: '香柚綠茶 (冷飲限定)', price: 60 },
      { name: '養樂多綠 (冷飲限定)', price: 55 },
      { name: '冬瓜青茶', price: 55 },
      { name: '冰萃柳丁 (冷飲限定)', price: 65 },
      { name: '娜杯紅茶 ★招牌', price: 40 },
      { name: '娜杯紅茶 (瓶)', price: 60 },
      { name: '伯爵紅茶 ★招牌', price: 35 },
      { name: '伯爵紅茶 (瓶)', price: 55 },
      { name: '大正紅茶 ★招牌', price: 35 },
      { name: '大正紅茶 (瓶)', price: 55 },
      { name: '原片初露青茶', price: 35 },
      { name: '原片初露青茶 (瓶)', price: 55 },
      { name: '茉莉原淬綠茶', price: 35 },
      { name: '茉莉原淬綠茶 (瓶)', price: 55 },
      { name: '琥珀高峰烏龍 ★招牌', price: 35 },
      { name: '琥珀高峰烏龍 (瓶)', price: 55 },
      { name: '桂香輕蕎麥 (無咖啡因)', price: 55 },
      { name: '桂香輕蕎麥 (瓶)', price: 75 },
      { name: '輕纖蕎麥茶 (無咖啡因) ★招牌', price: 45 },
      { name: '輕纖蕎麥茶 (瓶)', price: 65 },
      { name: '輕纖蕎麥拿鐵 (無咖啡因)', priceM: 65, priceL: 75 },
      { name: '輕纖蕎麥拿鐵 (瓶)', price: 105 },
      { name: '焙香決明大麥 (無咖啡因)', price: 35 },
      { name: '焙香決明大麥 (瓶)', price: 55 },
      { name: '焙香大麥拿鐵 (無咖啡因) ★招牌', priceM: 50, priceL: 60 },
      { name: '焙香大麥拿鐵 (瓶)', price: 85 },
      { name: '原鄉冬瓜茶 (無咖啡因)', price: 40 },
      { name: '冬瓜檸檬 (無咖啡因)', price: 55 },
      { name: '冬瓜麥茶 (無咖啡因)', price: 55 },
      { name: '娜杯紅茶拿鐵 ★招牌', priceM: 55, priceL: 65 },
      { name: '娜杯紅茶拿鐵 (瓶)', price: 95 },
      { name: '伯爵紅茶拿鐵', priceM: 50, priceL: 60 },
      { name: '伯爵紅茶拿鐵 (瓶)', price: 90 },
      { name: '大正紅茶拿鐵', priceM: 50, priceL: 60 },
      { name: '大正紅茶拿鐵 (瓶)', price: 90 },
      { name: '琥珀烏龍拿鐵 ★招牌', priceM: 50, priceL: 60 },
      { name: '琥珀烏龍拿鐵 (瓶)', price: 90 },
      { name: '茉香綠茶拿鐵', priceM: 50, priceL: 60 },
      { name: '茉香綠茶拿鐵 (瓶)', price: 90 },
      { name: '原片青茶拿鐵', priceM: 50, priceL: 60 },
      { name: '原片青茶拿鐵 (瓶)', price: 90 },
      { name: '珍珠伯爵紅茶拿鐵 ★招牌', priceM: 60, priceL: 70 },
      { name: '珍珠大正紅茶拿鐵 ★招牌', priceM: 60, priceL: 70 },
      { name: '珍珠娜杯紅茶拿鐵', priceM: 65, priceL: 75 },
      { name: '芋頭鮮奶 (無咖啡因) ★招牌', priceM: 65, priceL: 85 },
      { name: '珍珠鮮奶 (無咖啡因)', priceM: 65, priceL: 85 },
      { name: '手炒黑糖鮮奶 (無咖啡因) ★招牌', priceM: 65, priceL: 85 },
      { name: '嫩仙草凍奶 (無咖啡因)', priceM: 65, priceL: 85 },
      { name: '綠光純鮮奶家庭號', price: 169 }
    ]
  },
  {
    name: '龜記茗品（中部）', tag: '果茶與特調', star: '4.8',
    menu: [
      { name: '極品紅茶', price: 35 },
      { name: '翡翠綠茶', price: 35 },
      { name: '青四季春', price: 35 },
      { name: '三韻紅萱', price: 45 },
      { name: '三十三茶王 ★招牌', price: 45 },
      { name: '碎銀普洱茶', price: 45 },
      { name: '花沫烏龍 ★招牌', price: 45 },
      { name: '冬瓜茶王', price: 50 },
      { name: '阿源楊桃紅茶 ★招牌', price: 50 },
      { name: '阿源楊桃綠茶', price: 50 },
      { name: '冬瓜雷夢 (僅冷飲/無茶) ★招牌', price: 55 },
      { name: '楊桃雷夢 (僅冷飲)', price: 55 },
      { name: '梅好翡翠綠 (僅冷飲)', price: 60 },
      { name: '甘蔗四季春 (僅冷飲)', price: 60 },
      { name: '蜂蜜雷夢 (僅冷飲/無茶) ★招牌', price: 65 },
      { name: '梅好三韻紅凍飲 (僅冷飲)', price: 75 },
      { name: '極品奶茶', price: 55 },
      { name: '翡翠奶茶', price: 55 },
      { name: '茶王奶茶 ★招牌', price: 60 },
      { name: '碎銀普洱奶茶', price: 60 },
      { name: '珍珠奶茶', price: 65 },
      { name: '蜂蜜奶茶 (甜度固定) ★招牌', price: 65 },
      { name: '翡翠雷夢 (僅冷飲)', price: 60 },
      { name: '柳丁翡翠 (僅冷飲)', price: 65 },
      { name: '蘋果紅萱 ★招牌', price: 65 },
      { name: '紫葡三韻紅 (僅冷飲)', price: 65 },
      { name: '蜜桃烏龍 (僅冷飲)', price: 70 },
      { name: '紫葡蘆薈春 (僅冷飲)', price: 75 },
      { name: '紅柚翡翠 (僅冷飲) ★招牌', price: 79 },
      { name: '紅柚紫葡凍飲 (僅冷飲)', price: 80 },
      { name: '極品鮮乳茶', price: 65 },
      { name: '翡翠鮮乳茶', price: 65 },
      { name: '冬瓜鮮乳 (無茶)', price: 65 },
      { name: '龜記濃乳茶 ★招牌', price: 75 },
      { name: '茶王鮮乳茶', price: 75 },
      { name: '巧克鮮乳茶', price: 75 },
      { name: '碎銀普洱鮮乳 ★招牌', price: 75 },
      { name: '冷萃抹茶王 (僅冷飲) ★招牌', price: 65 },
      { name: '抹茶王鮮乳', price: 80 },
      { name: '抹茶燕麥乳 ★招牌', price: 90 }
    ]
  },
  {
    name: '茶湯會（中區）', tag: '濃醇鮮奶', star: '4.7',
    menu: [
      { name: '粉粿蕎麥四季春 (僅冷飲)', price: 60 },
      { name: '翡翠檸檬 (僅冷飲)', price: 65 },
      { name: '觀音拿鐵', price: 70 },
      { name: '珍珠觀音拿鐵', price: 70 },
      { name: '紅豆拿鐵', price: 75 },
      { name: '珍珠紅豆拿鐵', price: 75 },
      { name: '可可紅茶拿鐵 ★招牌', price: 80 },
      { name: '珍珠可可紅茶拿鐵 ★招牌', price: 80 },
      { name: '焙茶拿鐵 ★招牌', price: 85 },
      { name: '珍珠焙茶拿鐵 ★招牌', price: 85 },
      { name: '可可焙茶拿鐵 ★招牌', price: 85 },
      { name: '珍珠可可焙茶拿鐵 ★招牌', price: 85 },
      { name: '可可蜜柑觀音拿鐵 ★招牌', price: 85 },
      { name: '草莓翡翠珍珠奶綠 (僅冷飲)', price: 75 },
      { name: '草莓四季春拿鐵 (僅冷飲) ★招牌', price: 80 },
      { name: '特級翡翠綠', price: 40 },
      { name: '金桂茉莉', price: 55 },
      { name: '蜂蜜綠茶 (僅冷飲)', price: 60 },
      { name: '百香綠茶 (僅冷飲)', price: 60 },
      { name: '特級茉莉奶綠', price: 60 },
      { name: '珍珠茉莉奶綠', price: 60 },
      { name: '水果茶', price: 65 },
      { name: '翡翠拿鐵', price: 70 },
      { name: '珍珠翡翠拿鐵', price: 70 },
      { name: '四季春', price: 40 },
      { name: '珍珠四季春', price: 40 },
      { name: '碳燒鐵觀音', price: 40 },
      { name: '冬瓜鐵觀音', price: 50 },
      { name: '金桂觀音', price: 55 },
      { name: '鐵觀音奶茶', price: 60 },
      { name: '珍珠鐵觀音奶茶', price: 60 },
      { name: '冬瓜檸檬鐵觀音 (僅冷飲)', price: 60 },
      { name: '蜜柑鐵觀音 (僅冷飲)', price: 65 },
      { name: 'QQ檸檬四季春 (僅冷飲)', price: 70 },
      { name: '冬瓜觀音拿鐵', price: 70 },
      { name: '珍珠冬瓜觀音拿鐵', price: 70 },
      { name: '金桂觀音拿鐵', price: 75 },
      { name: '珍珠金桂觀音拿鐵', price: 75 },
      { name: '蜜柑寒天鐵觀音 (僅冷飲)', price: 75 },
      { name: '四季春蜂蜜拿鐵 ★招牌', price: 80 },
      { name: '珍珠四季春蜂蜜拿鐵 ★招牌', price: 80 },
      { name: '蔗香紅茶 (錫蘭烏瓦)', price: 35 },
      { name: '功夫紅茶', price: 40 },
      { name: '豆漿紅茶', price: 45 },
      { name: '豆漿奶茶', price: 55 },
      { name: '蔗香奶茶 (錫蘭烏瓦)', price: 60 },
      { name: '珍珠奶茶', price: 60 },
      { name: '錫蘭烏瓦檸檬紅茶', price: 65 },
      { name: '功夫茶拿鐵', price: 70 },
      { name: '珍珠功夫茶拿鐵', price: 70 },
      { name: '紅茶拿鐵', price: 70 },
      { name: '珍珠紅茶拿鐵', price: 70 },
      { name: '原味薑茶 (僅熱飲)', price: 75 },
      { name: '桂圓紅棗茶 (僅熱飲)', price: 75 },
      { name: '薑汁桂圓紅棗 (僅熱飲)', price: 80 },
      { name: '薑汁奶茶 (僅熱飲)', price: 85 },
      { name: '燕麥鐵觀音', price: 50 },
      { name: '燕麥紅茶', price: 50 },
      { name: '燕麥觀音拿鐵', price: 75 },
      { name: '燕麥紅茶拿鐵 ★招牌', price: 75 },
      { name: '普洱茶', price: 45 },
      { name: '普洱紅', price: 50 },
      { name: '普洱綠', price: 50 },
      { name: '普洱鐵', price: 50 },
      { name: '普洱拿鐵', price: 70 },
      { name: '珍珠普洱拿鐵', price: 70 },
      { name: '厚普洱奶茶 ★招牌', price: 75 },
      { name: '珍珠厚普洱奶茶 ★招牌', price: 75 },
      { name: '黃金蕎麥 (無茶)', price: 45 },
      { name: '蕎麥四季春', price: 50 },
      { name: '金桂蕎麥 (無茶)', price: 55 },
      { name: '檸檬冬瓜 (僅冷飲/無茶)', price: 60 },
      { name: '檸檬蜜 (僅冷飲/無茶)', price: 65 },
      { name: '拿鐵冬瓜 (僅冷飲/無茶)', price: 70 }
    ]
  },
  {
    name: '新井茶（中部）', tag: '果茶與特調', star: '4.8',
    menu: [
      { name: '冷泡高山烏龍 ★招牌', price: 30 },
      { name: '四季青茶 ★招牌', price: 35 },
      { name: '復刻紅茶', price: 30 },
      { name: '茉香綠茶', price: 30 },
      { name: '阿薩姆紅茶', price: 30 },
      { name: '黃金麥茶 (無咖啡因)', price: 30 },
      { name: '麥香紅茶', price: 30 },
      { name: '爽味茶 (無糖/微糖)', price: 30 },
      { name: '桂花青', price: 35 },
      { name: '仙草甘茶', price: 30 },
      { name: '話梅綠茶 ★招牌', price: 40 },
      { name: '蜜香綠茶', price: 45 },
      { name: '蜜香烏龍', price: 45 },
      { name: '蜜香桂花綠', price: 45 },
      { name: '桂花蜜 (無茶)', price: 45 },
      { name: '黑糖珍珠鮮奶 ★招牌', priceM: 55, priceL: 75 },
      { name: '黑糖鮮奶茶', priceM: 50, priceL: 60 },
      { name: '黑糖珍珠鮮奶茶', priceM: 55, priceL: 65 },
      { name: '黑糖炒糖鮮奶', priceM: 55, priceL: 75 },
      { name: '紅茶拿鐵 ★招牌', priceM: 45, priceL: 55 },
      { name: '珍珠紅茶拿鐵', priceM: 50, priceL: 60 },
      { name: '阿華田鮮奶', priceM: 55, priceL: 65 },
      { name: '巧克力鮮奶', priceM: 55, priceL: 65 },
      { name: '魔力鮮奶茶', priceM: 50, priceL: 60 },
      { name: '魔Q鮮奶茶 ★招牌', priceM: 50, priceL: 60 },
      { name: '冬瓜鮮奶', priceM: 45, priceL: 55 },
      { name: '鳳梨冰茶 (古法熬製) ★招牌', price: 55 },
      { name: '芭樂綠茶 ★招牌', price: 55 },
      { name: '芭樂檸檬 ★招牌', price: 60 },
      { name: '芭樂柳橙 ★招牌', price: 60 },
      { name: '脆梅綠茶 ★招牌', price: 55 },
      { name: '脆梅青茶 ★招牌', price: 55 },
      { name: '百香初戀綠 ★招牌', price: 55 },
      { name: '蘋果綠茶 (特價)', price: 50 },
      { name: '蘋果紅茶 (特價)', price: 50 },
      { name: '芒果青茶', price: 50 },
      { name: '芒果綠茶', price: 50 },
      { name: '鮮柳橙綠 ★招牌', price: 55 },
      { name: '鮮百香綠 ★招牌', price: 55 },
      { name: '鮮葡萄柚綠', price: 55 },
      { name: '鮮檸檬綠茶', price: 55 },
      { name: '鮮檸檬紅茶', price: 55 },
      { name: '石榴綠茶', price: 50 },
      { name: '石榴紅茶', price: 50 },
      { name: '水蜜桃綠茶', price: 50 },
      { name: '水蜜桃紅茶', price: 50 },
      { name: '甘蔗青茶 (埔里甘蔗) ★招牌', price: 55 },
      { name: '甘蔗檸檬 (埔里甘蔗) ★招牌', price: 60 },
      { name: '黑糖奶茶 ★招牌', price: 55 },
      { name: '微可奶茶', price: 50 },
      { name: '奶綠', price: 50 },
      { name: '奶青', price: 50 },
      { name: '冰淇淋紅茶', price: 45 },
      { name: '巧克力奶茶', price: 55 },
      { name: '阿華田', price: 55 },
      { name: '雙Q青茶 ★招牌', price: 45 },
      { name: '百香雙Q (含茶) ★招牌', price: 55 },
      { name: '芒果雙Q (含茶) ★招牌', price: 55 },
      { name: '黑糖珍奶 (珍珠+椰果) ★招牌', price: 60 },
      { name: '魔力奶茶 (珍珠+椰果/特價)', price: 55 },
      { name: '魔Q奶茶 (珍珠+椰果+布丁/特價) ★招牌', price: 55 },
      { name: '珍珠紅', price: 40 },
      { name: '珍珠奶茶', price: 55 },
      { name: '布丁奶茶 (特價)', price: 55 },
      { name: '招牌咖啡', priceM: 40, priceL: 55 },
      { name: '拿鐵咖啡', priceM: 50, priceL: 65 },
      { name: '摩卡可可', priceM: 50, priceL: 65 },
      { name: '黑浮冰咖啡 (僅L杯)', price: 55 },
      { name: '多多綠茶 ★招牌', price: 45 },
      { name: '葡萄柚多多 ★招牌', price: 50 },
      { name: '多多檸檬 ★招牌', price: 50 },
      { name: '柳橙多多', price: 50 },
      { name: '百香多多', price: 50 },
      { name: '檸檬羅勒子 ★招牌', price: 50 },
      { name: '百香羅勒子 ★招牌', price: 50 },
      { name: '檸檬愛玉', price: 50 },
      { name: '百香愛玉', price: 50 },
      { name: '蜜茶', price: 40 },
      { name: '水果茶', price: 50 },
      { name: '鮮桔茶 ★招牌', price: 50 },
      { name: '檸檬汁 ★招牌', price: 45 },
      { name: '檸檬話梅', price: 50 },
      { name: '金桔檸檬', price: 50 },
      { name: '蜜香檸檬', price: 55 },
      { name: '冬瓜珍珠 ★招牌', price: 45 },
      { name: '冬瓜綠茶', price: 35 },
      { name: '冬瓜青茶', price: 35 },
      { name: '冬瓜茶 (無茶)', price: 35 },
      { name: '冬瓜檸檬', price: 50 }
    ]
  },
]);
let favoriteDrinks = loadJson(STORAGE_KEYS.DRINK_FAVS, []);
let activeBrand = '';
let teaSearchOrders = loadJson(STORAGE_KEYS.DRINKS, []);

let currentCalendarDate = new Date();
let calendarData = loadJson(STORAGE_KEYS.CALENDAR, {});

function seedWashingtonHighSchool() {
  if (localStorage.getItem('zz_seeded_whs_v1')) return;
  const school = '華盛頓中學';
  const now = Date.now();
  const data = [
    {
      name: '華中 男冬褲', category: '褲子',
      sizes: {
        '24x38': 1, '25x38': 2, '25x40': 3, '26x38': 1, '26x40': 3, '27x38': 3, '27x40': 6,
        '28x40': 5, '29x40': 1, '29x42': 21, '29x44': 6, '30x40': 3, '30x42': 5, '30x44': 6,
        '32x38': 2, '32x40': 2, '32x42': 1, '32x44': 2, '33x40': 8, '33x42': 11, '34x40': 2,
        '34x44': 8, '35x40': 4, '35x42': 11, '36x42': 2, '36x44': 3, '40x40': 1, '40x42': 3,
        '42x40': 3, '42x42': 3, '44x40': 10, '44x44': 4, '46x40': 10, '46x42': 3, '47x42': 2,
        '48x40': 5, '50x40': 6
      }
    },
    {
      name: '華中 男夏褲', category: '褲子',
      sizes: {
        '24x38': 4, '25x38': 12, '25x40': 6, '26x38': 3, '26x40': 1, '27x40': 13, '27x42': 8,
        '28x38': 2, '28x40': 28, '28x42': 23, '29x40': 28, '29x42': 24, '29x44': 6, '30x38': 2,
        '30x40': 52, '30x42': 22, '30x44': 4, '31x38': 3, '31x40': 76, '31x42': 6, '32x38': 1,
        '32x40': 42, '32x42': 11, '32x44': 5, '33x38': 1, '33x40': 35, '33x42': 7, '34x40': 71,
        '34x42': 3, '34x44': 6, '34x46': 1, '35x40': 35, '35x42': 12, '36x40': 4, '36x42': 2,
        '36x44': 5, '37x40': 3, '37x42': 2, '38x40': 3, '38x42': 6, '40x40': 5, '40x42': 2,
        '42x40': 4, '42x42': 6, '44x40': 2, '44x44': 2, '46x40': 3, '46x44': 2, '47x42': 2,
        '48x40': 1, '50x42': 5, '52x42': 1
      }
    },
    {
      name: '華高 男長衫', category: '上衣',
      sizes: { '14½': 7, '15': 9, '15½': 20, '16': 15, '16½': 13, '17': 3, '17½': 6, '18½': 2, '19½': 2 }
    },
    {
      name: '華高 男短衫', category: '上衣',
      sizes: { '14½': 8, '15': 9, '15½': 5, '16': 21, '16½': 1, '17': 10, '17½': 12, '19½': 3 }
    },
    {
      name: '華國 男長衫', category: '上衣',
      sizes: { '13½': 1, '15': 7, '15½': 44, '16': 50 }
    },
    { name: '男運短衫', category: '上衣', sizes: { 'XS': 0 } },
    { name: '男運長衫', category: '上衣', sizes: { 'XS': 0 } },
    { name: '運外套', category: '外套', sizes: { 'XS': 0 } },
    { name: '女運短衫', category: '上衣', sizes: { 'XS': 0 } },
    { name: '女運長衫', category: '上衣', sizes: { 'XS': 0 } }
  ];

  for (const group of data) {
    for (const [sz, qty] of Object.entries(group.sizes)) {
      const exists = items.some((i) => i.school === school && i.name === group.name && i.size === sz);
      if (!exists) {
        items.push({
          id: generateId(),
          school,
          name: group.name,
          category: group.category,
          color: '',
          size: sz,
          quantity: qty,
          note: '',
          updatedAt: now,
          updatedBy: '匯入',
        });
      }
    }
  }
  saveJson(STORAGE_KEYS.ITEMS, items);
  localStorage.setItem('zz_seeded_whs_v1', '1');
}

function seedDamingHighSchool() {
  if (localStorage.getItem('zz_seeded_daming_v1')) return;
  const school = '大明高中';
  const now = Date.now();
  const data = [
    { name: '運茄克', category: '外套', sizes: { 'L': 8, 'XL': 13, '2L': 4, '3L': 2, '4L': 4, '5L': 15, '6L': 1 } },
    { name: '帽T', category: '外套', sizes: { 'XS': 1, 'XL': 10, '2L': 9, '3L': 9, '4L': 2, '5L': 5 } },
    { name: '背心', category: '上衣', sizes: { '34': 2, '36': 1, '38': 6, '40': 21, '42': 7, '48': 3, '50': 9, '52': 7 } },
    { name: '毛衣', category: '外套', sizes: { '34': 1, '36': 1, '38': 3, '40': 3, '42': 8, '44': 3, '48': 3, '50': 7, '52': 5 } },
    { name: '背心裙(女)', category: '洋裝', sizes: { '7': 1, '10': 4, '11': 1, '12': 1 } },
    { name: '男運短衫', category: '上衣', sizes: { 'XS': 4, 'S': 8, 'M': 18, 'L': 25, 'XL': 14, '3L': 15, '4L': 17, '5L': 12, '6L': 1 } },
    { name: '男運長衫', category: '上衣', sizes: { 'S': 6, 'M': 5, 'L': 6, 'XL': 14, '2L': 5, '3L': 7, '4L': 11, '5L': 17, '6L': 1 } },
    { name: '女運短衫', category: '上衣', sizes: { 'S': 20, 'M': 7, 'L': 7, '2L': 23, '3L': 3, '4L': 10, '5L': 4, '6L': 2 } },
    { name: '女運長衫', category: '上衣', sizes: { 'XS': 1, 'S': 8, 'M': 7, 'L': 9, 'XL': 3, '2L': 14, '3L': 4, '4L': 4, '5L': 7, '6L': 2, '60': 1 } },
    { name: '女短衫', category: '上衣', sizes: { '2S': 2, 'M': 2, 'XL': 10, '3L': 18, '4L': 12, '5L': 8, '6L': 9, '8L': 1 } },
    { name: '女長衫', category: '上衣', sizes: { 'S': 3, 'M': 3, 'L': 13, 'XL': 16, '2L': 15, '4L': 11, '5L': 6, '6L': 5, '8L': 3 } },
    { name: '女夏裙', category: '裙子', sizes: { '24.25x22': 2, '28.29x22': 7, '30.31x22': 20, '32.33x22': 4, '34.35x22': 6, '36.37x23': 5, '43.44x23': 3, '44.45x22': 1 } },
    { name: '女冬褲', category: '褲子', sizes: { '22.23x38': 3, '24.25x40': 9, '26.27x40': 6, '28.29x40': 6, '28.29x42': 3, '30.31x40': 5, '32.33x40': 5, '34.35x40': 4, '36.37x40': 5, '38.40x40': 3, '41.42x40': 2 } },
    { name: '男夏褲', category: '褲子', sizes: { '28x38': 1, '30x38': 2, '34x38': 2, '36x38': 4, '43x38': 2, '46x38': 2, '28x40': 1, '29x40': 2, '30x40': 3, '31x40': 6, '32x40': 8, '33x40': 12, '35x40': 2, '36x40': 4, '38x40': 3, '39x40': 1, '40x40': 8, '42x40': 7, '44x40': 3, '46x40': 3, '28x42': 1, '29x42': 8, '30x42': 1, '32x42': 7, '33x42': 10, '35x42': 1, '36x42': 2, '38x42': 2, '40x42': 5, '42x42': 3, '46x42': 5, '30x44': 2, '31x44': 2, '32x44': 3, '35x44': 2, '44x44': 1 } },
    { name: '男冬褲', category: '褲子', sizes: { '25x40': 1, '30x40': 3, '31x40': 21, '33x40': 5, '34x40': 1, '35x40': 1, '36x40': 9, '38x40': 3, '40x40': 7, '42x40': 9, '44x40': 3, '46x40': 8, '29x42': 2, '35x42': 5, '37x42': 2, '38x42': 6, '40x42': 8, '42x42': 5, '48x42': 5, '29x44': 1, '31x44': 2, '33x44': 4 } },
    { name: '運短褲', category: '褲子', sizes: { 'M*20': 14, 'M*22': 10, 'L*20': 14, 'L*22': 19, 'XL*22': 3, '2L*22': 18, '3L': 15, '4L': 7, '5L': 8 } },
    { name: '運夏長褲', category: '褲子', sizes: { 'S*39': 1, 'M*40': 9, 'L*40': 5, 'L*42': 10, '2L*42': 5, '4L*42': 6, '5L*42': 9, '6L*41': 3, '6L*42': 2 } },
    { name: '運冬褲', category: '褲子', sizes: { 'S*39': 1, 'M*40': 5, 'M*42': 5, 'L*40': 5, 'L*42': 3, 'L*44': 3, 'XL*40': 4, 'XL*42': 2, '2L*40': 10, '2L*42': 6, '2L*44': 2, '3L*41': 3, '3L*42': 5, '4L*40': 2, '4L*41': 1, '4L*42': 7, '5L*42': 5 } }
  ];

  // Remove empty collar-size placeholders for 女短衫/女長衫 on 大明高中 if previously seeded
  items = items.filter((i) => !(i.school === school && (i.name === '女短衫' || i.name === '女長衫') && i.quantity === 0 && COLLAR_SIZES.includes(i.size)));

  const existingSet = new Set(items.map((i) => `${i.school}|||${i.name}|||${i.size}`));
  for (const group of data) {
    for (const [sz, qty] of Object.entries(group.sizes)) {
      const key = `${school}|||${group.name}|||${sz}`;
      if (!existingSet.has(key)) {
        existingSet.add(key);
        items.push({
          id: generateId(),
          school,
          name: group.name,
          category: group.category,
          color: '',
          size: sz,
          quantity: qty,
          note: '',
          updatedAt: now,
          updatedBy: '匯入',
        });
      }
    }
  }
  saveJson(STORAGE_KEYS.ITEMS, items);
  localStorage.setItem('zz_seeded_daming_v1', '1');
}

function seedAllSchoolsUniformSizes() {
  if (localStorage.getItem('zz_seeded_uniforms_v2')) return;
  const now = Date.now();
  const uniformStyles = ['男長衫', '男短衫', '女長衫', '女短衫'];
  const existingSet = new Set(items.map((i) => `${i.school}|||${i.name}|||${i.size}`));

  for (const school of getAllSchools()) {
    for (const styleName of uniformStyles) {
      // Skip duplicating male shirts on 華盛頓中學 since it already has 華高/華國 男長衫/短衫
      if (school === '華盛頓中學' && (styleName === '男長衫' || styleName === '男短衫')) continue;
      // Skip duplicating female shirts on 大明高中 since it already has 女短衫/女長衫 (2S~8L)
      if (school === '大明高中' && (styleName === '女短衫' || styleName === '女長衫')) continue;
      for (const sz of COLLAR_SIZES) {
        const key = `${school}|||${styleName}|||${sz}`;
        if (!existingSet.has(key)) {
          existingSet.add(key);
          items.push({
            id: generateId(),
            school,
            name: styleName,
            category: '上衣',
            color: '',
            size: sz,
            quantity: 0,
            note: '',
            updatedAt: now,
            updatedBy: '預設',
          });
        }
      }
    }
  }
  saveJson(STORAGE_KEYS.ITEMS, items);
  localStorage.setItem('zz_seeded_uniforms_v2', '1');
}

let deferredPwaPrompt = null;

function updateNetworkBadge() {
  const badge = document.getElementById('networkStatusBadge');
  if (!badge) return;
  if (navigator.onLine) {
    badge.className = 'inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold';
    badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>線上・離線可用</span>';
  } else {
    badge.className = 'inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 border border-amber-300 px-2.5 py-1 rounded-full text-[11px] font-bold';
    badge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>離線模式（本機儲存）</span>';
  }
}

window.addEventListener('online', () => {
  updateNetworkBadge();
  showToast('已恢復網路連線');
});
window.addEventListener('offline', () => {
  updateNetworkBadge();
  showToast('目前為離線模式，資料仍會安全儲存在本機');
});

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPwaPrompt = e;
  const btn = document.getElementById('btnInstallPwa');
  if (btn) {
    btn.hidden = false;
    btn.classList.remove('hidden');
  }
});

window.addEventListener('appinstalled', () => {
  deferredPwaPrompt = null;
  const btn = document.getElementById('btnInstallPwa');
  if (btn) {
    btn.hidden = true;
    btn.classList.add('hidden');
  }
  showToast('已安裝至主畫面！');
});

// ================= 登入 / 登出 & 分頁 =================
window.onload = function () {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showToast('系統已更新至最新版本');
            }
          });
        }
      });
    }).catch(() => {});
  }
  updateNetworkBadge();
  const installBtn = document.getElementById('btnInstallPwa');
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPwaPrompt) return;
      deferredPwaPrompt.prompt();
      const { outcome } = await deferredPwaPrompt.userChoice;
      if (outcome === 'accepted') showToast('正在安裝 App...');
      deferredPwaPrompt = null;
      installBtn.hidden = true;
      installBtn.classList.add('hidden');
    });
  }
  seedWashingtonHighSchool();
  seedDamingHighSchool();
  seedAllSchoolsUniformSizes();
  const savedUser = localStorage.getItem('zz_username');
  const savedRole = localStorage.getItem('zz_role');
  if (savedUser) document.getElementById('username').value = savedUser;
  if (savedRole) document.getElementById('role').value = savedRole;
  bindInventoryEvents();
};

window.login = function () {
  const nameField = document.getElementById('username').value.trim();
  const roleField = document.getElementById('role').value;
  if (!nameField) {
    alert('請填入您的姓名再行登入！');
    return;
  }
  currentUser = nameField;
  currentRole = roleField;
  localStorage.setItem('zz_username', currentUser);
  localStorage.setItem('zz_role', currentRole);

  document.getElementById('display-user').innerText = currentUser;
  document.getElementById('display-role').innerText = currentRole;
  document.getElementById('meal-register-user').value = currentUser;
  document.getElementById('login-page').classList.add('hidden');
  document.getElementById('main-system').classList.remove('hidden');

  renderSchoolDropdown();
  renderInventoryMatrix();
  renderStocktakeLogs();
  initializeRestaurantLists();
  renderMealTable();
  renderTeaSearchBrands(teaSearchBrandDatabase);
  if (!activeBrand && teaSearchBrandDatabase.length > 0) {
    window.selectDrinkBrand(teaSearchBrandDatabase[0].name);
  }
  renderDrinkFavorites();
  renderDrinkGroupTable();
  renderCalendar();
};

window.logout = function () {
  if (confirm('確定要登出系統嗎？')) {
    document.getElementById('login-page').classList.remove('hidden');
    document.getElementById('main-system').classList.add('hidden');
  }
};

window.switchTab = function (tabName) {
  ['inventory', 'stocktake', 'meal', 'drinks', 'calendar'].forEach((t) => {
    const page = document.getElementById(`page-${t}`);
    page.classList.add('hidden');
    page.classList.remove('page-enter');
    document.getElementById(`btn-${t}`).classList.remove('active-tab');
  });
  const activePage = document.getElementById(`page-${tabName}`);
  activePage.classList.remove('hidden');
  void activePage.offsetWidth;
  activePage.classList.add('page-enter');
  document.getElementById(`btn-${tabName}`).classList.add('active-tab');
  if (tabName === 'inventory') renderInventoryMatrix();
  if (tabName === 'stocktake') renderStocktakeLogs();
  if (tabName === 'calendar') renderCalendar();
};

// ================= 1. 分校盤點表格（矩陣版） =================
function getAllSchools() {
  const set = new Set([...DEFAULT_SCHOOLS, ...customSchools]);
  items.forEach((it) => { if (it.school) set.add(it.school); });
  return Array.from(set);
}

function renderSchoolDropdown() {
  const sel = document.getElementById('inv-school-select');
  const schools = getAllSchools();
  sel.innerHTML = `<option value="ALL">📊 全部學校總覽</option>` +
    schools.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
  if (selectedSchool !== 'ALL' && !schools.includes(selectedSchool)) {
    selectedSchool = schools[0];
  }
  sel.value = selectedSchool;
}

function getScopedItems() {
  const q = invSearch.trim().toLowerCase();
  return items.filter((it) => {
    if (selectedSchool !== 'ALL' && it.school !== selectedSchool) return false;
    if (!q) return true;
    return [it.school, it.name, it.color, it.category, it.note].some((f) =>
      String(f || '').toLowerCase().includes(q)
    );
  });
}

function getMatrixGroups(list) {
  const map = new Map();
  let baseCols = STANDARD_SIZES;
  if (matrixSizeSet === 'num') baseCols = NUMERIC_SIZES;
  else if (matrixSizeSet === 'collar') baseCols = COLLAR_SIZES;
  else if (matrixSizeSet === 'both') baseCols = [...STANDARD_SIZES, ...NUMERIC_SIZES, ...COLLAR_SIZES];
  else if (matrixSizeSet === 'used') baseCols = [];
  const colSet = new Set(matrixSizeSet === 'used' ? [] : [...baseCols, ...customSizes]);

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
        category: it.category || '上衣',
        color,
        note: it.note || '',
        sizeItems: {},
        totalQty: 0,
      });
    }
    const g = map.get(key);
    const sz = (it.size || 'Free').trim();
    if (matrixSizeSet === 'used') {
      if ((Number(it.quantity) || 0) > 0) colSet.add(sz);
    } else if (!STANDARD_SIZES.includes(sz) && !NUMERIC_SIZES.includes(sz) && !COLLAR_SIZES.includes(sz)) {
      colSet.add(sz);
    }
    g.sizeItems[sz] = it;
    g.totalQty += Number(it.quantity) || 0;
    if (!g.note && it.note) g.note = it.note;
  }

  return { groups: Array.from(map.values()), columns: Array.from(colSet) };
}

function renderSizeSetButtons() {
  const map = {
    alpha: 'btnSizeSetAlpha',
    num: 'btnSizeSetNum',
    collar: 'btnSizeSetCollar',
    used: 'btnSizeSetUsed',
    both: 'btnSizeSetBoth',
  };
  Object.entries(map).forEach(([mode, id]) => {
    const btn = document.getElementById(id);
    if (matrixSizeSet === mode) {
      btn.className = 'px-2.5 py-1 text-xs font-bold rounded-md bg-indigo-600 text-white';
    } else {
      btn.className = 'px-2.5 py-1 text-xs font-bold rounded-md text-slate-600 hover:bg-slate-100';
    }
  });
  localStorage.setItem('clothing_matrix_size_set', matrixSizeSet);
}

function getDefaultRocDate() {
  const d = new Date();
  return `${d.getFullYear() - 1911} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
}

window.setSheetStyle = function (styleNum) {
  sheetStyle = styleNum;
  localStorage.setItem('zz_sheet_style_v1', String(styleNum));
  renderInventoryMatrix();
};

window.setPrintOrientation = function (orient) {
  printOrientation = orient;
  const btnL = document.getElementById('btnPrintLandscape');
  const btnP = document.getElementById('btnPrintPortrait');
  btnL.className = orient === 'landscape'
    ? 'px-2 py-1 text-[11px] font-bold rounded bg-orange-500 text-white'
    : 'px-2 py-1 text-[11px] font-bold rounded text-slate-600';
  btnP.className = orient === 'portrait'
    ? 'px-2 py-1 text-[11px] font-bold rounded bg-orange-500 text-white'
    : 'px-2 py-1 text-[11px] font-bold rounded text-slate-600';
};

window.printInventorySheet = function () {
  let styleEl = document.getElementById('dynamicPrintPageStyle');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'dynamicPrintPageStyle';
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: A4 ${printOrientation}; margin: 8mm; } }`;
  window.print();
};

function renderSheetStyleCards() {
  const names = {
    1: '樣式一：學校貨品盤點表【款式直欄盤點表】',
    2: '樣式二：學校貨品盤點表【長褲單碼矩陣表】',
    3: '樣式三：學校貨品盤點表【長褲雙碼區間矩陣表】',
    4: '樣式四：學校貨品盤點表【長褲腰圍空白矩陣表】',
  };
  [1, 2, 3, 4].forEach((n) => {
    const btn = document.getElementById(`btnSheetStyle${n}`);
    if (!btn) return;
    btn.className = sheetStyle === n
      ? 'sheet-style-card text-left p-3 rounded-xl border-2 border-orange-500 bg-orange-50/40 transition'
      : 'sheet-style-card text-left p-3 rounded-xl border border-slate-200 hover:border-orange-300 bg-white transition';
  });
  document.getElementById('sheetStyleStatus').innerText = names[sheetStyle] || names[1];
  document.getElementById('quickAddForm').classList.toggle('hidden', sheetStyle !== 1);
  document.getElementById('verticalBoardView').classList.toggle('hidden', sheetStyle !== 1);
  document.getElementById('pantsMatrixWrap').classList.toggle('hidden', sheetStyle === 1);
}

function getPantsMatrixConfig(styleNum) {
  if (styleNum === 2) {
    const waists = [];
    for (let w = 24; w <= 40; w++) waists.push(String(w));
    ['42', '44', '46', '48', '50', '52', '54'].forEach((w) => waists.push(w));
    for (let i = 0; i < 4; i++) waists.push(customWaistHeaders[`2_${i}`] || '');
    return { waists, lengths: ['36', '38', '40', '42', '44', '46'], editableHeaders: false };
  }
  if (styleNum === 3) {
    const waists = [
      '20-21', '22-23', '24-25', '26-27', '28-29', '30-31', '32-33', '34-35',
      '36-37', '38-40', '41-42', '43-44', '45-46', '47-48', '49-50', '51-52'
    ];
    for (let i = 0; i < 4; i++) waists.push(customWaistHeaders[`3_${i}`] || '');
    return { waists, lengths: ['36', '38', '40', '42', '44'], editableHeaders: false };
  }
  const waists = Array.from({ length: 16 }, (_, i) => customWaistHeaders[`4_${i}`] || '');
  const lengths = Array.from({ length: 5 }, (_, i) => customLenHeaders[`4_${i}`] || '');
  return { waists, lengths, editableHeaders: true };
}

function findPantsCellItem(school, prodName, waist, len) {
  if (!waist || !len) return null;
  const dotWaist = waist.replace('-', '.');
  const candidates = [`${waist}x${len}`, `${dotWaist}x${len}`, `${waist}X${len}`, `${dotWaist}X${len}`];
  return items.find((i) => (school === 'ALL' || i.school === school) && i.name === prodName && candidates.includes(String(i.size || '').trim()));
}

function renderPantsMatrix(styleNum) {
  const table = document.getElementById('pantsMatrixTable');
  const { waists, lengths, editableHeaders } = getPantsMatrixConfig(styleNum);
  const prodName = document.getElementById('sheetProductInput').value.trim();

  const headerCells = waists.map((w, idx) => {
    const isCustomSlot = editableHeaders || idx >= (styleNum === 2 ? 24 : 16);
    if (isCustomSlot) {
      const key = `${styleNum}_${editableHeaders ? idx : idx - (styleNum === 2 ? 24 : 16)}`;
      return `<th class="border border-slate-900 bg-slate-100 p-0.5 min-w-[44px]"><input type="text" class="pm-waist-hdr w-full text-center text-[11px] font-bold bg-transparent outline-none" data-wh-key="${key}" value="${escapeHtml(w)}" placeholder="腰圍" /></th>`;
    }
    return `<th class="border border-slate-900 bg-slate-100 px-1 py-1.5 text-center font-bold min-w-[38px]">${escapeHtml(w)}</th>`;
  }).join('');

  let grandTotal = 0;
  const rowsHtml = lengths.map((len, rIdx) => {
    let rowSum = 0;
    const cells = waists.map((w, cIdx) => {
      const it = prodName ? findPantsCellItem(selectedSchool, prodName, w, len) : null;
      const q = it ? (Number(it.quantity) || 0) : 0;
      rowSum += q;
      return `
        <td class="border border-slate-900 p-0 text-center">
          <input type="number" min="0" inputmode="numeric"
            class="pm-qty-input w-full h-8 text-center text-xs font-bold outline-none ${q > 0 ? 'bg-indigo-50 text-indigo-800' : 'bg-white text-slate-700'}"
            data-w="${escapeHtml(w)}"
            data-l="${escapeHtml(len)}"
            data-r="${rIdx}"
            data-c="${cIdx}"
            value="${q > 0 ? q : ''}"
            placeholder="" />
        </td>
      `;
    }).join('');
    grandTotal += rowSum;

    const lenCell = editableHeaders
      ? `<td class="border border-slate-900 bg-slate-100 p-0.5 min-w-[54px]"><input type="text" class="pm-len-hdr w-full text-center text-[11px] font-bold bg-transparent outline-none" data-lh-key="4_${rIdx}" value="${escapeHtml(len)}" placeholder="褲長" /></td>`
      : `<td class="border border-slate-900 bg-slate-100 px-2 py-1.5 text-center font-extrabold">${escapeHtml(len)}</td>`;

    return `
      <tr>
        ${lenCell}
        ${cells}
        <td class="border border-slate-900 bg-slate-50 px-2 py-1.5 text-center font-extrabold text-indigo-700">${rowSum}</td>
      </tr>
    `;
  }).join('');

  table.innerHTML = `
    <thead>
      <tr>
        <th class="border border-slate-900 bg-slate-200 px-2 py-1.5 text-center font-extrabold min-w-[58px]">褲長\\腰圍</th>
        ${headerCells}
        <th class="border border-slate-900 bg-slate-200 px-2 py-1.5 text-center font-extrabold min-w-[52px]">小計</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  `;
  return grandTotal;
}

function parseSizeSortKey(sz) {
  const s = String(sz).trim();
  const alphaOrder = ['2S', 'XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', '9L', 'Free'];
  const stdIdx = alphaOrder.indexOf(s);
  if (stdIdx >= 0) return { group: 0, val: stdIdx * 100, raw: s };

  // Handle S*39, M*40, 2L*42, L*20 etc.
  const starMatch = s.match(/^(2S|XS|S|M|L|XL|[2-9]L)\*(\d+)$/i);
  if (starMatch) {
    const baseIdx = alphaOrder.indexOf(starMatch[1].toUpperCase());
    if (baseIdx >= 0) return { group: 0, val: baseIdx * 100 + parseInt(starMatch[2], 10), raw: s };
  }

  const clean = s.replace('½', '.5');
  const wxL = clean.match(/^(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)$/);
  if (wxL) {
    return { group: 1, val: parseFloat(wxL[1]) * 1000 + parseFloat(wxL[2]), raw: s };
  }
  const num = parseFloat(clean);
  if (!isNaN(num) && /^\d+(?:\.\d+)?$/.test(clean)) {
    return { group: 1, val: num, raw: s };
  }
  return { group: 2, val: 0, raw: s };
}

function compareSizes(a, b) {
  const ka = parseSizeSortKey(a);
  const kb = parseSizeSortKey(b);
  if (ka.group !== kb.group) return ka.group - kb.group;
  if (ka.val !== kb.val) return ka.val - kb.val;
  return ka.raw.localeCompare(kb.raw, 'zh-Hant');
}

function getInferredSizeKeys(g) {
  const keys = new Set(Object.keys(g.sizeItems));
  const styleName = g.name || '';
  const alphaCheck = ['XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', '9L', '2S'];
  const hasPureAlpha = [...keys].some((k) => alphaCheck.includes(k));
  const hasStarAlpha = [...keys].some((k) => /^(2S|XS|S|M|L|XL|[2-9]L)\*\d+$/i.test(k));
  if (hasPureAlpha && !hasStarAlpha) {
    ['XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L', '7L', '8L', '9L'].forEach((s) => keys.add(s));
  }

  const pureNums = [...keys].filter((k) => /^\d+$/.test(k)).map(Number);
  if (!styleName.includes('衫') && pureNums.some((n) => n >= 5 && n <= 15) && !pureNums.some((n) => n >= 20)) {
    DRESS_SIZES.forEach((s) => keys.add(s));
  }
  if (pureNums.some((n) => n >= 32 && n <= 54) && !pureNums.some((n) => n >= 5 && n <= 15)) {
    CHEST_SIZES.forEach((s) => keys.add(s));
  }
  if ([...keys].some((k) => k.includes('½'))) {
    COLLAR_SIZES.forEach((s) => keys.add(s));
  }

  return Array.from(keys).sort(compareSizes);
}

function renderVerticalBoard(groups) {
  const board = document.getElementById('verticalBoardView');
  if (!groups.length) {
    board.innerHTML = `<div class="col-span-full py-10 text-center text-slate-400">目前「${escapeHtml(selectedSchool === 'ALL' ? '全部學校' : selectedSchool)}」尚無款式資料，請在上方輸入款式名稱按「＋ 新增列」。</div>`;
    return;
  }

  board.innerHTML = groups.map((g) => {
    const sortedSizes = getInferredSizeKeys(g);
    const entries = sortedSizes.map((sz) => [sz, g.sizeItems[sz] || { quantity: 0 }]);
    const rowsHtml = entries.map(([sz, it]) => {
      const q = Number(it.quantity) || 0;
      return `
        <tr class="border-b border-slate-400 hover:bg-slate-50">
          <td class="px-2 py-1 font-mono font-bold text-slate-900 text-xs border-r border-slate-900">${escapeHtml(sz)}</td>
          <td class="p-0 text-center w-20">
            <input type="number" min="0" inputmode="numeric"
              class="v-qty-input w-full h-7 text-center text-xs font-bold outline-none ${q > 0 ? 'bg-indigo-50 text-indigo-800' : 'bg-white text-slate-700'}"
              data-group-key="${escapeHtml(g.key)}"
              data-size="${escapeHtml(sz)}"
              value="${q > 0 ? q : ''}"
              placeholder="0" />
          </td>
        </tr>
      `;
    }).join('');

    return `
      <div class="border border-slate-900 bg-white flex flex-col" data-v-card="${escapeHtml(g.key)}">
        <div class="bg-slate-200 text-slate-900 px-2.5 py-1.5 border-b border-slate-900 flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="font-extrabold text-xs truncate">${escapeHtml(g.name)}${g.color ? ' (' + escapeHtml(g.color) + ')' : ''}</div>
            ${selectedSchool === 'ALL' ? `<div class="text-[10px] text-slate-600 truncate">🏫 ${escapeHtml(g.school)}</div>` : ''}
          </div>
          <button type="button" class="no-print text-[11px] text-rose-700 hover:underline font-bold whitespace-nowrap" data-matrix-delete="${escapeHtml(g.key)}">刪除</button>
        </div>

        <table class="w-full border-collapse text-xs flex-grow">
          <thead class="bg-slate-100 text-slate-900 border-b border-slate-900">
            <tr>
              <th class="px-2 py-1 text-left font-bold border-r border-slate-900">尺寸/規格</th>
              <th class="px-2 py-1 text-center font-bold w-20">數量</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>

        <div class="no-print p-1.5 bg-slate-50 border-t border-slate-900 flex gap-1">
          <input type="text" class="v-add-sz flex-1 min-w-0 px-1.5 py-0.5 border border-slate-400 text-xs bg-white" placeholder="新尺碼" />
          <input type="number" min="0" inputmode="numeric" class="v-add-qty w-11 px-1 py-0.5 border border-slate-400 text-xs text-center bg-white" value="1" />
          <button type="button" class="v-add-btn bg-slate-800 hover:bg-black text-white text-xs font-bold px-2 py-0.5" data-group-key="${escapeHtml(g.key)}">＋</button>
        </div>

        <div class="bg-slate-100 px-2.5 py-1.5 border-t-2 border-slate-900 flex justify-between items-center text-xs font-extrabold text-slate-900">
          <span>小計</span>
          <span>${g.totalQty} 件</span>
        </div>
      </div>
    `;
  }).join('');
}

function updatePaperMetaFooter(activeQty) {
  const schoolLabel = selectedSchool === 'ALL' ? '全部學校' : selectedSchool;
  document.getElementById('sheetSchoolInput').value = schoolLabel;
  document.getElementById('paperSchool').innerText = schoolLabel;

  const dateEl = document.getElementById('sheetDateInput');
  if (!dateEl.value) dateEl.value = getDefaultRocDate();
  document.getElementById('paperDate').innerText = dateEl.value;

  const prodEl = document.getElementById('sheetProductInput');
  document.getElementById('paperProductWrap').classList.toggle('hidden', sheetStyle === 1);
  document.getElementById('sheetProductWrap').classList.toggle('hidden', sheetStyle === 1);
  document.getElementById('paperProduct').innerText = prodEl.value.trim() || '（未指定）';

  const unitPrice = Number(document.getElementById('sheetPriceInput').value) || 0;
  document.getElementById('sheetTotalBadge').innerText = activeQty.toLocaleString();
  document.getElementById('paperTotalQty').innerText = activeQty.toLocaleString();
  document.getElementById('paperUnitPrice').innerText = unitPrice > 0 ? `$${unitPrice}` : '-';
  document.getElementById('paperTotalAmount').innerText = unitPrice > 0 ? `$${(activeQty * unitPrice).toLocaleString()}` : '-';
  document.getElementById('paperCounter').innerText = currentUser || '________';
}

function renderInventoryMatrix() {
  renderSheetStyleCards();
  const scoped = getScopedItems();
  const schoolQty = scoped.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const grandQty = items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
  const { groups } = getMatrixGroups(scoped);
  const uniqueSizes = new Set(scoped.filter((i) => (Number(i.quantity) || 0) > 0).map((i) => i.size));

  // Populate product datalist for Styles 2/3/4
  const prodListEl = document.getElementById('schoolProductSuggestions');
  const styleNames = [...new Set(scoped.map((i) => i.name))];
  prodListEl.innerHTML = styleNames.map((n) => `<option value="${escapeHtml(n)}"></option>`).join('');
  const prodInput = document.getElementById('sheetProductInput');
  if (sheetStyle !== 1 && (!prodInput.value || !styleNames.includes(prodInput.value))) {
    const pantCandidate = styleNames.find((n) => n.includes('褲') || n.includes('裙'));
    if (pantCandidate) prodInput.value = pantCandidate;
  }

  document.getElementById('inv-total-qty').innerText = `${schoolQty.toLocaleString()} 件`;
  document.getElementById('inv-total-styles').innerText = `${groups.length.toLocaleString()} 款`;
  document.getElementById('inv-total-sizes').innerText = `${uniqueSizes.size} 種`;
  document.getElementById('inv-grand-qty').innerText = `${grandQty.toLocaleString()} 件`;

  if (sheetStyle === 1) {
    renderVerticalBoard(groups);
    updatePaperMetaFooter(schoolQty);
  } else {
    const matrixTotal = renderPantsMatrix(sheetStyle);
    updatePaperMetaFooter(matrixTotal);
  }
}

function addStocktakeLog(school, name, color, size, qty) {
  stocktakeLogs.unshift({
    time: new Date().toLocaleString('zh-TW', { hour12: false }),
    school,
    style: color ? `${name} (${color})` : name,
    size,
    qty,
    user: currentUser || '本機',
  });
  if (stocktakeLogs.length > 200) stocktakeLogs = stocktakeLogs.slice(0, 200);
  saveJson(STORAGE_KEYS.LOGS, stocktakeLogs);
}

function renderStocktakeLogs() {
  const tbody = document.getElementById('stocktake-log-body');
  if (!stocktakeLogs.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-4 py-10 text-center text-slate-400">
          <div class="flex flex-col items-center gap-2">
            <i class="fa-solid fa-clipboard-list text-2xl text-slate-300"></i>
            <div class="text-sm font-bold text-slate-500">尚無盤點修改紀錄</div>
            <div class="text-xs text-slate-400">前往「分校盤點表格」修改任何尺寸數量後，系統會自動記錄於此。</div>
            <button type="button" onclick="switchTab('inventory')" class="mt-1 bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-bold transition">前往盤點表格</button>
          </div>
        </td>
      </tr>`;
    return;
  }
  tbody.innerHTML = stocktakeLogs.map((l) => `
    <tr class="hover:bg-slate-50">
      <td class="px-4 py-2 text-slate-400">${escapeHtml(l.time)}</td>
      <td class="px-4 py-2 font-bold text-indigo-700">${escapeHtml(l.school)}</td>
      <td class="px-4 py-2 font-semibold">${escapeHtml(l.style)}</td>
      <td class="px-4 py-2 font-mono font-bold">${escapeHtml(l.size)}</td>
      <td class="px-4 py-2 text-center font-extrabold text-blue-600">${l.qty}</td>
      <td class="px-4 py-2">${escapeHtml(l.user)}</td>
    </tr>
  `).join('');
}

function bindInventoryEvents() {
  document.getElementById('inv-school-select').addEventListener('change', (e) => {
    selectedSchool = e.target.value;
    renderInventoryMatrix();
  });

  document.getElementById('btnAddCustomSchool').addEventListener('click', () => {
    const name = prompt('請輸入要新增的學校名稱：');
    if (!name || !name.trim()) return;
    const clean = name.trim();
    if (!customSchools.includes(clean) && !DEFAULT_SCHOOLS.includes(clean)) {
      customSchools.push(clean);
      saveJson(STORAGE_KEYS.CUSTOM_SCHOOLS, customSchools);
    }
    selectedSchool = clean;
    renderSchoolDropdown();
    renderInventoryMatrix();
    showToast(`已新增並切換至「${clean}」`);
  });

  document.getElementById('quickAddForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('qaName').value.trim();
    if (!name) return;
    const school = selectedSchool !== 'ALL' ? selectedSchool : getAllSchools()[0];
    const category = document.getElementById('qaCategory').value;
    const color = document.getElementById('qaColor').value.trim();
    const note = '';

    const exists = items.some((i) => i.school === school && i.name === name && (i.color || '') === color);
    if (exists) {
      showToast(`「${name}」已存在，請直接在格子填寫數量`);
      return;
    }

    items.unshift({
      id: generateId(),
      school,
      name,
      category,
      color,
      size: 'XS',
      quantity: 0,
      note,
      updatedAt: Date.now(),
      updatedBy: currentUser || '本機',
    });
    saveJson(STORAGE_KEYS.ITEMS, items);
    document.getElementById('qaName').value = '';
    document.getElementById('qaColor').value = '';
    renderInventoryMatrix();
    showToast(`已新增「${name}」，請直接在表格輸入數量`);
  });

  const vBoard = document.getElementById('verticalBoardView');
  vBoard.addEventListener('change', (e) => {
    if (!e.target.classList.contains('v-qty-input')) return;
    const key = e.target.dataset.groupKey;
    const sz = e.target.dataset.size;
    const qty = Math.max(0, Math.floor(Number(e.target.value) || 0));
    const [school, name, color] = key.split('|||');
    const idx = items.findIndex((i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color && (i.size || 'Free') === sz);
    if (idx < 0 && qty === 0) return;
    if (idx >= 0) {
      items[idx] = { ...items[idx], quantity: qty, updatedAt: Date.now(), updatedBy: currentUser || '本機' };
    } else {
      const sample = items.find((i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color);
      items.push({
        id: generateId(),
        school,
        name,
        category: sample?.category || '上衣',
        color,
        size: sz,
        quantity: qty,
        note: sample?.note || '',
        updatedAt: Date.now(),
        updatedBy: currentUser || '本機',
      });
    }
    saveJson(STORAGE_KEYS.ITEMS, items);
    addStocktakeLog(school, name, color, sz, qty);
    renderInventoryMatrix();
  });

  vBoard.addEventListener('click', (e) => {
    const delBtn = e.target.closest('[data-matrix-delete]');
    if (delBtn) {
      const [school, name, color] = delBtn.dataset.matrixDelete.split('|||');
      if (!confirm(`確定要刪除「${name}${color ? ' (' + color + ')' : ''}」的所有尺寸資料嗎？`)) return;
      items = items.filter((i) => !((i.school || '') === school && (i.name || '') === name && (i.color || '') === color));
      saveJson(STORAGE_KEYS.ITEMS, items);
      renderInventoryMatrix();
      showToast(`已刪除「${name}」`);
      return;
    }

    const addBtn = e.target.closest('.v-add-btn');
    if (addBtn) {
      const card = addBtn.closest('[data-v-card]');
      const sz = card.querySelector('.v-add-sz').value.trim();
      const qty = Math.max(0, Math.floor(Number(card.querySelector('.v-add-qty').value) || 0));
      if (!sz) { showToast('請輸入尺寸/規格'); return; }
      const [school, name, color] = addBtn.dataset.groupKey.split('|||');
      const idx = items.findIndex((i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color && (i.size || 'Free') === sz);
      if (idx >= 0) {
        items[idx] = { ...items[idx], quantity: qty, updatedAt: Date.now(), updatedBy: currentUser || '本機' };
      } else {
        const sample = items.find((i) => (i.school || '') === school && (i.name || '') === name && (i.color || '') === color);
        items.push({
          id: generateId(),
          school,
          name,
          category: sample?.category || '上衣',
          color,
          size: sz,
          quantity: qty,
          note: sample?.note || '',
          updatedAt: Date.now(),
          updatedBy: currentUser || '本機',
        });
      }
      saveJson(STORAGE_KEYS.ITEMS, items);
      addStocktakeLog(school, name, color, sz, qty);
      renderInventoryMatrix();
      showToast(`已新增 ${name} (${sz})：${qty} 件`);
    }
  });

  document.getElementById('invSearchInput').addEventListener('input', (e) => {
    invSearch = e.target.value;
    renderInventoryMatrix();
  });

  document.getElementById('sheetProductInput').addEventListener('change', () => renderInventoryMatrix());
  document.getElementById('sheetDateInput').addEventListener('input', () => {
    document.getElementById('paperDate').innerText = document.getElementById('sheetDateInput').value;
  });
  document.getElementById('sheetPriceInput').addEventListener('input', () => renderInventoryMatrix());

  const pantsTable = document.getElementById('pantsMatrixTable');
  pantsTable.addEventListener('change', (e) => {
    if (e.target.classList.contains('pm-waist-hdr')) {
      customWaistHeaders[e.target.dataset.whKey] = e.target.value.trim();
      renderInventoryMatrix();
      return;
    }
    if (e.target.classList.contains('pm-len-hdr')) {
      customLenHeaders[e.target.dataset.lhKey] = e.target.value.trim();
      renderInventoryMatrix();
      return;
    }
    if (e.target.classList.contains('pm-qty-input')) {
      const prodName = document.getElementById('sheetProductInput').value.trim();
      if (!prodName) {
        alert('請先在上方「品名」欄輸入或選擇褲款名稱（例如：男夏褲）！');
        e.target.value = '';
        return;
      }
      const w = e.target.dataset.w;
      const l = e.target.dataset.l;
      if (!w || !l) {
        alert('請先填寫該欄的腰圍與該列的褲長！');
        e.target.value = '';
        return;
      }
      const qty = Math.max(0, Math.floor(Number(e.target.value) || 0));
      const school = selectedSchool !== 'ALL' ? selectedSchool : getAllSchools()[0];
      const existing = findPantsCellItem(school, prodName, w, l);
      const szKey = existing ? existing.size : `${w.replace('-', '.')}x${l}`;

      if (!existing && qty === 0) return;
      if (existing) {
        const idx = items.findIndex((i) => i.id === existing.id);
        if (idx >= 0) items[idx] = { ...items[idx], quantity: qty, updatedAt: Date.now(), updatedBy: currentUser || '本機' };
      } else {
        items.push({
          id: generateId(),
          school,
          name: prodName,
          category: prodName.includes('裙') ? '裙子' : '褲子',
          color: '',
          size: szKey,
          quantity: qty,
          note: '',
          updatedAt: Date.now(),
          updatedBy: currentUser || '本機',
        });
      }
      saveJson(STORAGE_KEYS.ITEMS, items);
      addStocktakeLog(school, prodName, '', szKey, qty);
      renderInventoryMatrix();
    }
  });

  document.getElementById('btnExportXlsxCurrent').addEventListener('click', () => {
    try {
      const scoped = getScopedItems();
      exportToXlsx(scoped, selectedSchool === 'ALL' ? '全部學校' : selectedSchool);
      showToast('已匯出 Excel (.xlsx)');
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('btnExportXlsxAll').addEventListener('click', () => {
    try {
      exportToXlsx(items, '全部學校');
      showToast('已匯出全校總表 Excel (.xlsx)');
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('btnZeroSchoolQty').addEventListener('click', () => {
    const label = selectedSchool === 'ALL' ? '全部學校' : selectedSchool;
    if (!confirm(`確定要將「${label}」的所有衣物盤點數量歸零嗎？（款式會保留）`)) return;
    items = items.map((i) => (selectedSchool === 'ALL' || i.school === selectedSchool ? { ...i, quantity: 0, updatedAt: Date.now() } : i));
    saveJson(STORAGE_KEYS.ITEMS, items);
    renderInventoryMatrix();
    showToast(`已將「${label}」數量歸零`);
  });

  document.getElementById('btnClearLogs').addEventListener('click', () => {
    if (!confirm('確定要清空盤點歷程日誌嗎？')) return;
    stocktakeLogs = [];
    saveJson(STORAGE_KEYS.LOGS, stocktakeLogs);
    renderStocktakeLogs();
  });
}

// ================= 3. 吃飯助手（本機儲存版） =================
function initializeRestaurantLists() {
  const storeDropdown = document.getElementById('meal-store-dropdown');
  storeDropdown.innerHTML = '';
  const keys = Object.keys(restaurantDatabase);
  if (keys.length > 0) {
    keys.forEach((key) => { storeDropdown.innerHTML += `<option value="${escapeHtml(key)}">${escapeHtml(key)}</option>`; });
    if (!activeStore || !restaurantDatabase[activeStore]) activeStore = keys[0];
    storeDropdown.value = activeStore;
  }
  updateEditingStoreLabel();
  updateMealItemDropdown();
  renderStoreImagesPreview();
}

function updateEditingStoreLabel() {
  const label = document.getElementById('editing-store-label');
  const phoneDisplay = document.getElementById('selected-store-phone-display');
  if (activeStore && restaurantDatabase[activeStore]) {
    label.innerText = activeStore;
    const phone = restaurantDatabase[activeStore].phone || '無電話資料';
    phoneDisplay.innerText = `📞 店家電話：${phone}`;
    phoneDisplay.classList.remove('hidden');
  } else {
    label.innerText = '請選擇餐廳';
    phoneDisplay.classList.add('hidden');
  }
}

function updateMealItemDropdown() {
  const itemDropdown = document.getElementById('meal-item-dropdown');
  itemDropdown.innerHTML = `<option value="">快速選擇...</option>`;
  document.getElementById('meal-item-input').value = '';
  if (!activeStore || !restaurantDatabase[activeStore]) return;
  const menu = restaurantDatabase[activeStore].menu || [];
  menu.forEach((item, idx) => { itemDropdown.innerHTML += `<option value="${idx}">${escapeHtml(item.name)} ($${item.price})</option>`; });
}

window.onStoreDropdownChange = function () {
  activeStore = document.getElementById('meal-store-dropdown').value;
  updateEditingStoreLabel();
  updateMealItemDropdown();
  renderStoreImagesPreview();
};

window.onMealItemChange = function () {
  const idx = document.getElementById('meal-item-dropdown').value;
  if (!activeStore || idx === '' || !restaurantDatabase[activeStore]) return;
  const menu = restaurantDatabase[activeStore].menu || [];
  if (menu[idx]) {
    document.getElementById('meal-item-input').value = menu[idx].name;
    document.getElementById('meal-price-field').value = menu[idx].price;
  }
};

window.createNewStore = function () {
  const name = document.getElementById('new-store-name').value.trim();
  const phone = document.getElementById('new-store-phone').value.trim();
  if (!name) { alert('請填寫餐廳名稱！'); return; }
  if (!restaurantDatabase[name]) {
    restaurantDatabase[name] = { phone: phone || '未提供電話', menu: [], images: [] };
  }
  activeStore = name;
  saveJson(STORAGE_KEYS.RESTAURANTS, restaurantDatabase);
  document.getElementById('new-store-name').value = '';
  document.getElementById('new-store-phone').value = '';
  initializeRestaurantLists();
};

window.createNewMenuItem = function () {
  if (!activeStore) { alert('請先選擇餐廳！'); return; }
  const name = document.getElementById('new-item-name').value.trim();
  const price = parseInt(document.getElementById('new-item-price').value, 10);
  if (!name || isNaN(price)) { alert('請輸入餐點與金額！'); return; }
  restaurantDatabase[activeStore].menu.push({ name, price });
  saveJson(STORAGE_KEYS.RESTAURANTS, restaurantDatabase);
  document.getElementById('new-item-name').value = '';
  document.getElementById('new-item-price').value = '';
  initializeRestaurantLists();
};

window.uploadStoreImage = function () {
  if (!activeStore) { alert('請先選擇要配置的餐廳！'); return; }
  const fileInput = document.getElementById('store-image-file');
  const file = fileInput.files?.[0];
  if (!file) { alert('請選擇一張照片！'); return; }
  const currentImages = restaurantDatabase[activeStore].images || [];
  if (currentImages.length >= 2) {
    alert('❌ 每個餐廳限定最多只能上傳 2 張菜單照片！請先刪除舊照片。');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    currentImages.push(reader.result);
    saveJson(STORAGE_KEYS.RESTAURANTS, restaurantDatabase);
    fileInput.value = '';
    renderStoreImagesPreview();
    showToast('照片已儲存');
  };
  reader.readAsDataURL(file);
};

function renderStoreImagesPreview() {
  const previewContainer = document.getElementById('store-images-preview');
  const bigDisplayContainer = document.getElementById('meal-store-images-display');
  previewContainer.innerHTML = '';
  bigDisplayContainer.innerHTML = '';
  if (!activeStore || !restaurantDatabase[activeStore]) {
    bigDisplayContainer.classList.add('hidden');
    return;
  }
  const images = restaurantDatabase[activeStore].images || [];
  if (images.length > 0) {
    bigDisplayContainer.classList.remove('hidden');
    images.forEach((url, index) => {
      previewContainer.innerHTML += `
        <div class="relative w-16 h-16 border rounded-lg overflow-hidden flex-shrink-0">
          <img src="${url}" class="w-full h-full object-cover" />
          <button onclick="deleteStoreImage(${index})" class="absolute top-0 right-0 bg-red-500 text-white w-4 h-4 text-[10px] flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
        </div>`;
      bigDisplayContainer.innerHTML += `
        <div class="border rounded-xl overflow-hidden bg-white shadow-sm max-w-[280px]">
          <div class="bg-slate-50 text-slate-500 px-3 py-1 text-xs font-bold border-b">菜單照片 #${index + 1}</div>
          <img src="${url}" class="w-full h-40 object-cover" />
        </div>`;
    });
  } else {
    previewContainer.innerHTML = `<span class="text-xs text-slate-400 italic">暫無照片</span>`;
    bigDisplayContainer.classList.add('hidden');
  }
}

window.deleteStoreImage = function (idx) {
  if (!confirm('確定要刪除這張菜單照片嗎？')) return;
  restaurantDatabase[activeStore].images.splice(idx, 1);
  saveJson(STORAGE_KEYS.RESTAURANTS, restaurantDatabase);
  renderStoreImagesPreview();
};

window.registerMeal = function () {
  if (!activeStore) { alert('請先選擇餐廳！'); return; }
  const itemName = document.getElementById('meal-item-input').value.trim();
  const price = parseInt(document.getElementById('meal-price-field').value, 10);
  if (!itemName || isNaN(price)) { alert('請輸入正確餐點與金額！'); return; }
  mealOrders.push({
    user: currentUser,
    store: activeStore,
    phone: restaurantDatabase[activeStore].phone || '無資料',
    itemName,
    price,
  });
  saveJson(STORAGE_KEYS.MEALS, mealOrders);
  document.getElementById('meal-item-input').value = '';
  document.getElementById('meal-price-field').value = '';
  renderMealTable();
};

function renderMealTable() {
  const tbody = document.getElementById('meal-table-body');
  if (!mealOrders.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="px-4 py-10 text-center text-slate-400">
          <div class="flex flex-col items-center gap-1.5">
            <i class="fa-solid fa-utensils text-2xl text-slate-300"></i>
            <div class="text-sm font-bold text-slate-500">今日尚未有人登記點餐</div>
            <div class="text-xs text-slate-400">請從上方選擇餐廳與餐點後加入清單。</div>
          </div>
        </td>
      </tr>`;
    document.getElementById('meal-total-qty').innerText = '0';
    document.getElementById('meal-total-sum').innerText = '$0';
    return;
  }
  let sum = 0;
  tbody.innerHTML = mealOrders.map((o) => {
    sum += o.price;
    return `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-2.5 font-bold text-slate-800">${escapeHtml(o.user)}</td>
        <td class="px-4 py-2.5 text-slate-600">${escapeHtml(o.store)} <span class="text-xs text-slate-400">(${escapeHtml(o.phone)})</span></td>
        <td class="px-4 py-2.5">${escapeHtml(o.itemName)}</td>
        <td class="px-4 py-2.5 text-right font-bold text-blue-600 font-mono">$${o.price}</td>
      </tr>`;
  }).join('');
  document.getElementById('meal-total-qty').innerText = mealOrders.length;
  document.getElementById('meal-total-sum').innerText = `$${sum}`;
}

window.clearAllMeals = function () {
  if (!confirm('確定要清空所有點餐資料嗎？')) return;
  mealOrders = [];
  saveJson(STORAGE_KEYS.MEALS, mealOrders);
  renderMealTable();
  showToast('已清空點餐清單');
};

window.shareInviteToLine = function () {
  const phone = restaurantDatabase[activeStore]?.phone || '無';
  const text = `【正忠服飾 吃飯揪團】\n店家：${activeStore}\n電話：${phone}\n大家快登記唷！`;
  window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank');
};

window.shareSummaryToLine = function () {
  if (!mealOrders.length) return;
  let text = `【今日午餐統計報表】\n`;
  const stores = [...new Set(mealOrders.map((o) => o.store))];
  let grandTotal = 0;
  stores.forEach((s) => {
    text += `店名：${s}\n`;
    const orders = mealOrders.filter((o) => o.store === s);
    let subTotal = 0;
    orders.forEach((o) => { text += `- ${o.user}: ${o.itemName} ($${o.price})\n`; subTotal += o.price; grandTotal += o.price; });
    text += `小計：$${subTotal}元\n---------------------\n`;
  });
  text += `總計金額：$${grandTotal}元`;
  window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank');
};

// ================= 4. 茶尋飲料（本機儲存版） =================
function renderTeaSearchBrands(database) {
  const container = document.getElementById('brand-cards-grid');
  container.innerHTML = database.map((b) => {
    const activeClass = activeBrand === b.name ? 'border-teal-500 ring-2 ring-teal-400' : 'border-slate-200 hover:border-teal-300';
    return `
      <div onclick="selectDrinkBrand('${escapeHtml(b.name)}')" class="bg-white p-4 rounded-xl border ${activeClass} shadow-sm cursor-pointer transition">
        <div class="flex justify-between items-start gap-1">
          <span class="bg-teal-50 text-teal-700 px-2 py-0.5 rounded text-[10px] font-extrabold border border-teal-200">${escapeHtml(b.tag)}</span>
          <span class="text-amber-500 font-bold text-xs"><i class="fa-solid fa-star"></i> ${escapeHtml(b.star || '5.0')}</span>
        </div>
        <h4 class="text-base font-bold text-slate-800 mt-2">${escapeHtml(b.name)}</h4>
      </div>`;
  }).join('');
}

window.createNewDrinkBrand = function () {
  const name = document.getElementById('new-drink-brand-name').value.trim();
  const tag = document.getElementById('new-drink-brand-tag').value;
  if (!name) return;
  teaSearchBrandDatabase.push({ name, tag, star: '5.0', menu: [] });
  saveJson(STORAGE_KEYS.DRINK_BRANDS, teaSearchBrandDatabase);
  document.getElementById('new-drink-brand-name').value = '';
  window.selectDrinkBrand(name);
};

window.createNewDrinkMenuItem = function () {
  if (!activeBrand) return;
  const name = document.getElementById('new-drink-item-name').value.trim();
  const price = parseInt(document.getElementById('new-drink-item-price').value, 10);
  if (!name || isNaN(price)) return;
  const brandObj = teaSearchBrandDatabase.find((b) => b.name === activeBrand);
  if (brandObj) {
    brandObj.menu.push({ name, price });
    saveJson(STORAGE_KEYS.DRINK_BRANDS, teaSearchBrandDatabase);
    document.getElementById('new-drink-item-name').value = '';
    document.getElementById('new-drink-item-price').value = '';
    window.selectDrinkBrand(activeBrand);
  }
};

function getMenuItemPrice(item, size) {
  if (!item) return '';
  if (size === 'M' && item.priceM !== undefined) return item.priceM;
  if (size === 'L' && item.priceL !== undefined) return item.priceL;
  return item.priceL ?? item.priceM ?? item.price ?? '';
}

window.selectDrinkBrand = function (name) {
  activeBrand = name;
  document.getElementById('active-brand-label').innerText = activeBrand;
  document.getElementById('editing-drink-brand-label').innerText = activeBrand;
  renderTeaSearchBrands(teaSearchBrandDatabase);
  const select = document.getElementById('drink-menu-select');
  const brandObj = teaSearchBrandDatabase.find((b) => b.name === activeBrand);
  select.innerHTML = (brandObj?.menu || []).map((m, i) => {
    const priceLabel = (m.priceM !== undefined && m.priceL !== undefined)
      ? `M $${m.priceM} / L $${m.priceL}`
      : `$${m.price ?? m.priceL ?? m.priceM ?? 0}`;
    return `<option value="${i}">${escapeHtml(m.name)} (${priceLabel})</option>`;
  }).join('') + `<option value="custom">-- 自訂特殊品項 --</option>`;
  window.onDrinkMenuSelectChange();
};

window.onDrinkMenuSelectChange = function () {
  const val = document.getElementById('drink-menu-select').value;
  const size = document.getElementById('drink-size').value;
  const customInput = document.getElementById('drink-custom-name');
  const priceField = document.getElementById('drink-price-field');
  if (val === 'custom') {
    customInput.classList.remove('hidden');
    priceField.value = '';
    priceField.readOnly = false;
  } else {
    customInput.classList.add('hidden');
    priceField.readOnly = true;
    const brandObj = teaSearchBrandDatabase.find((b) => b.name === activeBrand);
    priceField.value = getMenuItemPrice(brandObj?.menu[val], size);
  }
};

window.setDrinkSize = function (size) {
  document.getElementById('drink-size').value = size;
  const btnL = document.getElementById('btn-size-L');
  const btnM = document.getElementById('btn-size-M');
  if (size === 'L') {
    btnL.className = 'py-2 rounded-lg text-xs font-bold border bg-teal-600 text-white border-teal-600 transition';
    btnM.className = 'py-2 rounded-lg text-xs font-bold border bg-white text-slate-700 border-slate-300 hover:bg-slate-50 transition';
  } else {
    btnM.className = 'py-2 rounded-lg text-xs font-bold border bg-teal-600 text-white border-teal-600 transition';
    btnL.className = 'py-2 rounded-lg text-xs font-bold border bg-white text-slate-700 border-slate-300 hover:bg-slate-50 transition';
  }
  window.onDrinkMenuSelectChange();
};

window.addDrinkToGroup = function () {
  if (!activeBrand) {
    alert('請先點選上方任一飲料品牌卡片！');
    return;
  }
  const menuVal = document.getElementById('drink-menu-select').value;
  if (menuVal === '') {
    alert('請先選擇飲品！');
    return;
  }
  const price = parseInt(document.getElementById('drink-price-field').value, 10) || 0;
  const size = document.getElementById('drink-size').value || 'L';
  const sizeLabel = size === 'M' ? '中杯(M)' : '大杯(L)';
  const brandObj = teaSearchBrandDatabase.find((b) => b.name === activeBrand);
  const drinkName = menuVal === 'custom'
    ? document.getElementById('drink-custom-name').value.trim()
    : (brandObj?.menu[menuVal]?.name || '');
  if (!drinkName) {
    alert('請填寫飲品名稱！');
    return;
  }

  teaSearchOrders.push({
    user: currentUser || '本機',
    brand: activeBrand,
    name: drinkName,
    spec: `${sizeLabel} / ${document.getElementById('drink-sweet').value} / ${document.getElementById('drink-ice').value}`,
    remark: document.getElementById('drink-custom-remark').value.trim() || '無',
    price,
  });
  saveJson(STORAGE_KEYS.DRINKS, teaSearchOrders);
  document.getElementById('drink-custom-remark').value = '';
  renderDrinkGroupTable();
  showToast(`已加入：${drinkName} (${sizeLabel}) $${price}`);
};

function renderDrinkGroupTable() {
  const tbody = document.getElementById('drink-table-body');
  if (!teaSearchOrders.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="px-4 py-10 text-center text-slate-400">
          <div class="flex flex-col items-center gap-1.5">
            <i class="fa-solid fa-mug-hot text-2xl text-slate-300"></i>
            <div class="text-sm font-bold text-slate-500">今日尚未有人登記手搖飲</div>
            <div class="text-xs text-slate-400">請點選上方飲料品牌卡片，選擇飲品與甜度冰塊後按「加入」。</div>
          </div>
        </td>
      </tr>`;
    document.getElementById('drink-total-qty').innerText = '0';
    document.getElementById('drink-total-sum').innerText = '$0';
    return;
  }
  let sum = 0;
  tbody.innerHTML = teaSearchOrders.map((o) => {
    sum += o.price;
    return `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-2.5 font-bold">${escapeHtml(o.user)}</td>
        <td class="px-4 py-2.5 font-semibold text-teal-700">${escapeHtml(o.brand)}</td>
        <td class="px-4 py-2.5">${escapeHtml(o.name)}</td>
        <td class="px-4 py-2.5 text-slate-500 text-xs">${escapeHtml(o.spec)}</td>
        <td class="px-4 py-2.5 text-slate-400 italic text-xs">${escapeHtml(o.remark)}</td>
        <td class="px-4 py-2.5 text-right font-bold text-teal-600 font-mono">$${o.price}</td>
      </tr>`;
  }).join('');
  document.getElementById('drink-total-qty').innerText = teaSearchOrders.length;
  document.getElementById('drink-total-sum').innerText = `$${sum}`;
}

window.clearDrinkOrders = function () {
  if (!confirm('確定要清空手搖飲登記嗎？')) return;
  teaSearchOrders = [];
  saveJson(STORAGE_KEYS.DRINKS, teaSearchOrders);
  renderDrinkGroupTable();
  showToast('已清空飲料團購清單');
};

window.shareDrinkGroupToLine = function () {
  if (!teaSearchOrders.length) return;
  let text = `【今日下午茶飲料統計】\n`;
  let total = 0;
  teaSearchOrders.forEach((o) => {
    text += `- ${o.user} (${o.brand}): ${o.name} [${o.spec}] 備註:${o.remark} ($${o.price})\n`;
    total += o.price;
  });
  text += `共 ${teaSearchOrders.length} 杯，合計 $${total} 元`;
  window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank');
};

window.filterDrinkBrands = function (tag) {
  renderTeaSearchBrands(tag === '全部' ? teaSearchBrandDatabase : teaSearchBrandDatabase.filter((b) => b.tag === tag));
};

window.searchDrinkBrands = function () {
  const query = document.getElementById('search-brand-input').value.trim().toLowerCase();
  renderTeaSearchBrands(teaSearchBrandDatabase.filter((b) => b.name.toLowerCase().includes(query)));
};

window.spinDrinkWheel = function () {
  if (!teaSearchBrandDatabase.length) return;
  const brand = teaSearchBrandDatabase[Math.floor(Math.random() * teaSearchBrandDatabase.length)];
  window.selectDrinkBrand(brand.name);
  if (brand.menu && brand.menu.length) {
    const idx = Math.floor(Math.random() * brand.menu.length);
    document.getElementById('drink-menu-select').value = String(idx);
    window.onDrinkMenuSelectChange();
    showToast(`🎲 今天就喝【${brand.name}】的「${brand.menu[idx].name}」！`);
  } else {
    showToast(`🎲 今天就喝【${brand.name}】！`);
  }
};

window.openNearbyDrinkMap = function () {
  const target = activeBrand ? `${activeBrand} 門市` : '附近手搖飲料店';
  window.open(`https://www.google.com/maps/search/${encodeURIComponent(target)}`, '_blank');
};

window.openDrinkMenuSearch = function () {
  const target = activeBrand ? `${activeBrand} 菜單` : '台灣手搖飲料菜單';
  window.open(`https://www.google.com/search?q=${encodeURIComponent(target)}`, '_blank');
};

window.saveDrinkFavorite = function () {
  if (!activeBrand) { alert('請先點選一個飲料品牌！'); return; }
  const menuVal = document.getElementById('drink-menu-select').value;
  const brandObj = teaSearchBrandDatabase.find((b) => b.name === activeBrand);
  const drinkName = menuVal === 'custom'
    ? document.getElementById('drink-custom-name').value.trim()
    : (brandObj?.menu[menuVal]?.name || '');
  if (!drinkName) { alert('請先選擇飲品！'); return; }

  const fav = {
    id: generateId(),
    brand: activeBrand,
    name: drinkName,
    size: document.getElementById('drink-size').value,
    price: parseInt(document.getElementById('drink-price-field').value, 10) || 0,
    sweet: document.getElementById('drink-sweet').value,
    ice: document.getElementById('drink-ice').value,
    remark: document.getElementById('drink-custom-remark').value.trim(),
  };
  favoriteDrinks.unshift(fav);
  saveJson(STORAGE_KEYS.DRINK_FAVS, favoriteDrinks);
  renderDrinkFavorites();
  showToast(`❤️ 已收藏「${fav.brand} - ${fav.name}」`);
};

function renderDrinkFavorites() {
  const wrap = document.getElementById('favorite-drinks-grid');
  if (!wrap) return;
  if (!favoriteDrinks.length) {
    wrap.innerHTML = `<span class="text-xs text-slate-400 italic">尚無收藏，調好飲料後按 ❤️ 即可存成黃金比例！</span>`;
    return;
  }
  wrap.innerHTML = favoriteDrinks.map((f, idx) => `
    <div class="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-full px-3 py-1 text-xs">
      <button type="button" onclick="applyDrinkFavorite(${idx})" class="font-bold text-rose-700 hover:underline">
        ${escapeHtml(f.brand)}・${escapeHtml(f.name)} (${escapeHtml(f.sweet)}/${escapeHtml(f.ice)})
      </button>
      <button type="button" onclick="deleteDrinkFavorite(${idx})" class="text-rose-400 hover:text-rose-600 font-bold">✕</button>
    </div>
  `).join('');
}

window.applyDrinkFavorite = function (idx) {
  const f = favoriteDrinks[idx];
  if (!f) return;
  if (f.size) window.setDrinkSize(f.size);
  window.selectDrinkBrand(f.brand);
  const brandObj = teaSearchBrandDatabase.find((b) => b.name === f.brand);
  const menuIdx = (brandObj?.menu || []).findIndex((m) => m.name === f.name);
  const sel = document.getElementById('drink-menu-select');
  if (menuIdx >= 0) {
    sel.value = String(menuIdx);
    window.onDrinkMenuSelectChange();
  } else {
    sel.value = 'custom';
    window.onDrinkMenuSelectChange();
    document.getElementById('drink-custom-name').value = f.name;
    document.getElementById('drink-price-field').value = f.price;
  }
  document.getElementById('drink-sweet').value = f.sweet;
  document.getElementById('drink-ice').value = f.ice;
  document.getElementById('drink-custom-remark').value = f.remark || '';
  showToast(`已帶入黃金比例：${f.brand} ${f.name}`);
};

window.deleteDrinkFavorite = function (idx) {
  favoriteDrinks.splice(idx, 1);
  saveJson(STORAGE_KEYS.DRINK_FAVS, favoriteDrinks);
  renderDrinkFavorites();
};

// ================= 5. 智慧行事曆（本機儲存版） =================
function renderCalendar() {
  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();
  document.getElementById('calendar-title-text').innerText = `${year} 年 ${month + 1} 月`;

  const container = document.getElementById('calendar-cells-container');
  container.innerHTML = '';
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDayIndex; i++) {
    container.innerHTML += `<div class="bg-slate-100/40 min-h-[50px] sm:min-h-[100px] border border-slate-200/60 rounded"></div>`;
  }

  const today = new Date();
  for (let d = 1; d <= totalDays; d++) {
    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayData = calendarData[dateKey] || { shifts: [], notes: [] };
    const shiftsHTML = (dayData.shifts || []).map((s) => `<div class="bg-blue-50 text-blue-700 text-[9px] sm:text-[10px] p-0.5 mt-0.5 rounded border border-blue-100 truncate font-semibold">${escapeHtml(s)}</div>`).join('');
    const notesHTML = (dayData.notes || []).map((n) => `<div class="bg-purple-50 text-purple-700 text-[9px] sm:text-[10px] p-0.5 mt-0.5 rounded border border-purple-100 truncate">${escapeHtml(n)}</div>`).join('');
    const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

    container.innerHTML += `
      <div class="${isToday ? 'ring-2 ring-purple-500 bg-purple-50/10' : 'bg-white'} min-h-[65px] sm:min-h-[105px] p-1 sm:p-2 border rounded-xl text-left flex flex-col justify-between cursor-pointer hover:shadow-md transition" onclick="selectCalendarDay('${dateKey}')">
        <span class="font-bold text-xs sm:text-sm">${d}</span>
        <div class="overflow-hidden flex-grow max-h-[40px] sm:max-h-[70px] scrollbar-none">${shiftsHTML}${notesHTML}</div>
      </div>`;
  }
}

window.changeMonth = function (offset) {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() + offset);
  renderCalendar();
};

window.selectCalendarDay = function (dateKey) {
  const dayData = calendarData[dateKey] || { shifts: [], notes: [] };
  document.getElementById('detail-panel-date').innerText = `${dateKey} 詳情看板`;
  document.getElementById('detail-panel-shifts').innerText = dayData.shifts.join(' 、 ') || '本日無排班人員';
  document.getElementById('detail-panel-notes').innerText = dayData.notes.join('\n') || '本日無日常記事備忘';

  if (!calendarData[dateKey]) calendarData[dateKey] = { shifts: [], notes: [] };
  const choice = prompt(`【智慧行事曆管理：${dateKey}】\n\n1. 新增排班人員\n2. 新增日常事件備忘\n3. 清空本日資料\n(取消請按關閉)`);
  if (choice === '1') {
    const name = prompt('請輸入排班人員姓名：');
    if (name && name.trim()) {
      calendarData[dateKey].shifts.push(name.trim());
      saveJson(STORAGE_KEYS.CALENDAR, calendarData);
      renderCalendar();
    }
  } else if (choice === '2') {
    const note = prompt('請輸入日常紀錄記事：');
    if (note && note.trim()) {
      calendarData[dateKey].notes.push(note.trim());
      saveJson(STORAGE_KEYS.CALENDAR, calendarData);
      renderCalendar();
    }
  } else if (choice === '3') {
    if (confirm('確定要清空本日資料嗎？')) {
      calendarData[dateKey] = { shifts: [], notes: [] };
      saveJson(STORAGE_KEYS.CALENDAR, calendarData);
      renderCalendar();
    }
  }
};
