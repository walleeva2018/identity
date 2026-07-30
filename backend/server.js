import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

// Cache the connection across serverless invocations
let connected = false;
async function connectDB() {
  if (connected) return;
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/fingerid');
  connected = true;
}

// Vercel: export app as default (no app.listen)
// Local dev: detect by absence of VERCEL env var and start the server
if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      console.log('MongoDB connected');
      app.listen(PORT, () => console.log(`Server running on :${PORT}`));
    })
    .catch((err) => {
      console.error('MongoDB connection failed:', err.message);
      process.exit(1);
    });
} else {
  // On Vercel each request may hit a cold start — connect before handling
  const originalHandler = app.handle.bind(app);
  app.handle = async (req, res) => {
    await connectDB();
    originalHandler(req, res);
  };
}

export default app;
