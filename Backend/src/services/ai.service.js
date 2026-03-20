const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const { zodToJsonSchema } = require("zod-to-json-schema");
const puppeteer = require("puppeteer");

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
});


// ✅ YOUR ORIGINAL SCHEMA (UNCHANGED)
const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),

    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions with intention and answers"),

    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The behavioral question"),
        intention: z.string().describe("Why interviewer asks this"),
        answer: z.string().describe("How to answer")
    })).describe("Behavioral questions"),

    skillGaps: z.array(z.object({
        skill: z.string().describe("Missing skill"),
        severity: z.enum(["low", "medium", "high"]).describe("Importance of skill")
    })).describe("Skill gaps"),

    preparationPlan: z.array(z.object({
        day: z.number().describe("Day number"),
        focus: z.string().describe("Focus area"),
        tasks: z.array(z.string()).describe("Tasks list")
    })).describe("Preparation roadmap"),

    title: z.string().describe("Job title")
});


// ✅ FALLBACK (UNCHANGED)
function getFallback() {
    return {
        title: "Software Engineer",
        matchScore: 70,

        technicalQuestions: [
            {
                question: "Explain MERN stack architecture",
                intention: "Check full stack understanding",
                answer: "MERN includes MongoDB, Express, React, and Node. React handles UI, Node/Express handle backend, MongoDB stores data."
            },
            {
                question: "How does JWT authentication work?",
                intention: "Evaluate security knowledge",
                answer: "JWT contains encoded user data, signed with a secret. It is verified on each request without storing session on server."
            },
            {
                question: "How to optimize MongoDB queries?",
                intention: "Check database optimization",
                answer: "Use indexing, projection, aggregation pipelines, and avoid unnecessary full collection scans."
            }
        ],

        behavioralQuestions: [
            {
                question: "Tell me about your internship",
                intention: "Assess experience",
                answer: "Use STAR method. Explain role, challenges, and impact."
            },
            {
                question: "Describe a challenge you solved",
                intention: "Evaluate problem solving",
                answer: "Explain situation, actions taken, and final result clearly."
            }
        ],

        skillGaps: [
            { skill: "TypeScript", severity: "medium" },
            { skill: "Docker", severity: "medium" }
        ],

        preparationPlan: [
            {
                day: 1,
                focus: "TypeScript Basics",
                tasks: [
                    "Learn types and interfaces",
                    "Convert JS code to TS"
                ]
            },
            {
                day: 2,
                focus: "System Design",
                tasks: [
                    "Learn scalability concepts",
                    "Study caching and load balancing"
                ]
            },
            {
                day: 3,
                focus: "Docker",
                tasks: [
                    "Learn container basics",
                    "Deploy simple app using Docker"
                ]
            }
        ]
    };
}


// ✅ MAIN FUNCTION (ONLY MODEL UPDATED)
async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `
STRICT RULES:
- Return ONLY JSON
- Follow schema EXACTLY
- No extra fields
- No text outside JSON
- Arrays must contain OBJECTS (not strings)

Generate interview report:

Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}
`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-1.5-pro",   // 🔥 UPDATED MODEL
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: zodToJsonSchema(interviewReportSchema)
            }
        });

        let parsed = JSON.parse(response.text);

        function fixArray(arr) {
            if (!Array.isArray(arr)) return [];

            if (typeof arr[0] === "string") {
                const result = [];

                for (let i = 0; i < arr.length; i += 3) {
                    result.push({
                        question: arr[i] || "",
                        intention: arr[i + 1] || "",
                        answer: arr[i + 2] || ""
                    });
                }
                return result;
            }

            return arr;
        }

        parsed.technicalQuestions = fixArray(parsed.technicalQuestions);
        parsed.behavioralQuestions = fixArray(parsed.behavioralQuestions);

        if (Array.isArray(parsed.skillGaps) && typeof parsed.skillGaps[0] === "string") {
            parsed.skillGaps = parsed.skillGaps.map(skill => ({
                skill,
                severity: "medium"
            }));
        }

        if (Array.isArray(parsed.preparationPlan) && typeof parsed.preparationPlan[0] === "string") {
            parsed.preparationPlan = parsed.preparationPlan.map((item, i) => ({
                day: i + 1,
                focus: item,
                tasks: [item]
            }));
        }

        console.log("✅ AI SUCCESS");
        return parsed;

    } catch (err) {
        console.log("⚠️ AI FAILED — USING FALLBACK");
        return getFallback();
    }
}


// ✅ PDF (UNCHANGED)
async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();

    await page.setContent(htmlContent, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
        format: "A4",
        margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm"
        }
    });

    await browser.close();
    return pdfBuffer;
}


// ✅ RESUME PDF (ONLY MODEL UPDATED)
async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().describe("HTML content for resume")
    });

    const prompt = `
Generate professional resume HTML.

Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}

Return JSON:
{ "html": "..." }
`;

    const response = await ai.models.generateContent({
        model: "gemini-1.5-pro",   // 🔥 UPDATED MODEL
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(resumePdfSchema)
        }
    });

    const jsonContent = JSON.parse(response.text);
    return await generatePdfFromHtml(jsonContent.html);
}


module.exports = {
    generateInterviewReport,
    generateResumePdf
};