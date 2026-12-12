
import { Router } from 'express';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

import {
    authorizeRoles
} from '../middleware/role.middleware.js';

import {
    getMyPendaftaranShift,
    registerMyShift
} from '../controllers/pendaftaranShift.controller.js';

const router = Router();

// Khusus mahasiswa yang sudah login.
router.use(
    authenticateToken,
    authorizeRoles('mahasiswa')
);

// Melihat rekomendasi dan status pendaftaran.
router.get('/me', getMyPendaftaranShift);

// Mendaftarkan pilihan shift.
router.post('/me', registerMyShift);

export default router;
