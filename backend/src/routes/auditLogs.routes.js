import express from 'express';
import { getRecentAuditLogs } from '../controllers/auditLogs.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/role.middleware.js';

const router = express.Router();

router.get(
    '/recent',
    authenticateToken,
    authorizeRoles('koordinator'),
    getRecentAuditLogs
);

export default router;
