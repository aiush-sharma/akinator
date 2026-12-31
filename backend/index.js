import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import {connectDB} from './lib/db.js';
import errorHandler from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import gameRoutes from './routes/gameRoutes.js';

const { MONGO_URI, JWT_SECRET, CLIENT_URL = 'http://localhost:3000', PORT = 8000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Set MONGO_URI and JWT_SECRET in .env');

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: '50kb' }));
app.use('/api/games', gameRoutes);
app.use('/api/admin', adminRoutes);
app.use(errorHandler);

await connectDB();
app.listen(PORT, () => console.log(`API on ${PORT}`));