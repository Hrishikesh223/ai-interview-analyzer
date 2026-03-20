const { JsonWebTokenError } = require("jsonwebtoken")
const userModel = require("../models/user.model")
const bcrypt = require('bcryptjs')
const jwt = require("jsonwebtoken")
const tokenBlackListModel = require("../models/blacklist.model")

/**
 * @name rgisterUserController
 * @description registers a new user, expects username, email and password in the request body
 * @access public
  
 */



async function registerUserController(req,res) {
    const { username, email, password } = req.body
    if(!username || !email || !password) {
        return res.status(400).json({
            success: false,
            message: "Please provide all the required fields"
        })

    }
    
    const isUserAlreadyExists = await userModel.findOne({
        $or: [ { username }, { email }]
    })


    if(isUserAlreadyExists) {
        return res.status(400).json({
            message: "User aleady exists with this username or email"
        })
    }

    const hash = await bcrypt.hash(password, 10)
    const user = await userModel.create({
        username,
        email,
        password: hash
    })

    const token = jwt.sign({
        id: user._id, 
        username: user.username
    }, process.env.JWT_SECRET, { expiresIn: "1d"})

    res.cookie("token", token)
    return res.status(201).json({
        message: "User registered successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}

/**
 * @name loginUserController
 * @description logs a user, expects email and passord in the request body
 * @access Public
 */

async function loginUserController(req,res) {
    const { email, password } = req.body
    
    const user = await userModel.findOne({ email })

    if(!user) {
        return res.status(400).json({
            message: "Invalid email or Password"
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)
    if(!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const token = jwt.sign({
        id: user._id,
        username: user.username
    }, process.env.JWT_SECRET, { expiresIn: "1d"})

    res.cookie("token", token)

    res.status(200).json({
        message: "User loggedIn Successfully.",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })


}
/**
 * @name logoutUserController
 * @description logs out the user by clearing the token cookie and add the token to the blacklist
 * @access private
 */

async function logoutUserController(req,res) {
    const token =req.cookies.token
    if(token) {
        await tokenBlackListModel.create({ token })
    }
    res.clearCookie("token")
    res.status(200).json({
        message: "User logged out successfully"
    })

}

/**
 * @name getMeController
 * @description gets the details of currently logged in user
 * @access private, 
 */

async function getMeController(req,res) {
    const user = await userModel.findById(req.user.id)
    if(!user) {
        return res.status(404).json({
            message:"User not found"
        })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}


module.exports = { registerUserController, loginUserController, logoutUserController, getMeController }