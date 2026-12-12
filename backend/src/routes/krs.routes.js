import { Router } from 'express';

import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

import {
    getMyKrs,
    submitMyKrs
} from '../controllers/krs.controller.js';

const router = Router();

// Hanya mahasiswa yang dapat mengakses pengisian KRS
router.use(authenticateToken, authorizeRoles('mahasiswa'));

router.get('/me', getMyKrs);
router.put('/me', submitMyKrs);

export default router;