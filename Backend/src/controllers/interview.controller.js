const pdfParse = require("pdf-parse");
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model");

/**
 * @description Generate Interview Report
 */
async function generateInterViewReportController(req, res) {
    try {
        console.log("REQ.USER:", req.user);
        console.log("REQ.PARAMS:", req.params);

        // ✅ Parse PDF
        const data = await pdfParse(req.file.buffer);
        const resumeContent = data.text;

        console.log("RESUME TEXT:", resumeContent);

        const { selfDescription, jobDescription } = req.body;

        // ✅ Call AI service
        const interViewReportByAi = await generateInterviewReport({
            resume: resumeContent,
            selfDescription,
            jobDescription
        });

        console.log("AI RESPONSE:", interViewReportByAi);

        // ✅ Ensure correct structure (IMPORTANT FIX)
        const formattedReport = {
            title: interViewReportByAi.title || "Software Engineer",

            matchScore:
                interViewReportByAi.matchScore && interViewReportByAi.matchScore > 0
                    ? interViewReportByAi.matchScore
                    : 70,

            technicalQuestions: interViewReportByAi.technicalQuestions || [],
            behavioralQuestions: interViewReportByAi.behavioralQuestions || [], // ✅ FIX
            skillGaps: interViewReportByAi.skillGaps || [],                     // ✅ FIX
            preparationPlan: interViewReportByAi.preparationPlan || []          // ✅ FIX
        };

        // ✅ Save to DB (ONLY correct fields)
        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeContent,
            selfDescription,
            jobDescription,

            title: formattedReport.title,
            matchScore: formattedReport.matchScore,

            technicalQuestions: formattedReport.technicalQuestions,
            behavioralQuestions: formattedReport.behavioralQuestions,
            skillGaps: formattedReport.skillGaps,
            preparationPlan: formattedReport.preparationPlan
        });

        res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        });

    } catch (error) {
        console.error("ERROR:", error);
        res.status(500).json({
            message: "Error generating interview report"
        });
    }
}


/**
 * @description Get Interview Report by ID
 */
async function getInterviewReportByIdController(req, res) {
    const { interviewId } = req.params;

    const interviewReport = await interviewReportModel.findOne({
        _id: interviewId,
        user: req.user.id
    });

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        });
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    });
}


/**
 * @description Get All Interview Reports
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel
        .find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .select("-resume -selfDescription -jobDescription -__v");

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    });
}


/**
 * @description Generate Resume PDF
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params;

    const interviewReport = await interviewReportModel.findById(interviewReportId);

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        });
    }

    const { resume, jobDescription, selfDescription } = interviewReport;

    const pdfBuffer = await generateResumePdf({
        resume,
        jobDescription,
        selfDescription
    });

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    });

    res.send(pdfBuffer);
}


module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController
};