import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
import { AnalysisModel } from "@/lib/db/models/Analysis";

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

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const role = searchParams.get("role")?.trim();
    const creditFilter = searchParams.get("creditFilter")?.trim(); // "zero" | "positive" | "all"
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        { email: { $regex: search, $options: "i" } },
        { name: { $regex: search, $options: "i" } },
      ];
    }

    if (role && role !== "all") {
      filter.role = role;
    }

    if (creditFilter === "zero") {
      filter.$or = [
        { creditsBalance: { $lte: 0 } },
        { "credits.balance": { $lte: 0 } },
      ];
    } else if (creditFilter === "positive") {
      filter.$or = [
        { creditsBalance: { $gt: 0 } },
        { "credits.balance": { $gt: 0 } },
      ];
    }

    const total = await UserModel.countDocuments(filter);
    const users = await UserModel.find(filter)
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    // Fetch analysis counts for these users in batch
    const userIds = users.map((u: any) => u._id.toString());
    const analysisCounts = await AnalysisModel.aggregate([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: "$userId", count: { $sum: 1 } } },
    ]);
    const analysisCountMap = new Map(analysisCounts.map((a: any) => [a._id, a.count]));

    const formattedUsers = users.map((u: any) => {
      const balance = u.creditsBalance ?? u.credits?.balance ?? 2;
      const used = u.totalCreditsUsed ?? u.credits?.used ?? 0;
      const granted = u.totalCreditsGranted ?? 2;

      return {
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role || "user",
        plan: u.plan || "FREE",
        creditsBalance: u.role === "admin" ? "unlimited" : balance,
        totalCreditsGranted: granted,
        totalCreditsUsed: used,
        analysisCount: analysisCountMap.get(u._id.toString()) || 0,
        credits: {
          balance: u.role === "admin" ? "unlimited" : balance,
          monthlyLimit: u.credits?.monthlyLimit ?? 2,
          used,
          resetAt: u.credits?.resetAt ? new Date(u.credits.resetAt).toISOString() : null,
        },
        createdAt: u.createdAt.toISOString(),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        users: formattedUsers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (error: any) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to list users" } },
      { status: 500 }
    );
  }
}
