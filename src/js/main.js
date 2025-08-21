/**
 * WPlace Auto-Image Main Controller
 * Coordinates all modules and manages the application lifecycle
 */

// Core service classes
class WPlaceService {
    static async paintPixelInRegion(regionX, regionY, pixelX, pixelY, color, token) {
        try {
            if (!token) return "token_error";
            const payload = { coords: [pixelX, pixelY], colors: [color], t: token };
            const res = await fetch(`https://backend.wplace.live/s0/pixel/${regionX}/${regionY}`, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=UTF-8" },
                credentials: "include",
                body: JSON.stringify(payload),
            });
            if (res.status === 403) {
                console.error("❌ 403 Forbidden. Turnstile token might be invalid or expired.");
                return "token_error";
            }
            const data = await res.json();
            return data?.painted === 1;
        } catch (e) {
            console.error("Paint request failed:", e);
            return false;
        }
    }

    static async getCharges() {
        try {
            const res = await fetch("https://backend.wplace.live/me", {
                credentials: "include",
            });
            const data = await res.json();
            return {
                charges: data.charges?.count || 0,
                max: data.charges?.max || 1,
                cooldown: data.charges?.next || 5000,
            };
        } catch (e) {
            console.error("Failed to get charges:", e);
            return {
                charges: 0,
                max: 1,
                cooldown: 5000,
            };
        }
    }
}

class OverlayManager {
    constructor() {
        this.isEnabled = false;
        this.startCoords = null; // { region: {x, y}, pixel: {x, y} }
        this.imageBitmap = null;
        this.chunkedTiles = new Map(); // Map<"tileX,tileY", ImageBitmap>
        this.tileSize = 1000;
    }

    toggle() {
        this.isEnabled = !this.isEnabled;
        console.log(`Overlay ${this.isEnabled ? 'enabled' : 'disabled'}.`);
        return this.isEnabled;
    }

    enable() { this.isEnabled = true; }
    disable() { this.isEnabled = false; }
    clear() {
        this.disable();
        this.imageBitmap = null;
        this.chunkedTiles.clear();
    }

    async setImage(imageBitmap) {
        this.imageBitmap = imageBitmap;
        if (this.imageBitmap && this.startCoords) {
            await this.processImageIntoChunks();
        }
    }

    async setPosition(startPosition, region) {
        if (!startPosition || !region) {
            this.startCoords = null;
            this.chunkedTiles.clear();
            return;
        }
        this.startCoords = { region, pixel: startPosition };
        if (this.imageBitmap) {
            await this.processImageIntoChunks();
        }
    }

    async processImageIntoChunks() {
        if (!this.imageBitmap || !this.startCoords) return;

        this.chunkedTiles.clear();
        const { width: imageWidth, height: imageHeight } = this.imageBitmap;
        const { x: startPixelX, y: startPixelY } = this.startCoords.pixel;
        const { x: startRegionX, y: startRegionY } = this.startCoords.region;

        const endPixelX = startPixelX + imageWidth;
        const endPixelY = startPixelY + imageHeight;

        const startTileX = startRegionX + Math.floor(startPixelX / this.tileSize);
        const startTileY = startRegionY + Math.floor(startPixelY / this.tileSize);
        const endTileX = startRegionX + Math.floor(endPixelX / this.tileSize);
        const endTileY = startRegionY + Math.floor(endPixelY / this.tileSize);

        for (let ty = startTileY; ty <= endTileY; ty++) {
            for (let tx = startTileX; tx <= endTileX; tx++) {
                const tileKey = `${tx},${ty}`;

                // Calculate the portion of the image that overlaps with this tile
                const imgStartX = (tx - startRegionX) * this.tileSize - startPixelX;
                const imgStartY = (ty - startRegionY) * this.tileSize - startPixelY;

                // Crop coordinates within the source image
                const sX = Math.max(0, imgStartX);
                const sY = Math.max(0, imgStartY);
                const sW = Math.min(imageWidth - sX, this.tileSize - (sX - imgStartX));
                const sH = Math.min(imageHeight - sY, this.tileSize - (sY - imgStartY));

                if (sW <= 0 || sH <= 0) continue;

                // Destination coordinates on the new chunk canvas
                const dX = Math.max(0, -imgStartX);
                const dY = Math.max(0, -imgStartY);

                const chunkCanvas = new OffscreenCanvas(this.tileSize, this.tileSize);
                const chunkCtx = chunkCanvas.getContext('2d');
                chunkCtx.imageSmoothingEnabled = false;

                chunkCtx.drawImage(this.imageBitmap, sX, sY, sW, sH, dX, dY, sW, sH);

                // Blue marble effect
                if (window.state && window.state.blueMarbleEnabled) {
                    const imageData = chunkCtx.getImageData(0, 0, this.tileSize, this.tileSize);
                    const data = imageData.data;
                    for (let pixelY = 0; pixelY < this.tileSize; pixelY++) {
                        for (let pixelX = 0; pixelX < this.tileSize; pixelX++) {
                            const canvasX = pixelX;
                            const canvasY = pixelY;
                            const imageX = canvasX - dX;
                            const imageY = canvasY - dY;

                            if ((imageX + imageY) % 2 === 0) {
                                const index = (canvasY * this.tileSize + canvasX) * 4;
                                if (data[index + 3] > 0) {
                                    data[index + 3] = 0;
                                }
                            }
                        }
                    }
                    chunkCtx.putImageData(imageData, 0, 0);
                }

                const chunkBitmap = await chunkCanvas.transferToImageBitmap();
                this.chunkedTiles.set(tileKey, chunkBitmap);
            }
        }

        console.log(`Overlay processed into ${this.chunkedTiles.size} chunks.`);
    }

