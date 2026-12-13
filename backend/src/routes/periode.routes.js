import { Router } from 'express';

import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

import {
    getAllPeriode,
    createPeriode,
    updatePeriode,
    activatePeriode,
    updateModePeriode,
    deletePeriode,
    getActivePeriodePublic
} from '../controllers/periode.controller.js';

const router = Router();

// Endpoint publik: informasi periode aktif
router.get('/publik/aktif', getActivePeriodePublic);

// Endpoint berikutnya khusus koordinator
router.use(authenticateToken, authorizeRoles('koordinator'));

router.get('/', getAllPeriode);
router.post('/', createPeriode);
router.put('/:id', updatePeriode);
router.patch('/:id/aktifkan', activatePeriode);
router.patch('/:id/mode', updateModePeriode);
router.delete('/:id', deletePeriode);

export default router;