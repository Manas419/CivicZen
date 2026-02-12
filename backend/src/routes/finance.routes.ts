import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Mock campaign finance data
const donations = [
    {
        id: '1',
        candidateName: 'Candidate Alpha',
        candidateId: 'c1',
        donorName: 'Citizens for Progress PAC',
        donorType: 'pac',
        amount: 250000,
        date: '2024-03-15',
        transactionType: 'donation',
        flagged: false,
    },
    {
        id: '2',
        candidateName: 'Candidate Alpha',
        candidateId: 'c1',
        donorName: 'Tech Industries LLC',
        donorType: 'corporate',
        amount: 150000,
        date: '2024-03-10',
        transactionType: 'donation',
        flagged: true,
        flagReason: 'Unusual timing - large donation 3 days before policy announcement',
    },
    {
        id: '3',
        candidateName: 'Candidate Beta',
        candidateId: 'c2',
        donorName: 'Individual Donors',
        donorType: 'individual',
        amount: 82500,
        date: '2024-03-14',
        transactionType: 'donation',
        flagged: false,
    },
    {
        id: '4',
        candidateName: 'Candidate Beta',
        candidateId: 'c2',
        donorName: 'Labor Union Coalition',
        donorType: 'pac',
        amount: 175000,
        date: '2024-03-12',
        transactionType: 'donation',
        flagged: false,
    },
];

const candidates = [
    {
        id: 'c1',
        name: 'Candidate Alpha',
        party: 'Party A',
        totalRaised: 4250000,
        totalSpent: 3100000,
        cashOnHand: 1150000,
        donorCount: 12500,
        avgDonation: 340,
        topDonorTypes: [
            { type: 'pac', percentage: 42 },
            { type: 'corporate', percentage: 31 },
            { type: 'individual', percentage: 27 },
        ],
    },
    {
        id: 'c2',
        name: 'Candidate Beta',
        party: 'Party B',
        totalRaised: 3800000,
        totalSpent: 2900000,
        cashOnHand: 900000,
        donorCount: 28000,
        avgDonation: 136,
        topDonorTypes: [
            { type: 'individual', percentage: 58 },
            { type: 'pac', percentage: 32 },
            { type: 'corporate', percentage: 10 },
        ],
    },
];

// GET /api/finance/donations
router.get('/donations', (req: Request, res: Response) => {
    const { candidateId, donorType, flagged, limit = 50 } = req.query;

    let filtered = [...donations];

    if (candidateId) {
        filtered = filtered.filter(d => d.candidateId === candidateId);
    }
    if (donorType) {
        filtered = filtered.filter(d => d.donorType === donorType);
    }
    if (flagged === 'true') {
        filtered = filtered.filter(d => d.flagged);
    }

    const summary = {
        totalAmount: filtered.reduce((sum, d) => sum + d.amount, 0),
        avgAmount: filtered.length > 0
            ? filtered.reduce((sum, d) => sum + d.amount, 0) / filtered.length
            : 0,
        flaggedCount: filtered.filter(d => d.flagged).length,
    };

    res.json({
        donations: filtered.slice(0, Number(limit)),
        total: filtered.length,
        summary,
    });
});

// GET /api/finance/candidates/:id
router.get('/candidates/:id', (req: Request, res: Response) => {
    const { id } = req.params;

    const candidate = candidates.find(c => c.id === id);
    if (!candidate) {
        return res.status(404).json({ error: 'Candidate not found' });
    }

    const candidateDonations = donations.filter(d => d.candidateId === id);

    res.json({
        candidate,
        recentDonations: candidateDonations.slice(0, 10),
        monthlyTrend: [
            { month: 'Jan', amount: 450000 },
            { month: 'Feb', amount: 520000 },
            { month: 'Mar', amount: 680000 },
        ],
        complianceScore: 0.94,
        audits: [
            { date: '2024-02-01', status: 'passed', notes: 'All records in order' },
        ],
    });
});

// GET /api/finance/network-analysis
router.get('/network-analysis', (req: Request, res: Response) => {
    const networkData = {
        nodes: [
            { id: 'c1', type: 'candidate', name: 'Candidate Alpha', group: 1 },
            { id: 'c2', type: 'candidate', name: 'Candidate Beta', group: 2 },
            { id: 'd1', type: 'pac', name: 'Citizens PAC', group: 3 },
            { id: 'd2', type: 'corporate', name: 'Tech Industries', group: 4 },
            { id: 'd3', type: 'pac', name: 'Labor Coalition', group: 3 },
            { id: 'd4', type: 'individual', name: 'Individual Donors', group: 5 },
            { id: 'l1', type: 'lobbyist', name: 'Policy Group LLC', group: 6 },
        ],
        links: [
            { source: 'd1', target: 'c1', value: 250000 },
            { source: 'd2', target: 'c1', value: 150000, flagged: true },
            { source: 'd3', target: 'c2', value: 175000 },
            { source: 'd4', target: 'c2', value: 82500 },
            { source: 'd1', target: 'd2', value: 50000, type: 'connection' },
            { source: 'l1', target: 'd2', value: 0, type: 'lobbying' },
            { source: 'l1', target: 'c1', value: 0, type: 'advocacy' },
        ],
        insights: [
            {
                type: 'conflict_of_interest',
                severity: 'medium',
                description: 'Tech Industries (donor to Candidate Alpha) has lobbying connections through Policy Group LLC',
                confidence: 0.78,
            },
            {
                type: 'unusual_pattern',
                severity: 'low',
                description: 'Citizens PAC and Tech Industries share common board members',
                confidence: 0.65,
            },
        ],
    };

    res.json(networkData);
});

// GET /api/finance/anomalies
router.get('/anomalies', (req: Request, res: Response) => {
    const anomalies = [
        {
            id: '1',
            type: 'timing',
            severity: 'high',
            description: 'Large corporate donation received 72 hours before favorable policy announcement',
            candidateId: 'c1',
            donorName: 'Tech Industries LLC',
            amount: 150000,
            confidence: 0.85,
            detectedAt: new Date().toISOString(),
            status: 'under_review',
        },
        {
            id: '2',
            type: 'structuring',
            severity: 'medium',
            description: 'Multiple donations from related entities totaling just under reporting threshold',
            candidateId: 'c1',
            donors: ['Entity A', 'Entity B', 'Entity C'],
            totalAmount: 9800,
            confidence: 0.72,
            detectedAt: new Date().toISOString(),
            status: 'monitoring',
        },
    ];

    res.json({
        anomalies,
        total: anomalies.length,
        bySeverity: {
            high: 1,
            medium: 1,
            low: 0,
        },
    });
});

// POST /api/finance/analyze-pattern
router.post('/analyze-pattern', authenticate, async (req: AuthRequest, res: Response) => {
    const { candidateId, pattern, startDate, endDate } = req.body;

    const analysis = {
        requestId: crypto.randomUUID(),
        pattern,
        results: {
            matchesFound: 3,
            totalAmount: 425000,
            timeframe: { start: startDate, end: endDate },
            details: [
                { date: '2024-03-01', amount: 125000, donor: 'Entity A' },
                { date: '2024-03-05', amount: 150000, donor: 'Entity B' },
                { date: '2024-03-10', amount: 150000, donor: 'Entity C' },
            ],
            riskScore: 0.67,
            recommendation: 'Pattern warrants further investigation',
        },
        aiInsights: 'The identified pattern shows coordinated timing that may indicate coordinated giving. Recommend checking for common beneficial ownership or shared decision-makers.',
        timestamp: new Date().toISOString(),
    };

    res.json(analysis);
});

export default router;
