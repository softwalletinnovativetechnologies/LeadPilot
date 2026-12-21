const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Import v1 routers
const authRoutes = require('./routes/v1/authRoutes');
const organizationRoutes = require('./routes/v1/organizationRoutes');
const leadRoutes = require('./routes/v1/leadRoutes');
const subscriptionRoutes = require('./routes/v1/subscriptionRoutes');
const pipelineRoutes = require('./routes/v1/pipelineRoutes');
const taskRoutes = require('./routes/v1/taskRoutes');
const productRoutes = require('./routes/v1/productRoutes');
const proposalRoutes = require('./routes/v1/proposalRoutes');
const proposalPublicRoutes = require('./routes/proposalPublicRoutes');

const workflowRoutes = require('./routes/v1/workflowRoutes');

const analyticsRoutes = require('./routes/v1/analyticsRoutes');
const aiRoutes = require('./routes/v1/aiRoutes');

const superAdminRoutes = require('./routes/v1/superAdminRoutes');

dotenv.config();

connectDB();

const app = express();
const server = http.createServer(app);
const defaultOrigins = ['http://localhost:3000', 'http://localhost:5173'];
const frontendUrlEnv = process.env.FRONTEND_URL;

const allowedOrigins = frontendUrlEnv
  ? Array.from(new Set([...defaultOrigins, ...frontendUrlEnv.split(',').map(url => url.trim())]))
  : defaultOrigins;

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true
  }
});

global.io = io;

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());

// API Versioning under /api/v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/organizations', organizationRoutes);
app.use('/api/v1/leads', leadRoutes);
app.use('/api/v1/workflows', workflowRoutes);
app.use('/api/workflows', workflowRoutes);

app.use('/api/v1/subscriptions', subscriptionRoutes);
app.use('/api/v1/pipeline', pipelineRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
const revenueForecastRoutes = require('./routes/v1/revenueForecastRoutes');
app.use('/api/v1/revenue-forecast', revenueForecastRoutes);
app.use('/api/revenue-forecast', revenueForecastRoutes);

app.use('/api/v1/ai', aiRoutes);
app.use('/api/ai', aiRoutes);

app.use('/api/analytics', analyticsRoutes);

app.use('/api/v1/super-admin', superAdminRoutes);
app.use('/api/v1/admin', superAdminRoutes);
app.use('/api/v1/proposals', proposalRoutes);

// Public Client Proposal Portal (Secure token based)
app.use('/api/proposals/public', proposalPublicRoutes);

// Legacy routes support
app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/pipeline', pipelineRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/products', productRoutes);
app.use('/api/proposals', proposalRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    service: 'LeadPilot API v1',
    timestamp: new Date().toISOString() 
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`New client connected: ${socket.id}`);

  socket.on('join_organization', (orgId) => {
    socket.join(orgId);
    console.log(`Socket ${socket.id} joined organization room: ${orgId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`LeadPilot production-oriented backend running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  });
}

module.exports = { app, server, io };



