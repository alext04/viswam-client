/**
 * Main Application Entry Point
 * Coordinates all modules and handles application lifecycle
 */

class CorpusClientApp {
    constructor() {
        this.isInitialized = false;
        this.init();
    }

    // Initialize the application
    async init() {
        try {
            console.log('Initializing Corpus CRUD Client...');
            
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.setupApp());
            } else {
                this.setupApp();
            }
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.showFatalError('Failed to initialize application');
        }
    }

        // Setup the application after DOM is ready
    setupApp() {
        try {
            // Initialize UI Manager
            this.uiManager = new UIManager();

            // Initialize API Client
            this.apiClient = new ApiClient();

            // Initialize Auth Manager
            this.authManager = new AuthManager(this.apiClient);

            // Setup event listeners
            this.setupEventListeners();

            // Initial UI setup
            this.authManager.updateUI();
            
            console.log('Corpus CRUD Client initialized successfully');
            
        } catch (error) {
            console.error('Failed to setup application:', error);
            this.uiManager.showFatalError('Failed to setup application');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
            const loginForm = document.getElementById('loginForm');
            if (loginForm) {
                loginForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const phone = document.getElementById('phone').value;
                    const password = document.getElementById('password').value;
                    const result = await this.authManager.login(phone, password);
                    if (result.success) {
                        window.location.href = 'app.html';
                    } else {
                        this.uiManager.showError(result.error);
                    }
                });
            }
        }

        if (window.location.pathname.endsWith('signup.html')) {
            const signupForm = document.getElementById('signupForm');
            if (signupForm) {
                signupForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const phone = document.getElementById('signupPhone').value;
                    const password = document.getElementById('signupPassword').value;
                    const accountName = document.getElementById('signupAccountName').value;
                    const result = await this.authManager.signup(phone, password, accountName);
                    if (result.success) {
                        alert('Signup successful! Please log in.');
                        window.location.href = 'index.html';
                    } else {
                        this.uiManager.showError(result.error);
                    }
                });
            }
        }

        if (window.location.pathname.endsWith('app.html')) {
            // Ensure user is authenticated
            if (!this.authManager.isAuthenticated()) {
                window.location.href = 'index.html';
                return;
            }

            // Logout button
            const logoutBtn = document.getElementById('logoutBtn');
            if (logoutBtn) {
                logoutBtn.addEventListener('click', () => {
                    this.authManager.logout();
                    window.location.href = 'index.html';
                });
            }

            // Load initial data for the page
            this.loadAppPageData();

            // Event listeners for showing/hiding the create record form
            const createRecordBtn = document.getElementById('createRecordBtn');
            if (createRecordBtn) {
                createRecordBtn.addEventListener('click', () => this.uiManager.showCreateRecordForm());
            }

            const cancelCreateBtn = document.getElementById('cancelCreateBtn');
            if (cancelCreateBtn) {
                cancelCreateBtn.addEventListener('click', () => this.uiManager.hideCreateRecordForm());
            }

            // Event listener for the create record form submission
            const createRecordForm = document.getElementById('createRecordForm');
            if (createRecordForm) {
                createRecordForm.addEventListener('submit', async (e) => {
                    // delegate form handling to UIManager (which implements chunked upload)
                    await this.uiManager.handleCreateRecord(e);
                });
            }
        }
    }

    // Load all necessary data for the main app page
    async loadAppPageData() {
        this.uiManager.showLoading();
        try {
            // Fetch categories and profile first (records may be restricted / CORS blocked)
            const [categories, profile] = await Promise.all([
                this.apiClient.getCategories(),
                this.apiClient.getProfile()
            ]);

            this.uiManager.populateCategoriesDropdown(categories);
            this.uiManager.displayProfile(profile);
            this.uiManager.displayCategories(categories);

            // Attempt to load public records, but tolerate failures (admin-only or CORS issues)
            try {
                const records = await this.apiClient.getRecords();
                // If the endpoint returns an object rather than an array, guard against it
                if (Array.isArray(records)) {
                    this.uiManager.displayRecords(records);
                } else if (records && records.results) {
                    this.uiManager.displayRecords(records.results);
                } else {
                    // Fallback to empty list
                    this.uiManager.displayRecords([]);
                }
            } catch (recordsErr) {
                // Likely CORS or 403/500 from admin-only endpoint. Fall back gracefully.
                console.warn('Public records endpoint unavailable, falling back to user contributions or empty view:', recordsErr);
                this.uiManager.showInfo('Public records are currently unavailable. Showing your contributions only.');

                // If user is authenticated, load their contributions via authManager which uses a safer endpoint
                if (this.authManager && this.authManager.isAuthenticated()) {
                    await this.authManager.loadUserRecords();
                } else {
                    // Not authenticated: show an empty records list
                    this.uiManager.displayRecords([]);
                }
            }

        } catch (error) {
            this.uiManager.showError(`Failed to load app data: ${error.message}`);
        } finally {
            this.uiManager.hideLoading();
        }
    }

    // createRecord handling is delegated to UIManager.handleCreateRecord

    // Show fatal error
    showFatalError(message) {
        this.uiManager.showFatalError(message);
    }
}

// Instantiate the main app class
const app = new CorpusClientApp();
