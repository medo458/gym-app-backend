import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    capacity: { type: Number, required: true, min: 1, validate: {
        validator: Number.isInteger,
        message: "{VALUE} is not an integer value"
    }},
    bookedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    deletedAt: { type: Date, default: null },
}, {
    timestamps: true,
});

const Session = mongoose.model("Session", sessionSchema);

export default Session;