
import { port } from '../config/config.service.js'
import { authRouter, messageRouter, userRouter } from './modules/index.js'
import express from 'express'
import { globalErrorHandling } from './common/utils/response/error.response.js';
import { connectDB, connectRedis } from './DB/index.js';
import cors from 'cors';
import { resolve } from 'node:path';
// import axios from "axios";



 async function bootstrap() {
   const app = express();
   //convert buffer data



//  !================

// const fromWhere = async (ip) => {
//   try {
//     const response = await axios.get(`https://ipapi.co/${ip}/json`);
//     console.log(response.data);
//     return response.data;
//   } catch (error) {
//     console.error(error);
//   }
// }

//  !================


   app.set('trust proxy', true)

//  !================

   app.use(cors(), express.json());
   app.use("/uploads", express.static(resolve("../uploads")));

   // connection DB
   await connectDB();
   await connectRedis();

   //application routing
   app.get("/", async (req, res) => {
    res.send("Hello World ya man 🦧!");
   });
   app.use("/auth", authRouter);
   app.use("/user", userRouter);
   app.use("/message", messageRouter);

   //invalid routing
   app.use("{/*dummy}", (req, res) => {
     return res.status(404).json({ message: "Invalid application routing" });
   });

   //error-handling
   app.use(globalErrorHandling);

   app.listen(port, () =>
     console.log(`Example app listening on port ${port}!`),
   );
 }
export default bootstrap