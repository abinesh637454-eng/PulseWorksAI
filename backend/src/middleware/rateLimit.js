import rateLimit from "express-rate-limit";

const aiRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 5, // Limit each user to 5 requests per windowMs
    keyGenerator: (req) => { // Use user ID as the key for rate limiting
        return req.user.userId // Assuming req.user is populated by authentication middleware
    },
    handler: (res) => { // Custom response for rate limit exceeded
        res.status(429).json({ message: "Too many requests. Please try again later." });
    },
});

export default aiRateLimiter; 