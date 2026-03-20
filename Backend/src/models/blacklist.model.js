const mongoose = require('mongoose')


const blackListTokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [ true, "token is required to be added in blackList"]

    }
}, { timestamps: true })

const tokenBlackListModel = mongoose.model("blacklisttokens", blackListTokenSchema)
module.exports = tokenBlackListModel