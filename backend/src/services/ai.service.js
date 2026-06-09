const { GoogleGenerativeAI } = require('@google/generative-ai');

// Initialise the client once — it reads GEMINI_API_KEY from the env
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Rewrite a user's experience summary so it better matches a job description.
 *
 * @param {string} userProfileSummary - The user's existing profile / experience text
 * @param {string} jobDescription     - The full job description to tailor against
 * @returns {Promise<string>}         - The Gemini-generated tailored text
 */
async function tailorResumeForUser(userProfileSummary, jobDescription) {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const prompt = `Rewrite the user's experience summary to better match the following job description. Use a professional tone. Output only the revised text, no explanations.

User's Current Summary:
${userProfileSummary}

Job Description:
${jobDescription}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text().trim();
}

/**
 * Analyse a resume against an optional job description and return a structured
 * ATS compatibility report from Gemini.
 *
 * @param {string} resumeText       - Plain-text representation of the resume
 * @param {string} [jobDescription] - Optional job description to match against
 * @returns {Promise<object>}       - Parsed ATS report JSON
 */
async function analyzeResumeWithAI(resumeText, jobDescription = '') {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const jdSection = jobDescription
        ? `Job Description:\n${jobDescription}`
        : 'No job description provided. Analyse the resume for general ATS compliance and content quality.';

    const prompt = `You are an expert ATS (Applicant Tracking System) and career coach with 15 years of experience reviewing resumes. Analyse the provided resume text against the optional job description.

Provide your response ONLY as a valid JSON object — no markdown fences, no explanation, no text before or after the JSON.

Required JSON structure:
{
  "score": <integer 0-100>,
  "grade": <string, one of "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F">,
  "summary": <string, 1-2 sentence overall assessment>,
  "matched_keywords": <string[], keywords/skills found in both resume and job description>,
  "missing_keywords": <string[], important keywords from the JD NOT found in the resume>,
  "suggestions": [
    {
      "priority": <"high" | "medium" | "low">,
      "category": <string, e.g. "Keywords", "Formatting", "Achievements", "Structure", "Clarity">,
      "message": <string, specific and actionable improvement tip>
    }
  ]
}

Scoring guide:
- 80-100 (A): Excellent ATS match, strong keywords, well-structured
- 60-79  (B): Good match, minor improvements needed
- 40-59  (C): Moderate match, several gaps
- 20-39  (D): Poor match, significant improvements needed
- 0-19   (F): Very poor, major overhaul required

Resume Text:
${resumeText}

${jdSection}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const raw = response.text().trim();

    // Strip any accidental markdown code fences Gemini sometimes adds
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    try {
        return JSON.parse(cleaned);
    } catch {
        console.error('[AI] Failed to parse ATS JSON. Raw response:', raw.substring(0, 300));
        throw new Error('AI returned an invalid JSON response. Please try again.');
    }
}

module.exports = { tailorResumeForUser, analyzeResumeWithAI };
