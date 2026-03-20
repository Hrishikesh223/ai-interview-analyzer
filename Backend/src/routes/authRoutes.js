const { Router } = require("express")
const { registerUserController, logoutUserController, getMeController } = require("../controllers/auth.controller")
const { loginUserController } = require("../controllers/auth.controller")
const { authUserMiddleware } = require("../middlewares/auth.middleware")


const authRouter = Router()

authRouter.post("/register", registerUserController)
authRouter.post("/login", loginUserController)

/**
 * @route GET /api/auth/logout
 * @description Logs out the user by clearing the token cookie and adding and token to blackList
 * @access private
 */
authRouter.get("/logout", logoutUserController)

/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user details, expects token in cookie
 * @access private
 */
authRouter.get("/get-me",authUserMiddleware, getMeController)

module.exports = authRouter
