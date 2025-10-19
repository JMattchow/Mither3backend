import mongoose from "mongoose";

const branchSchema = new mongoose.Schema(
  {
    role: { type: String, default: "client" },
    clientIdNumber: { type: String, required: true, unique: true },
    contract: { type: String },
    credentials: { type: Object, default: {} },
    guardShift: { type: Array, default: [] },
    branchData: { type: Object, default: {} },
    salary: { type: Number, default: null },
    expirationDate: { type: Date, default: null }
  },
  { timestamps: true }
);

const Branch = mongoose.model("Branch", branchSchema);
export default Branch;
