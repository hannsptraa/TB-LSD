
import express from 'express';

import {
    getMasterData,
    createMataPraktikum,
    updateMataPraktikum,
    deleteMataPraktikum,
    createRuangLab,
    updateRuangLab,
    deleteRuangLab,
    createShift,
    updateShift,
    deleteShift
} from '../controllers/master.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

import {
    authorizeRoles
} from '../middleware/role.middleware.js';

const router = express.Router();

// Semua endpoint data master wajib login sebagai koordinator
router.use(
    authenticateToken,
    authorizeRoles('koordinator')
);

// Mengambil seluruh data master
router.get('/', getMasterData);

// Mata praktikum
router.post('/mata-praktikum', createMataPraktikum);
router.put('/mata-praktikum/:id', updateMataPraktikum);
router.delete('/mata-praktikum/:id', deleteMataPraktikum);

// Ruang laboratorium
router.post('/ruang-lab', createRuangLab);
router.put('/ruang-lab/:id', updateRuangLab);
router.delete('/ruang-lab/:id', deleteRuangLab);

// Shift praktikum
router.post('/shift', createShift);
router.put('/shift/:id', updateShift);
router.delete('/shift/:id', deleteShift);

export default router;
