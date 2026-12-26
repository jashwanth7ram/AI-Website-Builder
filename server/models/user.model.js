import mongoose  from "mongoose";

const schema = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    email:{
        type:String,
        unique:true,
        required:true
    },
   avatar: {
    url: {
        type: String
    },
    publicId: {
        type: String
    }
    },
    credits:{
        type:Number,
        default:100,
        min:0
    },
    plan:{
        type:String,
        enum:["free","plan","enterprise"],
        default:"free"
    }

},{timestamps:true})

const User = new mongoose.model("User",schema)

export default User