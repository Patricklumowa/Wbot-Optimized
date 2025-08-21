/**
 * WPlace Auto-Image Bot - GitHub Module Loader
 * Loads all modules from GitHub repository
 */

(function() {
    'use strict';

    // Configuration - UPDATE THESE URLs TO YOUR GITHUB REPO
    const GITHUB_BASE = 'https://raw.githubusercontent.com/YOUR-USERNAME/YOUR-REPO/main/src/';
    
    const MODULES = [
        { name: 'config', url: GITHUB_BASE + 'js/config.js', required: true },
        { name: 'i18n', url: GITHUB_BASE + 'js/i18n.js', required: true },
        { name: 'utils', url: GITHUB_BASE + 'js/utils.js', required: true },
        { name: 'tokenGenerator', url: GITHUB_BASE + 'js/tokenGenerator.js', required: true },
        { name: 'templates', url: GITHUB_BASE + 'html/templates.js', required: true },
        { name: 'uiManager', url: GITHUB_BASE + 'js/uiManager.js', required: true },
        { name: 'main', url: GITHUB_BASE + 'js/main.js', required: true }
    ];

    const CSS_FILES = [
        GITHUB_BASE + 'css/styles.css'
    ];

    class GitHubModuleLoader {
        constructor() {
            this.loadedModules = new Set();
            this.failedModules = new Set();
        }

        async loadCSS() {
            console.log('📁 Loading CSS from GitHub...');
            
            for (const cssUrl of CSS_FILES) {
                try {
                    await this.loadCSSFile(cssUrl);
                    console.log(`✅ CSS loaded: ${cssUrl}`);
                } catch (error) {
                    console.error(`❌ Failed to load CSS: ${cssUrl}`, error);
                }
            }
        }

        loadCSSFile(url) {
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.type = 'text/css';
                link.href = url;
                
                link.onload = resolve;
                link.onerror = reject;
                
                document.head.appendChild(link);
            });
        }

        async loadModules() {
            console.log('📦 Loading JavaScript modules from GitHub...');
            
            for (const module of MODULES) {
                try {
                    await this.loadModule(module);
                    this.loadedModules.add(module.name);
                    console.log(`✅ Module loaded: ${module.name}`);
                } catch (error) {
                    console.error(`❌ Failed to load module: ${module.name}`, error);
                    this.failedModules.add(module.name);
                    
                    if (module.required) {
                        throw new Error(`Required module ${module.name} failed to load from ${module.url}`);
                    }
                }
            }
        }

        async loadModule(module) {
            try {
                const response = await fetch(module.url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const code = await response.text();
                
                // Execute the module code
                eval(code);
                
                // Verify module was loaded correctly
                if (!this.verifyModule(module)) {
                    throw new Error(`Module ${module.name} did not expose expected objects`);
                }
                
            } catch (error) {
                throw new Error(`Failed to load ${module.name}: ${error.message}`);
            }
        }

        verifyModule(module) {
            switch (module.name) {
                case 'config':
                    return typeof window.CONFIG === 'object';
                case 'i18n':
                    return typeof window.TEXT === 'object';
                case 'utils':
                    return typeof window.Utils === 'function';
                case 'tokenGenerator':
                    return typeof window.TokenGenerator === 'function';
                case 'templates':
                    return typeof window.HTML_TEMPLATES === 'object';
                case 'uiManager':
                    return typeof window.UIManager === 'function';
                case 'main':
                    return typeof window.AutoImageController === 'function';
                default:
                    return true;
            }
        }

        async initialize() {
            try {
                console.log('🚀 Starting WPlace Auto-Image Bot GitHub loader...');
                
                // Load CSS first
                await this.loadCSS();
                
                // Load JavaScript modules
                await this.loadModules();
                
                // Verify critical components
                this.verifyCriticalComponents();
                
                console.log('✅ All modules loaded successfully from GitHub');
                console.log(`📊 Loaded: ${this.loadedModules.size}, Failed: ${this.failedModules.size}`);
                
                return true;
                
            } catch (error) {
                console.error('❌ GitHub module loading failed:', error);
                this.showLoadingError(error);
                return false;
            }
        }

        verifyCriticalComponents() {
            const critical = [
                { name: 'CONFIG', object: window.CONFIG },
                { name: 'TEXT', object: window.TEXT },
                { name: 'Utils', object: window.Utils },
                { name: 'TokenGenerator', object: window.TokenGenerator },
                { name: 'HTML_TEMPLATES', object: window.HTML_TEMPLATES },
                { name: 'UIManager', object: window.UIManager },
                { name: 'AutoImageController', object: window.AutoImageController }
            ];

            const missing = critical.filter(item => !item.object);
            
            if (missing.length > 0) {
                const missingNames = missing.map(item => item.name).join(', ');
                throw new Error(`Critical components missing: ${missingNames}`);
            }
        }

        showLoadingError(error) {
            const errorDiv = document.createElement('div');
            errorDiv.innerHTML = `
                <div style="
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: #ff4444;
                    color: white;
                    padding: 20px;
                    border-radius: 8px;
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    font-size: 14px;
                    z-index: 999999;
                    max-width: 400px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                    border: 1px solid #cc0000;
                ">
                    <div style="font-weight: bold; margin-bottom: 10px; font-size: 16px;">
                        ⚠️ WPlace Auto-Image Bot Failed to Load
                    </div>
                    <div style="margin-bottom: 10px;">
                        ${error.message}
                    </div>
                    <div style="font-size: 12px; opacity: 0.9; margin-bottom: 15px;">
                        Check the GitHub repository URL and try again.<br>
                        Current base URL: ${GITHUB_BASE}
                    </div>
                    <button onclick="this.parentElement.parentElement.remove()" style="
                        background: rgba(255,255,255,0.2);
                        border: none;
                        color: white;
                        padding: 8px 16px;
                        border-radius: 4px;
                        cursor: pointer;
                        font-size: 12px;
                    ">Close</button>
                </div>
            `;
            
            document.body.appendChild(errorDiv);
        }
    }

    // Start loading
    function startLoading() {
        const loader = new GitHubModuleLoader();
        window.githubModuleLoader = loader; // For debugging
        
        loader.initialize().then(success => {
            if (success) {
                console.log('🎉 WPlace Auto-Image Bot loaded from GitHub and ready!');
            } else {
                console.error('💥 WPlace Auto-Image Bot failed to start from GitHub');
            }
        });
    }

    // Check if DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startLoading);
    } else {
        startLoading();
    }

})();
