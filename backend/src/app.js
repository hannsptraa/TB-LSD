import db from './config/database.js';
import express from 'express';
import cors from 'cors';

const app = express();

// Middleware
app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json());

// Endpoint pengecekan server
app.get('/api/health', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Backend JadwalPrak berjalan!'
    });
});

// Pengecekan koneksi database
app.get('/api/health/database', async (req, res) => {

    try {

        const [rows] = await db.query(
            'SELECT DATABASE() AS database_name'
        );

        res.status(200).json({
            success: true,
            message: 'Database berhasil terhubung!',
            database: rows[0].database_name
        });

    } catch (error) {

        console.error('Database Error:', error.message);

        res.status(503).json({
            success: false,
            message: 'Database belum berhasil terhubung.'
        });

    }

});

export default app;