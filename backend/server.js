import './config/env.js'; // must stay first
import express from 'express'
import { getImage } from './controllers/foodController.js';
import cors from 'cors'
import { connectDB } from './config/db.js';
import foodRouter from './routes/foodRoute.js';
import userRouter from './routes/userRoute.js';
import cartRouter from './routes/cartRoute.js';
import orderRouter from './routes/orderRoute.js';

//app config
const app=express()
// Behind the host's proxy, so rate limits see each visitor's own IP address.
app.set('trust proxy', 1)
const port=process.env.PORT || 4000;


//middleware
app.use(express.json())
app.use(cors())

//db connections
connectDB();

//api end Points
app.use('/api/food',foodRouter)
app.get('/images/:id',getImage)
app.use('/api/user',userRouter)
app.use('/api/cart',cartRouter)
app.use('/api/order',orderRouter)

app.get("/" ,(req,res)=>{
    res.send("API Working")
})

app.listen(port,()=>{
    console.log(`Server started on http://localhost:${port}`)
})

