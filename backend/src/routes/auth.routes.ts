import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config/index.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

// Validation schemas
const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8).max(100),
    name: z.string().min(2).max(100),
});

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string(),
});

// In-memory user store (replace with database in production)
const users: Map<string, { id: string; email: string; password: string; name: string; role: string }> = new Map();

// Generate tokens
const generateTokens = (user: { id: string; email: string; role: string }) => {
    const accessToken = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        config.JWT_SECRET,
        { expiresIn: config.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    const refreshToken = jwt.sign(
        { id: user.id },
        config.JWT_REFRESH_SECRET,
        { expiresIn: config.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    return { accessToken, refreshToken };
};

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
    try {
        const { email, password, name } = registerSchema.parse(req.body);

        // Check if user exists
        const existingUser = Array.from(users.values()).find(u => u.email === email);
        if (existingUser) {
            throw new AppError('Email already registered', 400);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const id = crypto.randomUUID();
        const user = {
            id,
            email,
            password: hashedPassword,
            name,
            role: 'user',
        };

        users.set(id, user);

        // Generate tokens
        const tokens = generateTokens({ id, email, role: 'user' });

        res.status(201).json({
            message: 'User registered successfully',
            user: { id, email, name, role: 'user' },
            ...tokens,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
    try {
        const { email, password } = loginSchema.parse(req.body);

        // Find user
        const user = Array.from(users.values()).find(u => u.email === email);
        if (!user) {
            throw new AppError('Invalid credentials', 401);
        }

        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            throw new AppError('Invalid credentials', 401);
        }

        // Generate tokens
        const tokens = generateTokens({ id: user.id, email: user.email, role: user.role });

        res.json({
            message: 'Login successful',
            user: { id: user.id, email: user.email, name: user.name, role: user.role },
            ...tokens,
        });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: 'Validation error', details: error.issues });
        } else {
            throw error;
        }
    }
});

// POST /api/auth/refresh
router.post('/refresh', (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        throw new AppError('Refresh token required', 400);
    }

    try {
        const decoded = jwt.verify(refreshToken, config.JWT_REFRESH_SECRET) as { id: string };
        const user = users.get(decoded.id);

        if (!user) {
            throw new AppError('User not found', 404);
        }

        const tokens = generateTokens({ id: user.id, email: user.email, role: user.role });

        res.json({
            message: 'Tokens refreshed',
            ...tokens,
        });
    } catch (error) {
        throw new AppError('Invalid refresh token', 401);
    }
});

// GET /api/auth/me
router.get('/me', authenticate, (req: AuthRequest, res: Response) => {
    const user = users.get(req.user!.id);

    if (!user) {
        throw new AppError('User not found', 404);
    }

    res.json({
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
        },
    });
});

export default router;
