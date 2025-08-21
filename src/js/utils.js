/**
 * WPlace Auto-Image Utilities
 * Common utility functions and helpers
 */

class Utils {
  constructor() {
    this.colorCache = new Map();
  }

  static sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  static waitForSelector = async (selector, interval = 200, timeout = 5000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = document.querySelector(selector);
      if (el) return el;
      await Utils.sleep(interval);
    }
    return null;
  };

  static createElement = (tag, props = {}, children = []) => {
    const element = document.createElement(tag);

    Object.entries(props).forEach(([key, value]) => {
      if (key === 'innerHTML') {
        element.innerHTML = value;
      } else if (key === 'textContent') {
        element.textContent = value;
      } else if (key === 'className') {
        element.className = value;
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(element.style, value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        element.addEventListener(key.substring(2).toLowerCase(), value);
      } else {
        element.setAttribute(key, value);
      }
    });

    if (typeof children === 'string') {
      element.textContent = children;
    } else if (Array.isArray(children)) {
      children.forEach(child => {
        if (typeof child === 'string') {
          element.appendChild(document.createTextNode(child));
        } else if (child instanceof Node) {
          element.appendChild(child);
        }
      });
    }

    return element;
  };

  static createButton = (id, text, icon, onClick, style = window.CONFIG?.CSS_CLASSES?.BUTTON_PRIMARY) => {
    const button = Utils.createElement('button', {
      id: id,
      style: style,
      innerHTML: `${icon ? `<i class="${icon}"></i>` : ''}<span>${text}</span>`
    });
    if (onClick) button.addEventListener('click', onClick);
    return button;
  };

  static t = (key, params = {}) => {
    const currentLanguage = window.state?.language || 'en';
    let text = window.TEXT?.[currentLanguage]?.[key] || window.TEXT?.en?.[key] || key;
    Object.keys(params).forEach((param) => {
      text = text.replace(new RegExp(`\\{${param}\\}`, 'g'), params[param]);
    });
    return text;
  };

  static showAlert = (message, type = "info") => {
    const alertDiv = document.createElement("div");
    alertDiv.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 12px 20px;
      border-radius: 8px;
      color: white;
      font-weight: 600;
      z-index: 10001;
      max-width: 400px;
      text-align: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      animation: slideDown 0.3s ease-out;
      font-family: 'Segoe UI', sans-serif;
    `;

    const colors = {
      info: "background: linear-gradient(135deg, #3498db, #2980b9);",
      success: "background: linear-gradient(135deg, #27ae60, #229954);",
      warning: "background: linear-gradient(135deg, #f39c12, #e67e22);",
      error: "background: linear-gradient(135deg, #e74c3c, #c0392b);",
    };

    alertDiv.style.cssText += colors[type] || colors.info;

    const style = document.createElement("style");
    style.textContent = `
      @keyframes slideDown {
        from { transform: translateX(-50%) translateY(-20px); opacity: 0; }
        to { transform: translateX(-50%) translateY(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);

    alertDiv.textContent = message;
    document.body.appendChild(alertDiv);

    setTimeout(() => {
      alertDiv.style.animation = 'slideDown 0.3s ease-out reverse';
      setTimeout(() => alertDiv.remove(), 300);
    }, 4000);
  };

  static colorDistance = (a, b) => 
    Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2));

  static findClosestPaletteColor = (r, g, b, palette) => {
    let menorDist = Infinity;
    let cor = [0, 0, 0];
    if (!palette || palette.length === 0) {
      palette = window.state?.availableColors || [];
    }

    for (let i = 0; i < palette.length; i++) {
      const color = palette[i];
      if (!color.rgb) continue;
      
      const dist = Utils.colorDistance([r, g, b], [color.rgb.r, color.rgb.g, color.rgb.b]);
      if (dist < menorDist) {
        menorDist = dist;
        cor = [color.rgb.r, color.rgb.g, color.rgb.b];
      }
    }
    return cor;
  };

  static isWhitePixel = (r, g, b) =>
    r >= window.CONFIG?.WHITE_THRESHOLD && g >= window.CONFIG?.WHITE_THRESHOLD && b >= window.CONFIG?.WHITE_THRESHOLD;

  static createImageUploader = () =>
    new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/png,image/jpeg";
      input.onchange = () => {
        const file = input.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(file);
        }
      };
      input.click();
    });

  static createFileDownloader = (data, filename) => {
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  static createFileUploader = () =>
    new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".json";
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const data = JSON.parse(reader.result);
              resolve(data);
            } catch (error) {
              reject(error);
            }
          };
          reader.readAsText(file);
        }
      };
      input.click();
    });

  static extractAvailableColors = () => {
    const colorElements = document.querySelectorAll('[id^="color-"]');

    // Separate available and unavailable colors
    const availableColors = [];
    const unavailableColors = [];

    Array.from(colorElements).forEach((el) => {
      const colorId = parseInt(el.id.replace('color-', ''));
      const colorData = window.CONFIG?.COLOR_MAP?.[colorId];
      
      if (!colorData) return;

      const isDisabled = el.disabled || el.classList.contains('disabled') || 
                        el.style.opacity === '0.5' || el.style.pointerEvents === 'none';
      
      const colorInfo = {
        id: colorData.id,
        name: colorData.name,
        rgb: colorData.rgb,
        element: el,
        mapIndex: colorId
      };

      if (isDisabled) {
        unavailableColors.push(colorInfo);
      } else {
        availableColors.push(colorInfo);
      }
    });

    // Console log detailed color information
    console.log("=== CAPTURED COLORS STATUS ===");
    console.log(`Total available colors: ${availableColors.length}`);
    console.log(`Total unavailable colors: ${unavailableColors.length}`);
    console.log(`Total colors scanned: ${availableColors.length + unavailableColors.length}`);

    if (availableColors.length > 0) {
      console.log("Available colors:");
      availableColors.forEach(color => {
        if (color.rgb) {
          console.log(`  ${color.name} (ID: ${color.id}) - RGB(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`);
        }
      });
    }

    if (unavailableColors.length > 0) {
      console.log("Unavailable colors:");
      unavailableColors.forEach(color => {
        if (color.rgb) {
          console.log(`  ${color.name} (ID: ${color.id}) - RGB(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`);
        }
      });
    }

    console.log("=== END COLOR STATUS ===");

    return availableColors;
  };

  static formatTime = (ms) => {
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
    const days = Math.floor(ms / (1000 * 60 * 60 * 24));

    let result = "";
    if (days > 0) result += `${days}d `;
    if (hours > 0 || days > 0) result += `${hours}h `;
    if (minutes > 0 || hours > 0 || days > 0) result += `${minutes}m `;
    result += `${seconds}s`;

    return result;
  };

  static calculateEstimatedTime = (remainingPixels, charges, cooldown) => {
    if (remainingPixels <= 0) return 0;

    const paintingSpeedDelay = window.state?.paintingSpeed > 0 ? (1000 / window.state.paintingSpeed) : 1000;
    const timeFromSpeed = remainingPixels * paintingSpeedDelay;

    const cyclesNeeded = Math.ceil(remainingPixels / Math.max(charges, 1));
    const timeFromCharges = cyclesNeeded * cooldown;

    return Math.max(timeFromSpeed, timeFromCharges);
  };

  static saveProgress = () => {
    try {
      if (!window.state) return false;
      
      const progressData = {
        imageData: window.state.imageData,
        startPosition: window.state.startPosition,
        region: window.state.region,
        paintedPixels: window.state.paintedPixels,
        totalPixels: window.state.totalPixels,
        lastPosition: window.state.lastPosition,
        activeColorPalette: window.state.activeColorPalette,
        paintWhitePixels: window.state.paintWhitePixels,
        paintingSpeed: window.state.paintingSpeed,
        cooldownChargeThreshold: window.state.cooldownChargeThreshold,
        timestamp: Date.now()
      };
      
      localStorage.setItem('wplace-autoimage-progress', JSON.stringify(progressData));
      console.log("✅ Progress saved to localStorage");
      return true;
    } catch (error) {
      console.error("❌ Failed to save progress:", error);
      return false;
    }
  };

  static loadProgress = () => {
    try {
      const saved = localStorage.getItem('wplace-autoimage-progress');
      if (!saved) return null;
      
      const data = JSON.parse(saved);
      console.log("✅ Progress loaded from localStorage");
      return data;
    } catch (error) {
      console.error("❌ Failed to load progress:", error);
      return null;
    }
  };

  static clearProgress = () => {
    try {
      localStorage.removeItem('wplace-autoimage-progress');
      console.log("✅ Progress cleared from localStorage");
      return true;
    } catch (error) {
      console.error("❌ Failed to clear progress:", error);
      return false;
    }
  };

  static restoreProgress = (savedData) => {
    try {
      if (!window.state || !savedData) return false;
      
      // Restore state
      Object.assign(window.state, {
        imageData: savedData.imageData,
        startPosition: savedData.startPosition,
        region: savedData.region,
        paintedPixels: savedData.paintedPixels || 0,
        totalPixels: savedData.totalPixels,
        lastPosition: savedData.lastPosition || { x: 0, y: 0 },
        activeColorPalette: savedData.activeColorPalette || [],
        paintWhitePixels: savedData.paintWhitePixels !== undefined ? savedData.paintWhitePixels : true,
        paintingSpeed: savedData.paintingSpeed || window.CONFIG?.PAINTING_SPEED?.DEFAULT,
        cooldownChargeThreshold: savedData.cooldownChargeThreshold || window.CONFIG?.COOLDOWN_CHARGE_THRESHOLD,
        imageLoaded: !!savedData.imageData
      });
      
      console.log("✅ Progress restored to state");
      return true;
    } catch (error) {
      console.error("❌ Failed to restore progress:", error);
      return false;
    }
  };

  static saveProgressToFile = () => {
    try {
      if (!window.state) return false;
      
      const progressData = {
        imageData: window.state.imageData,
        startPosition: window.state.startPosition,
        region: window.state.region,
        paintedPixels: window.state.paintedPixels,
        totalPixels: window.state.totalPixels,
        lastPosition: window.state.lastPosition,
        activeColorPalette: window.state.activeColorPalette,
        paintWhitePixels: window.state.paintWhitePixels,
        paintingSpeed: window.state.paintingSpeed,
        cooldownChargeThreshold: window.state.cooldownChargeThreshold,
        timestamp: Date.now(),
        version: "1.0"
      };
      
      const filename = `wplace-progress-${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}.json`;
      Utils.createFileDownloader(JSON.stringify(progressData, null, 2), filename);
      Utils.showAlert(Utils.t("fileSaved"), "success");
      return true;
    } catch (error) {
      console.error("❌ Failed to save progress to file:", error);
      Utils.showAlert(Utils.t("fileError"), "error");
      return false;
    }
  };

  static loadProgressFromFile = async () => {
    try {
      const data = await Utils.createFileUploader();
      
      if (!data || !data.imageData) {
        throw new Error("Invalid file format");
      }
      
      Utils.restoreProgress(data);
      Utils.showAlert(Utils.t("fileLoaded"), "success");
      
      // Restore overlay if possible
      if (window.Utils.restoreOverlayFromData) {
        await window.Utils.restoreOverlayFromData();
      }
      
      return true;
    } catch (error) {
      console.error("❌ Failed to load progress from file:", error);
      Utils.showAlert(Utils.t("invalidFileFormat"), "error");
      return false;
    }
  };

  // Helper function to restore overlay from loaded data
  static restoreOverlayFromData = async () => {
    if (!window.state?.imageLoaded || !window.state.imageData || !window.state.startPosition || !window.state.region) {
      return false;
    }

    try {
      // Reconstruct image bitmap from data
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const imageData = window.state.imageData;
      
      canvas.width = imageData.width;
      canvas.height = imageData.height;
      
      const imgData = ctx.createImageData(imageData.width, imageData.height);
      imgData.data.set(imageData.data);
      ctx.putImageData(imgData, 0, 0);
      
      const imageBitmap = await createImageBitmap(canvas);
      
      // Restore overlay
      if (window.overlayManager) {
        await window.overlayManager.setImage(imageBitmap);
        await window.overlayManager.setPosition(window.state.startPosition, window.state.region);
        window.overlayManager.enable();
      }
      
      console.log("✅ Overlay restored from saved data");
      return true;
    } catch (error) {
      console.error("❌ Failed to restore overlay:", error);
      return false;
    }
  };
}

