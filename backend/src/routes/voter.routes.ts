import { Router, Request, Response } from 'express';
import { z } from 'zod';

const router = Router();

// Validation schema for chatbot
const chatbotSchema = z.object({
    message: z.string().min(1).max(1000),
    sessionId: z.string().optional(),
    language: z.string().default('en'),
});

// Mock FAQ data
const faqs = [
    {
        id: '1',
        question: 'How do I register to vote?',
        answer: 'You can register to vote online through your state\'s election website, in person at your local DMV or election office, or by mail using the National Voter Registration Form. Deadlines vary by state - typically 15-30 days before an election.',
        category: 'registration',
    },
    {
        id: '2',
        question: 'What do I need to bring to vote?',
        answer: 'Requirements vary by state. Most states require some form of ID. Check your state\'s specific requirements. Common acceptable IDs include driver\'s license, passport, or state-issued ID. Some states allow utility bills or bank statements.',
        category: 'voting',
    },
    {
        id: '3',
        question: 'How can I vote by mail?',
        answer: 'Most states offer some form of mail-in voting. Some require an excuse, while others offer no-excuse absentee voting. Request a ballot through your state\'s election website or by contacting your local election office.',
        category: 'absentee',
    },
    {
        id: '4',
        question: 'When is Election Day?',
        answer: 'Federal Election Day is the first Tuesday after the first Monday in November. The next major federal election is November 5, 2024. Early voting dates vary by state.',
        category: 'dates',
    },
];

// Mock polling locations
const pollingLocations = [
    {
        id: '1',
        name: 'Lincoln Elementary School',
        address: '123 Main St, Springfield, IL 62701',
        hours: '6:00 AM - 7:00 PM',
        lat: 39.7817,
        lng: -89.6501,
        accessibility: true,
        waitTimeMinutes: 15,
        waitTimePrediction: {
            current: 15,
            peak: 45,
            peakTime: '5:00 PM - 6:00 PM',
        },
    },
    {
        id: '2',
        name: 'City Community Center',
        address: '456 Oak Ave, Springfield, IL 62702',
        hours: '6:00 AM - 7:00 PM',
        lat: 39.7900,
        lng: -89.6440,
        accessibility: true,
        waitTimeMinutes: 8,
        waitTimePrediction: {
            current: 8,
            peak: 30,
            peakTime: '12:00 PM - 1:00 PM',
        },
    },
];

// Mock candidates
const candidatesList = [
    {
        id: '1',
        name: 'Jane Smith',
        party: 'Party A',
        office: 'President',
        positions: [
            { topic: 'Healthcare', stance: 'Supports universal coverage', score: 8 },
            { topic: 'Climate', stance: 'Strong climate action', score: 9 },
            { topic: 'Economy', stance: 'Progressive taxation', score: 7 },
            { topic: 'Education', stance: 'Free community college', score: 8 },
        ],
        experience: '12 years in public service',
        website: 'https://example.com/jsmith',
    },
    {
        id: '2',
        name: 'John Doe',
        party: 'Party B',
        office: 'President',
        positions: [
            { topic: 'Healthcare', stance: 'Market-based solutions', score: 5 },
            { topic: 'Climate', stance: 'Balanced approach', score: 5 },
            { topic: 'Economy', stance: 'Tax cuts', score: 7 },
            { topic: 'Education', stance: 'School choice', score: 6 },
        ],
        experience: '8 years in business, 4 years as governor',
        website: 'https://example.com/jdoe',
    },
];

