import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import crypto from 'crypto';

const router = Router();

// Mock audit logs
const auditLogs = [
    {
        id: '1',
        actionType: 'data_import',
        entityType: 'election_data',
        entityId: 'ed-001',
        userId: 'system',
        dataSnapshot: { region: 'District A', votes: 45230, source: 'FEC' },
        hashChain: 'abc123...',
        previousHash: null,
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        ipAddress: '10.0.0.1',
    },
    {
        id: '2',
        actionType: 'anomaly_detected',
        entityType: 'election_data',
        entityId: 'ed-003',
        userId: 'ai-engine',
        dataSnapshot: { anomalyType: 'turnout', severity: 'high', confidence: 0.89 },
        hashChain: 'def456...',
        previousHash: 'abc123...',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        ipAddress: '10.0.0.1',
    },
    {
        id: '3',
        actionType: 'fact_check',
        entityType: 'claim',
        entityId: 'claim-001',
        userId: 'ai-engine',
        dataSnapshot: { claimId: 'claim-001', result: 'false', confidence: 0.92 },
        hashChain: 'ghi789...',
        previousHash: 'def456...',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        ipAddress: '10.0.0.1',
    },
];

// Generate hash for data integrity
const generateHash = (data: any): string => {
    return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
};

// GET /api/audit/trail/:dataId
router.get('/trail/:dataId', (req: Request, res: Response) => {
    const { dataId } = req.params;

    const trail = {
        dataId,
        entityType: 'election_data',
        lineage: [
            {
                step: 1,
                action: 'data_ingestion',
                source: 'Federal Election Commission API',
                timestamp: new Date(Date.now() - 7200000).toISOString(),
                hash: generateHash({ step: 1, source: 'FEC' }),
                verified: true,
            },
            {
                step: 2,
                action: 'validation',
                details: 'Schema validation and data integrity check',
                timestamp: new Date(Date.now() - 7100000).toISOString(),
                hash: generateHash({ step: 2, validation: 'passed' }),
                verified: true,
            },
            {
                step: 3,
                action: 'cross_verification',
                sources: ['State Election Board', 'County Records'],
                matchRate: 0.997,
                timestamp: new Date(Date.now() - 6900000).toISOString(),
                hash: generateHash({ step: 3, matchRate: 0.997 }),
                verified: true,
            },
            {
                step: 4,
                action: 'anomaly_scan',
                aiModel: 'AnomalyDetector v2.1',
                result: 'no_anomalies',
                timestamp: new Date(Date.now() - 6800000).toISOString(),
                hash: generateHash({ step: 4, result: 'clean' }),
                verified: true,
            },
            {
                step: 5,
                action: 'published',
                visibility: 'public',
                timestamp: new Date(Date.now() - 6700000).toISOString(),
                hash: generateHash({ step: 5, published: true }),
                verified: true,
            },
        ],
        integrityStatus: 'verified',
        totalHashes: 5,
        chainValid: true,
        lastVerified: new Date().toISOString(),
    };

    res.json(trail);
});

// GET /api/audit/logs
router.get('/logs', (req: Request, res: Response) => {
    const { actionType, entityType, startDate, endDate, limit = 50 } = req.query;

    let filtered = [...auditLogs];

    if (actionType) {
        filtered = filtered.filter(l => l.actionType === actionType);
    }
    if (entityType) {
        filtered = filtered.filter(l => l.entityType === entityType);
    }

    res.json({
        logs: filtered.slice(0, Number(limit)),
        total: filtered.length,
        actionTypes: ['data_import', 'anomaly_detected', 'fact_check', 'user_action', 'system_event'],
        entityTypes: ['election_data', 'claim', 'finance', 'user'],
    });
});

