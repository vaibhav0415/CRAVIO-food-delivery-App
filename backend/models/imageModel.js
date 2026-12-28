import mongoose from "mongoose";

// Images live in the database: free hosting wipes the server's disk on restart.
const imageSchema = new mongoose.Schema({
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
});

export default mongoose.models.image || mongoose.model("image", imageSchema);