// POST /api/voter/chatbot
router.post('/chatbot', async (req: Request, res: Response) => {
    try {
        const { message, sessionId, language } = chatbotSchema.parse(req.body);

        // Simulate AI chatbot response
        const lowerMessage = message.toLowerCase();
        let response: string;
        let intent: string;
        let sources: string[] = [];

        if (lowerMessage.includes('register') || lowerMessage.includes('registration')) {
            intent = 'voter_registration';
            response = 'To register to vote, you can:\n\n1. **Online**: Visit your state\'s election website\n2. **In Person**: Visit your local DMV or election office\n3. **By Mail**: Use the National Voter Registration Form\n\nDeadline: Usually 15-30 days before the election. Would you like me to help you find your state\'s specific requirements?';
            sources = ['State Election Websites', 'Vote.gov'];
        } else if (lowerMessage.includes('poll') || lowerMessage.includes('where') && lowerMessage.includes('vote')) {
            intent = 'polling_location';
            response = 'I can help you find your polling location! To provide accurate information, I need your address or zip code. You can also check your state\'s election website or use Vote.org\'s polling place locator.';
            sources = ['Vote.org', 'State Election Board'];
        } else if (lowerMessage.includes('id') || lowerMessage.includes('identification')) {
            intent = 'voter_id';
            response = 'Voter ID requirements vary by state:\n\n• **Strict Photo ID**: 8 states\n• **Photo ID Requested**: 9 states\n• **Non-Photo ID Accepted**: 17 states\n• **No ID Required**: 16 states\n\nWhat state are you voting in? I can provide specific requirements.';
            sources = ['NCSL', 'Ballotpedia'];
        } else if (lowerMessage.includes('mail') || lowerMessage.includes('absentee')) {
            intent = 'absentee_voting';
            response = 'Mail-in voting options:\n\n• **No-Excuse Absentee**: 27 states + DC\n• **Excuse Required**: 11 states\n• **All-Mail Elections**: 8 states\n\nRequest your ballot early! Processing times vary. Would you like help requesting a ballot for your state?';
            sources = ['NCSL', 'State Election Offices'];
        } else {
            intent = 'general';
            response = 'I\'m here to help with your voting questions! I can assist with:\n\n• 📝 Voter registration\n• 📍 Finding your polling place\n• 🪪 ID requirements\n• 📬 Mail-in/absentee voting\n• 📅 Election dates and deadlines\n• 🗳️ Candidate information\n\nWhat would you like to know?';
            sources = [];
        }

        res.json({
            response,
            intent,
            confidence: 0.92,
            sessionId: sessionId || crypto.randomUUID(),
            sources,
            followUpSuggestions: [
                'How do I check my registration status?',
                'What if I make a mistake on my ballot?',
                'Can I vote early?',
            ],
            language,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// GET /api/voter/polling-locations
router.get('/polling-locations', (req: Request, res: Response) => {
    const { lat, lng, address, radius = 5 } = req.query;

    // In production, would use geocoding and spatial queries
    res.json({
        locations: pollingLocations,
        total: pollingLocations.length,
        searchRadius: radius,
        currentWaitTimes: {
            lastUpdated: new Date().toISOString(),
            source: 'Real-time voter check-in data',
        },
        tips: [
            'Early morning (6-8 AM) and lunch hours tend to be busiest',
            'Mid-afternoon (2-4 PM) typically has shortest wait times',
            'Bring your ID and sample ballot to speed up the process',
        ],
    });
});

// GET /api/voter/candidates
router.get('/candidates', (req: Request, res: Response) => {
    const { office, party, state } = req.query;

    let filtered = [...candidatesList];

    if (office) {
        filtered = filtered.filter(c => c.office.toLowerCase() === (office as string).toLowerCase());
    }
    if (party) {
        filtered = filtered.filter(c => c.party.toLowerCase() === (party as string).toLowerCase());
    }

    res.json({
        candidates: filtered,
        total: filtered.length,
        offices: ['President', 'Senate', 'House', 'Governor'],
        lastUpdated: new Date().toISOString(),
    });
});

// GET /api/voter/comparison
router.get('/comparison', (req: Request, res: Response) => {
    const { candidateIds, topics } = req.query;

    const comparison = {
        candidates: candidatesList,
        topics: ['Healthcare', 'Climate', 'Economy', 'Education'],
        comparison: candidatesList.map(c => ({
            candidateId: c.id,
            candidateName: c.name,
            positions: c.positions,
        })),
        methodology: 'Positions analyzed from official campaign materials, debate statements, and voting records where available.',
        disclaimer: 'This comparison is for informational purposes only. Verify information with official campaign sources.',
        lastUpdated: new Date().toISOString(),
    };

    res.json(comparison);
});

// GET /api/voter/faq
router.get('/faq', (req: Request, res: Response) => {
    const { category, search } = req.query;

    let filtered = [...faqs];

    if (category) {
        filtered = filtered.filter(f => f.category === category);
    }
    if (search) {
        const searchLower = (search as string).toLowerCase();
        filtered = filtered.filter(f =>
            f.question.toLowerCase().includes(searchLower) ||
            f.answer.toLowerCase().includes(searchLower)
        );
    }

    res.json({
        faqs: filtered,
        total: filtered.length,
        categories: ['registration', 'voting', 'absentee', 'dates', 'accessibility'],
    });
});

export default router;
