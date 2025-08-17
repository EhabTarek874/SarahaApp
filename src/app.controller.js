import path from 'node:path';
import * as dotenv from 'dotenv';
// dotenv.config({path: path.resolve('./src/config/.env.dev')})
dotenv.config({})
import express from  "express";
import authController from './modules/auth/auth.controller.js'
import userController from './modules/user/user.controller.js'
import emailRouter from './modules/email/email.router.js';
import messageController from './modules/message/message.controller.js';
import connectionDB from "./DB/connection.db.js";
import { globalErrorHandling } from "./utils/response.js";
import cors from "cors"
import morgan from 'morgan';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';

const bootstrap = async() => {
    
    const app = express();
    const port = process.env.PORT || 5000

    // //cors
    // var whitelist = process.env.ORIGINS.split(',');
    // var corsOptions = {
    // origin: function (origin, callback) {
    // if (whitelist.indexOf(origin) !== -1) {
    //   callback(null, true)
    // } else {
    //   callback(new Error('Not allowed by CORS'))
    // }
//   }
// }


    //DB
    await connectionDB()
    //convert Buffer Data
    app.use(morgan("dev"))
    // helmet
    app.use(helmet())


    // rate limit 
    const limiter = rateLimit({
        windowMs: 60000, // 1min
        limit: 100,
        message:{error:"kefaya ya 3am to many request ✋"},
        statusCode: 400,
        handler: (req, res, next, options) =>{
            return res.status(options.statusCode).json(options.message)
        }
    })
    app.use('/auth',limiter)


// const Ulimiter = rateLimit({
//         windowMs: 60000, // 1min
//         limit: 2,

//     })
//     app.use('/user',Ulimiter)



    app.use(express.json())
    app.use('/auth', authController)
    app.use('/user', userController)
    app.use('/message', messageController)
    app.use('/email', emailRouter)
    app.get("/", (req, res) => res.send("Hello World!"));
    app.use(globalErrorHandling)   // Error-handling Middleware
    // app.use(cors(corsOptions)) // cors
    app.use("/uploads", express.static(path.resolve('./src/uploads')))   // uploads




    app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};

export default bootstrap