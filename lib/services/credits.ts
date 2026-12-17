import mongoose from "mongoose";
import { UserModel } from "@/lib/db/models/User";
import { CreditTransactionModel } from "@/lib/db/models/CreditTransaction";
import { CreditRequestModel } from "@/lib/db/models/CreditRequest";
import { PLAN_CONFIG, PlanType } from "@/lib/config/plans";
import {
  CreditBalanceResponse,
  ReservationResult,
  CreditReferenceType,
} from "@/types/credits";

/**
 * Ensures user has initialized credit record and returns current balance state.
 * Important: Free credit allowances are initialized ONCE and never reset arbitrarily.
 */
export async function getUserCreditState(userId: string): Promise<CreditBalanceResponse> {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw new Error("User not found");
  }

  const role = user.role || "user";
  const plan: PlanType = (user.plan && PLAN_CONFIG[user.plan]) ? user.plan : "FREE";
  const planInfo = PLAN_CONFIG[plan];
  const isUnlimited = role === "admin";

  let needsSave = false;

  // Sync / initialize credits for existing or legacy accounts
  const currentBalance =
    typeof user.creditsBalance === "number"
      ? user.creditsBalance
      : typeof user.credits?.balance === "number"
      ? user.credits.balance
      : planInfo.monthlyCredits;

  const currentUsed =
    typeof user.totalCreditsUsed === "number"
      ? user.totalCreditsUsed
      : typeof user.credits?.used === "number"
      ? user.credits.used
      : 0;

  const currentGranted =
    typeof user.totalCreditsGranted === "number"
      ? user.totalCreditsGranted
      : planInfo.monthlyCredits;

  if (
    typeof user.creditsBalance !== "number" ||
    typeof user.totalCreditsGranted !== "number" ||
    typeof user.totalCreditsUsed !== "number" ||
    !user.credits
  ) {
    user.creditsBalance = currentBalance;
    user.totalCreditsGranted = currentGranted;
    user.totalCreditsUsed = currentUsed;
    user.credits = {
      balance: currentBalance,
      monthlyLimit: planInfo.monthlyCredits,
      used: currentUsed,
      resetAt: user.credits?.resetAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };
    needsSave = true;
  }

  if (needsSave) {
    await user.save();
  }

  return {
    plan,
    balance: isUnlimited ? 999999 : user.creditsBalance,
    used: user.totalCreditsUsed,
    limit: user.credits?.monthlyLimit ?? planInfo.monthlyCredits,
    totalGranted: user.totalCreditsGranted,
    totalUsed: user.totalCreditsUsed,
    resetAt: user.credits?.resetAt ? new Date(user.credits.resetAt).toISOString() : null,
    isUnlimited,
    role,
  };
}

/**
 * Atomically reserves 1 credit for an ATS scan BEFORE calling external AI/Make
 * Prevents race conditions, double spends, and concurrent overspending.
 */
