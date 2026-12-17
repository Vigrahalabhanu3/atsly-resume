import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
import { AnalysisModel } from "@/lib/db/models/Analysis";
import { CreditTransactionModel } from "@/lib/db/models/CreditTransaction";
import { CreditRequestModel } from "@/lib/db/models/CreditRequest";
import { getUserCreditState } from "@/lib/services/credits";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const adminUser = await UserModel.findById(authUser.id);
    if (!adminUser || adminUser.role !== "admin") {
      return NextResponse.json(
        { success: false, error: { code: "FORBIDDEN", message: "Administrator access required" } },
        { status: 403 }
      );
    }

    const { id: targetUserId } = await params;
    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_USER_ID", message: "Invalid user ID" } },
        { status: 400 }
      );
    }

    const targetUser = await UserModel.findById(targetUserId).select("-passwordHash").lean();
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: { code: "USER_NOT_FOUND", message: "User not found" } },
        { status: 404 }
      );
    }

    const creditState = await getUserCreditState(targetUserId);

    const [analyses, transactions, creditRequests] = await Promise.all([
      AnalysisModel.find({ userId: targetUserId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      CreditTransactionModel.find({
        userId: new mongoose.Types.ObjectId(targetUserId),
      })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      CreditRequestModel.find({
        userId: new mongoose.Types.ObjectId(targetUserId),
      })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);

    const formattedAnalyses = analyses.map((a: any) => ({
      id: a._id.toString(),
      jobTitle: a.jobTitle || "ATS Analysis",
      resumeFileName: a.resumeFileName,
      atsScore: a.atsScore,
      modelSource: a.modelSource,
      createdAt: a.createdAt ? new Date(a.createdAt).toISOString() : new Date().toISOString(),
    }));

    const formattedTransactions = transactions.map((t: any) => ({
      id: t._id.toString(),
      type: t.type,
      amount: t.amount,
      balanceBefore: t.balanceBefore,
      balanceAfter: t.balanceAfter,
      reason: t.reason || t.description,
      performedBy: t.performedBy || "system",
      createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
    }));

    const formattedRequests = creditRequests.map((r: any) => ({
      id: r._id.toString(),
      requestedCredits: r.requestedCredits,
      reason: r.reason,
      status: r.status,
      adminResponse: r.adminResponse || null,
      reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: (targetUser as any)._id.toString(),
          name: targetUser.name,
          email: targetUser.email,
          role: targetUser.role || "user",
          plan: targetUser.plan || "FREE",
          creditsBalance: targetUser.role === "admin" ? "unlimited" : creditState.balance,
          totalCreditsGranted: creditState.totalGranted,
          totalCreditsUsed: creditState.totalUsed,
          createdAt: targetUser.createdAt ? new Date(targetUser.createdAt).toISOString() : new Date().toISOString(),
        },
        credits: creditState,
        analyses: formattedAnalyses,
        transactions: formattedTransactions,
        creditRequests: formattedRequests,
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/users/[id] error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to fetch user details" } },
      { status: 500 }
    );
  }
}
