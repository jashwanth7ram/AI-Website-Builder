import mongoose from "mongoose"

const messageschema = new mongoose.Schema({
    role:{
        type:String,
        enum:["ai","user"],
        required:true
    },
    content:{
        type:String,
        required:true
    }
})
const webshema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true
    },
    title:{
        type:"String",
        default:"Untitled website"
    },
    latestCode:{
        type:String,
        required:true
    },
    converstation:[
        messageschema
    ],
    publishedCode: { type: String, select: false },
    deployed:{
        type:Boolean,
        default:false
    },
    deployURL:{
        type:String
    },
    // unique thing to idenify the website
    slug:{
        type:String,
        unique:true
    }
},{timestamps:true})

const website = mongoose.model("website",webshema)
export default website