// Color matching function with caching
function findClosestColor(targetRgb, availableColors) {
  const cacheKey = `${targetRgb[0]},${targetRgb[1]},${targetRgb[2]}`;

  if (window.colorCache && window.colorCache.has(cacheKey)) {
    return window.colorCache.get(cacheKey);
  }

  const isNearWhite = targetRgb[0] >= 250 && targetRgb[1] >= 250 && targetRgb[2] >= 250;
  if (isNearWhite) {
    const whiteColor = availableColors.find(c => c.name === 'White');
    if (whiteColor) {
      return whiteColor.id;
    }
  }

  let minDistance = Number.POSITIVE_INFINITY;
  let closestColorId = availableColors[0]?.id || 1;

  for (let i = 0; i < availableColors.length; i++) {
    const color = availableColors[i];
    if (!color.rgb) continue;
    
    const distance = Math.sqrt(
      Math.pow(targetRgb[0] - color.rgb.r, 2) +
      Math.pow(targetRgb[1] - color.rgb.g, 2) +
      Math.pow(targetRgb[2] - color.rgb.b, 2)
    );

    if (distance < minDistance) {
      minDistance = distance;
      closestColorId = color.id;
    }
  }

  if (!window.colorCache) window.colorCache = new Map();
  window.colorCache.set(cacheKey, closestColorId);

  if (window.colorCache.size > 10000) {
    const firstKey = window.colorCache.keys().next().value;
    window.colorCache.delete(firstKey);
  }

  return closestColorId;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Utils, findClosestColor };
} else if (typeof window !== 'undefined') {
  window.Utils = Utils;
  window.findClosestColor = findClosestColor;
}
