// src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();

// Response time tracking middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.locals.startTime = start;
    
    // Capture response time on finish
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms`);
        
        // Ensure response time is under 500ms
        if (duration > 500) {
            console.warn(`Slow response: ${duration}ms for ${req.method} ${req.originalUrl}`);
        }
    });
    
    next();
});

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false, // Disable for simplicity
}));

// CORS configuration
app.use(cors({
    origin: '*', // Allow all origins for public API
    methods: ['GET'],
    allowedHeaders: ['Content-Type']
}));

// Compression
app.use(compression());

// Rate limiting
const limiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 1000, // 1000 requests per minute
    message: { message: 'Too many requests, please try again later' },
    standardHeaders: true,
    legacyHeaders: false
});
app.use(limiter);

// Ensure JSON content type for all responses
app.use((req, res, next) => {
    res.setHeader('Content-Type', 'application/json');
    next();
});

// Routes
app.get('/', (req, res) => {
    res.status(200).json({
        message: "API is running"
    });
});

app.get('/health', (req, res) => {
    res.status(200).json({
        message: "healthy"
    });
});

app.get('/me', (req, res) => {
    res.status(200).json({
        name: "Adeya David",
        email: "hngdevops@hotmail.com",
        github: "https://github.com/HngDevops"
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: "Endpoint not found"
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        message: "Internal server error"
    });
});

module.exports = app;