import express from "express"
import { getcurrentuserbyid } from "../Controllers/user.controllers.js"
import isAuth from "../Middleware/isAuth.js"

const UserRouter = express.Router()


UserRouter.get('/me',isAuth,getcurrentuserbyid)

export default UserRouter

