# Corpus CRUD Client

A simple, lightweight CRUD client for the Corpus Collections Backend API.

## 🚀 Features

- **User Authentication**: Login/logout with JWT tokens
- **Record Management**: Create, read, update records
- **Category Browsing**: View available categories
- **User Profile**: View and manage user information
- **Search**: Geographic and text-based search
- **Responsive Design**: Works on desktop and mobile

## 🏗️ Architecture

The client follows a modular architecture:

```
client/
├── index.html          # Main HTML structure
├── styles/
│   └── main.css       # Styling and responsive design
├── scripts/
│   ├── api.js         # API client for backend communication
│   ├── auth.js        # Authentication management
│   ├── ui.js          # UI interactions and DOM manipulation
│   └── main.js        # Main application coordination
└── README.md           # This file
```

### **Module Responsibilities**

- **`api.js`**: Handles all HTTP requests to the backend API
- **`auth.js`**: Manages user authentication state and tokens
- **`ui.js`**: Handles user interactions and form submissions
- **`main.js`**: Coordinates all modules and manages app lifecycle

## 🛠️ Setup

### Prerequisites

1. **Backend Running**: Ensure the corpus backend is running on `http://localhost:8000`
2. **Modern Browser**: Chrome, Firefox, Safari, or Edge (ES6+ support required)

### Quick Start

1. **Clone/Download**: Get the client files
2. **Open**: Open `index.html` in your web browser
3. **Login**: Use your backend credentials to log in
4. **Start Using**: Begin creating and managing records

### Development Setup

1. **Local Server**: For development, serve files from a local server:

   ```bash
   # Using Python 3
   python3 -m http.server 8080

   # Using Node.js
   npx serve .

   # Using PHP
   php -S localhost:8080
   ```

2. **Access**: Open `http://localhost:8080` in your browser

## 🔐 Authentication

The client uses JWT tokens for authentication:

- **Login**: Enter phone number and password
- **Token Storage**: Tokens are stored in localStorage
- **Auto-refresh**: Tokens are automatically included in API requests
- **Logout**: Clears tokens and returns to login screen

## 📱 Usage

### **Dashboard**

- View user profile information
- See contribution statistics
- Browse categories
- Access record management

### **Create Record**

1. Click "Create New Record" button
2. Fill in record details:
   - Title and description
   - Media type (audio, video, text, image, document)
   - Language selection
   - Category assignment
   - Release rights
3. Submit the form

### **View Records**

- Browse your contributions by media type
- See record status (reviewed/pending)
- View record details and metadata

### **Search**

- Geographic search by coordinates
- Bounding box search
- Filter by various criteria

## 🔧 Configuration

### **API Endpoint**

The client is configured to connect to `http://localhost:8000/api/v1` by default.

To change the backend URL, edit `scripts/api.js`:

```javascript
constructor() {
    this.baseUrl = 'http://your-backend-url/api/v1';
    // ...
}
```

### **Features**

Enable/disable features by modifying the respective modules:

- **Authentication**: Edit `auth.js`
- **Record Management**: Edit `ui.js`
- **API Endpoints**: Edit `api.js`

## 🐛 Troubleshooting

### **Common Issues**

1. **CORS Errors**: Ensure backend allows requests from client origin
2. **Authentication Fails**: Check backend is running and credentials are correct
3. **API Errors**: Verify backend endpoints match client expectations
4. **Styling Issues**: Ensure CSS file is properly loaded

### **Debug Mode**

Open browser console to see:

- API request/response logs
- Authentication status
- Error messages
- Application state

Access global objects for debugging:

```javascript
// In browser console
window.corpusApp.getStatus(); // App status
window.authManager.isAuthenticated(); // Auth status
window.apiClient.getToken(); // Current token
```

## 📚 API Reference

The client supports these backend endpoints:

- **Authentication**: `/auth/login`, `/auth/me`
- **Users**: `/users/`, `/users/{id}`, `/users/{id}/contributions`
- **Records**: `/records/`, `/records/{id}`, `/records/upload`
- **Categories**: `/categories/`
- **Search**: `/records/search/nearby`, `/records/search/bbox`
- **Tasks**: `/tasks/export-data`

## 🔮 Future Enhancements

- **File Upload**: Direct file upload support
- **Real-time Updates**: WebSocket integration
- **Offline Support**: Service worker for offline functionality
- **Advanced Search**: Full-text search and filters
- **User Management**: Admin panel for user management
- **Analytics**: Usage statistics and reporting

## 📄 License

This client is part of the Corpus Collections project.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For issues and questions:

1. Check the troubleshooting section
2. Review backend API documentation
3. Check browser console for errors
4. Verify backend is running and accessible
