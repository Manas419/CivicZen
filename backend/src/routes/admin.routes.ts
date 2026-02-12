import { Router, Request, Response } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorize('admin', 'moderator'));

// GET /api/admin/dashboard
router.get('/dashboard', (req: AuthRequest, res: Response) => {
    const dashboard = {
        overview: {
            totalUsers: 15420,
            activeToday: 2847,
            newRegistrations: 156,
            systemHealth: 'healthy',
        },
        verification: {
            dataSourcesActive: 12,
            recordsProcessed: 1247892,
            anomaliesDetected: 23,
            pendingReview: 7,
        },
        factChecking: {
            claimsProcessed: 892,
            verified: 345,
            false: 187,
            misleading: 289,
            pending: 71,
        },
        finance: {
            transactionsTracked: 45621,
            flaggedTransactions: 34,
            candidatesMonitored: 156,
        },
        performance: {
            apiResponseTime: 145, // ms
            uptime: 99.97,
            errorRate: 0.02,
            activeConnections: 1247,
        },
        alerts: {
            criticalAlerts: 2,
            warningAlerts: 8,
            pendingReports: 15,
        },
        recentActivity: [
            { action: 'Anomaly flagged', entity: 'District C turnout', time: '5 minutes ago' },
            { action: 'Claim verified as false', entity: 'Voting machine claim', time: '23 minutes ago' },
            { action: 'New data source added', entity: 'County X Records', time: '1 hour ago' },
            { action: 'User report resolved', entity: 'Claim #892', time: '2 hours ago' },
        ],
    };

    res.json(dashboard);
});

// POST /api/admin/sources
router.post('/sources', (req: AuthRequest, res: Response) => {
    const { name, type, apiEndpoint, description, credibilityScore } = req.body;

    const newSource = {
        id: crypto.randomUUID(),
        name,
        type,
        apiEndpoint,
        description,
        credibilityScore: credibilityScore || 0.5,
        isActive: true,
        addedBy: req.user!.id,
        addedAt: new Date().toISOString(),
        lastVerified: null,
    };

    res.status(201).json({
        message: 'Data source added successfully',
        source: newSource,
    });
});

// PUT /api/admin/sources/:id
router.put('/sources/:id', (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const updates = req.body;

    const updatedSource = {
        id,
        ...updates,
        updatedBy: req.user!.id,
        updatedAt: new Date().toISOString(),
    };

    res.json({
        message: 'Data source updated successfully',
        source: updatedSource,
    });
});

// PUT /api/admin/moderate/:id
router.put('/moderate/:id', (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { action, reason, notes } = req.body;

    const moderation = {
        id: crypto.randomUUID(),
        entityId: id,
        action, // approve, reject, flag, escalate
        reason,
        notes,
        moderatedBy: req.user!.id,
        moderatedAt: new Date().toISOString(),
    };

    res.json({
        message: `Entity ${action}d successfully`,
        moderation,
    });
});

// GET /api/admin/analytics
router.get('/analytics', (req: AuthRequest, res: Response) => {
    const { startDate, endDate, metric } = req.query;

    const analytics = {
        period: {
            start: startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
            end: endDate || new Date().toISOString(),
        },
        userEngagement: {
            dailyActiveUsers: [
                { date: '2024-03-01', count: 2450 },
                { date: '2024-03-02', count: 2680 },
                { date: '2024-03-03', count: 2890 },
                { date: '2024-03-04', count: 3120 },
                { date: '2024-03-05', count: 2950 },
            ],
            avgSessionDuration: 324, // seconds
            pageViews: 156420,
            bounceRate: 0.23,
        },
        factCheckMetrics: {
            claimsPerDay: [
                { date: '2024-03-01', count: 45, verified: 18, false: 15, misleading: 12 },
                { date: '2024-03-02', count: 52, verified: 21, false: 18, misleading: 13 },
                { date: '2024-03-03', count: 48, verified: 19, false: 16, misleading: 13 },
            ],
            avgVerificationTime: 2.3, // hours
            accuracy: 0.91,
            userReports: 234,
        },
        anomalyDetection: {
            detected: 23,
            falsePositiveRate: 0.08,
            avgConfidence: 0.82,
            byType: {
                statistical: 12,
                pattern: 7,
                temporal: 4,
            },
        },
        aiPerformance: {
            factCheckAccuracy: 0.91,
            anomalyPrecision: 0.87,
            avgResponseTime: 1.2, // seconds
            tokensUsed: 2456789,
            costEstimate: 234.56,
        },
        topSearchedTopics: [
            { topic: 'voter registration', count: 4520 },
            { topic: 'polling locations', count: 3890 },
            { topic: 'mail in voting', count: 3456 },
            { topic: 'election results', count: 2987 },
            { topic: 'candidate positions', count: 2345 },
        ],
    };

    res.json(analytics);
});

// GET /api/admin/users
router.get('/users', (req: AuthRequest, res: Response) => {
    const { role, status, limit = 50 } = req.query;

    // Mock user list
    const users = [
        { id: '1', email: 'admin@example.com', role: 'admin', status: 'active', createdAt: '2024-01-01' },
        { id: '2', email: 'mod@example.com', role: 'moderator', status: 'active', createdAt: '2024-01-15' },
        { id: '3', email: 'user@example.com', role: 'user', status: 'active', createdAt: '2024-02-01' },
    ];

    res.json({
        users,
        total: 15420,
        byRole: {
            admin: 5,
            moderator: 23,
            user: 15392,
        },
        byStatus: {
            active: 14890,
            inactive: 498,
            suspended: 32,
        },
    });
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', authorize('admin'), (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const { role } = req.body;

    res.json({
        message: 'User role updated successfully',
        userId: id,
        newRole: role,
        updatedBy: req.user!.id,
        updatedAt: new Date().toISOString(),
    });
});

// GET /api/admin/reports
router.get('/reports', (req: AuthRequest, res: Response) => {
    const reports = [
        {
            id: '1',
            type: 'content_report',
            entityType: 'claim',
            entityId: 'claim-001',
            reason: 'Inaccurate information',
            reportedBy: 'user-123',
            status: 'pending',
            createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
        {
            id: '2',
            type: 'bug_report',
            description: 'Chart not loading on verification page',
            reportedBy: 'user-456',
            status: 'in_progress',
            createdAt: new Date(Date.now() - 7200000).toISOString(),
        },
    ];

    res.json({
        reports,
        total: 15,
        byStatus: {
            pending: 8,
            in_progress: 4,
            resolved: 3,
        },
    });
});

export default router;
