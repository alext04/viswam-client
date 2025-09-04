/**
 * Authentication Module
 * Handles user authentication, token management, and session state
 */

class AuthManager {
    constructor() {
        this.currentUser = null;
        this.isLoggedIn = false;
        this.init();
    }

    // Initialize authentication state
    init() {
        const token = localStorage.getItem('authToken');
        if (token) {
            this.isLoggedIn = true;
            apiClient.setToken(token);
            this.loadUserProfile();
        }
    }

    // Load user profile from API
    async loadUserProfile() {
        try {
            const profile = await apiClient.getProfile();
            this.currentUser = profile;
            this.isLoggedIn = true;
            this.updateUI();
        } catch (error) {
            console.error('Failed to load user profile:', error);
            this.logout();
        }
    }

    // Login user
    async login(phone, password) {
        try {
            showLoading();
            
            const response = await apiClient.login(phone, password);
            
            if (response.access_token) {
                apiClient.setToken(response.access_token);
                this.isLoggedIn = true;
                await this.loadUserProfile();
                hideLoading();
                return { success: true };
            } else {
                hideLoading();
                return { success: false, error: 'Invalid response from server' };
            }
        } catch (error) {
            hideLoading();
            return { 
                success: false, 
                error: error.message || 'Login failed' 
            };
        }
    }

    // Sign up user
    async signup(phone, password, accountName) {
        try {
            showLoading();
            const response = await apiClient.signUp(phone, password, accountName);
            hideLoading();
            return { success: true, data: response };
        } catch (error) {
            hideLoading();
            return {
                success: false,
                error: error.message || 'Signup failed'
            };
        }
    }

    // Logout user
    logout() {
        this.currentUser = null;
        this.isLoggedIn = false;
        apiClient.clearToken();
        this.updateUI();
        
        // Redirect to login
        showSection('loginSection');
        hideSection('dashboardSection');
        hideSection('createRecordSection');
    }

    // Update UI based on authentication state
    updateUI() {
        if (window.location.pathname.endsWith('app.html')) {
            const loginBtn = document.getElementById('loginBtn');
            const logoutBtn = document.getElementById('logoutBtn');
            const loginSection = document.getElementById('loginSection');
            const dashboardSection = document.getElementById('dashboardSection');

            if (this.isLoggedIn) {
                // User is logged in
                if(loginBtn) loginBtn.classList.add('hidden');
                if(logoutBtn) logoutBtn.classList.remove('hidden');
                if(loginSection) loginSection.classList.add('hidden');
                if(dashboardSection) dashboardSection.classList.remove('hidden');
                
                // Load dashboard data
                this.loadDashboardData();
            } else {
                // User is not logged in
                if(loginBtn) loginBtn.classList.remove('hidden');
                if(logoutBtn) logoutBtn.classList.add('hidden');
                if(loginSection) loginSection.classList.remove('hidden');
                if(dashboardSection) dashboardSection.classList.add('hidden');
            }
        }
    }

    // Load dashboard data
    async loadDashboardData() {
        try {
            // Load categories for the create record form
            await this.loadCategories();
            
            // Load user records
            await this.loadUserRecords();
        } catch (error) {
            console.error('Failed to load dashboard data:', error);
        }
    }

    // Load categories
    async loadCategories() {
        try {
            const categories = await apiClient.getCategories();
            this.populateCategorySelect(categories);
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    }

    // Populate category select dropdown
    populateCategorySelect(categories) {
        const categorySelect = document.getElementById('recordCategory');
        if (!categorySelect) return;

        // Clear existing options
        categorySelect.innerHTML = '<option value="">Select a category</option>';
        
        // Add category options
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.title;
            categorySelect.appendChild(option);
        });
    }

    // Load user records
    async loadUserRecords() {
        try {
            if (!this.currentUser) return;
            
            const contributions = await apiClient.getUserContributions(this.currentUser.id);
            this.displayUserRecords(contributions);
        } catch (error) {
            console.error('Failed to load user records:', error);
        }
    }

    // Display user records
    displayUserRecords(contributions) {
        const recordsList = document.getElementById('recordsList');
        if (!recordsList) return;

    // Debug: log full contributions object so developer can inspect payload
    console.debug('User contributions payload:', contributions);

    if (!contributions || contributions.total_contributions === 0) {
            recordsList.innerHTML = '<p>No records found. Create your first record!</p>';
            return;
        }

        let html = `<h4>Total Contributions: ${contributions.total_contributions}</h4>`;
        
        // Display records by media type
        const mediaTypes = ['audio', 'video', 'text', 'image', 'document'];
        
        mediaTypes.forEach(mediaType => {
            const records = contributions[`${mediaType}_contributions`];
            if (records && records.length > 0) {
                html += `<h5>${mediaType.charAt(0).toUpperCase() + mediaType.slice(1)} Records (${records.length})</h5>`;
                records.forEach(record => {
                    // collect file info if present
                    const fileName = record.file_name || record.filename || record.file_url || record.uid || null;
                    html += `
                        <div class="list-item" data-record-id="${record.id}">
                            <div>
                                <h4>${record.title}</h4>
                                <p>${record.description || 'No description'}</p>
                                <p><strong>Category:</strong> ${record.category_id}</p>
                                <p><strong>Status:</strong> ${record.reviewed ? 'Reviewed' : 'Pending'}</p>
                                <p><strong>File:</strong> ${fileName ? String(fileName) : 'No file attached'}</p>
                                <button class="btn btn-link download-record" data-record-id="${record.id}">Download</button>
                            </div>
                        </div>
                    `;
                });
            }
        });

        recordsList.innerHTML = html;

        // Attach download handlers
        recordsList.querySelectorAll('.download-record').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const recordId = btn.getAttribute('data-record-id');
                try {
                    showLoading();
                    const res = await apiClient.getRecordUrl(recordId);
                    hideLoading();
                    // response may be { record_url: '...' } or { url: '...' }
                    const url = res && (res.record_url || res.url || res.recordUrl);
                    if (url) {
                        window.open(url, '_blank');
                    } else {
                        this.showError('Download URL not returned by server');
                    }
                } catch (err) {
                    hideLoading();
                    console.error('Failed to fetch record URL:', err);
                    this.showError('Failed to fetch download URL');
                }
            });
        });
    }

    // Get current user
    getCurrentUser() {
        return this.currentUser;
    }

    // Check if user is authenticated
    isAuthenticated() {
        return this.isLoggedIn;
    }

    // Require authentication for protected routes
    requireAuth() {
        if (!this.isAuthenticated()) {
            this.logout();
            return false;
        }
        return true;
    }
}

// Create and export a single instance
const authManager = new AuthManager();
