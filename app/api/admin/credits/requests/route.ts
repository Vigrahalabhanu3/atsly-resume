import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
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

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status")?.toUpperCase();
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));

    const filter: Record<string, unknown> = {};
    if (status && ["PENDING", "APPROVED", "REJECTED"].includes(status)) {
      filter.status = status;
    }

    const total = await CreditRequestModel.countDocuments(filter);
    const requests = await CreditRequestModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("userId", "name email creditsBalance credits role")
      .populate("reviewedBy", "name email")
      .lean();

    const formatted = requests.map((r: any) => ({
      id: r._id.toString(),
      userId: r.userId?._id?.toString() || "",
      userName: r.userId?.name || "Unknown User",
      userEmail: r.userId?.email || "Unknown Email",
      currentBalance: r.userId?.role === "admin" ? "unlimited" : (r.userId?.creditsBalance ?? r.userId?.credits?.balance ?? 0),
      requestedCredits: r.requestedCredits,
      reason: r.reason,
      status: r.status,
      adminResponse: r.adminResponse || null,
      reviewedBy: r.reviewedBy?.name || null,
      reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        requests: formatted,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
      requests: formatted,
    });
  } catch (error: any) {
    console.error("GET /api/admin/credits/requests error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to list credit requests" } },
      { status: 500 }
    );
  }
}