// GET /api/audit/verify-hash
router.get('/verify-hash', (req: Request, res: Response) => {
    const { hash, dataId } = req.query;

    if (!hash) {
        return res.status(400).json({ error: 'Hash parameter required' });
    }

    // Simulate hash verification
    const verification = {
        hash,
        dataId: dataId || 'unknown',
        status: 'verified',
        matchedRecord: true,
        recordType: 'election_data',
        recordTimestamp: new Date(Date.now() - 3600000).toISOString(),
        chainPosition: 3,
        previousHash: 'abc123...',
        nextHash: 'xyz789...',
        verifiedAt: new Date().toISOString(),
        verificationMethod: 'SHA-256 chain verification',
    };

    res.json(verification);
});

// POST /api/audit/report
router.post('/report', authenticate, async (req: AuthRequest, res: Response) => {
    const { reportType, dateRange, format } = req.body;

    const report = {
        id: crypto.randomUUID(),
        type: reportType || 'comprehensive',
        generatedBy: req.user!.id,
        generatedAt: new Date().toISOString(),
        dateRange: dateRange || { start: '2024-01-01', end: '2024-12-31' },
        summary: {
            totalRecords: 15420,
            anomaliesDetected: 23,
            claimsVerified: 892,
            dataSourcesUsed: 12,
            integrityScore: 0.998,
        },
        sections: [
            {
                title: 'Data Integrity',
                metrics: {
                    validRecords: 15398,
                    invalidRecords: 22,
                    repaired: 18,
                },
            },
            {
                title: 'Anomaly Detection',
                metrics: {
                    detected: 23,
                    resolved: 19,
                    pending: 4,
                    falsePositives: 2,
                },
            },
            {
                title: 'Fact Checking',
                metrics: {
                    verified: 345,
                    false: 187,
                    misleading: 289,
                    unverifiable: 71,
                },
            },
        ],
        format: format || 'json',
        downloadUrl: `/api/audit/reports/${crypto.randomUUID()}/download`,
    };

    res.status(201).json(report);
});

// Explainability endpoint
router.get('/explain/:decisionId', (req: Request, res: Response) => {
    const { decisionId } = req.params;

    const explanation = {
        decisionId,
        decisionType: 'anomaly_flag',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        summary: 'Flagged unusual voter turnout pattern in District C',
        reasoning: {
            primaryFactors: [
                {
                    factor: 'Statistical Deviation',
                    weight: 0.45,
                    value: '95% turnout vs 68% historical average',
                    explanation: 'The turnout exceeds 3 standard deviations from the mean for this district.',
                },
                {
                    factor: 'Temporal Pattern',
                    weight: 0.25,
                    value: 'Rapid vote count increase',
                    explanation: 'Vote counts increased by 40% in the final hour, unusual compared to typical patterns.',
                },
                {
                    factor: 'Cross-Source Comparison',
                    weight: 0.20,
                    value: 'Minor discrepancy',
                    explanation: 'State and county totals differed by 0.3% during peak reporting.',
                },
                {
                    factor: 'Historical Comparison',
                    weight: 0.10,
                    value: 'No precedent',
                    explanation: 'No similar turnout has been recorded in the past 20 years for this district.',
                },
            ],
            confidenceScore: 0.89,
            modelVersion: 'AnomalyDetector v2.1',
            dataPointsAnalyzed: 1247,
        },
        humanReadable: 'The AI system flagged this data because the voter turnout (95%) is significantly higher than the historical average (68%) for District C. This statistical anomaly, combined with unusual vote count timing patterns and minor cross-source discrepancies, resulted in a high-confidence flag. This does not indicate fraud, but suggests the data warrants human review.',
        possibleExplanations: [
            'Genuine high voter enthusiasm due to competitive race',
            'New voter registration drives were highly effective',
            'Data entry timing differences between reporting systems',
            'Legitimate increase due to demographic changes',
        ],
        recommendations: [
            'Review precinct-level data for consistency',
            'Compare with neighboring districts',
            'Contact local election officials for context',
        ],
    };

    res.json(explanation);
});

export default router;
