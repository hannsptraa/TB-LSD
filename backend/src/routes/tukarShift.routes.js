
import { Router } from 'express';

import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

import {
    getMySwapData,
    createSwapRequest,
    getSwapRequests,
    decideSwapRequest
} from '../controllers/tukarShift.controller.js';

const router = Router();

// Mahasiswa
router.get(
    '/me',
    authenticateToken,
    authorizeRoles('mahasiswa'),
    getMySwapData
);

router.post(
    '/me',
    authenticateToken,
    authorizeRoles('mahasiswa'),
    createSwapRequest
);

// Koordinator
router.get(
    '/koordinator',
    authenticateToken,
    authorizeRoles('koordinator'),
    getSwapRequests
);

router.patch(
    '/koordinator/:id',
    authenticateToken,
    authorizeRoles('koordinator'),
    decideSwapRequest
);

export default router;