    async processAndRespondToTileRequest(eventData) {
        const { endpoint, blobID, blobData } = eventData;

        let finalBlob = blobData;

        if (this.isEnabled && this.chunkedTiles.size > 0) {
            const tileMatch = endpoint.match(/(\d+)\/(\d+)\.png/);
            if (tileMatch) {
                const tileX = parseInt(tileMatch[1], 10);
                const tileY = parseInt(tileMatch[2], 10);
                const tileKey = `${tileX},${tileY}`;

                const chunkBitmap = this.chunkedTiles.get(tileKey);
                if (chunkBitmap) {
                    try {
                        const originalTileBitmap = await createImageBitmap(blobData);
                        const canvas = new OffscreenCanvas(originalTileBitmap.width, originalTileBitmap.height);
                        const ctx = canvas.getContext('2d');
                        ctx.imageSmoothingEnabled = false;

                        // Draw original tile first
                        ctx.drawImage(originalTileBitmap, 0, 0);

                        // Set opacity and draw our solid overlay chunk on top
                        ctx.globalAlpha = window.state ? window.state.overlayOpacity : 0.5;
                        ctx.drawImage(chunkBitmap, 0, 0);

                        finalBlob = await canvas.convertToBlob({ type: 'image/png' });
                    } catch (e) {
                        console.error("Error compositing overlay:", e);
                    }
                }
            }
        }

        return finalBlob;
    }
}

class AutoImageController {
  constructor() {
    this.isInitialized = false;
    this.modules = {};
    this.version = "4.0.0";
    this.debugMode = false;
  }

  async initialize() {
    if (this.isInitialized) return;

    try {
      console.log(`🚀 Starting WPlace Auto-Image Bot v${this.version}`);
      
      // Initialize global state if not exists
      this.initializeGlobalState();
      
      // Initialize modules
      await this.initializeModules();
      
      // Setup global error handling
      this.setupErrorHandling();
      
      // Setup keyboard shortcuts
      this.setupKeyboardShortcuts();
      
      // Auto-save progress periodically
      this.setupAutoSave();
      
      this.isInitialized = true;
      console.log("✅ Auto-Image Bot initialization complete");
      
      // Show welcome message
      this.showWelcomeMessage();
      
    } catch (error) {
      console.error("❌ Failed to initialize Auto-Image Bot:", error);
      this.handleInitializationError(error);
    }
  }

