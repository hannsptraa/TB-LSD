import { Router } from 'express';

import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

import {
    getMyKrs,
    submitMyKrs,
    getKrsForVerification,
    processKrsVerification
} from '../controllers/krs.controller.js';

const router = Router();

// ======================================================
// ENDPOINT KOORDINATOR
// ======================================================

// Letakkan sebelum middleware mahasiswa
router.get(
    '/verifikasi',
    authenticateToken,
    authorizeRoles('koordinator'),
    getKrsForVerification
);

router.patch(
    '/verifikasi/:id',
    authenticateToken,
    authorizeRoles('koordinator'),
    processKrsVerification
);

// ======================================================
// ENDPOINT MAHASISWA
// ======================================================

router.use(authenticateToken, authorizeRoles('mahasiswa'));

router.get('/me', getMyKrs);
router.put('/me', submitMyKrs);

export default router;