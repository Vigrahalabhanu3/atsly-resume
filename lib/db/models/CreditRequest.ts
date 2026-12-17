import mongoose, { Schema, Document, Model } from "mongoose";
import { CreditRequestStatus } from "@/types/credits";

export interface ICreditRequest extends Document {
  userId: mongoose.Types.ObjectId;
  requestedCredits: number;
  reason: string;
  status: CreditRequestStatus;
  adminResponse?: string;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CreditRequestSchema = new Schema<ICreditRequest>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    requestedCredits: {
      type: Number,
      required: [true, "Requested credits amount is required"],
      min: [1, "Requested credits must be at least 1"],
      max: [50, "Requested credits cannot exceed 50 per request"],
    },
    reason: {
      type: String,
      required: [true, "Reason for credit request is required"],
      trim: true,
      minlength: [5, "Reason must be at least 5 characters long"],
      maxlength: [500, "Reason cannot exceed 500 characters"],
    },
    status: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    adminResponse: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

CreditRequestSchema.index({ userId: 1, createdAt: -1 });
CreditRequestSchema.index({ status: 1, createdAt: -1 });

if (process.env.NODE_ENV !== "production") {
  delete (mongoose.models as Record<string, unknown>).CreditRequest;
}

export const CreditRequestModel: Model<ICreditRequest> =
  mongoose.models.CreditRequest ||
  mongoose.model<ICreditRequest>("CreditRequest", CreditRequestSchema);
