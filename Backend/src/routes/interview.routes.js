const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const upload = require("../middlewares/file.middleware")

const interviewRouter = express.Router()


/**
 * @route POST /api/interview/
 * @description Generate a new interview report based on user self description, resume PDF and job description.
 * @access Private
 */
interviewRouter.post(
    "/",
    authMiddleware.authUserMiddleware,
    upload.single("resume"),
    interviewController.generateInterViewReportController
)


/**
 * @route GET /api/interview/report/:interviewId
 * @description Get a specific interview report by interviewId.
 * @access Private
 */
interviewRouter.get(
    "/report/:interviewId",
    authMiddleware.authUserMiddleware,
    interviewController.getInterviewReportByIdController
)


/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description Generate resume PDF based on interview report.
 * @access Private
 */
interviewRouter.post(
    "/resume/pdf/:interviewReportId",
    authMiddleware.authUserMiddleware,
    interviewController.generateResumePdfController
)


/**
 * @route GET /api/interview/
 * @description Get all interview reports of the logged-in user.
 * @access Private
 */
interviewRouter.get(
    "/",
    authMiddleware.authUserMiddleware,
    interviewController.getAllInterviewReportsController
)


module.exports = interviewRouter