# LeadPilot – Production Deployment Guide

LeadPilot is a production-ready, multi-tenant AI-Powered Sales & Lead Management SaaS platform built with the MERN stack (MongoDB, Express.js, React.js, Node.js, Socket.io, BullMQ, Redis, Tailwind CSS, Redux Toolkit).

This deployment guide details all required environment variables, configuration steps, backend and frontend production deployment, database management, security controls, and startup procedures.

---

## 1. Required Environment Variables

### Backend Environment Variables (`/backend/.env`)
Create a `.env` file in the `backend/` directory with the following production values:

```env
# Server Configuration
PORT=5000
NODE_ENV=production
FRONTEND_URL=https://app.leadpilot.com,https://leadpilot.com

# Database Configuration (MongoDB Atlas or Production Replica Set)
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/leadpilot?retryWrites=true&w=majority

# JWT & Authentication Security
JWT_SECRET=your_extremely_secure_cryptographic_jwt_secret_min_64_chars
JWT_EXPIRE=15m
REFRESH_SECRET=your_extremely_secure_cryptographic_refresh_secret_min_64_chars

# Razorpay Production Payment Gateway
RAZORPAY_KEY_ID=rzp_live_your_production_key_id
RAZORPAY_KEY_SECRET=your_production_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_production_razorpay_webhook_secret

# Email Service Integration (SMTP / SendGrid / SES)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_smtp_password_or_api_key
EMAIL_FROM=noreply@leadpilot.com

# Redis & Background Queue Configuration (Optional / Managed Redis)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_secure_password
```

### Frontend Environment Variables (`/frontend/.env`)
Create a `.env` file in the `frontend/` directory with the following production values:

```env
VITE_API_URL=https://api.leadpilot.com/api/v1
VITE_SOCKET_URL=https://api.leadpilot.com
```

---

## 2. Backend Production Deployment

1. **Prerequisites**: Node.js v18+ installed on the production server (Ubuntu 22.04 LTS or Docker container).
2. **Install Dependencies**:
   ```bash
   cd backend
   npm ci --production
   ```
3. **Process Manager (PM2)**:
   Create a `ecosystem.config.js` in `backend/`:
   ```javascript
   module.exports = {
     apps: [
       {
         name: 'leadpilot-backend',
         script: 'src/server.js',
         instances: 'max',
         exec_mode: 'cluster',
         env: {
           NODE_ENV: 'production',
           PORT: 5000
         }
       }
     ]
   };
   ```
4. **Start with PM2**:
   ```bash
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

---

## 3. Frontend Production Deployment

1. **Build Frontend**:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
2. **Static Hosting**:
   Deploy the generated `frontend/dist/` directory to static hosting platforms (AWS S3 + CloudFront, Vercel, Netlify, or Nginx).
3. **Nginx Reverse Proxy Configuration (Example)**:
   ```nginx
   server {
       listen 80;
       server_name app.leadpilot.com;

       location / {
           root /var/www/leadpilot/frontend/dist;
           try_files $uri $uri/ /index.html;
       }

       location /api {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }

       location /socket.io {
           proxy_pass http://localhost:5000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection "upgrade";
           proxy_set_header Host $host;
       }
   }
   ```

---

## 4. MongoDB Production Configuration & Security

- **Replica Set**: Ensure MongoDB Atlas or self-hosted MongoDB runs as a 3-node replica set to support Mongoose transactions and high availability.
- **Access Control**: Enable SCRAM-SHA-256 authentication with strong password credentials. Restrict network IP whitelist to application server IPs only.
- **Indexes**: Automated indexes are configured via Mongoose schemas (`Organization`, `User`, `Lead`, `Task`, `Proposal`, `SubscriptionPlan`, `PaymentHistory`, `WebhookEvent`).

---

## 5. Payment Gateway (Razorpay) Configuration

- **Test Mode & Live Mode**: Use `rzp_test_...` credentials for sandbox verification and `rzp_live_...` credentials for production.
- **Webhook Endpoint**: Configure Razorpay Dashboard webhook URL to point to:
  `https://api.leadpilot.com/api/v1/subscriptions/webhook`
- **Supported Events**: `payment.captured`, `subscription.activated`, `subscription.charged`, `subscription.cancelled`.
- **Idempotency**: Webhook events are tracked via `WebhookEvent` model with unique `eventId` indexing to prevent duplicate processing.

---

## 6. Email Service Integration

- Integrated with SMTP (compatible with SendGrid, AWS SES, Mailgun, Postfix).
- Handles registration welcome emails, user workspace invitations, and secure password reset tokens.

---

## 7. Database Backup & Recovery Procedure

- **Automated Backup**: Schedule daily MongoDB Atlas snapshots or use `mongodump`:
  ```bash
  mongodump --uri="mongodb+srv://<username>:<password>@cluster0.mongodb.net/leadpilot" --out=/var/backups/leadpilot/$(date +%F)
  ```
- **Recovery**:
  ```bash
  mongorestore --uri="mongodb+srv://<username>:<password>@cluster0.mongodb.net/leadpilot" /var/backups/leadpilot/YYYY-MM-DD/leadpilot
  ```

---

## 8. Production Startup Summary

1. Verify MongoDB & Redis connectivity.
2. Start backend via `pm2 start ecosystem.config.js`.
3. Serve frontend static assets via Nginx / CDN.
4. Verify health check endpoint: `https://api.leadpilot.com/health`.
