import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";
import { approveCreditRequest } from "@/lib/services/credits";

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

    const { id: requestId } = await params;
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_REQUEST_ID", message: "Invalid request ID" } },
        { status: 400 }
      );
    }

    let adminResponse = "Approved by administrator";
    try {
      const body = await req.json();
      if (body?.adminResponse && typeof body.adminResponse === "string") {
        adminResponse = body.adminResponse.trim();
      }
    } catch {
      // Body may be empty
    }

    const updatedRequest = await approveCreditRequest(
      authUser.id,
      requestId,
      adminResponse
    );

    return NextResponse.json({
      success: true,
      message: `Credit request approved. ${updatedRequest.requestedCredits} credits granted.`,
      data: {
        id: updatedRequest._id.toString(),
        status: updatedRequest.status,
        requestedCredits: updatedRequest.requestedCredits,
        adminResponse: updatedRequest.adminResponse,
        reviewedAt: updatedRequest.reviewedAt?.toISOString(),
      },
    });
  } catch (error: any) {
    console.error("POST /api/admin/credits/requests/[id]/approve error:", error);
    return NextResponse.json(
      {
        success: false,
        error: { code: "SERVER_ERROR", message: error.message || "Failed to approve credit request" },
      },
      { status: 500 }
    );
  }
}
