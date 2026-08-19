import mongoose from "mongoose";

const waitlistSchema = new mongoose.Schema({
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: "Session", required: true },
    position: { type: Number, required: true },
    createdAt: { type: Date, default: Date.now },
});

waitlistSchema.index({ member: 1, session: 1 }, { unique: true });


const Waitlist = mongoose.model("Waitlist", waitlistSchema);

export default Waitlist;