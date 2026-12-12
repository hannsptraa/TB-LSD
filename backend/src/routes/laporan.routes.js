import express from 'express';

import {
    getRekapPemerataanShift
} from '../controllers/laporan.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

import {
    authorizeRoles
} from '../middleware/role.middleware.js';

const router = express.Router();

// Khusus Kepala Lab
router.use(
    authenticateToken,
    authorizeRoles('kepala_lab')
);

// Rekap pemerataan shift
router.get('/pemerataan-shift', getRekapPemerataanShift);

export default router;