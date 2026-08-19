import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
    member: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    session: { type: mongoose.Schema.Types.ObjectId, ref: "Session", required: true },
    status: { type: String, enum: ["booked", "cancelled", "attended", "no_show"], default: "booked" },
}, {
    timestamps: true,
});

bookingSchema.index({ member: 1, session: 1 }, { unique: true, partialFilterExpression: { status : "booked" } });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;