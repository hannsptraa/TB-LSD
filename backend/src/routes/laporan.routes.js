
import express from 'express';

import {
    getRekapPemerataanShift,
    getPesertaShift,
    exportPesertaShiftPdf,
    exportJadwalPraktikumPdf
} from '../controllers/laporan.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

import {
    authorizeRoles
} from '../middleware/role.middleware.js';

const router = express.Router();

// KHUSUS KEPALA LAB

// Rekap pemerataan shift
router.get(
    '/pemerataan-shift',
    authenticateToken,
    authorizeRoles('kepala_lab'),
    getRekapPemerataanShift
);

// Daftar peserta berdasarkan shift
router.get(
    '/shift/:id_shift/peserta',
    authenticateToken,
    authorizeRoles('kepala_lab'),
    getPesertaShift
);

// Export daftar peserta ke PDF
router.get(
    '/shift/:id_shift/pdf',
    authenticateToken,
    authorizeRoles('kepala_lab'),
    exportPesertaShiftPdf
);

// KHUSUS MAHASISWA

// Export jadwal dan bukti pendaftaran mahasiswa
router.get(
    '/jadwal-praktikum/pdf',
    authenticateToken,
    authorizeRoles('mahasiswa'),
    exportJadwalPraktikumPdf
);

export default router;
