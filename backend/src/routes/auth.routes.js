import express from 'express';

import {
    login
} from '../controllers/auth.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', login);

// GET /api/auth/me
router.get('/me', authenticateToken, (req, res) => {

    return res.status(200).json({
        success: true,
        message: 'Data pengguna berhasil diambil.',
        data: {
            user: req.user
        }
    });

});

export default router;