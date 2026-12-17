import mongoose, { Schema, Document, Model } from "mongoose";
import { CreditTransactionType, CreditReferenceType } from "@/types/credits";

export interface ICreditTransaction extends Document {
  userId: mongoose.Types.ObjectId;
  type: CreditTransactionType;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason?: string;
  description: string;
  analysisId?: string;
  referenceType?: CreditReferenceType;
  referenceId?: string;
  performedBy?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const CreditTransactionSchema = new Schema<ICreditTransaction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "INITIAL_GRANT",
        "ANALYSIS_DEDUCTION",
        "REFUND",
        "ADMIN_GRANT",
        "ADMIN_ADJUSTMENT",
        // Legacy types preserved
        "ALLOCATED",
        "RESERVED",
        "CONSUMED",
        "REFUNDED",
        "EXPIRED",
        "ADJUSTED",
        "PLAN_UPGRADE",
      ],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    balanceBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    analysisId: {
      type: String,
      index: true,
      default: "",
    },
    referenceType: {
      type: String,
      enum: ["ATS_ANALYSIS", "PLAN", "ADMIN", "CREDIT_REQUEST"],
      default: "ATS_ANALYSIS",
    },
    referenceId: {
      type: String,
      index: true,
      default: "",
    },
    performedBy: {
      type: String,
      default: "system",
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

CreditTransactionSchema.index({ userId: 1, createdAt: -1 });
CreditTransactionSchema.index({ userId: 1, type: 1 });
CreditTransactionSchema.index({ createdAt: -1 });

if (process.env.NODE_ENV !== "production") {
  delete (mongoose.models as Record<string, unknown>).CreditTransaction;
}

export const CreditTransactionModel: Model<ICreditTransaction> =
  mongoose.models.CreditTransaction ||
  mongoose.model<ICreditTransaction>("CreditTransaction", CreditTransactionSchema);