export async function reserveCredit(
  userId: string,
  referenceType: CreditReferenceType = "ATS_ANALYSIS",
  metadata: Record<string, unknown> = {},
  idempotencyKey?: string
): Promise<ReservationResult> {
  const user = await UserModel.findById(userId);
  if (!user) {
    return { success: false, error: "USER_NOT_FOUND" };
  }

  // Trusted server-side role check: Owner/Admin users have unlimited access and do not spend credits
  if (user.role === "admin") {
    const adminReservationId = `admin_res_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    return {
      success: true,
      reservationId: adminReservationId,
      isUnlimited: true,
      balanceBefore: 999999,
      balanceAfter: 999999,
    };
  }

  // Check idempotency if a key was provided
  if (idempotencyKey) {
    const existing = await CreditTransactionModel.findOne({
      userId: new mongoose.Types.ObjectId(userId),
      referenceId: idempotencyKey,
      type: { $in: ["ANALYSIS_DEDUCTION", "RESERVED"] },
    });
    if (existing) {
      return {
        success: true,
        reservationId: existing.referenceId || idempotencyKey,
        isUnlimited: false,
        balanceBefore: existing.balanceBefore,
        balanceAfter: existing.balanceAfter,
      };
    }
  }

  // Atomic reservation update: only matches if credits.balance > 0 or creditsBalance > 0
  const updatedUser = await UserModel.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { "credits.balance": { $gt: 0 } },
        { creditsBalance: { $gt: 0 } },
      ],
    },
    {
      $inc: {
        "credits.balance": -1,
        creditsBalance: -1,
      },
    },
    {
      new: true,
    }
  );

  if (!updatedUser) {
    return {
      success: false,
      error: "CREDITS_EXHAUSTED",
    };
  }

  const reservationId = idempotencyKey || `res_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const balanceAfter = updatedUser.creditsBalance ?? updatedUser.credits.balance;
  const balanceBefore = balanceAfter + 1;

  // Record transaction in append-only ledger
  await CreditTransactionModel.create({
    userId: new mongoose.Types.ObjectId(userId),
    type: "ANALYSIS_DEDUCTION",
    amount: 1,
    balanceBefore,
    balanceAfter,
    reason: "ATS Resume Analysis Credit Reservation",
    description: "ATS Resume Analysis Credit Reservation",
    referenceType,
    referenceId: reservationId,
    performedBy: "system",
    metadata: {
      ...metadata,
      reservationId,
    },
  });

  return {
    success: true,
    reservationId,
    isUnlimited: false,
    balanceBefore,
    balanceAfter,
  };
}

/**
 * Finalizes credit consumption after successful Make/Gemini ATS analysis.
 * Increments the total credits used counter.
 */
export async function consumeCredit(
  userId: string,
  reservationId: string,
  analysisId: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  if (reservationId.startsWith("admin_")) {
    return; // Admin unlimited
  }

  // Increment usage count atomically
  await UserModel.findByIdAndUpdate(userId, {
    $inc: {
      "credits.used": 1,
      totalCreditsUsed: 1,
    },
  });

  // Update existing reservation ledger item with analysisId and finalize description
  await CreditTransactionModel.updateOne(
    {
      userId: new mongoose.Types.ObjectId(userId),
      referenceId: reservationId,
      type: "ANALYSIS_DEDUCTION",
    },
    {
      $set: {
        analysisId,
        reason: "ATS Resume Analysis Completed",
        description: "ATS Resume Analysis Completed",
        "metadata.analysisId": analysisId,
        ...Object.keys(metadata).reduce((acc: Record<string, unknown>, key) => {
          acc[`metadata.${key}`] = metadata[key];
          return acc;
        }, {}),
      },
    }
  );
}

/**
 * Restores reserved credit if Make/Gemini or analysis processing failed.
 * Safeguarded against duplicate refunds.
 */
export async function refundCredit(
  userId: string,
  reservationId: string,
  reason: string
): Promise<void> {
  if (reservationId.startsWith("admin_")) {
    return; // Admin unlimited
  }

  // Prevent duplicate refunds
  const existingRefund = await CreditTransactionModel.findOne({
    userId: new mongoose.Types.ObjectId(userId),
    referenceId: reservationId,
    type: "REFUND",
  });

  if (existingRefund) {
    return; // Already refunded
  }

  // Atomically refund the user balance
  const updatedUser = await UserModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        "credits.balance": 1,
        creditsBalance: 1,
      },
    },
    { new: true }
  );

  if (!updatedUser) return;

  const currentBalance = updatedUser.creditsBalance ?? updatedUser.credits.balance;
  const balanceBefore = currentBalance - 1;
  const balanceAfter = currentBalance;

  // Record REFUND in append-only ledger
  await CreditTransactionModel.create({
    userId: new mongoose.Types.ObjectId(userId),
    type: "REFUND",
    amount: 1,
    balanceBefore,
    balanceAfter,
    reason: `Credit Refund: ${reason}`,
    description: `Credit Refund: ${reason}`,
    referenceType: "ATS_ANALYSIS",
    referenceId: reservationId,
    performedBy: "system",
    metadata: {
      reservationId,
      reason,
    },
  });
}

/**
 * Admin grant of additional credits to a user with mandatory audit trail.
 */
export async function adminGrantCredits(
  adminUserId: string,
  targetUserId: string,
  amount: number,
  reason: string,
  requestId?: string
): Promise<{ balance: number; transactionId: string }> {
  if (amount <= 0 || !Number.isInteger(amount)) {
    throw new Error("Credit grant amount must be a positive whole integer");
  }

  const targetUser = await UserModel.findById(targetUserId);
  if (!targetUser) throw new Error("Target user not found");

  const balanceBefore = targetUser.creditsBalance ?? targetUser.credits?.balance ?? 0;

  const updatedUser = await UserModel.findByIdAndUpdate(
    targetUserId,
    {
      $inc: {
        "credits.balance": amount,
        creditsBalance: amount,
        totalCreditsGranted: amount,
      },
    },
    { new: true }
  );

  if (!updatedUser) throw new Error("Failed to update user credit balance");

  const newBalance = updatedUser.creditsBalance ?? updatedUser.credits.balance;

  const transaction = await CreditTransactionModel.create({
    userId: new mongoose.Types.ObjectId(targetUserId),
    type: "ADMIN_GRANT",
    amount,
    balanceBefore,
    balanceAfter: newBalance,
    reason,
    description: `Admin Credit Grant: ${reason}`,
    referenceType: requestId ? "CREDIT_REQUEST" : "ADMIN",
    referenceId: requestId || adminUserId,
    performedBy: adminUserId,
    metadata: {
      adminUserId,
      reason,
      requestId,
    },
  });

  return { balance: newBalance, transactionId: transaction._id.toString() };
}

/**
 * Adjust credits (supports both positive additions and adjustments).
 */
