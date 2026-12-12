import { Router } from 'express';

import { authenticateToken } from '../middleware/auth.middleware.js';

import {
    getMyNotifications,
    markAllMyNotificationsRead,
    getMyActivityHistory
} from '../controllers/notifikasi.controller.js';

const router = Router();

// Semua endpoint membutuhkan autentikasi.
router.use(authenticateToken);

// Notifikasi pengguna login.
router.get('/me', getMyNotifications);

// Tandai seluruh notifikasi sebagai sudah dibaca.
router.patch('/me/baca-semua', markAllMyNotificationsRead);

// Riwayat pendaftaran dan pengajuan tukar shift.
router.get('/riwayat/me', getMyActivityHistory);

export default router;