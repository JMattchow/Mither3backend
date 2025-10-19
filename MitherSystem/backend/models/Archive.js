import mongoose from "mongoose";

const ArchiveSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  email: { type: String, default: "" },            // <-- added email
  badgeNo: { type: String },
  position: String,
  credentials: {
    barangayClearance: { type: String, default: "" },
    policeClearance: { type: String, default: "" },
    diClearance: { type: String, default: "" },
    nbiClearance: { type: String, default: "" },
    personalHistory: { type: String, default: "" },
    residenceHistory: { type: String, default: "" },
    maritalStatus: { type: String, default: "" },
    physicalData: { type: String, default: "" },
    educationData: { type: String, default: "" },
    characterReference: { type: String, default: "" },
    employmentHistory: { type: String, default: "" },
    neighborhoodInvestigation: { type: String, default: "" },
    militaryRecord: { type: String, default: "" },
  },
  status: { type: String, default: "Pending" },
}, { timestamps: true });


ArchiveSchema.virtual("requirementStatus").get(function () {
  const requiredDocs = [
    "barangayClearance",
    "policeClearance",
    "diClearance",
    "nbiClearance",
    "personalHistory",
    "residenceHistory",
    "maritalStatus",
    "physicalData",
    "educationData",
    "characterReference",
    "employmentHistory",
    "neighborhoodInvestigation",
    "militaryRecord",
  ];

  const missing = requiredDocs.filter((field) => !this.credentials?.[field]);

  return {
    complete: missing.length === 0,
    missing,
  };
});

ArchiveSchema.set("toJSON", { virtuals: true });
ArchiveSchema.set("toObject", { virtuals: true });

export default mongoose.model("Archive", ArchiveSchema);
