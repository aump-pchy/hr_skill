
import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import topicsRoutes from './routes/topics.routes.js';
import indicatorsRoutes from './routes/indicators.routes.js';
import assignmentsRoutes from './routes/assignments.routes.js';
import evaluateeRoutes from './routes/evaluatee.routes.js';
import committeeRoutes from './routes/committee.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import reportRoutes from './routes/report.routes.js';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json());

// เปิดโฟลเดอร์ uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// เชื่อมต่อ Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/indicators', indicatorsRoutes);
app.use('/api/assignments', assignmentsRoutes);
app.use('/api/evaluatee', evaluateeRoutes);
app.use('/api/committee', committeeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/report', reportRoutes);

// จัดการ Error จากการอัปโหลด
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(413).json({
            status: 'error',
            message: 'ไฟล์ต้องมีขนาดไม่เกิน 20 MB',
            data: null
        });
    }

    if (err.message === 'รับเฉพาะไฟล์ PDF, JPG, PNG') {
        return res.status(400).json({
            status: 'error',
            message: err.message,
            data: null
        });
    }

    next(err);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server running'));
