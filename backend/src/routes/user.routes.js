
import express from 'express';

import {
    getUsers,
    createUser,
    updateUser,
    updateUserStatus
} from '../controllers/user.controller.js';

import {
    authenticateToken
} from '../middleware/auth.middleware.js';

import {
    authorizeRoles
} from '../middleware/role.middleware.js';

const router = express.Router();

// Semua endpoint pengguna wajib login sebagai koordinator
router.use(
    authenticateToken,
    authorizeRoles('koordinator')
);

// GET /api/users
router.get('/', getUsers);

// POST /api/users
router.post('/', createUser);

// PUT /api/users/:id
router.put('/:id', updateUser);

// PATCH /api/users/:id/status
router.patch('/:id/status', updateUserStatus);

export default router;
