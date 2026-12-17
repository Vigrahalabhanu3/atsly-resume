import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
import { CreditTransactionModel } from "@/lib/db/models/CreditTransaction";
import { getUserCreditState, adminGrantCredits } from "@/lib/services/credits";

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

    const creditState = await getUserCreditState(targetUserId);

    const transactions = await CreditTransactionModel.find({
      userId: new mongoose.Types.ObjectId(targetUserId),
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({
      success: true,
      data: {
        credits: creditState,
        recentTransactions: transactions.map((t: any) => ({
          id: t._id.toString(),
          type: t.type,
          amount: t.amount,
          balanceBefore: t.balanceBefore,
          balanceAfter: t.balanceAfter,
          reason: t.reason || t.description,
          description: t.description,
          createdAt: t.createdAt.toISOString(),
        })),
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/users/[id]/credits error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message || "Failed to load user credits" } },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const body = await req.json();
    const { amount, reason } = body;

    const creditAmount = Number(amount);
    if (!creditAmount || isNaN(creditAmount) || creditAmount <= 0 || !Number.isInteger(creditAmount)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_AMOUNT",
            message: "Credit amount must be a positive integer greater than zero",
          },
        },
        { status: 400 }
      );
    }

    if (!reason || typeof reason !== "string" || reason.trim().length < 3) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REASON",
            message: "An audit reason (at least 3 characters) is required for granting credits",
          },
        },
        { status: 400 }
      );
    }

    const result = await adminGrantCredits(
      authUser.id,
      targetUserId,
      creditAmount,
      reason.trim()
    );

    const updatedUser = await UserModel.findById(targetUserId).select("-passwordHash").lean();

    return NextResponse.json({
      success: true,
      message: `Successfully granted ${creditAmount} credits to user`,
      data: {
        newBalance: result.balance,
        transactionId: result.transactionId,
        user: updatedUser,
      },
    });
  } catch (error: any) {
    console.error("POST /api/admin/users/[id]/credits error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: error.message || "Failed to grant credits" },
      },
      { status: 500 }
    );
  }
}
