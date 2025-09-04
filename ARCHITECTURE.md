# Corpus CRUD Client Architecture

## 🎯 Overview

This document describes the architecture and implementation of the Corpus CRUD Client, a simple, lightweight frontend application for interacting with the Corpus Collections Backend API.

## 🏗️ System Architecture

### **High-Level Design**

```
┌─────────────────┐    HTTP/REST    ┌─────────────────┐
│   CRUD Client   │ ◄─────────────► │  Backend API    │
│   (Frontend)    │                 │  (FastAPI)      │
└─────────────────┘                 └─────────────────┘
         │
         ▼
┌─────────────────┐
│   LocalStorage  │
│   (JWT Tokens)  │
└─────────────────┘
```

### **Client Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                    index.html                              │
│                 (Main Structure)                           │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    main.js                                 │
│              (Application Coordinator)                      │
└─────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┼─────────┐
                    ▼         ▼         ▼
        ┌─────────────┐ ┌──────────┐ ┌──────────┐
        │   api.js    │ │ auth.js  │ │  ui.js   │
        │ (API Client)│ │(Auth Mgr)│ │(UI Mgr)  │
        └─────────────┘ └──────────┘ └──────────┘
```

## 🔧 Module Design

### **1. API Client (`api.js`)**

**Purpose**: Centralized HTTP client for all backend API communication

**Key Features**:

- Automatic token management
- Error handling and response validation
- Support for all CRUD operations
- File upload capabilities
- Geographic search endpoints

**Class Structure**:

```javascript
class ApiClient {
    constructor()           // Initialize with base URL and token
    setToken(token)         // Set authentication token
    clearToken()            // Clear authentication token
    request(endpoint, opts) // Generic HTTP request method
    // ... specific endpoint methods
}
```

**Supported Endpoints**:

- Authentication: `/auth/login`, `/auth/me`
- Users: `/users/`, `/users/{id}`, `/users/{id}/contributions`
- Records: `/records/`, `/records/{id}`, `/records/upload`
- Categories: `/categories/`
- Search: `/records/search/nearby`, `/records/search/bbox`
- Tasks: `/tasks/export-data`

### **2. Authentication Manager (`auth.js`)**

**Purpose**: Manage user authentication state and session management

**Key Features**:

- JWT token storage and management
- Automatic profile loading
- Session persistence across page reloads
- Dashboard data management

**Class Structure**:

```javascript
class AuthManager {
    constructor()           // Initialize auth state
    init()                 // Load saved tokens
    login(phone, pwd)      // Authenticate user
    logout()               // Clear session
    loadUserProfile()      // Fetch user data
    updateUI()             // Update UI state
    // ... utility methods
}
```

**Authentication Flow**:

1. User enters credentials
2. Client sends login request
3. Backend returns JWT token
4. Token stored in localStorage
5. User profile loaded automatically
6. UI updated to show authenticated state

### **3. UI Manager (`ui.js`)**

**Purpose**: Handle user interactions and DOM manipulation

**Key Features**:

- Event listener management
- Form handling and validation
- Tab navigation
- Message display system
- Section visibility control

**Class Structure**:

```javascript
class UIManager {
    constructor()           // Initialize UI
    init()                 // Setup event listeners
    setupEventListeners()  // Bind DOM events
    setupTabNavigation()   // Configure tabs
    switchTab(tabName)     // Change active tab
    // ... form handlers and UI methods
}
```

**UI Components**:

- Login/Logout forms
- Dashboard with tabs
- Record creation form
- Category browsing
- User profile display

### **4. Main Application (`main.js`)**

**Purpose**: Coordinate all modules and manage application lifecycle

**Key Features**:

- Application initialization
- Global error handling
- Periodic data refresh
- Utility functions for other modules

**Class Structure**:

```javascript
class CorpusClientApp {
    constructor()           // Initialize app
    init()                 // Setup application
    setupApp()             // Configure modules
    setupErrorHandling()   // Global error handling
    setupPeriodicRefresh() // Auto-refresh data
    // ... utility methods
}
```

## 🔄 Data Flow

### **Authentication Flow**

```
User Input → UI Manager → Auth Manager → API Client → Backend
    ↑                                                      ↓
    └─────────────── JWT Token ←───────────────────────────┘
```

### **Record Creation Flow**

```
Form Submit → UI Manager → Auth Manager → API Client → Backend
    ↑                                                      ↓
    └─────────────── Success/Error ←────────────────────────┘
```

### **Data Loading Flow**

```
Page Load → Main App → Auth Manager → API Client → Backend
    ↑                                                      ↓
    └─────────────── UI Update ←────────────────────────────┘
