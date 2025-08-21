/**
 * WPlace Auto-Image Token Generator
 * Handles Turnstile token generation with optimization and retry logic
 */

class TokenGenerator {
  constructor() {
    this.turnstileToken = null;
    this.tokenExpiryTime = 0;
    this.tokenGenerationInProgress = false;
    this.retryCount = 0;
    this.MAX_RETRIES = 3;
    this.TOKEN_LIFETIME = 240000; // 4 minutes (tokens typically last 5 min, use 4 for safety)
    
    // Turnstile specific properties
    this.turnstileLoaded = false;
    this._turnstileContainer = null;
    this._turnstileWidgetId = null;
    this._lastSitekey = null;
    this._cachedSitekey = null;
    
    // Promise handling
    this._resolveToken = null;
    this.tokenPromise = new Promise((resolve) => { this._resolveToken = resolve });
  }

  setTurnstileToken(token) {
    if (this._resolveToken) {
      this._resolveToken(token);
      this._resolveToken = null;
    }
    this.turnstileToken = token;
    this.tokenExpiryTime = Date.now() + this.TOKEN_LIFETIME;
    this.retryCount = 0; // Reset retry count on successful token
  }

  isTokenValid() {
    return this.turnstileToken && Date.now() < this.tokenExpiryTime;
  }

  async ensureToken() {
    // Return cached token if still valid
    if (this.isTokenValid()) {
      return this.turnstileToken;
    }

    // Avoid multiple simultaneous token generations
    if (this.tokenGenerationInProgress) {
      console.log("🔄 Token generation already in progress, waiting...");
      await this.sleep(2000);
      return this.isTokenValid() ? this.turnstileToken : null;
    }

    this.tokenGenerationInProgress = true;
    
    try {
      console.log("🔄 Token expired or missing, generating new one...");
      const token = await this.handleCaptchaWithRetry();
      if (token) {
        this.setTurnstileToken(token);
        console.log("✅ Token generated successfully");
        return token;
      }
    } catch (error) {
      console.error("❌ Token generation failed after retries:", error);
      if (window.updateUI) window.updateUI("captchaNeeded", "error");
      if (window.Utils) window.Utils.showAlert(window.Utils.t("captchaNeeded"), "error");
    } finally {
      this.tokenGenerationInProgress = false;
    }
    
    return null;
  }