  initializeGlobalState() {
    if (!window.state) {
      window.state = {
        // Image data
        imageLoaded: false,
        originalImage: null,
        processedImage: null,
        imagePixels: null,
        
        // Position and size
        startPosition: null,
        imageWidth: 0,
        imageHeight: 0,
        
        // Painting progress
        paintedPixels: 0,
        totalPixels: 0,
        currentPixelIndex: 0,
        paintingQueue: [],
        paintedMap: {},
        
        // Bot status
        running: false,
        paused: false,
        stopped: false,
        stopFlag: false,
        
        // Timing
        startTime: null,
        estimatedTime: 0,
        paintingSpeed: 1,
        lastPixelTime: 0,
        
        // Charges and cooldown
        currentCharges: 0,
        maxCharges: 1,
        lastChargeCheck: 0,
        cooldownActive: false,
        cooldown: 0,
        cooldownChargeThreshold: 1,
        
        // Colors
        availableColors: [],
        colorMap: new Map(),
        activeColorPalette: [],
        
        // Settings
        language: 'en',
        theme: 'Classic Autobot',
        paintingSpeedSetting: 3,
        aggressiveMode: false,
        
        // UI state
        minimized: false,
        statsVisible: false,
        overlayVisible: false,
        overlayOpacity: 0.5,
        blueMarbleEnabled: false,
        
        // Progress tracking
        sessionPixels: 0,
        sessionStartTime: null,
        lastSaveTime: 0
      };
    }

    // Ensure global objects exist
    if (!window.updateUI) {
      window.updateUI = () => {
        if (this.modules.ui) {
          this.modules.ui.updateUI();
        }
      };
    }

    // Add utility functions to global scope
    if (!window.Utils) {
      window.Utils = {
        sleep: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
        
        formatTime: (ms) => {
          const seconds = Math.floor(ms / 1000);
          const minutes = Math.floor(seconds / 60);
          const hours = Math.floor(minutes / 60);
          
          if (hours > 0) {
            return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
          } else if (minutes > 0) {
            return `${minutes}m ${seconds % 60}s`;
          } else {
            return `${seconds}s`;
          }
        },

        showAlert: (message, type = 'info') => {
          console.log(`[${type.toUpperCase()}] ${message}`);
          
          // Create toast notification
          const toast = document.createElement('div');
          toast.className = `auto-image-toast toast-${type}`;
          toast.textContent = message;
          toast.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'error' ? '#ff4444' : type === 'warning' ? '#ffaa00' : type === 'success' ? '#44aa44' : '#4488ff'};
            color: white;
            border-radius: 8px;
            font-family: Arial, sans-serif;
            font-size: 14px;
            z-index: 10000;
            box-shadow: 0 4px 8px rgba(0,0,0,0.3);
            max-width: 300px;
            word-wrap: break-word;
          `;
          
          document.body.appendChild(toast);
          
          // Auto-remove after 5 seconds
          setTimeout(() => {
            if (toast.parentNode) {
              toast.parentNode.removeChild(toast);
            }
          }, 5000);
        },

        saveProgress: () => {
          if (window.autoImageController.modules.progress) {
            return window.autoImageController.modules.progress.save();
          }
          return false;
        },

        loadProgress: () => {
          if (window.autoImageController.modules.progress) {
            const data = window.autoImageController.modules.progress.load();
            if (data) {
              window.autoImageController.modules.progress.restore(data);
              window.updateUI();
              return true;
            }
          }
          return false;
        },

        colorDistance: (rgb1, rgb2) => {
          const dr = rgb1[0] - rgb2[0];
          const dg = rgb1[1] - rgb2[1];
          const db = rgb1[2] - rgb2[2];
          return Math.sqrt(dr * dr + dg * dg + db * db);
        }
      };
    }
  }

  async initializeModules() {
    console.log("🔧 Initializing modules...");
    
    // Initialize Token Generator
    if (window.TokenGenerator) {
      this.modules.tokenGenerator = new window.TokenGenerator();
      await this.modules.tokenGenerator.initialize();
    }
    
    // Initialize UI Manager
    if (window.UIManager) {
      this.modules.ui = new window.UIManager();
      await this.modules.ui.initialize();
    }
    
    // Initialize Overlay Manager (placeholder)
    this.initializeOverlayManager();
    
    // Initialize other components
    this.initializeCanvasManager();
    this.initializePaintingEngine();
    this.initializeProgressManager();
    
    console.log("✅ All modules initialized");
  }

  initializeOverlayManager() {
    // Initialize full overlay functionality
    window.overlayManager = new OverlayManager();
    
    // Link overlay manager to global state
    window.overlayManager.state = window.state;
    
    // Expose overlay methods globally
    window.toggleOverlay = () => window.overlayManager.toggle();
    window.enableOverlay = () => window.overlayManager.enable();
    window.disableOverlay = () => window.overlayManager.disable();
    window.clearOverlay = () => window.overlayManager.clear();
    
    console.log("🖼️ Overlay manager initialized");
  }

  initializeCanvasManager() {
    // Enhanced canvas management functionality
    this.modules.canvas = {
      getPixelColor: (x, y) => {
        // Get pixel color from WPlace canvas
        try {
          const canvas = document.querySelector('canvas');
          if (!canvas) return null;
          
          const ctx = canvas.getContext('2d');
          const imageData = ctx.getImageData(x, y, 1, 1);
          return [imageData.data[0], imageData.data[1], imageData.data[2]];
        } catch (e) {
          console.error("Failed to get pixel color:", e);
          return null;
        }
      },
      
      placePixel: async (x, y, color) => {
        // Use WPlaceService to place pixel
        const regionX = Math.floor(x / 1000);
        const regionY = Math.floor(y / 1000);
        const pixelX = x % 1000;
        const pixelY = y % 1000;
        
        const token = window.autoImageController.modules.painter.turnstileToken;
        return await WPlaceService.paintPixelInRegion(regionX, regionY, pixelX, pixelY, color, token);
      },
      
      getCharges: async () => {
        // Get current charges from WPlace
        const chargeInfo = await WPlaceService.getCharges();
        return chargeInfo.charges;
      },

      // Load and process image
      async loadImage(file) {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0);
              
              const imageData = ctx.getImageData(0, 0, img.width, img.height);
              
              window.state.originalImage = img;
              window.state.processedImage = imageData;
              window.state.imageWidth = img.width;
              window.state.imageHeight = img.height;
              window.state.imageLoaded = true;
              
              resolve(imageData);
            };
            img.onerror = reject;
            img.src = e.target.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      },

      // Process image into painting queue
      async processImageForPainting(imageData, startX, startY, availableColors) {
        if (!window.autoImageController.modules.painter) {
          throw new Error("Painter module not initialized");
        }

        const result = await window.autoImageController.modules.painter.processImage(
          imageData, startX, startY, availableColors
        );

        window.state.paintingQueue = result.pixels;
        window.state.totalPixels = result.totalPixels;
        window.state.paintedPixels = 0;
        window.state.paintedMap = {};

        // Initialize painted map
        for (let y = 0; y < imageData.height; y++) {
          window.state.paintedMap[startY + y] = {};
        }

        console.log(`📊 Processed image: ${result.totalPixels} pixels to paint`);
        return result;
      },

      // Set start position for painting
      setStartPosition(x, y) {
        window.state.startPosition = { x, y };
        console.log(`📍 Start position set to (${x}, ${y})`);
        
        // If we have an image loaded, update the overlay
        if (window.state.imageLoaded && window.overlayManager) {
          const region = {
            x: Math.floor(x / 1000),
            y: Math.floor(y / 1000)
          };
          const pixel = {
            x: x % 1000,
            y: y % 1000
          };
          
          window.overlayManager.setPosition(pixel, region);
        }
      },

      // Create image bitmap for overlay
      async createImageBitmap(imageData) {
        const canvas = document.createElement('canvas');
        canvas.width = imageData.width;
        canvas.height = imageData.height;
        const ctx = canvas.getContext('2d');
        ctx.putImageData(imageData, 0, 0);
        
        return await createImageBitmap(canvas);
      }
    };
  }

  initializePaintingEngine() {
    // Painting logic with complete functionality
    this.modules.painter = {
      isRunning: false,
      paintingQueue: [],
      colorCache: new Map(),
      turnstileToken: null,
      
      // Color matching function with caching
      findClosestColor(targetRgb, availableColors) {
        const cacheKey = `${targetRgb[0]},${targetRgb[1]},${targetRgb[2]}`;

        if (this.colorCache.has(cacheKey)) {
          return this.colorCache.get(cacheKey);
        }

        // Handle near-white colors specially
        const isNearWhite = targetRgb[0] >= 250 && targetRgb[1] >= 250 && targetRgb[2] >= 250;
        if (isNearWhite) {
          const whiteEntry = availableColors.find(c => c.rgb[0] >= 250 && c.rgb[1] >= 250 && c.rgb[2] >= 250);
          if (whiteEntry) {
            this.colorCache.set(cacheKey, whiteEntry.id);
            return whiteEntry.id;
          }
        }

        let minDistance = Number.POSITIVE_INFINITY;
        let closestColorId = availableColors[0]?.id || 1;

        for (let i = 0; i < availableColors.length; i++) {
          const color = availableColors[i];
          const distance = this.colorDistance(targetRgb, color.rgb);
          if (distance < minDistance) {
            minDistance = distance;
            closestColorId = color.id;
            if (distance === 0) break;
          }
        }

        this.colorCache.set(cacheKey, closestColorId);

        // Limit cache size
        if (this.colorCache.size > 10000) {
          const firstKey = this.colorCache.keys().next().value;
          this.colorCache.delete(firstKey);
        }

        return closestColorId;
      },

      colorDistance(rgb1, rgb2) {
        const dr = rgb1[0] - rgb2[0];
        const dg = rgb1[1] - rgb2[1];
        const db = rgb1[2] - rgb2[2];
        return Math.sqrt(dr * dr + dg * dg + db * db);
      },

      // Process image into pixel data
      async processImage(imageData, startX, startY, availableColors) {
        const { data, width, height } = imageData;
        const pixels = [];
        let totalPixels = 0;

        for (let y = 0; y < height; y++) {
          for (let x = 0; x < width; x++) {
            const i = (y * width + x) * 4;
            const alpha = data[i + 3];
            
            if (alpha > 128) { // Only process non-transparent pixels
              const rgb = [data[i], data[i + 1], data[i + 2]];
              const colorId = this.findClosestColor(rgb, availableColors);
              
              pixels.push({
                x: startX + x,
                y: startY + y,
                color: colorId,
                originalRgb: rgb
              });
              totalPixels++;
            }
          }
        }

        return { pixels, totalPixels };
      },

      // Send pixel batch with token handling
      async sendPixelBatch(pixelBatch, regionX, regionY) {
        let token = this.turnstileToken;
        
        // Generate new token if we don't have one
        if (!token) {
          try {
            console.log("🔑 Generating Turnstile token for pixel batch...");
            token = await this.handleCaptcha();
            this.turnstileToken = token;
          } catch (error) {
            console.error("❌ Failed to generate Turnstile token:", error);
            return "token_error";
          }
        }

        const coords = new Array(pixelBatch.length * 2);
        const colors = new Array(pixelBatch.length);
        for (let i = 0; i < pixelBatch.length; i++) {
          const pixel = pixelBatch[i];
          coords[i * 2] = pixel.x;
          coords[i * 2 + 1] = pixel.y;
          colors[i] = pixel.color;
        }

        try {
          const payload = { coords, colors, t: token };

          const res = await fetch(`https://backend.wplace.live/s0/pixel/${regionX}/${regionY}`, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=UTF-8" },
            credentials: "include",
            body: JSON.stringify(payload),
          });

          if (res.status === 403) {
            console.error("❌ 403 Forbidden. Turnstile token might be invalid or expired.");
            
            // Try to generate a new token and retry once
            try {
              console.log("🔄 Regenerating Turnstile token after 403...");
              token = await this.handleCaptcha();
              this.turnstileToken = token;
              
              // Retry the request with new token
              const retryPayload = { coords, colors, t: token };
              const retryRes = await fetch(`https://backend.wplace.live/s0/pixel/${regionX}/${regionY}`, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=UTF-8" },
                credentials: "include",
                body: JSON.stringify(retryPayload),
              });
              
              if (retryRes.status === 403) {
                this.turnstileToken = null;
                return "token_error";
              }
              
              const retryData = await retryRes.json();
              return retryData?.painted === pixelBatch.length;
              
            } catch (retryError) {
              console.error("❌ Token regeneration failed:", retryError);
              this.turnstileToken = null;
              return "token_error";
            }
          }
          
