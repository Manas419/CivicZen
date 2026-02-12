import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { z } from 'zod';

const router = Router();

// Mock alerts storage
const alerts: any[] = [
    {
        id: '1',
        userId: 'broadcast',
        alertType: 'anomaly',
        severity: 'critical',
        title: 'High-Priority Anomaly Detected',
        message: 'Unusual voting pattern detected in District C. Turnout exceeds historical norms by significant margin.',
        relatedEntityId: 'anomaly-001',
        isRead: false,
        createdAt: new Date(Date.now() - 1800000).toISOString(),
    },
    {
        id: '2',
        userId: 'broadcast',
        alertType: 'misinformation',
        severity: 'warning',
        title: 'Viral Claim Flagged as False',
        message: 'A claim about voting machine tampering has been verified as false. View details for more information.',
        relatedEntityId: 'claim-001',
        isRead: false,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
    },
    {
        id: '3',
        userId: 'broadcast',
        alertType: 'update',
        severity: 'info',
        title: 'New Data Source Added',
        message: 'County-level election data from 5 new counties is now available for verification.',
        relatedEntityId: 'source-update-001',
        isRead: true,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
];

// Subscription preferences storage
const subscriptions: Map<string, any> = new Map();

// Validation schemas
const subscribeSchema = z.object({
    alertTypes: z.array(z.enum(['anomaly', 'misinformation', 'update', 'system'])),
    severityThreshold: z.enum(['info', 'warning', 'critical']).default('info'),
    channels: z.array(z.enum(['push', 'email', 'sms'])).default(['push']),
    regions: z.array(z.string()).optional(),
});

const preferencesSchema = z.object({
    enabled: z.boolean(),
    quietHours: z.object({
        enabled: z.boolean(),
        start: z.string(),
        end: z.string(),
    }).optional(),
    frequency: z.enum(['immediate', 'hourly', 'daily']).default('immediate'),
    alertTypes: z.record(z.string(), z.boolean()).optional(),
});

// GET /api/alerts
router.get('/', authenticate, (req: AuthRequest, res: Response) => {
    const { type, severity, unreadOnly, limit = 50 } = req.query;

    let filtered = alerts.filter(a =>
        a.userId === 'broadcast' || a.userId === req.user!.id
    );

    if (type) {
        filtered = filtered.filter(a => a.alertType === type);
    }
    if (severity) {
        filtered = filtered.filter(a => a.severity === severity);
    }
    if (unreadOnly === 'true') {
        filtered = filtered.filter(a => !a.isRead);
    }

    // Sort by creation date, newest first
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const unreadCount = filtered.filter(a => !a.isRead).length;

    res.json({
        alerts: filtered.slice(0, Number(limit)),
        total: filtered.length,
        unreadCount,
        bySeverity: {
            critical: filtered.filter(a => a.severity === 'critical').length,
            warning: filtered.filter(a => a.severity === 'warning').length,
            info: filtered.filter(a => a.severity === 'info').length,
        },
        byType: {
            anomaly: filtered.filter(a => a.alertType === 'anomaly').length,
            misinformation: filtered.filter(a => a.alertType === 'misinformation').length,
            update: filtered.filter(a => a.alertType === 'update').length,
            system: filtered.filter(a => a.alertType === 'system').length,
        },
    });
});

// POST /api/alerts/subscribe
router.post('/subscribe', authenticate, (req: AuthRequest, res: Response) => {
    try {
        const preferences = subscribeSchema.parse(req.body);

        const subscription = {
            id: crypto.randomUUID(),
            userId: req.user!.id,
            ...preferences,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };

        subscriptions.set(req.user!.id, subscription);

        res.status(201).json({
            message: 'Successfully subscribed to alerts',
            subscription,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// PUT /api/alerts/preferences
router.put('/preferences', authenticate, (req: AuthRequest, res: Response) => {
    try {
        const preferences = preferencesSchema.parse(req.body);

        const existing = subscriptions.get(req.user!.id) || {};
        const updated = {
            ...existing,
            ...preferences,
            userId: req.user!.id,
            updatedAt: new Date().toISOString(),
        };

        subscriptions.set(req.user!.id, updated);

        res.json({
            message: 'Preferences updated successfully',
            preferences: updated,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// GET /api/alerts/preferences
router.get('/preferences', authenticate, (req: AuthRequest, res: Response) => {
    const preferences = subscriptions.get(req.user!.id) || {
        enabled: true,
        alertTypes: ['anomaly', 'misinformation', 'update', 'system'],
        severityThreshold: 'info',
        channels: ['push'],
        frequency: 'immediate',
    };

    res.json({ preferences });
});

// PUT /api/alerts/:id/read
router.put('/:id/read', authenticate, (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const alert = alerts.find(a => a.id === id);
    if (!alert) {
        return res.status(404).json({ error: 'Alert not found' });
    }

    alert.isRead = true;
    alert.readAt = new Date().toISOString();

    res.json({
        message: 'Alert marked as read',
        alert,
    });
});

// PUT /api/alerts/read-all
router.put('/read-all', authenticate, (req: AuthRequest, res: Response) => {
    const userAlerts = alerts.filter(a =>
        a.userId === 'broadcast' || a.userId === req.user!.id
    );

    userAlerts.forEach(alert => {
        alert.isRead = true;
        alert.readAt = new Date().toISOString();
    });

    res.json({
        message: 'All alerts marked as read',
        count: userAlerts.length,
    });
});

// DELETE /api/alerts/:id
router.delete('/:id', authenticate, (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const index = alerts.findIndex(a => a.id === id);
    if (index === -1) {
        return res.status(404).json({ error: 'Alert not found' });
    }

    alerts.splice(index, 1);

    res.json({
        message: 'Alert deleted successfully',
    });
});

export default router;
