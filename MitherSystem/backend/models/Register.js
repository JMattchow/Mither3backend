import mongoose from "mongoose";

const registerSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true },
    email: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    presentAddress: { type: String },
    placeOfBirth: { type: String },
    prevAddress: { type: String },
    citizenship: { type: String },
    weight: { type: String },
    languageSpoken: { type: String },
    age: { type: Number },
    height: { type: String },
    religion: { type: String },
    civilStatus: { type: String },
    colorOfHair: { type: String },
    colorOfEyes: { type: String },
    pslNo: { type: String },
    sssNo: { type: String },
    tinNo: { type: String },
    celNo: { type: String },
    badgeNo: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model("Register", registerSchema);