  async handleCaptchaWithRetry() {
    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const token = await this.handleCaptcha();
        if (token && token.length > 20) {
          return token;
        }
        throw new Error("Invalid token received");
      } catch (error) {
        console.warn(`❌ Token generation attempt ${attempt}/${this.MAX_RETRIES} failed:`, error);
        
        if (attempt < this.MAX_RETRIES) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 8000); // Exponential backoff, max 8s
          console.log(`⏳ Retrying in ${delay}ms...`);
          await this.sleep(delay);
        } else {
          throw error;
        }
      }
    }
  }

  async handleCaptcha() {
    const startTime = performance.now();
    try {
      // Use optimized token generation with automatic sitekey detection
      const sitekey = this.detectSitekey();
      console.log("🔑 Generating Turnstile token for sitekey:", sitekey);
      
      const token = await this.generatePaintToken(sitekey);
      
      if (token && token.length > 20) {
        const duration = Math.round(performance.now() - startTime);
        console.log(`✅ Turnstile token generated successfully in ${duration}ms`);
        return token;
      } else {
        throw new Error("Invalid or empty token received");
      }
    } catch (error) {
      const duration = Math.round(performance.now() - startTime);
      console.error(`❌ Turnstile token generation failed after ${duration}ms:`, error);
      
      // Fallback to original browser automation if Turnstile fails
      console.log("🔄 Falling back to browser automation...");
      return this.handleCaptchaFallback();
    }
  }

  async loadTurnstile() {
    if (this.turnstileLoaded && window.turnstile) {
      return Promise.resolve();
    }
    
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        this.turnstileLoaded = true;
        console.log("✅ Turnstile script loaded successfully");
        resolve();
      };
      script.onerror = () => {
        console.error("❌ Failed to load Turnstile script");
        reject(new Error('Failed to load Turnstile'));
      };
      document.head.appendChild(script);
    });
  }

  // Create or reuse the turnstile container
  ensureTurnstileContainer() {
    if (!this._turnstileContainer || !document.body.contains(this._turnstileContainer)) {
      // Clean up old container if it exists
      if (this._turnstileContainer) {
        this._turnstileContainer.remove();
      }
      
      this._turnstileContainer = document.createElement('div');
      this._turnstileContainer.style.cssText = `
        position: fixed !important;
        left: -9999px !important;
        top: -9999px !important;
        width: 300px !important;
        height: 65px !important;
        pointer-events: none !important;
        visibility: hidden !important;
        z-index: -1 !important;
      `;
      this._turnstileContainer.setAttribute('aria-hidden', 'true');
      this._turnstileContainer.id = 'turnstile-widget-container';
      document.body.appendChild(this._turnstileContainer);
    }
    return this._turnstileContainer;
  }

  async executeTurnstile(sitekey, action = 'paint') {
    await this.loadTurnstile();
    
    // Try to reuse existing widget if sitekey matches
    if (this._turnstileWidgetId && this._lastSitekey === sitekey && window.turnstile?.execute) {
      try {
        console.log("🔄 Reusing existing Turnstile widget...");
        const token = await Promise.race([
          window.turnstile.execute(this._turnstileWidgetId, { action }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Execute timeout')), 15000))
        ]);
        
        if (token && token.length > 20) {
          console.log("✅ Token generated via widget reuse");
          return token;
        }
      } catch (err) {
        console.warn('🔄 Widget reuse failed, creating new widget:', err.message);
      }
    }

    // Create new widget
    console.log("🆕 Creating new Turnstile widget...");
    return await this.createNewTurnstileWidget(sitekey, action);
  }

  async createNewTurnstileWidget(sitekey, action) {
    return new Promise((resolve, reject) => {
      try {
        // Clean up previous widget
        if (this._turnstileWidgetId && window.turnstile?.remove) {
          try {
            window.turnstile.remove(this._turnstileWidgetId);
          } catch (e) {
            console.warn('Failed to remove old widget:', e);
          }
        }

        const container = this.ensureTurnstileContainer();
        container.innerHTML = ''; // Clear container

        // Set timeout for widget creation
        const timeoutId = setTimeout(() => {
          resolve(null);
        }, 20000);

        const widgetId = window.turnstile.render(container, {
          sitekey,
          action,
          size: 'normal',
          retry: 'auto',
          'retry-interval': 8000,
          callback: (token) => {
            clearTimeout(timeoutId);
            console.log("✅ Turnstile widget callback triggered");
            resolve(token);
          },
          'error-callback': (error) => {
            clearTimeout(timeoutId);
            console.warn('🚨 Turnstile error-callback:', error);
            resolve(null);
          },
          'timeout-callback': () => {
            clearTimeout(timeoutId);
            console.warn('⏰ Turnstile timeout-callback');
            resolve(null);
          },
          'expired-callback': () => {
            console.warn('⚠️ Turnstile token expired');
            // Don't resolve here, let the main timeout handle it
          }
        });

        this._turnstileWidgetId = widgetId;
        this._lastSitekey = sitekey;
        
        if (!widgetId) {
          clearTimeout(timeoutId);
          resolve(null);
        }
      } catch (error) {
        console.error('❌ Error creating Turnstile widget:', error);
        reject(error);
      }
    });
  }

  async generatePaintToken(sitekey) {
    return this.executeTurnstile(sitekey, 'paint');
  }

  detectSitekey(fallback = '0x4AAAAAABpqJe8FO0N84q0F') {
    // Cache sitekey to avoid repeated DOM queries
    if (this._cachedSitekey) {
      return this._cachedSitekey;
    }

    try {
      // Try to find sitekey in data attributes
      const sitekeySel = document.querySelector('[data-sitekey]');
      if (sitekeySel) {
        const sitekey = sitekeySel.getAttribute('data-sitekey');
        if (sitekey && sitekey.length > 10) {
          this._cachedSitekey = sitekey;
          console.log("🔍 Sitekey detected from data attribute:", sitekey);
          return sitekey;
        }
      }

      // Try turnstile element
      const turnstileEl = document.querySelector('.cf-turnstile');
      if (turnstileEl?.dataset?.sitekey && turnstileEl.dataset.sitekey.length > 10) {
        this._cachedSitekey = turnstileEl.dataset.sitekey;
        console.log("🔍 Sitekey detected from turnstile element:", this._cachedSitekey);
        return this._cachedSitekey;
      }

      // Try global variable
      if (typeof window !== 'undefined' && window.__TURNSTILE_SITEKEY && window.__TURNSTILE_SITEKEY.length > 10) {
        this._cachedSitekey = window.__TURNSTILE_SITEKEY;
        console.log("🔍 Sitekey detected from global variable:", this._cachedSitekey);
        return this._cachedSitekey;
      }

      // Try script tags for inline sitekey
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const content = script.textContent || script.innerHTML;
        const sitekeyMatch = content.match(/sitekey['":\s]+(['"0-9a-zA-Z_-]{20,})/i);
        if (sitekeyMatch && sitekeyMatch[1] && sitekeyMatch[1].length > 10) {
          this._cachedSitekey = sitekeyMatch[1].replace(/['"]/g, '');
          console.log("🔍 Sitekey detected from script content:", this._cachedSitekey);
          return this._cachedSitekey;
        }
      }
    } catch (error) {
      console.warn('Error detecting sitekey:', error);
    }
    
    console.log("🔍 Using fallback sitekey:", fallback);
    this._cachedSitekey = fallback;
    return fallback;
  }

  // Cleanup method for when the script is disabled/reloaded
  cleanupTurnstile() {
    if (this._turnstileWidgetId && window.turnstile?.remove) {
      try {
        window.turnstile.remove(this._turnstileWidgetId);
      } catch (e) {
        console.warn('Failed to cleanup Turnstile widget:', e);
      }
    }
    
    if (this._turnstileContainer && document.body.contains(this._turnstileContainer)) {
      this._turnstileContainer.remove();
    }
    
    this._turnstileWidgetId = null;
    this._turnstileContainer = null;
    this._lastSitekey = null;
  }

  // Keep original method as fallback
  async handleCaptchaFallback() {
    return new Promise(async (resolve, reject) => {
      try {
        const timeoutPromise = this.sleep(20000).then(() => reject(new Error("Auto-CAPTCHA timed out.")));

        const solvePromise = (async () => {
          const mainPaintBtn = await this.waitForSelector('button.btn.btn-primary.btn-lg, button.btn-primary.sm\\:btn-xl', 200, 10000);
          if (!mainPaintBtn) throw new Error("Could not find the main paint button.");
          mainPaintBtn.click();
          await this.sleep(500);

          const transBtn = await this.waitForSelector('button#color-0', 200, 5000);
          if (!transBtn) throw new Error("Could not find the transparent color button.");
          transBtn.click();
          await this.sleep(500);

          const canvas = await this.waitForSelector('canvas', 200, 5000);
          if (!canvas) throw new Error("Could not find the canvas element.");

          canvas.setAttribute('tabindex', '0');
          canvas.focus();
          const rect = canvas.getBoundingClientRect();
          const centerX = Math.round(rect.left + rect.width / 2);
          const centerY = Math.round(rect.top + rect.height / 2);

          const clickEvent = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            clientX: centerX,
            clientY: centerY
          });

          canvas.dispatchEvent(clickEvent);
          await this.sleep(1000);

          return await this.waitForTurnstileToken();
        })();

        const result = await Promise.race([timeoutPromise, solvePromise]);
        resolve(result);
      } catch (error) {
        console.error("Auto-CAPTCHA failed:", error);
        reject(error);
      }
    });
  }

  async waitForTurnstileToken() {
    return new Promise((resolve) => {
      const checkForToken = () => {
        const tokenInputs = document.querySelectorAll('input[name="cf-turnstile-response"]');
        for (const input of tokenInputs) {
          if (input.value && input.value.length > 20) {
            console.log("✅ Turnstile token found via fallback method");
            resolve(input.value);
            return;
          }
        }
        setTimeout(checkForToken, 500);
      };
      checkForToken();
      setTimeout(() => resolve(null), 15000);
    });
  }

  async waitForSelector(selector, interval = 200, timeout = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const el = document.querySelector(selector);
      if (el) return el;
      await this.sleep(interval);
    }
    return null;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Optimized token initialization with better timing and error handling
  async initializeTokenGenerator() {
    // Skip if already have valid token
    if (this.isTokenValid()) {
      console.log("✅ Valid token already available, skipping initialization");
      if (window.updateUI) window.updateUI("tokenReady", "success");
      return;
    }

    try {
      console.log("🔧 Initializing Turnstile token generator...");
      if (window.updateUI) window.updateUI("initializingToken", "default");
      
      // Pre-load Turnstile script first to avoid delays later
      await this.loadTurnstile();
      
      const token = await this.handleCaptchaWithRetry();
      if (token) {
        this.setTurnstileToken(token);
        console.log("✅ Startup token generated successfully");
        if (window.updateUI) window.updateUI("tokenReady", "success");
        if (window.Utils) window.Utils.showAlert("🔑 Token generator ready!", "success");
      } else {
        console.warn("⚠️ Startup token generation failed, will retry when needed");
        if (window.updateUI) window.updateUI("tokenRetryLater", "warning");
      }
    } catch (error) {
      console.warn("⚠️ Startup token generation failed:", error);
      if (window.updateUI) window.updateUI("tokenRetryLater", "warning");
      // Don't show error alert for initialization failures, just log them
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { TokenGenerator };
} else if (typeof window !== 'undefined') {
  window.TokenGenerator = TokenGenerator;
}