```

## 🎨 UI/UX Design

### **Design Principles**

- **Simplicity**: Clean, minimal interface
- **Responsiveness**: Works on all device sizes
- **Accessibility**: Clear navigation and feedback
- **Consistency**: Uniform styling and behavior

### **Layout Structure**

```
┌─────────────────────────────────────┐
│              Header                 │
│  Title + Login/Logout Buttons      │
├─────────────────────────────────────┤
│                                     │
│            Main Content             │
│                                     │
│  ┌─────────┬─────────┬─────────┐   │
│  │ Profile │ Records │Categories│   │
│  │  Tab    │  Tab    │  Tab    │   │
│  └─────────┴─────────┴─────────┘   │
│                                     │
└─────────────────────────────────────┘
```

### **Responsive Design**

- **Desktop**: Full-width layout with side-by-side content
- **Tablet**: Adjusted spacing and font sizes
- **Mobile**: Stacked layout with touch-friendly buttons

## 🔒 Security Features

### **Authentication Security**

- JWT tokens stored in localStorage
- Automatic token inclusion in API requests
- Token validation on app startup
- Secure logout with token clearing

### **Data Security**

- All API requests use HTTPS (in production)
- User data only accessible to authenticated users
- Input validation on client side
- XSS protection through proper DOM manipulation

## 🚀 Performance Features

### **Optimization Strategies**

- **Lazy Loading**: Data loaded only when needed
- **Caching**: Categories and user data cached locally
- **Minimal DOM Updates**: Efficient UI state management
- **Async Operations**: Non-blocking API calls

### **Resource Management**

- **Memory**: Clean event listener management
- **Network**: Efficient API request handling
- **Storage**: Minimal localStorage usage

## 🧪 Testing Strategy

### **Test Page (`test-client.html`)**

- **Backend Connection**: Verify API accessibility
- **API Client**: Test HTTP request handling
- **Authentication**: Verify token management
- **Categories**: Test data loading

### **Debug Features**

- Console logging for all major operations
- Global objects accessible for debugging
- Error tracking and reporting
- Network request monitoring

## 🔧 Configuration

### **Environment Variables**

- **API Base URL**: Configurable backend endpoint
- **Feature Flags**: Enable/disable specific functionality
- **Debug Mode**: Enhanced logging and error reporting

### **Customization Points**

- **Styling**: CSS variables for theming
- **Endpoints**: Easy API endpoint modification
- **UI Components**: Modular component system
- **Authentication**: Pluggable auth providers

## 📱 Browser Support

### **Required Features**

- **ES6+**: Arrow functions, classes, async/await
- **Fetch API**: Modern HTTP client
- **LocalStorage**: Client-side storage
- **CSS Grid/Flexbox**: Modern layout system

### **Supported Browsers**

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## 🔮 Future Enhancements

### **Planned Features**

- **File Upload**: Direct file upload with progress
- **Real-time Updates**: WebSocket integration
- **Offline Support**: Service worker implementation
- **Advanced Search**: Full-text and filter search
- **User Management**: Admin panel functionality

### **Architecture Improvements**

- **State Management**: Centralized state store
- **Component System**: Reusable UI components
- **Routing**: Client-side routing
- **Build System**: Module bundling and optimization

## 📚 Development Guidelines

### **Code Style**

- **ES6+**: Use modern JavaScript features
- **Classes**: Object-oriented design
- **Async/Await**: Promise-based operations
- **Error Handling**: Comprehensive error management

### **File Organization**

- **Separation of Concerns**: Each module has a single responsibility
- **Dependency Management**: Clear module dependencies
- **Naming Conventions**: Consistent file and function naming
- **Documentation**: Inline code documentation

### **Testing Approach**

- **Manual Testing**: Interactive test page
- **Console Testing**: Browser developer tools
- **API Testing**: Direct endpoint verification
- **Integration Testing**: Full workflow testing

## 🎯 Conclusion

The Corpus CRUD Client provides a solid foundation for interacting with the backend API. Its modular architecture makes it easy to extend and maintain, while the simple design ensures it's accessible to users of all technical levels.

The client successfully demonstrates:

- **Clean Architecture**: Well-separated concerns
- **Modern JavaScript**: ES6+ features and best practices
- **Responsive Design**: Works across all devices
- **Security**: Proper authentication and data handling
- **Performance**: Efficient data loading and UI updates

This architecture serves as an excellent starting point for building more complex features and can easily be extended to support additional functionality as requirements evolve.
