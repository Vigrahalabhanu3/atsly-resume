import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { CreditRequestModel } from "@/lib/db/models/CreditRequest";
import { createCreditRequest } from "@/lib/services/credits";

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
    const requests = await CreditRequestModel.find({
      userId: new mongoose.Types.ObjectId(authUser.id),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const formatted = requests.map((r: any) => ({
      id: r._id.toString(),
      userId: r.userId.toString(),
      requestedCredits: r.requestedCredits,
      reason: r.reason,
      status: r.status,
      adminResponse: r.adminResponse || null,
      reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).toISOString() : null,
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: r.updatedAt ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
    }));

    return NextResponse.json({
      success: true,
      data: { requests: formatted },
      requests: formatted,
    });
  } catch (error: any) {
    console.error("GET /api/credits/requests error:", error);
    return NextResponse.json(
      { success: false, error: { code: "SERVER_ERROR", message: "Failed to load credit requests" } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { requestedCredits, reason } = body;

    const amount = Number(requestedCredits);
    if (!amount || isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_AMOUNT",
            message: "Please enter a valid positive whole number of credits (1 to 50)",
          },
        },
        { status: 400 }
      );
    }

    if (amount > 50) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "AMOUNT_TOO_HIGH",
            message: "You can request at most 50 credits at a time",
          },
        },
        { status: 400 }
      );
    }

    if (!reason || typeof reason !== "string" || reason.trim().length < 5) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_REASON",
            message: "Please provide a valid reason (minimum 5 characters) for your request",
          },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const newRequest = await createCreditRequest(authUser.id, amount, reason.trim());

    return NextResponse.json(
      {
        success: true,
        message: "Your credit request has been submitted. The admin will review it.",
        data: {
          id: newRequest._id.toString(),
          requestedCredits: newRequest.requestedCredits,
          reason: newRequest.reason,
          status: newRequest.status,
          createdAt: newRequest.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/credits/requests error:", error);
    const isClientError =
      error.message?.includes("already have a pending") ||
      error.message?.includes("must be a positive");

    return NextResponse.json(
      {
        success: false,
        error: {
          code: isClientError ? "REQUEST_REJECTED" : "SERVER_ERROR",
          message: error.message || "Failed to submit credit request",
        },
      },
      { status: isClientError ? 400 : 500 }
    );
  }
}
