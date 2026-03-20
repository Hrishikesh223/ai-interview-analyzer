const express = require("express")
const cookieParser = require("cookie-parser")
const authRouter = require("./routes/authRoutes")
const interviewRouter = require("./routes/interview.routes")
const cors = require("cors")


const app = express()
app.use(cookieParser())
app.use(express.json())
app.use(cors({ origin: "http://localhost:5173", credentials: true }))
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

module.exports = app