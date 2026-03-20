const mongoose = require("mongoose")


async function connectToDB(){
    try {
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("Connected to Database")

    } catch(error){
        console.log(err)
    }
    
}
module.exports = connectToDB