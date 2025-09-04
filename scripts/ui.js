/**
 * UI Management Module
 * Handles DOM manipulation, form handling, and user interactions
 */

class UIManager {
    constructor() {
        this.currentTab = 'profile';
        this.init();
    }

    // Initialize UI
    init() {
        this.setupEventListeners();
        this.setupTabNavigation();
    }

    // Setup event listeners
    setupEventListeners() {
        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', this.handleLogin.bind(this));
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', this.handleLogout.bind(this));
        }

        // Create record button
        const createRecordBtn = document.getElementById('createRecordBtn');
        if (createRecordBtn) {
            createRecordBtn.addEventListener('click', this.showCreateRecordForm.bind(this));
        }

        // Create record form
        const createRecordForm = document.getElementById('createRecordForm');
        if (createRecordForm) {
            createRecordForm.addEventListener('submit', this.handleCreateRecord.bind(this));
        }

        // Cancel create record button
        const cancelCreateBtn = document.getElementById('cancelCreateBtn');
        if (cancelCreateBtn) {
            cancelCreateBtn.addEventListener('click', this.hideCreateRecordForm.bind(this));
        }

        // Edit profile button
        const editProfileBtn = document.getElementById('editProfileBtn');
        if (editProfileBtn) {
            editProfileBtn.addEventListener('click', this.handleEditProfile.bind(this));
        }
    }

    // Setup tab navigation
    setupTabNavigation() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tabName = button.getAttribute('data-tab');
                this.switchTab(tabName);
            });
        });
    }

    // Switch between tabs
    switchTab(tabName) {
        // Update tab buttons
        const tabButtons = document.querySelectorAll('.tab-btn');
        tabButtons.forEach(btn => btn.classList.remove('active'));
        
        const activeButton = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeButton) {
            activeButton.classList.add('active');
        }

        // Update tab content
        const tabContents = document.querySelectorAll('.tab-content');
        tabContents.forEach(content => content.classList.remove('active'));
        
        const activeContent = document.getElementById(`${tabName}Tab`);
        if (activeContent) {
            activeContent.classList.add('active');
        }

        this.currentTab = tabName;
    }

    // Handle login form submission
    async handleLogin(event) {
        event.preventDefault();
        
        const phone = document.getElementById('phone').value;
        const password = document.getElementById('password').value;

        if (!phone || !password) {
            this.showError('Please fill in all fields');
            return;
        }

        const result = await authManager.login(phone, password);
        
        if (result.success) {
            this.showSuccess('Login successful!');
            // UI will be updated by authManager
        } else {
            this.showError(result.error || 'Login failed');
        }
    }

    // Handle logout
    handleLogout() {
        authManager.logout();
        this.showSuccess('Logged out successfully');
    }

    // Show create record form
    showCreateRecordForm() {
        document.getElementById('dashboardSection').classList.add('hidden');
        document.getElementById('createRecordSection').classList.remove('hidden');
    }

    // Hide create record form
    hideCreateRecordForm() {
        document.getElementById('createRecordSection').classList.add('hidden');
        document.getElementById('dashboardSection').classList.remove('hidden');
    }

    // Populate the categories dropdown in the create record form
    populateCategoriesDropdown(categories) {
        const selectElement = document.getElementById('recordCategory');
        if (!selectElement) return;

        selectElement.innerHTML = '<option value="">Select a category...</option>'; // Clear existing options

        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            selectElement.appendChild(option);
        });
    }

    // Handle create record form submission with chunked file upload support
    async handleCreateRecord(event) {
        event.preventDefault();

        if (!authManager.requireAuth()) {
            return;
        }

        const formEl = event.target;
        const formData = new FormData(formEl);
        const fileInput = document.getElementById('recordFile');
        const file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

        const recordMeta = {
            title: formData.get('title'),
            description: formData.get('description'),
            media_type: formData.get('media_type'),
            language: formData.get('language'),
            release_rights: formData.get('release_rights'),
            category_id: formData.get('category_id'),
            user_id: authManager.getCurrentUser().id
        };

        const showProgress = (visible) => {
            const progressWrap = document.getElementById('uploadProgress');
            if (!progressWrap) return;
            if (visible) progressWrap.classList.remove('hidden'); else progressWrap.classList.add('hidden');
        };

        const updateProgress = (percent) => {
            const bar = document.getElementById('uploadProgressBar');
            const txt = document.getElementById('uploadProgressText');
            if (bar) bar.value = percent;
            if (txt) txt.textContent = `${Math.round(percent)}%`;
        };

        try {
            showLoading();

            // If there's no file, just create the record normally
            if (!file) {
                await apiClient.createRecord(recordMeta);
                hideLoading();
                this.showSuccess('Record created successfully!');
                formEl.reset();
                this.hideCreateRecordForm();
                await authManager.loadUserRecords();
                return;
            }

            // File present: perform chunked upload
            const CHUNK_SIZE = 1024 * 512; // 512KB
            const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
            const uploadUuid = (crypto && crypto.randomUUID) ? crypto.randomUUID() : (`upload-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);

            showProgress(true);
            updateProgress(0);

            // Upload chunks sequentially with simple retry
            for (let idx = 0; idx < totalChunks; idx++) {
                const start = idx * CHUNK_SIZE;
                const end = Math.min(start + CHUNK_SIZE, file.size);
                const chunkBlob = file.slice(start, end);

                const chunkData = {
                    chunk: chunkBlob,
                    filename: file.name,
                    chunk_index: idx,
                    total_chunks: totalChunks,
                    upload_uuid: uploadUuid
                };

                let attempts = 0;
                const maxAttempts = 3;
                let uploaded = false;

                while (!uploaded && attempts < maxAttempts) {
                    attempts += 1;
                    try {
                        await apiClient.uploadChunk(chunkData);
                        uploaded = true;
                    } catch (err) {
                        console.warn(`Chunk ${idx} upload attempt ${attempts} failed:`, err);
                        if (attempts >= maxAttempts) throw err;
                        // small backoff
                        await new Promise(r => setTimeout(r, 500 * attempts));
                    }
                }

                // update progress
                const percent = ((idx + 1) / totalChunks) * 100;
                updateProgress(percent);
            }

            // Finalize upload and create record
            const finalizeData = {
                ...recordMeta,
                upload_uuid: uploadUuid,
                filename: file.name,
                total_chunks: totalChunks
            };

            await apiClient.uploadRecord(finalizeData);

            hideLoading();
            updateProgress(100);
            this.showSuccess('File uploaded and record created successfully!');
            formEl.reset();
            showProgress(false);
            this.hideCreateRecordForm();
            await authManager.loadUserRecords();

        } catch (error) {
            hideLoading();
            showProgress(false);
            this.showError(`Failed to create/upload record: ${error.message || error}`);
        }
    }

    // Handle edit profile
    handleEditProfile() {
        // For now, just show a message
        this.showInfo('Edit profile functionality coming soon!');
    }

    // Show the loading overlay
    showLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.remove('hidden');
        }
    }

    // Hide the loading overlay
    hideLoading() {
        const loadingOverlay = document.getElementById('loadingOverlay');
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
        }
    }

    // Display user profile
    displayProfile(profile) {
        const profileInfo = document.getElementById('profileInfo');
        if (!profileInfo) return;

        profileInfo.innerHTML = `
            <p><strong>Name:</strong> ${profile.name || 'N/A'}</p>
            <p><strong>Phone:</strong> ${profile.phone || 'N/A'}</p>
            <p><strong>Email:</strong> ${profile.email || 'Not provided'}</p>
            <p><strong>Gender:</strong> ${profile.gender || 'Not specified'}</p>
            <p><strong>Place:</strong> ${profile.place || 'Not specified'}</p>
            <p><strong>Member since:</strong> ${new Date(profile.created_at).toLocaleDateString()}</p>
            <p><strong>Last login:</strong> ${profile.last_login_at ? new Date(profile.last_login_at).toLocaleDateString() : 'Never'}</p>
        `;
    }

    // Display list of records
    displayRecords(records) {
        const recordsList = document.getElementById('recordsList');
        if (!recordsList) return;

        if (records.length === 0) {
            recordsList.innerHTML = '<p>No records found.</p>';
            return;
        }

        recordsList.innerHTML = records.map(record => `
            <div class="list-item">
                <h4>${record.title}</h4>
                <p>${record.description}</p>
                <small>Language: ${record.language} | Media: ${record.media_type}</small>
            </div>
        `).join('');
    }

    // Show success message
    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    // Show error message
    showError(message) {
        this.showMessage(message, 'error');
    }

    // Show info message
    showInfo(message) {
        this.showMessage(message, 'info');
    }

    // Show message with type
    showMessage(message, type = 'info') {
        // Create message element
        const messageEl = document.createElement('div');
        messageEl.className = `message message-${type}`;
        messageEl.textContent = message;
        
        // Add to page
        document.body.appendChild(messageEl);
        
        // Remove after 5 seconds
        setTimeout(() => {
            if (messageEl.parentNode) {
                messageEl.parentNode.removeChild(messageEl);
            }
        }, 5000);
    }

    // Display categories in the Categories tab
    displayCategories(categories) {
        const categoriesList = document.getElementById('categoriesList');
        if (!categoriesList) return;

        if (!categories || categories.length === 0) {
            categoriesList.innerHTML = '<p>No categories found.</p>';
            return;
        }

        categoriesList.innerHTML = categories.map(category => `
            <div class="list-item">
                <h4>${category.title}</h4>
                <p>${category.description || 'No description available.'}</p>
                <small>ID: ${category.id} | Name: ${category.name}</small>
            </div>
        `).join('');
    }

    // Refresh dashboard data
    async refreshDashboard() {
        if (authManager.isAuthenticated()) {
            await authManager.loadDashboardData();
        }
    }
}

// Utility functions for showing/hiding sections
function showSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.remove('hidden');
    }
}

function hideSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('hidden');
    }
}

function showLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
    }
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }
}
