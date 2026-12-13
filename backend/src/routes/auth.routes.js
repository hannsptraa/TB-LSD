import express from 'express';

import {
    login,
    logout
} from '../controllers/auth.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', login);

// POST /api/auth/logout
router.post('/logout', authenticateToken, logout);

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