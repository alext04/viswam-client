/**
 * API Client for Corpus Collections Backend
 * Handles all HTTP requests to the backend API
 */

class ApiClient {
    constructor() {
    // Allow overriding base URL from the page (useful for a local proxy)
    // e.g. set window.__API_BASE__ = '/api' before loading scripts
    this.baseUrl = (window && window.__API_BASE__) ? window.__API_BASE__ : 'https://api.corpus.swecha.org/api/v1';
        this.token = localStorage.getItem('authToken');
    }

    // Set authentication token
    setToken(token) {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    // Clear authentication token
    clearToken() {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    // Get headers for authenticated requests
    getHeaders() {
        const headers = {
            'Content-Type': 'application/json',
        };
        
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }
        
        return headers;
    }

    // Make HTTP request
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        // Build headers: start with auth/default headers, then apply any overrides from options.headers.
        const baseHeaders = this.getHeaders();
        let mergedHeaders = {};
        if (options.headers && typeof options.headers === 'object') {
            mergedHeaders = { ...options.headers };
            // ensure Authorization is present when caller passed an explicit headers object
            if (baseHeaders.Authorization && !mergedHeaders['Authorization']) {
                mergedHeaders['Authorization'] = baseHeaders.Authorization;
            }
        } else {
            mergedHeaders = { ...baseHeaders };
        }

        // If body is FormData, drop any Content-Type header so the browser sets the correct multipart boundary
        if (options.body instanceof FormData) {
            if (mergedHeaders['Content-Type']) delete mergedHeaders['Content-Type'];
        }

        const config = {
            ...options,
            headers: mergedHeaders
        };

        try {
            const response = await fetch(url, config);

            if (!response.ok) {
                let errText = `HTTP ${response.status}: ${response.statusText}`;
                try {
                    const json = await response.json();
                    errText = json.detail || json.message || JSON.stringify(json);
                } catch (jsonErr) {
                    try {
                        const text = await response.text();
                        if (text) errText = text;
                    } catch (_) { /* ignore */ }
                }
                const err = new Error(errText);
                err.status = response.status;
                throw err;
            }

            const ct = response.headers.get('content-type') || '';
            if (!ct.includes('application/json')) {
                return await response.text();
            }
            return await response.json();
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Authentication endpoints
    async login(phone, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ phone, password })
        });
    }

    async signUp(phone, password, accountName) {
        return this.request('/users/', {
            method: 'POST',
            body: JSON.stringify({ 
                phone, 
                password, 
                name: accountName, // Corrected from account_name
                has_given_consent: true,
                role_ids: [3]
            })
        });
    }

    async getProfile() {
        return this.request('/auth/me');
    }

    // User endpoints
    async getUsers(skip = 0, limit = 100) {
        return this.request(`/users/?skip=${skip}&limit=${limit}`);
    }

    async getUser(userId) {
        return this.request(`/users/${userId}`);
    }

    async updateUser(userId, userData) {
        return this.request(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    }

    async changePassword(userId, passwordData) {
        return this.request(`/users/${userId}/change-password`, {
            method: 'PUT',
            body: JSON.stringify(passwordData)
        });
    }

    async getUserContributions(userId) {
        return this.request(`/users/${userId}/contributions`);
    }

    // Record endpoints
    async getRecords(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        try {
            return await this.request(`/records/?${queryString}`);
        } catch (error) {
            // Likely a CORS or permission error for public records endpoint. Log and return empty array so UI can continue.
            console.warn('getRecords failed, returning empty list as fallback:', error);
            return [];
        }
    }

    async getRecord(recordId) {
        return this.request(`/records/${recordId}`);
    }

    async createRecord(recordData) {
        return this.request('/records/', {
            method: 'POST',
            body: JSON.stringify(recordData)
        });
    }

    async updateRecord(recordId, recordData) {
        return this.request(`/records/${recordId}`, {
            method: 'PATCH',
            body: JSON.stringify(recordData)
        });
    }

    // Category endpoints
    async getCategories() {
        return this.request('/categories/');
    }

    async getCategory(categoryId) {
        return this.request(`/categories/${categoryId}`);
    }

    // Role endpoints
    async getRoles() {
        return this.request('/roles/');
    }

    async getRole(roleId) {
        return this.request(`/roles/${roleId}`);
    }

    // Task endpoints
    async exportUserData(exportFormat = 'json') {
        return this.request(`/tasks/export-data?export_format=${exportFormat}`, {
            method: 'POST'
        });
    }

    // File upload endpoints
    async uploadChunk(chunkData) {
        const formData = new FormData();
        formData.append('chunk', chunkData.chunk);
        formData.append('filename', chunkData.filename);
        formData.append('chunk_index', chunkData.chunk_index);
        formData.append('total_chunks', chunkData.total_chunks);
        formData.append('upload_uuid', chunkData.upload_uuid);

        return this.request('/records/upload/chunk', {
            method: 'POST',
            headers: {}, // Let browser set Content-Type for FormData
            body: formData
        });
    }

    async uploadRecord(recordData) {
        const formData = new FormData();
        
        // Add all form fields
        Object.keys(recordData).forEach(key => {
            formData.append(key, recordData[key]);
        });

        return this.request('/records/upload', {
            method: 'POST',
            headers: {}, // Let browser set Content-Type for FormData
            body: formData
        });
    }

    // Get temporary record file URL (presigned) for streaming/downloading
    async getRecordUrl(recordId) {
        return this.request(`/records/${recordId}/record-url`);
    }

    // Search endpoints
    async searchRecordsNearby(latitude, longitude, distanceMeters, filters = {}) {
        const params = {
            latitude,
            longitude,
            distance_meters: distanceMeters,
            ...filters
        };
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/records/search/nearby?${queryString}`);
    }

    async searchRecordsInBbox(minLat, minLng, maxLat, maxLng, filters = {}) {
        const params = {
            min_lat: minLat,
            min_lng: minLng,
            max_lat: maxLat,
            max_lng: maxLng,
            ...filters
        };
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/records/search/bbox?${queryString}`);
    }

    // Utility methods
    isAuthenticated() {
        return !!this.token;
    }

    getToken() {
        return this.token;
    }
}

// Create and export a single instance
const apiClient = new ApiClient();
