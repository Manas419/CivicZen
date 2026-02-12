import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Mock data sources
const dataSources = [
    {
        id: '1',
        name: 'Federal Election Commission',
        type: 'official',
        credibilityScore: 0.98,
        lastVerified: new Date().toISOString(),
        isActive: true,
        description: 'Official US federal election data',
    },
    {
        id: '2',
        name: 'State Election Board',
        type: 'official',
        credibilityScore: 0.95,
        lastVerified: new Date().toISOString(),
        isActive: true,
        description: 'State-level election results and data',
    },
    {
        id: '3',
        name: 'Reuters Fact Check',
        type: 'media',
        credibilityScore: 0.92,
        lastVerified: new Date().toISOString(),
        isActive: true,
        description: 'News agency fact-checking service',
    },
    {
        id: '4',
        name: 'Social Media Monitor',
        type: 'social',
        credibilityScore: 0.65,
        lastVerified: new Date().toISOString(),
        isActive: true,
        description: 'Aggregated social media claims',
    },
];

// Mock election data with anomalies
const electionData = [
    {
        id: '1',
        region: 'District A',
        candidate: 'Candidate 1',
        votes: 45230,
        turnout: 0.72,
        timestamp: new Date().toISOString(),
        anomalyScore: 0.12,
        source: 'Federal Election Commission',
    },
    {
        id: '2',
        region: 'District B',
        candidate: 'Candidate 2',
        votes: 38910,
        turnout: 0.68,
        timestamp: new Date().toISOString(),
        anomalyScore: 0.08,
        source: 'State Election Board',
    },
    {
        id: '3',
        region: 'District C',
        candidate: 'Candidate 1',
        votes: 52100,
        turnout: 0.95,
        timestamp: new Date().toISOString(),
        anomalyScore: 0.78,
        source: 'State Election Board',
        flagged: true,
        flagReason: 'Unusually high turnout compared to historical average',
    },
];

// GET /api/verification/sources
router.get('/sources', (req: Request, res: Response) => {
    res.json({
        sources: dataSources,
        total: dataSources.length,
        lastUpdated: new Date().toISOString(),
    });
});

// GET /api/verification/compare
router.get('/compare', (req: Request, res: Response) => {
    const { region, metric } = req.query;

    // Simulate comparison across sources
    const comparison = {
        region: region || 'All Regions',
        metric: metric || 'votes',
        sources: [
            { source: 'Federal Election Commission', value: 145240, lastUpdated: new Date().toISOString() },
            { source: 'State Election Board', value: 145238, lastUpdated: new Date().toISOString() },
            { source: 'Local County Records', value: 145242, lastUpdated: new Date().toISOString() },
        ],
        discrepancy: 4,
        discrepancyPercentage: 0.003,
        status: 'within_tolerance',
        analysis: 'Minor discrepancies within acceptable tolerance (< 0.01%)',
    };

    res.json(comparison);
});

// POST /api/verification/analyze
router.post('/analyze', authenticate, async (req: AuthRequest, res: Response) => {
    const { dataId, analysisType } = req.body;

    // Simulate AI analysis
    const analysis = {
        dataId,
        analysisType: analysisType || 'comprehensive',
        results: {
            benfordLaw: {
                passed: true,
                score: 0.87,
                deviation: 0.03,
                details: 'First digit distribution follows expected pattern',
            },
            statisticalOutliers: {
                count: 2,
                outliers: [
                    { metric: 'turnout', region: 'District C', zscore: 2.8, recommendation: 'Review' },
                    { metric: 'change_from_previous', region: 'District F', zscore: 2.4, recommendation: 'Monitor' },
                ],
            },
            temporalAnalysis: {
                consistency: 0.94,
                anomalies: [],
                trend: 'stable',
            },
            crossSourceVerification: {
                verifiedSources: 3,
                matchRate: 0.997,
                discrepancies: [],
            },
        },
        confidence: 0.91,
        timestamp: new Date().toISOString(),
        analyzedBy: 'AI Verification Engine v2.1',
    };

    res.json(analysis);
});

// GET /api/verification/anomalies
router.get('/anomalies', (req: Request, res: Response) => {
    const anomalies = [
        {
            id: '1',
            type: 'statistical',
            severity: 'high',
            description: 'Unusually high voter turnout in District C (95%) compared to historical average (68%)',
            region: 'District C',
            confidence: 0.89,
            detectedAt: new Date().toISOString(),
            status: 'under_review',
            aiReasoning: 'The turnout rate exceeds 3 standard deviations from the mean. While possible, this warrants verification.',
        },
        {
            id: '2',
            type: 'pattern',
            severity: 'medium',
            description: 'Vote count progression shows unusual pattern in early reporting',
            region: 'District F',
            confidence: 0.72,
            detectedAt: new Date().toISOString(),
            status: 'pending',
            aiReasoning: 'Reporting pattern differs from typical precincts. Could be due to batch processing.',
        },
        {
            id: '3',
            type: 'source_discrepancy',
            severity: 'low',
            description: 'Minor discrepancy between state and county vote totals',
            region: 'District A',
            confidence: 0.65,
            detectedAt: new Date().toISOString(),
            status: 'resolved',
            aiReasoning: 'Timing difference in data synchronization. Resolved after 30 minutes.',
        },
    ];

    res.json({
        anomalies,
        total: anomalies.length,
        bySeverity: {
            critical: 0,
            high: 1,
            medium: 1,
            low: 1,
        },
    });
});

// GET /api/verification/historical
router.get('/historical', (req: Request, res: Response) => {
    const { region, startDate, endDate } = req.query;

    const historical = {
        region: region || 'All',
        period: {
            start: startDate || '2020-01-01',
            end: endDate || '2024-12-31',
        },
        elections: [
            { year: 2020, type: 'Presidential', turnout: 0.67, totalVotes: 155482621 },
            { year: 2022, type: 'Midterm', turnout: 0.46, totalVotes: 107194793 },
            { year: 2024, type: 'Presidential', turnout: 0.69, totalVotes: 161000000 },
        ],
        trends: {
            turnoutTrend: 'increasing',
            averageTurnout: 0.61,
            projectedNext: 0.65,
        },
        insights: [
            'Voter turnout has increased by 3% compared to similar election types',
            'Mail-in voting adoption has grown by 45% since 2020',
            'Early voting participation doubled in the past 4 years',
        ],
    };

    res.json(historical);
});

export default router;