          const data = await res.json();
          return data?.painted === pixelBatch.length;
        } catch (e) {
          console.error("Batch paint request failed:", e);
          return false;
        }
      },

      // Handle captcha token generation
      async handleCaptcha() {
        return new Promise((resolve, reject) => {
          if (window.TokenGenerator && window.autoImageController.modules.tokenGenerator) {
            window.autoImageController.modules.tokenGenerator.generateToken()
              .then(resolve)
              .catch(reject);
          } else {
            reject(new Error("Token generator not available"));
          }
        });
      },

      // Main painting process
      async startPainting() {
        if (this.isRunning) {
          console.warn("Painting is already running");
          return;
        }
        
        if (!window.state.imageLoaded || !window.state.startPosition) {
          console.error("Cannot start: no image loaded or start position set");
          return;
        }

        this.isRunning = true;
        window.state.running = true;
        window.state.startTime = Date.now();
        window.state.stopFlag = false;

        console.log("🎨 Starting painting process");

        try {
          // Get current charges
          const chargeInfo = await WPlaceService.getCharges();
          window.state.currentCharges = Math.floor(chargeInfo.charges);
          window.state.cooldown = chargeInfo.cooldown;

          // Process pixels in regions
          await this.paintByRegions();

          if (!window.state.stopFlag) {
            console.log("🎉 Painting completed successfully!");
            this.completePainting();
          }
        } catch (error) {
          console.error("❌ Painting failed:", error);
          this.stopPainting();
        }
      },

      // Paint pixels organized by regions for efficiency
      async paintByRegions() {
        const regionSize = 1000; // WPlace region size
        const regions = new Map(); // Map<"regionX,regionY", pixel[]>

        // Group pixels by region
        for (const pixel of window.state.paintingQueue) {
          const regionX = Math.floor(pixel.x / regionSize);
          const regionY = Math.floor(pixel.y / regionSize);
          const regionKey = `${regionX},${regionY}`;

          if (!regions.has(regionKey)) {
            regions.set(regionKey, []);
          }

          regions.get(regionKey).push({
            ...pixel,
            localX: pixel.x % regionSize,
            localY: pixel.y % regionSize
          });
        }

        console.log(`🗺️ Painting ${regions.size} regions with ${window.state.paintingQueue.length} total pixels`);

        // Paint each region
        for (const [regionKey, pixels] of regions) {
          if (window.state.stopFlag) break;

          const [regionX, regionY] = regionKey.split(',').map(Number);
          await this.paintRegion(regionX, regionY, pixels);
        }
      },

      // Paint a specific region with batching
      async paintRegion(regionX, regionY, pixels) {
        console.log(`🎨 Painting region ${regionX},${regionY} with ${pixels.length} pixels`);

        const batchSize = Math.max(1, Math.min(10, Math.floor(window.state.currentCharges)));
        let pixelBatch = [];

        for (let i = 0; i < pixels.length && !window.state.stopFlag; i++) {
          const pixel = pixels[i];

          // Skip if already painted
          if (window.state.paintedMap && window.state.paintedMap[pixel.y] && window.state.paintedMap[pixel.y][pixel.x]) {
            continue;
          }

          pixelBatch.push(pixel);

          // Send batch when full or at end
          if (pixelBatch.length >= batchSize || i === pixels.length - 1) {
            if (pixelBatch.length > 0) {
              await this.processBatch(pixelBatch, regionX, regionY);
              pixelBatch = [];
            }
          }

          // Check charges periodically
          if (i % 10 === 0) {
            await this.checkAndWaitForCharges();
          }
        }
      },

      // Process a batch of pixels
      async processBatch(pixelBatch, regionX, regionY) {
        let success = await this.sendPixelBatch(pixelBatch, regionX, regionY);
        
        if (success === "token_error") {
          console.warn("🔄 Token error, regenerating...");
          try {
            await this.handleCaptcha();
            success = await this.sendPixelBatch(pixelBatch, regionX, regionY);
            if (success === "token_error") {
              console.error("❌ Token generation failed twice, stopping");
              window.state.stopFlag = true;
              return;
            }
          } catch (e) {
            console.error("❌ Captcha failed:", e);
            window.state.stopFlag = true;
            return;
          }
        }

        if (success) {
          // Mark pixels as painted
          pixelBatch.forEach((pixel) => {
            if (!window.state.paintedMap) {
              window.state.paintedMap = {};
            }
            if (!window.state.paintedMap[pixel.y]) {
              window.state.paintedMap[pixel.y] = {};
            }
            window.state.paintedMap[pixel.y][pixel.x] = true;
            window.state.paintedPixels++;
          });

          window.state.currentCharges -= pixelBatch.length;
          this.updateProgress();

          // Save progress periodically
          if (window.state.paintedPixels % 50 === 0) {
            if (window.autoImageController.modules.progress) {
              window.autoImageController.modules.progress.save();
            }
          }

          // Apply painting speed delay
          if (window.state.paintingSpeedSetting && window.state.paintingSpeedSetting > 0) {
            const delayPerPixel = 1000 / window.state.paintingSpeedSetting;
            const totalDelay = Math.max(100, delayPerPixel * pixelBatch.length);
            await new Promise(resolve => setTimeout(resolve, totalDelay));
          }
        } else {
          console.warn(`⚠️ Batch failed for region ${regionX},${regionY} with ${pixelBatch.length} pixels. Will retry later.`);
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

        window.updateUI();
      },

      // Check charges and wait if needed
      async checkAndWaitForCharges() {
        const threshold = window.state.cooldownChargeThreshold || 1;
        
        while (window.state.currentCharges < threshold && !window.state.stopFlag) {
          const chargeInfo = await WPlaceService.getCharges();
          window.state.currentCharges = Math.floor(chargeInfo.charges);
          window.state.cooldown = chargeInfo.cooldown;

          if (window.state.currentCharges >= threshold) {
            this.updateProgress();
            break;
          }

          console.log(`⏳ Waiting for charges: ${window.state.currentCharges}/${threshold}, cooldown: ${Math.round(window.state.cooldown/1000)}s`);
          
          window.updateUI();
          await new Promise(resolve => setTimeout(resolve, Math.min(window.state.cooldown, 5000)));
        }
      },

      stopPainting() {
        this.isRunning = false;
        window.state.running = false;
        window.state.stopFlag = true;
        console.log("⏹️ Painting stopped");
        window.updateUI();
      },

      completePainting() {
        this.isRunning = false;
        window.state.running = false;
        console.log("✅ Painting process completed successfully");
        
        if (window.Utils) {
          window.Utils.showAlert("Painting completed!", "success");
        }
        
        window.updateUI();
      },

      async start() {
        await this.startPainting();
      },
      
      stop() {
        this.stopPainting();
      },
      
      async paintNextPixel() {
        // Legacy method for compatibility
        if (this.paintingQueue.length === 0) return;
        
        const pixel = this.paintingQueue.shift();
        const success = await WPlaceService.paintPixelInRegion(
          Math.floor(pixel.x / 1000),
          Math.floor(pixel.y / 1000),
          pixel.x % 1000,
          pixel.y % 1000,
          pixel.color,
          this.turnstileToken
        );
        
        if (success) {
          window.state.paintedPixels++;
          window.state.sessionPixels++;
          this.updateProgress();
        } else {
          // Re-queue failed pixel
          this.paintingQueue.unshift(pixel);
        }
        
        window.updateUI();
      },
      
      async waitForCooldown() {
        // Legacy method - now handled in checkAndWaitForCharges
        const baseDelay = Math.max(100, (11 - window.state.paintingSpeedSetting) * 500);
        const randomDelay = Math.random() * 200;
        await new Promise(resolve => setTimeout(resolve, baseDelay + randomDelay));
      },
      
      updateProgress() {
        const elapsed = Date.now() - window.state.startTime;
        const pixelsPerMs = window.state.paintedPixels / elapsed;
        const remainingPixels = window.state.totalPixels - window.state.paintedPixels;
        
        window.state.estimatedTime = remainingPixels / pixelsPerMs;
        window.state.paintingSpeed = Math.round(pixelsPerMs * 1000);
      },
      
      complete() {
        this.completePainting();
      }
    };
  }

  initializeProgressManager() {
    // Progress management
    this.modules.progress = {
      save() {
        const data = {
          version: window.autoImageController.version,
          timestamp: Date.now(),
          state: {
            imagePixels: window.state.imagePixels,
            paintingQueue: window.state.paintingQueue,
            paintedPixels: window.state.paintedPixels,
            totalPixels: window.state.totalPixels,
            startPosition: window.state.startPosition,
            imageWidth: window.state.imageWidth,
            imageHeight: window.state.imageHeight,
            settings: {
              paintingSpeedSetting: window.state.paintingSpeedSetting,
              aggressiveMode: window.state.aggressiveMode,
              language: window.state.language,
              theme: window.state.theme
            }
          }
        };
        
        try {
          localStorage.setItem('wplace-progress', JSON.stringify(data));
          window.state.lastSaveTime = Date.now();
          return true;
        } catch (error) {
          console.error("Failed to save progress:", error);
          return false;
        }
      },
      
      load() {
        try {
          const data = localStorage.getItem('wplace-progress');
          if (!data) return null;
          
          const parsed = JSON.parse(data);
          if (parsed.version !== window.autoImageController.version) {
            console.warn("Progress data version mismatch, migration may be needed");
          }
          
          return parsed;
        } catch (error) {
          console.error("Failed to load progress:", error);
          return null;
        }
      },
      
      restore(data) {
        if (!data || !data.state) return false;
        
        try {
          const state = data.state;
          
          // Restore core state
          window.state.imagePixels = state.imagePixels;
          window.state.paintingQueue = state.paintingQueue || [];
          window.state.paintedPixels = state.paintedPixels || 0;
          window.state.totalPixels = state.totalPixels || 0;
          window.state.startPosition = state.startPosition;
          window.state.imageWidth = state.imageWidth || 0;
          window.state.imageHeight = state.imageHeight || 0;
          
          // Restore settings
          if (state.settings) {
            window.state.paintingSpeedSetting = state.settings.paintingSpeedSetting || 3;
            window.state.aggressiveMode = state.settings.aggressiveMode || false;
            window.state.language = state.settings.language || 'en';
            window.state.theme = state.settings.theme || 'Classic Autobot';
          }
          
          // Update derived state
          window.state.imageLoaded = !!window.state.imagePixels;
          
          console.log("✅ Progress restored successfully");
          return true;
        } catch (error) {
          console.error("Failed to restore progress:", error);
          return false;
        }
      },
      
      exportToFile() {
        const data = this.save();
        if (!data) return;
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { 
          type: 'application/json' 
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wplace-progress-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
      },
      
      async importFromFile() {
        return new Promise((resolve) => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.json';
          
          input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) {
              resolve(false);
              return;
            }
            
            try {
              const text = await file.text();
              const data = JSON.parse(text);
              const success = this.restore(data);
              resolve(success);
            } catch (error) {
              console.error("Failed to import progress:", error);
              resolve(false);
            }
          };
          
          input.click();
        });
      }
    };
  }

  setupErrorHandling() {
    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      this.handleError(event.error);
    });

    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      this.handleError(event.reason);
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Only handle shortcuts when not typing in inputs
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      switch(e.key) {
        case 'F1':
          e.preventDefault();
          this.toggleDebugMode();
          break;
        case 'F2':
          e.preventDefault();
          if (this.modules.ui) this.modules.ui.toggleStats();
          break;
        case 'F3':
          e.preventDefault();
          if (this.modules.ui) this.modules.ui.toggleMinimize();
          break;
        case 'Escape':
          e.preventDefault();
          if (window.state.running && this.modules.painter) {
            this.modules.painter.stop();
          }
          break;
      }
    });
  }

  setupAutoSave() {
    // Auto-save every 30 seconds
    setInterval(() => {
      if (window.state.imageLoaded && this.modules.progress) {
        this.modules.progress.save();
      }
    }, 30000);
  }

  toggleDebugMode() {
    this.debugMode = !this.debugMode;
    console.log(`🔍 Debug mode ${this.debugMode ? 'enabled' : 'disabled'}`);
    
    if (this.debugMode) {
      this.showDebugInfo();
    }
  }

  showDebugInfo() {
    console.group("🔍 Debug Information");
    console.log("Version:", this.version);
    console.log("Initialized:", this.isInitialized);
    console.log("Modules:", Object.keys(this.modules));
    console.log("State:", window.state);
    console.groupEnd();
  }

  showWelcomeMessage() {
    if (window.Utils) {
      setTimeout(() => {
        window.Utils.showAlert(
          `Welcome to WPlace Auto-Image Bot v${this.version}! Press F1 for debug info.`,
          "success"
        );
      }, 1000);
    }
  }

  handleError(error) {
    console.error("🚨 Application error:", error);
    
    if (window.Utils) {
      window.Utils.showAlert(
        "An error occurred. Check console for details.",
        "error"
      );
    }
    
    // Try to save progress before potential crash
    if (this.modules.progress && window.state.imageLoaded) {
      try {
        this.modules.progress.save();
      } catch (saveError) {
        console.error("Failed to save progress during error handling:", saveError);
      }
    }
  }

  handleInitializationError(error) {
    const errorMessage = `Failed to initialize Auto-Image Bot: ${error.message}`;
    
    // Create minimal error UI
    const errorDiv = document.createElement('div');
    errorDiv.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4444;
        color: white;
        padding: 15px;
        border-radius: 8px;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 10000;
        max-width: 300px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      ">
        <strong>Auto-Image Bot Error</strong><br>
        ${errorMessage}<br>
        <button onclick="this.parentElement.remove()" style="
          margin-top: 10px;
          background: rgba(255,255,255,0.2);
          border: none;
          color: white;
          padding: 5px 10px;
          border-radius: 4px;
          cursor: pointer;
        ">Close</button>
      </div>
    `;
    
    document.body.appendChild(errorDiv);
  }

  // Public API methods
  async start() {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    if (this.modules.painter && window.state.imageLoaded && window.state.startPosition) {
      await this.modules.painter.start();
    } else {
      console.warn("Cannot start: missing requirements");
    }
  }

  stop() {
    if (this.modules.painter) {
      this.modules.painter.stop();
    }
  }

  save() {
    return this.modules.progress ? this.modules.progress.save() : false;
  }

  load() {
    if (this.modules.progress) {
      const data = this.modules.progress.load();
      if (data) {
        this.modules.progress.restore(data);
        window.updateUI();
        return true;
      }
    }
    return false;
  }

  getStatus() {
    return {
      version: this.version,
      initialized: this.isInitialized,
      running: window.state.running,
      imageLoaded: window.state.imageLoaded,
      paintedPixels: window.state.paintedPixels,
      totalPixels: window.state.totalPixels,
      progress: window.state.totalPixels > 0 ? 
        (window.state.paintedPixels / window.state.totalPixels * 100).toFixed(1) + '%' : '0%'
    };
  }
}

// Initialize the application
window.autoImageController = new AutoImageController();

// Auto-start when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.autoImageController.initialize();
  });
} else {
  // DOM already loaded
  window.autoImageController.initialize();
}

// Expose global helper functions for backward compatibility
window.startPainting = () => window.autoImageController.start();
window.stopPainting = () => window.autoImageController.stop();
window.saveProgress = () => window.autoImageController.save();
window.loadProgress = () => window.autoImageController.load();

// Additional global functions for full compatibility
window.processImage = async (imageData, startX, startY, availableColors) => {
  if (window.autoImageController.modules.canvas) {
    return await window.autoImageController.modules.canvas.processImageForPainting(
      imageData, startX, startY, availableColors
    );
  }
  throw new Error("Canvas module not initialized");
};

window.loadImage = async (file) => {
  if (window.autoImageController.modules.canvas) {
    return await window.autoImageController.modules.canvas.loadImage(file);
  }
  throw new Error("Canvas module not initialized");
};

window.setStartPosition = (x, y) => {
  if (window.autoImageController.modules.canvas) {
    window.autoImageController.modules.canvas.setStartPosition(x, y);
  }
};

window.getCharges = async () => {
  return await WPlaceService.getCharges();
};

window.findClosestColor = (targetRgb, availableColors) => {
  if (window.autoImageController.modules.painter) {
    return window.autoImageController.modules.painter.findClosestColor(targetRgb, availableColors);
  }
  return 1; // fallback
};

// Color palette functions
window.updateActiveColorPalette = () => {
  window.state.activeColorPalette = [];
  const activeSwatches = document.querySelectorAll('.wplace-color-swatch.active');
  if (activeSwatches) {
    activeSwatches.forEach(swatch => {
      const rgbStr = swatch.getAttribute('data-rgb');
      if (rgbStr) {
        const rgb = rgbStr.split(',').map(Number);
        window.state.activeColorPalette.push(rgb);
      }
    });
  }
};

window.toggleAllColors = (select, showingUnavailable = false) => {
  const swatches = document.querySelectorAll('.wplace-color-swatch');
  if (swatches) {
    swatches.forEach(swatch => {
      const isUnavailable = swatch.classList.contains('unavailable');
      if (!isUnavailable || showingUnavailable) {
        if (!isUnavailable) {
          if (select) {
            swatch.classList.add('active');
          } else {
            swatch.classList.remove('active');
          }
        }
      }
    });
  }
  window.updateActiveColorPalette();
};

// Stats update function
window.updateStats = async () => {
  try {
    const chargeInfo = await WPlaceService.getCharges();
    window.state.currentCharges = Math.floor(chargeInfo.charges);
    window.state.maxCharges = chargeInfo.max;
    window.state.cooldown = chargeInfo.cooldown;
  } catch (e) {
    console.error("Failed to update stats:", e);
  }
  
  window.updateUI();
};

// Initialize WPlaceService and OverlayManager globally
window.WPlaceService = WPlaceService;
window.OverlayManager = OverlayManager;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { AutoImageController };
} else if (typeof window !== 'undefined') {
  window.AutoImageController = AutoImageController;
}
