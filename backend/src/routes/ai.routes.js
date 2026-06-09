const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { tailorResumeForUser, analyzeResumeWithAI } = require('../services/ai.service');

/**
 * POST /api/ai/tailor
 * Protected — requires a valid JWT Bearer token.
 *
 * Body:
 *   { "userProfileSummary": "...", "jobDescription": "..." }
 *
 * Response:
 *   { "success": true, "data": "<tailored text>" }
 */
router.post('/tailor', protect, async (req, res) => {
    const { userProfileSummary, jobDescription } = req.body;

    if (!userProfileSummary || !jobDescription) {
        return res.status(400).json({
            success: false,
            message: 'Both userProfileSummary and jobDescription are required.'
        });
    }

    try {
        const tailoredText = await tailorResumeForUser(userProfileSummary, jobDescription);
        return res.status(200).json({ success: true, data: tailoredText });
    } catch (error) {
        console.error('AI tailor error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to generate tailored resume. Check your GEMINI_API_KEY.'
        });
    }
});

/**
 * POST /api/ai/ats-score
 * Protected — requires a valid JWT Bearer token.
 *
 * Body:
 *   { "resumeText": "...", "jobDescription": "..." (optional) }
 *
 * Response:
 *   {
 *     "success": true,
 *     "data": {
 *       "score": 78,
 *       "grade": "B+",
 *       "summary": "...",
 *       "matched_keywords": [...],
 *       "missing_keywords": [...],
 *       "suggestions": [{ "priority": "high", "category": "...", "message": "..." }]
 *     }
 *   }
 */
router.post('/ats-score', protect, async (req, res) => {
    const { resumeText, jobDescription = '' } = req.body;

    if (!resumeText || resumeText.trim().length < 50) {
        return res.status(400).json({
            success: false,
            message: 'resumeText is required and must be at least 50 characters.'
        });
    }

    try {
        const report = await analyzeResumeWithAI(resumeText, jobDescription);
        return res.status(200).json({ success: true, data: report });
    } catch (error) {
        console.error('ATS score error:', error.message);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to analyse resume. Please try again.'
        });
    }
});

module.exports = router;
