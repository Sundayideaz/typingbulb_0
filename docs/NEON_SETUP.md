# Neon PostgreSQL Setup Guide

## 🎯 Quick Setup

Your Neon database is already configured! Here's what's set up:

### Database Connection
- **Host**: `ep-withered-flower-a80584d0-pooler.eastus2.azure.neon.tech`
- **Database**: `TypingBulb`
- **User**: `TypingBulb_owner`
- **SSL**: Required (automatically handled)

### ✅ What's Already Done

1. **Environment Variables**: Your `.env` file is configured with the Neon connection string
2. **Database Schema**: Tables are ready to use (see migration files)
3. **API Server**: Express server configured to connect to Neon
4. **Frontend Integration**: App configured to use HTTP API for cloud sync

## 🚀 Running the Full Stack

### 1. Start the API Server
```bash
# Install server dependencies
cd server
npm install

# Start the API server
npm start
```

### 2. Start the Frontend
```bash
# In the main project directory
npm run dev
```

### 3. Verify Connection
- Visit: `http://localhost:3001/api/health`
- Should show: `{"status":"healthy","database":"connected"}`

## 📊 Database Schema

Your Neon database includes these tables:

### `users`
- User authentication and profiles
- Links to projects via `user_id`

### `projects` 
- Complete neural network projects
- Stores `network_state` as JSONB
- Supports public/private sharing

### `user_sessions`
- Session management
- Tracks login activity

### `password_resets`
- Password reset functionality
- Token-based reset system

## 🔧 Configuration Details

### Environment Variables
```env
VITE_DATABASE_URL=postgresql://TypingBulb_owner:npg_w6kZRbHo8dyK@ep-withered-flower-a80584d0-pooler.eastus2.azure.neon.tech/TypingBulb?sslmode=require
VITE_API_URL=http://localhost:3001/api
```

### Connection Pooling
- Uses `pg` Pool for efficient connections
- SSL automatically configured
- Connection retry logic included

## 🛠 Development Workflow

### Local Development
1. **Frontend Only**: Works offline with localStorage
2. **With API**: Full cloud sync with Neon database
3. **Hybrid**: Automatic fallback to local storage if API unavailable

### Production Deployment
1. Deploy API server to your hosting platform
2. Update `VITE_API_URL` to production API URL
3. Build and deploy frontend

## 📈 Monitoring & Maintenance

### Health Checks
- API: `GET /api/health`
- Database: Automatic connection testing
- Frontend: Sync status indicator

### Backup Strategy
- Export projects via UI
- Database backups via Neon console
- Local storage as fallback

## 🔒 Security Features

- **SSL/TLS**: All connections encrypted
- **Row Level Security**: Users can only access their data
- **Session Management**: Secure token-based auth
- **Input Validation**: SQL injection protection

## 🚨 Troubleshooting

### Connection Issues
1. Check Neon database status in console
2. Verify connection string in `.env`
3. Ensure API server is running
4. Check network connectivity

### Common Errors
- **ECONNREFUSED**: API server not running
- **SSL Error**: Connection string missing `?sslmode=require`
- **Auth Error**: Invalid user session

### Debug Mode
Enable detailed logging:
```javascript
// In browser console
localStorage.setItem('debug', 'typing-bulb:*');
```

## 📚 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/projects?user_id=X` | Get user projects |
| POST | `/api/projects` | Create/update project |
| DELETE | `/api/projects/:id` | Delete project |
| GET | `/api/projects/public` | Get public projects |
| PATCH | `/api/projects/:id/share` | Update sharing |

## 🎉 Next Steps

Your Neon integration is complete! The app now:

1. ✅ Stores data in Neon PostgreSQL
2. ✅ Syncs across devices
3. ✅ Works offline with local fallback
4. ✅ Supports user authentication
5. ✅ Enables project sharing

Start the servers and enjoy your neural network platform with cloud sync! 🧠⚡