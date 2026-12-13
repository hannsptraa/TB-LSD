
import express from 'express';
import cors from 'cors';
import db from './config/database.js';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import masterRoutes from './routes/master.routes.js';
import periodeRoutes from './routes/periode.routes.js';
import krsRoutes from './routes/krs.routes.js';
import pendaftaranShiftRoutes from './routes/pendaftaranShift.routes.js';
import tukarShiftRoutes from './routes/tukarShift.routes.js';
import notifikasiRoutes from './routes/notifikasi.routes.js';
import laporanRoutes from './routes/laporan.routes.js';
import auditLogsRoutes from './routes/auditLogs.routes.js';

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

// Health check backend
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Backend JadwalPrak berjalan!'
    });
});

// Health check database
app.get('/api/health/database', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DATABASE() AS database_name'
        );

        return res.status(200).json({
            success: true,
            message: 'Database berhasil terhubung!',
            database: rows[0].database_name
        });

    } catch (error) {
        console.error('Database Error:', error.message);

        return res.status(503).json({
            success: false,
            message: 'Database belum berhasil terhubung.'
        });
    }
});

// Authentication routes
app.use('/api/auth', authRoutes);

// User management routes
app.use('/api/users', userRoutes);

// Master data routes
app.use('/api/master', masterRoutes);

//Pendaftaran Periode routes
app.use('/api/periode-pendaftaran', periodeRoutes);

//Daftar KRS routes
app.use('/api/krs', krsRoutes);

// Pendaftaran Shift routes
app.use('/api/pendaftaran-shift', pendaftaranShiftRoutes);

//Tukar Shift routes
app.use('/api/tukar-shift', tukarShiftRoutes);

// Notifikasi routes
app.use('/api/notifikasi', notifikasiRoutes);

// Laporan routes
app.use('/api/laporan', laporanRoutes);

// Operational audit log routes
app.use('/api/audit-logs', auditLogsRoutes);

export default app;
