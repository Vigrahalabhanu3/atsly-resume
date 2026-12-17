import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookie, getAuthenticatedUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { UserModel } from "@/lib/db/models/User";

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser(req);

    if (authUser?.id) {
      await connectToDatabase();
      // Revoke all tokens for this user by incrementing tokenVersion
      await UserModel.updateOne(
        { _id: authUser.id },
        { $inc: { tokenVersion: 1 } }
      );
    }

    const response = NextResponse.json({
      success: true,
      data: { message: "Successfully logged out. Session has been revoked." },
    });

    // Clear HttpOnly authentication and session cookies with proper attributes
    clearAuthCookie(response);
    return response;
  } catch (error) {
    console.error("Logout API error:", error);
    const response = NextResponse.json({
      success: true,
      data: { message: "Successfully logged out." },
    });
    clearAuthCookie(response);
    return response;
  }
}
