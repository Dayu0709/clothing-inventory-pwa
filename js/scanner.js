// js/scanner.js - Camera Barcode/QR Scanner & Photo Compressor

let html5QrInstance = null;

/**
 * Start camera barcode/QR scanning inside target element ID.
 * Works on both iOS Safari (HTTPS) and Android Chrome.
 */
export async function startBarcodeScanner(elementId, onDetected, onStatus) {
  await stopBarcodeScanner();

  if (typeof window.Html5Qrcode === 'undefined') {
    onStatus?.('條碼掃描元件尚未載入，請確認網路連線或手動輸入條碼。');
    return;
  }

  try {
    onStatus?.('正在請求相機權限...');
    html5QrInstance = new window.Html5Qrcode(elementId);

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 150 },
      aspectRatio: 1.333,
    };

    await html5QrInstance.start(
      { facingMode: 'environment' },
      config,
      (decodedText) => {
        // Vibrate feedback on Android if supported
        if (navigator.vibrate) navigator.vibrate(80);
        onDetected?.(decodedText.trim());
      },
      () => {
        // Ignore per-frame decode misses
      }
    );
    onStatus?.('相機已就緒，請將條碼或 QR Code 對準框內');
  } catch (err) {
    console.warn('Scanner error:', err);
    const isSecure = window.isSecureContext;
    if (!isSecure) {
      onStatus?.('無法啟動相機：手機瀏覽器需要 HTTPS 加密網址才能使用鏡頭，請先部署至 HTTPS 或手動輸入條碼。');
    } else {
      onStatus?.('無法開啟相機（請確認已允許相機權限），您仍可於下方手動輸入條碼。');
    }
  }
}

export async function stopBarcodeScanner() {
  if (html5QrInstance) {
    try {
      if (html5QrInstance.isScanning) {
        await html5QrInstance.stop();
      }
      await html5QrInstance.clear();
    } catch (e) {
      console.warn('Stop scanner warning:', e);
    }
    html5QrInstance = null;
  }
}

/**
 * Compress selected/captured image to a lightweight DataURL
 * suitable for LocalStorage and Firestore (< 35KB).
 */
export function compressImageFile(file, maxDim = 320, quality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式不支援'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
