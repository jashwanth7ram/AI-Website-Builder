import express from "express"
import isAuth from "../Middleware/isAuth.js"
import { publish, generatewebsite, getAll, getwebsitebyid, deleteWebsite } from "../Controllers/website.controllers.js"
const websiterouter = express.Router()
websiterouter.param("id", (req,res,next,id) => /^[a-f0-9]{24}$/i.test(id) ? next() : res.sendStatus(404))
websiterouter.post("/publish/:id",isAuth,publish)
websiterouter.delete("/publish/:id",isAuth,publish)
websiterouter.post('/generate',isAuth,generatewebsite)
websiterouter.post('/makechanges/:id',isAuth,generatewebsite)
websiterouter.get('/get-by-id/:id',isAuth,getwebsitebyid)
websiterouter.get('/getAll',isAuth,getAll)
websiterouter.delete('/:id',isAuth,deleteWebsite)
export default websiterouter