export async function adjustUserCredits(
  adminUserId: string,
  targetUserId: string,
  amount: number,
  reason: string
): Promise<{ balance: number }> {
  if (amount > 0) {
    const res = await adminGrantCredits(adminUserId, targetUserId, amount, reason);
    return { balance: res.balance };
  }

  const targetUser = await UserModel.findById(targetUserId);
  if (!targetUser) throw new Error("Target user not found");

  const balanceBefore = targetUser.creditsBalance ?? targetUser.credits?.balance ?? 0;
  const newBalance = Math.max(0, balanceBefore + amount);

  const updatedUser = await UserModel.findByIdAndUpdate(
    targetUserId,
    {
      $set: {
        "credits.balance": newBalance,
        creditsBalance: newBalance,
      },
    },
    { new: true }
  );

  if (!updatedUser) throw new Error("Failed to adjust credits");

  await CreditTransactionModel.create({
    userId: new mongoose.Types.ObjectId(targetUserId),
    type: "ADMIN_ADJUSTMENT",
    amount,
    balanceBefore,
    balanceAfter: newBalance,
    reason,
    description: `Admin Credit Adjustment: ${reason}`,
    referenceType: "ADMIN",
    referenceId: adminUserId,
    performedBy: adminUserId,
    metadata: {
      adminUserId,
      reason,
    },
  });

  return { balance: newBalance };
}

/**
 * Creates a student credit request.
 * Enforces positive integer validation and prevents multiple pending duplicate requests.
 */
export async function createCreditRequest(
  userId: string,
  requestedCredits: number,
  reason: string
) {
  if (!requestedCredits || requestedCredits <= 0 || !Number.isInteger(requestedCredits)) {
    throw new Error("Requested credit amount must be a positive integer");
  }

  if (requestedCredits > 50) {
    throw new Error("You may request at most 50 credits per submission");
  }

  if (!reason || reason.trim().length < 5) {
    throw new Error("Please provide a meaningful reason (at least 5 characters) for your credit request");
  }

  // Prevent duplicate pending requests
  const pendingRequest = await CreditRequestModel.findOne({
    userId: new mongoose.Types.ObjectId(userId),
    status: "PENDING",
  });

  if (pendingRequest) {
    throw new Error("You already have a pending credit request under review. Please wait for the administrator to review it.");
  }

  const newRequest = await CreditRequestModel.create({
    userId: new mongoose.Types.ObjectId(userId),
    requestedCredits,
    reason: reason.trim(),
    status: "PENDING",
  });

  return newRequest;
}

/**
 * Approves a student credit request and atomically grants credits.
 */
export async function approveCreditRequest(
  adminUserId: string,
  requestId: string,
  adminResponse: string = "Approved by administrator"
) {
  const request = await CreditRequestModel.findOne({
    _id: requestId,
    status: "PENDING",
  });

  if (!request) {
    throw new Error("Credit request not found or has already been reviewed");
  }

  // Grant the credits atomically
  await adminGrantCredits(
    adminUserId,
    request.userId.toString(),
    request.requestedCredits,
    `Approved credit request: ${request.reason}`,
    requestId
  );

  // Update request status
  request.status = "APPROVED";
  request.adminResponse = adminResponse.trim();
  request.reviewedBy = new mongoose.Types.ObjectId(adminUserId);
  request.reviewedAt = new Date();
  await request.save();

  return request;
}

/**
 * Rejects a student credit request with an optional reason.
 */
export async function rejectCreditRequest(
  adminUserId: string,
  requestId: string,
  adminResponse: string = "Request declined"
) {
  const request = await CreditRequestModel.findOne({
    _id: requestId,
    status: "PENDING",
  });

  if (!request) {
    throw new Error("Credit request not found or has already been reviewed");
  }

  request.status = "REJECTED";
  request.adminResponse = adminResponse.trim();
  request.reviewedBy = new mongoose.Types.ObjectId(adminUserId);
  request.reviewedAt = new Date();
  await request.save();

  return request;
}

/**
 * Changes a user's subscription plan and logs the transaction.
 */
export async function changeUserPlan(
  adminUserId: string,
  targetUserId: string,
  newPlan: import("@/lib/config/plans").PlanType
) {
  const { PLAN_CONFIG } = await import("@/lib/config/plans");
  const planDetails = PLAN_CONFIG[newPlan];
  if (!planDetails) {
    throw new Error(`Invalid plan type: ${newPlan}`);
  }

  const user = await UserModel.findById(targetUserId);
  if (!user) {
    throw new Error("Target user not found");
  }

  const previousPlan = user.plan || "FREE";
  user.plan = newPlan;
  if (!user.credits) {
    user.credits = {
      balance: planDetails.monthlyCredits,
      monthlyLimit: planDetails.monthlyCredits,
      used: 0,
      resetAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    };
  } else {
    user.credits.monthlyLimit = planDetails.monthlyCredits;
  }

  await user.save();

  await CreditTransactionModel.create({
    userId: new mongoose.Types.ObjectId(targetUserId),
    type: "ADMIN_ADJUSTMENT",
    amount: 0,
    balanceBefore: user.creditsBalance ?? user.credits.balance ?? 0,
    balanceAfter: user.creditsBalance ?? user.credits.balance ?? 0,
    reason: `Plan changed from ${previousPlan} to ${newPlan}`,
    description: `User plan upgraded/downgraded to ${newPlan}`,
    referenceType: "PLAN",
    referenceId: newPlan,
    performedBy: adminUserId,
    metadata: {
      adminUserId,
      previousPlan,
      newPlan,
    },
  });

  return user;
}
