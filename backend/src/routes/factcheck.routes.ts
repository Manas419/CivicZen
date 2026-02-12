import { Router, Request, Response } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { z } from 'zod';

const router = Router();

// Mock claims database
const claims = [
    {
        id: '1',
        content: 'Voting machines in County X were switching votes from Candidate A to Candidate B',
        sourceUrl: 'https://example.com/claim1',
        sourceType: 'social',
        claimType: 'voting_data',
        detectedAt: new Date(Date.now() - 86400000).toISOString(),
        verifiedAt: new Date().toISOString(),
        verificationStatus: 'false',
        credibilityScore: 0.12,
        aiReasoning: 'Investigation by election officials found no evidence of vote switching. Voting machines passed all integrity tests. Claim originated from unverified social media account.',
        evidence: [
            { type: 'official_statement', source: 'County Election Board', summary: 'All machines tested and verified' },
            { type: 'audit_report', source: 'Independent Auditor', summary: 'No irregularities found' },
        ],
        shareCount: 15420,
        platforms: ['Twitter', 'Facebook'],
    },
    {
        id: '2',
        content: 'Ballot drop boxes were removed in low-income neighborhoods',
        sourceUrl: 'https://example.com/claim2',
        sourceType: 'media',
        claimType: 'voting_data',
        detectedAt: new Date(Date.now() - 172800000).toISOString(),
        verifiedAt: new Date().toISOString(),
        verificationStatus: 'misleading',
        credibilityScore: 0.35,
        aiReasoning: 'Two drop boxes were relocated for security upgrades. Alternative locations were provided within 0.3 miles. Claim lacks context about replacements.',
        evidence: [
            { type: 'official_statement', source: 'City Elections Office', summary: 'Boxes relocated, not removed' },
            { type: 'news_report', source: 'Local News', summary: 'New locations confirmed' },
        ],
        shareCount: 8730,
        platforms: ['Facebook', 'TikTok'],
    },
    {
        id: '3',
        content: 'Early voting extended by 2 hours in 5 counties due to high turnout',
        sourceUrl: 'https://example.com/claim3',
        sourceType: 'media',
        claimType: 'voting_data',
        detectedAt: new Date(Date.now() - 3600000).toISOString(),
        verifiedAt: new Date().toISOString(),
        verificationStatus: 'verified',
        credibilityScore: 0.95,
        aiReasoning: 'Confirmed by official county statements and court orders. Extension applied to maintain voter access.',
        evidence: [
            { type: 'official_statement', source: 'State Secretary', summary: 'Confirmed extension order' },
            { type: 'court_document', source: 'State Court', summary: 'Order granted' },
        ],
        shareCount: 24100,
        platforms: ['Twitter', 'News Sites'],
    },
];

// Validation schema
const verifyClaimSchema = z.object({
    content: z.string().min(10).max(2000),
    sourceUrl: z.string().url().optional(),
    context: z.string().optional(),
});

// POST /api/factcheck/verify-claim
router.post('/verify-claim', async (req: Request, res: Response) => {
    try {
        const { content, sourceUrl, context } = verifyClaimSchema.parse(req.body);

        // Simulate AI fact-checking
        const verification = {
            id: crypto.randomUUID(),
            originalClaim: content,
            sourceUrl,
            analysis: {
                status: 'completed',
                verificationStatus: 'pending_review',
                preliminaryScore: 0.45,
                keyEntities: ['voting', 'election', 'county'],
                relatedClaims: claims.slice(0, 2),
                sourcesChecked: 12,
                timeToVerify: '2.3s',
            },
            reasoning: 'This claim requires additional verification. Similar claims have been made previously with mixed accuracy. Key aspects need corroboration from official sources.',
            recommendations: [
                'Check with local election officials',
                'Look for official statements',
                'Verify with multiple independent sources',
            ],
            confidence: 0.68,
            timestamp: new Date().toISOString(),
        };

        res.json(verification);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// GET /api/factcheck/recent
router.get('/recent', (req: Request, res: Response) => {
    const { limit = 10, status } = req.query;

    let filteredClaims = [...claims];
    if (status) {
        filteredClaims = filteredClaims.filter(c => c.verificationStatus === status);
    }

    res.json({
        claims: filteredClaims.slice(0, Number(limit)),
        total: filteredClaims.length,
        stats: {
            verified: claims.filter(c => c.verificationStatus === 'verified').length,
            false: claims.filter(c => c.verificationStatus === 'false').length,
            misleading: claims.filter(c => c.verificationStatus === 'misleading').length,
            pending: claims.filter(c => c.verificationStatus === 'pending_review').length,
        },
    });
});

// GET /api/factcheck/by-source
router.get('/by-source', (req: Request, res: Response) => {
    const { sourceType } = req.query;

    const sourceStats = {
        social: {
            total: 156,
            verified: 12,
            false: 89,
            misleading: 45,
            avgCredibility: 0.28,
        },
        media: {
            total: 234,
            verified: 178,
            false: 23,
            misleading: 33,
            avgCredibility: 0.76,
        },
        official: {
            total: 89,
            verified: 85,
            false: 1,
            misleading: 3,
            avgCredibility: 0.95,
        },
    };

    const sourceTypeStr = typeof sourceType === 'string' ? sourceType : undefined;
    if (sourceTypeStr && sourceTypeStr in sourceStats) {
        res.json({ [sourceTypeStr]: sourceStats[sourceTypeStr as keyof typeof sourceStats] });
    } else {
        res.json(sourceStats);
    }
});

// POST /api/factcheck/report
router.post('/report', authenticate, async (req: AuthRequest, res: Response) => {
    const { claimId, reason, additionalInfo } = req.body;

    const report = {
        id: crypto.randomUUID(),
        claimId,
        reportedBy: req.user!.id,
        reason,
        additionalInfo,
        status: 'submitted',
        submittedAt: new Date().toISOString(),
    };

    res.status(201).json({
        message: 'Report submitted successfully',
        report,
    });
});

// GET /api/factcheck/credibility/:sourceId
router.get('/credibility/:sourceId', (req: Request, res: Response) => {
    const { sourceId } = req.params;

    const credibilityProfile = {
        sourceId,
        name: 'Example News Source',
        overallScore: 0.78,
        breakdown: {
            accuracy: 0.82,
            transparency: 0.74,
            corrections: 0.85,
            sourcing: 0.71,
        },
        history: {
            totalClaims: 145,
            accurate: 112,
            inaccurate: 18,
            partiallyTrue: 15,
        },
        trend: 'stable',
        lastUpdated: new Date().toISOString(),
        methodology: 'Score based on historical accuracy, source transparency, correction practices, and citation quality.',
    };

    res.json(credibilityProfile);
});

export default router;
