import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
import { AnalysisModel } from "@/lib/db/models/Analysis";
import { CreditTransactionModel } from "@/lib/db/models/CreditTransaction";
import { CreditRequestModel } from "@/lib/db/models/CreditRequest";

export async function GET(req: NextRequest) {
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

    // Accurate database-backed statistics
    const [
      totalUsers,
      totalAnalyses,
      pendingRequests,
      recentTransactions,
      recentUsers,
    ] = await Promise.all([
      UserModel.countDocuments(),
      AnalysisModel.countDocuments(),
      CreditRequestModel.countDocuments({ status: "PENDING" }),
      CreditTransactionModel.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("userId", "name email")
        .lean(),
      UserModel.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select("-passwordHash")
        .lean(),
    ]);

    // Active users: Users who have created at least 1 analysis or registered in last 30 days
    const activeUserIds = await AnalysisModel.distinct("userId");
    const activeUsersCount = activeUserIds.length;

    // Aggregate total credits granted and consumed across the ledger
    const [grantedAgg, consumedAgg] = await Promise.all([
      CreditTransactionModel.aggregate([
        {
          $match: {
            type: { $in: ["INITIAL_GRANT", "ADMIN_GRANT", "ALLOCATED", "PLAN_UPGRADE"] },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      CreditTransactionModel.aggregate([
        {
          $match: {
            type: { $in: ["ANALYSIS_DEDUCTION", "CONSUMED"] },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    const totalCreditsGranted = grantedAgg[0]?.total || 0;
    const totalCreditsConsumed = consumedAgg[0]?.total || 0;

    const formattedTransactions = recentTransactions.map((t: any) => ({
      id: t._id.toString(),
      type: t.type,
      amount: t.amount,
      balanceBefore: t.balanceBefore,
      balanceAfter: t.balanceAfter,
      reason: t.reason || t.description,
      userName: t.userId?.name || "Unknown User",
      userEmail: t.userId?.email || "Unknown Email",
      performedBy: t.performedBy || "system",
      createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalUsers,
          activeUsers: activeUsersCount,
          totalAnalyses,
          totalCreditsGranted,
          totalCreditsConsumed,
          pendingRequests,
        },
        recentTransactions: formattedTransactions,
        recentUsers: recentUsers.map((u: any) => ({
          id: u._id.toString(),
          name: u.name,
          email: u.email,
          role: u.role || "user",
          creditsBalance: u.role === "admin" ? "unlimited" : (u.creditsBalance ?? u.credits?.balance ?? 2),
          createdAt: u.createdAt.toISOString(),
        })),
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to load admin overview" } },
      { status: 500 }
    );
  }
}
