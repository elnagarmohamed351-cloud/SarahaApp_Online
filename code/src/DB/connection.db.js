import mongoose from 'mongoose'
import { DB_URI } from '../../config/config.service.js'
import { UserModel } from './model/user.model.js';

export const connectDB = async ()=>{
    try {
        const result = await mongoose.connect(DB_URI, {serverSelectionTimeoutMS: 30000})
        console.log("DB connected successfully 🚀🚀🚀");
        await UserModel.syncIndexes()
    } catch (error) {
        console.log(`fail to connect on DB 🙆‍♂️🙆‍♂️🙆‍♂️ ${error}`);
    }
}