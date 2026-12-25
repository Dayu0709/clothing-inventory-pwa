# 衣庫盤點 — 跨平台服飾盤點 PWA

專為服飾店、倉庫與批發盤點設計的 **PWA 網頁應用程式**，無須上架 App Store 或 Google Play，即可同時在 **iOS (iPhone / iPad)** 與 **Android** 手機安裝並離線使用。

## 主要功能

1. **表格模式 & 卡片模式雙檢視**
   - **表格模式**：完整呈現照片、品名/貨號、類別、顏色/尺寸、盤點數量、備註與合計列。
   - **卡片模式**：手機單手盤點最佳化，超大 `−` / `＋` 按鈕與直接輸入數字。
2. **即時總數統計與分類篩選**
   - 即時顯示「盤點總件數」、「款式品項數」與各類別（上衣、褲子、外套、洋裝、裙子、配件、其他）小計。
3. **拍照與條碼 / QR Code 掃描**
   - 支援相機掃描衣物吊牌條碼：若清單已有該貨號會直接開啟調整數量；若為新品項則自動帶入條碼新增。
   - 支援手機相機拍照或相簿選取，自動壓縮縮圖方便儲存與雲端同步。
4. **匯出 Excel / CSV 與原生分享**
   - 一鍵匯出 `.xlsx`（含欄寬與總計列）或 `.csv`（UTF-8 BOM 編碼，Excel 開啟中文不亂碼）。
   - 支援手機原生分享選單（直接傳送至 LINE、Email 或檔案 App）。
   - 提供「全部數量歸零（保留品項）」功能，方便下一次盤點周期。
5. **多支手機雲端即時同步（Firebase Firestore）**
   - 支援離線暫存、連網自動同步，多支 iOS / Android 手機輸入相同「盤點群組代碼」即可即時共用同一份庫存表格。
   - 支援產生「一鍵同步連結」，其他手機打開連結即可自動加入同一群組。

---

## 如何免費部署（讓 iOS 與 Android 手機都能使用）

> **重要提醒**：iOS Safari 與 Android Chrome 必須透過 **HTTPS 網址**才能啟用「相機掃條碼」與「加入主畫面（PWA 安裝）」功能。

最簡單的免費部署方式（免安裝任何開發工具）：
1. **Netlify Drop**（最推薦，30 秒完成）：
   - 打開 [https://app.netlify.com/drop](https://app.netlify.com/drop)
   - 將整個 `clothing-inventory-pwa` 資料夾拖曳進去，立即取得免費 `https://xxxx.netlify.app` 網址。
2. **Cloudflare Pages** / **GitHub Pages** / **Firebase Hosting** 皆可免費託管此純靜態資料夾。

---

## 手機安裝教學（加入主畫面）

- **iPhone / iPad (iOS)**：
  1. 使用 **Safari** 開啟部署後的 HTTPS 網址。
  2. 點擊底部工具列的「分享」按鈕（方框向上箭頭）。
  3. 選擇「**加入主畫面**」，即可像原生 App 一樣全螢幕開啟與離線使用。
- **Android**：
  1. 使用 **Chrome** 開啟部署後的 HTTPS 網址。
  2. 點擊右上角「⋮」選單 →「**安裝應用程式**」或「**加到主畫面**」。

---

## 多機雲端即時同步設定（Firebase Firestore 免費方案）

1. 前往 [Firebase Console](https://console.firebase.google.com/) 建立一個免費專案。
2. 在左側選單啟用 **Firestore Database**（建議選擇測試模式或設定規則如下）。
3. 在「專案設定」→「您的應用程式」新增一個 **Web 應用程式 (`</>`)**，複製其中的 `firebaseConfig` 物件。
4. 在「衣庫盤點」App 右上角點擊 **☁️ 同步**，貼上 `firebaseConfig` 並設定相同的「盤點群組代碼」（例如 `shop-2026`），按下「儲存並連線同步」即可。
5. 點擊「**複製同步連結給其他手機**」，傳到 LINE 給其他店員，打開連結就會自動套用設定並開始同步！

### 建議 Firestore 安全規則（可依需求調整）
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /inventories/{roomId}/items/{itemId} {
      allow read, write: if true;
    }
  }
}
```
> 若需更高安全性，可將 `roomId` 設為較難猜測的代碼（例如 `myshop-849201-inv`）或搭配 Firebase Auth。
