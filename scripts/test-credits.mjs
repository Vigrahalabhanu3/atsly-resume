import mongoose from "mongoose";
import { jsPDF } from "jspdf";

const BASE_URL = "http://localhost:3000";

async function runTests() {
  console.log("=== STARTING FULL PRODUCTION CREDIT SYSTEM & LOGOUT TESTS ===\n");

  const timestamp = Date.now();
  const testEmail1 = `user.test.${timestamp}@example.com`;
  const testPassword = "Password123!";
  const testName = "Credit Tester";

  // ----------------------------------------------------
  // TEST 1: Register New Normal User -> Expect 2 credits
  // ----------------------------------------------------
  console.log("TEST 1: Register new normal user...");
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: testName,
      email: testEmail1,
      password: testPassword,
    }),
  });

  const regData = await regRes.json();
  if (!regRes.ok || !regData.success) {
    throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
  }

  const cookieHeader = regRes.headers.get("set-cookie") || "";
  const authCookie = cookieHeader.split(";")[0];
  console.log("  Registered user:", testEmail1);

  // Check Credits via GET /api/credits
  const credRes1 = await fetch(`${BASE_URL}/api/credits`, {
    headers: { Cookie: authCookie },
  });
  const credData1 = await credRes1.json();
  console.log(`  Initial Credits: balance=${credData1.data?.balance}, plan=${credData1.data?.plan}, used=${credData1.data?.used}`);
  if (credData1.data?.balance !== 2 || credData1.data?.plan !== "FREE") {
    throw new Error(`TEST 1 Failed: Expected 2 credits on FREE plan, got ${JSON.stringify(credData1)}`);
  }
  console.log("  ✓ TEST 1 PASSED: New user initialized with 2 FREE credits.\n");

  // ----------------------------------------------------
  // TEST 2: Upload Resume -> Expect 2 credits remain
  // ----------------------------------------------------
  console.log("TEST 2: Upload resume (should NOT consume credits)...");
  const doc = new jsPDF();
  doc.text("Jane Doe", 10, 10);
  doc.text("Senior Frontend Engineer with 8 years of React, Next.js, TypeScript, CSS, Node.js experience.", 10, 20);
  doc.text("Experience: Led frontend engineering at TechCorp, optimized Core Web Vitals by 40%.", 10, 30);
  doc.text("Skills: React, Next.js, TypeScript, JavaScript, HTML5, CSS3, Tailwind, Redux, REST APIs.", 10, 40);
  const pdfBytes = Buffer.from(doc.output("arraybuffer"));

  const boundary = "----WebKitFormBoundary" + Math.random().toString(36).substring(2);
  const pre = Buffer.from(
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="file"; filename="test_resume.pdf"\r\n` +
    `Content-Type: application/pdf\r\n\r\n`
  );
  const post = Buffer.from(`\r\n--${boundary}--\r\n`);
  const multipartBuffer = Buffer.concat([pre, pdfBytes, post]);

  const uploadRes = await fetch(`${BASE_URL}/api/resumes`, {
    method: "POST",
    headers: {
      "Content-Type": `multipart/form-data; boundary=${boundary}`,
      Cookie: authCookie,
    },
    body: multipartBuffer,
  });
  const uploadData = await uploadRes.json();
  if (!uploadRes.ok || !uploadData.success) {
    throw new Error(`Upload failed: ${JSON.stringify(uploadData)}`);
  }
  const resumeId = uploadData.data?.resume?.id || uploadData.resume?.id;
  console.log("  Uploaded resume ID:", resumeId);

  const credRes2 = await fetch(`${BASE_URL}/api/credits`, {
    headers: { Cookie: authCookie },
  });
  const credData2 = await credRes2.json();
  console.log(`  Credits after upload: balance=${credData2.data?.balance}`);
  if (credData2.data?.balance !== 2) {
    throw new Error(`TEST 2 Failed: Resume upload consumed credits! Expected 2, got ${credData2.data?.balance}`);
  }
  console.log("  ✓ TEST 2 PASSED: Resume upload does NOT consume credits.\n");

  // ----------------------------------------------------
  // TEST 3: First ATS Analysis -> Expect 1 credit remains
  // ----------------------------------------------------
  console.log("TEST 3: Run 1st ATS analysis (should consume 1 credit)...");
  const jobDesc1 = "Senior Frontend Engineer with deep expertise in React, Next.js, TypeScript, performance tuning, and scalable component architecture.";

  const analysisRes1 = await fetch(`${BASE_URL}/api/analyses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: authCookie,
    },
    body: JSON.stringify({
      resumeId,
      jobDescription: jobDesc1,
    }),
  });

  const analysisData1 = await analysisRes1.json();
  if (!analysisRes1.ok || !analysisData1.success) {
    throw new Error(`Analysis 1 failed: ${JSON.stringify(analysisData1)}`);
  }
  const analysisId1 = analysisData1.data?.analysis?.id || analysisData1.analysis?.id;
  console.log("  Analysis 1 ID:", analysisId1, "ATS Score:", analysisData1.data?.analysis?.atsScore);

  const credRes3 = await fetch(`${BASE_URL}/api/credits`, {
    headers: { Cookie: authCookie },
  });
  const credData3 = await credRes3.json();
  console.log(`  Credits after 1st analysis: balance=${credData3.data?.balance}, used=${credData3.data?.used}`);
  if (credData3.data?.balance !== 1 || credData3.data?.used !== 1) {
    throw new Error(`TEST 3 Failed: Expected balance 1, used 1, got balance: ${credData3.data?.balance}, used: ${credData3.data?.used}`);
  }
  console.log("  ✓ TEST 3 PASSED: Exactly 1 credit deducted on successful ATS analysis.\n");

  // ----------------------------------------------------
  // TEST 4: Second ATS Analysis -> Expect 0 credits remain
  // ----------------------------------------------------
  console.log("TEST 4: Run 2nd ATS analysis (should consume last credit)...");
  const jobDesc2 = "Staff Frontend Engineer specializing in Next.js Server Components, Turbopack, TailwindCSS, and high performance web apps.";

  const analysisRes2 = await fetch(`${BASE_URL}/api/analyses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: authCookie,
    },
    body: JSON.stringify({
      resumeId,
      jobDescription: jobDesc2,
    }),
  });

  const analysisData2 = await analysisRes2.json();
  if (!analysisRes2.ok || !analysisData2.success) {
    throw new Error(`Analysis 2 failed: ${JSON.stringify(analysisData2)}`);
  }

  const credRes4 = await fetch(`${BASE_URL}/api/credits`, {
    headers: { Cookie: authCookie },
  });
  const credData4 = await credRes4.json();
  console.log(`  Credits after 2nd analysis: balance=${credData4.data?.balance}, used=${credData4.data?.used}`);
  if (credData4.data?.balance !== 0 || credData4.data?.used !== 2) {
    throw new Error(`TEST 4 Failed: Expected balance 0, used 2, got balance: ${credData4.data?.balance}`);
  }
  console.log("  ✓ TEST 4 PASSED: User reached 0 balance after second analysis.\n");

  // ----------------------------------------------------
  // TEST 5: Third Attempt -> Expect 402 CREDITS_EXHAUSTED
  // ----------------------------------------------------
  console.log("TEST 5: Attempt 3rd ATS analysis with 0 credits...");
  const analysisRes3 = await fetch(`${BASE_URL}/api/analyses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: authCookie,
    },
    body: JSON.stringify({
      resumeId,
      jobDescription: "Lead React Architect position requiring 10+ years experience.",
    }),
  });

  const analysisData3 = await analysisRes3.json();
  console.log("  Server response status:", analysisRes3.status, "Code:", analysisData3.error?.code);
  if (analysisRes3.status !== 402 || analysisData3.error?.code !== "CREDITS_EXHAUSTED") {
    throw new Error(`TEST 5 Failed: Expected status 402 CREDITS_EXHAUSTED, got status ${analysisRes3.status}: ${JSON.stringify(analysisData3)}`);
  }
  console.log("  ✓ TEST 5 PASSED: Server returned 402 CREDITS_EXHAUSTED and blocked AI evaluation.\n");

  // ----------------------------------------------------
  // TEST 6: Student Credit Request Submission
  // ----------------------------------------------------
  console.log("TEST 6: Submit Student Credit Request...");
  const reqRes = await fetch(`${BASE_URL}/api/credits/requests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: authCookie,
    },
    body: JSON.stringify({
      requestedCredits: 5,
      reason: "Applying for 3 software engineer roles today and need extra scans.",
    }),
  });

  const reqData = await reqRes.json();
  if (!reqRes.ok || !reqData.success) {
    throw new Error(`TEST 6 Failed: Submit request failed: ${JSON.stringify(reqData)}`);
  }
  const studentRequestId = reqData.data?.id;
  console.log("  Submitted credit request ID:", studentRequestId, "Status:", reqData.data?.status);

  // Attempt duplicate pending request (should be rejected)
  const dupReqRes = await fetch(`${BASE_URL}/api/credits/requests`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: authCookie,
    },
    body: JSON.stringify({
      requestedCredits: 3,
      reason: "Duplicate request attempt",
    }),
  });
  if (dupReqRes.status !== 400) {
    throw new Error("TEST 6 Failed: Duplicate pending credit request was not blocked!");
  }
  console.log("  ✓ TEST 6 PASSED: Credit request submitted and duplicate pending request blocked.\n");

  // ----------------------------------------------------
  // TEST 7: Normal user forbidden from Admin Endpoints
  // ----------------------------------------------------
  console.log("TEST 7: Verifying normal user cannot access Admin endpoints (403)...");
  const adminForbiddenRes = await fetch(`${BASE_URL}/api/admin/users`, {
    headers: { Cookie: authCookie },
  });
  if (adminForbiddenRes.status !== 403) {
    throw new Error(`TEST 7 Failed: Expected 403 Forbidden for normal user, got: ${adminForbiddenRes.status}`);
  }
  console.log("  ✓ TEST 7 PASSED: Non-admin user receives 403 Forbidden on admin APIs.\n");

  // ----------------------------------------------------
  // TEST 8: Register Admin, Overview Stats & Credit Approval
  // ----------------------------------------------------
  console.log("TEST 8: Admin login & credit request approval...");
  const adminEmail = `admin.${timestamp}@example.com`;
  const regAdmin = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Owner Administrator",
      email: adminEmail,
      password: testPassword,
    }),
  });
  const adminCookie = (regAdmin.headers.get("set-cookie") || "").split(";")[0];

  const mongoUri = "mongodb+srv://banuvigrahala_db_user:YfrZytlvjmULpODj@cluster0.ccrpqdb.mongodb.net/atsly?appName=Cluster0&compressors=zlib";
  await mongoose.connect(mongoUri);
  await mongoose.connection.db.collection("users").updateOne(
    { email: adminEmail },
    { $set: { role: "admin" } }
  );

  // Check admin overview
  const overviewRes = await fetch(`${BASE_URL}/api/admin/overview`, {
    headers: { Cookie: adminCookie },
  });
  const overviewData = await overviewRes.json();
  if (!overviewRes.ok || !overviewData.success) {
    throw new Error(`Admin overview failed: ${JSON.stringify(overviewData)}`);
  }
  console.log(`  Admin Overview Stats: Total Users: ${overviewData.data.stats.totalUsers}, Total Analyses: ${overviewData.data.stats.totalAnalyses}, Pending Requests: ${overviewData.data.stats.pendingRequests}`);

  // Admin approves student credit request
  const approveRes = await fetch(`${BASE_URL}/api/admin/credits/requests/${studentRequestId}/approve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      adminResponse: "Approved: Good luck with your applications!",
    }),
  });
  const approveData = await approveRes.json();
  if (!approveRes.ok || !approveData.success) {
    throw new Error(`Approval failed: ${JSON.stringify(approveData)}`);
  }
  console.log("  Admin approved student request:", approveData.message);

  // Verify student received the credits
  const studentCredCheck = await (await fetch(`${BASE_URL}/api/credits`, { headers: { Cookie: authCookie } })).json();
  console.log(`  Student balance after admin approval: ${studentCredCheck.data?.balance} Credits`);
  if (studentCredCheck.data?.balance !== 5) {
    throw new Error(`TEST 8 Failed: Expected student balance 5, got ${studentCredCheck.data?.balance}`);
  }

  // Attempt double approval -> must fail
  const doubleApproveRes = await fetch(`${BASE_URL}/api/admin/credits/requests/${studentRequestId}/approve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
  });
  if (doubleApproveRes.ok) {
    throw new Error("TEST 8 Failed: Request was approved twice!");
  }
  console.log("  ✓ TEST 8 PASSED: Admin approved request, credits granted, double approval rejected.\n");

  // ----------------------------------------------------
  // TEST 9: Admin Manual Direct Grant
  // ----------------------------------------------------
  console.log("TEST 9: Admin manual direct credit grant...");
  const targetUserDoc = await mongoose.connection.db.collection("users").findOne({ email: testEmail1 });
  const targetUserId = targetUserDoc._id.toString();

  const grantRes = await fetch(`${BASE_URL}/api/admin/users/${targetUserId}/credits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      amount: 10,
      reason: "Merit grant for top university candidate",
    }),
  });
  const grantData = await grantRes.json();
  if (!grantRes.ok || !grantData.success) {
    throw new Error(`Admin grant failed: ${JSON.stringify(grantData)}`);
  }
  console.log("  Admin direct grant result:", grantData.message, "New balance:", grantData.data?.newBalance);

  const studentCredAfterGrant = await (await fetch(`${BASE_URL}/api/credits`, { headers: { Cookie: authCookie } })).json();
  if (studentCredAfterGrant.data?.balance !== 15) {
    throw new Error(`TEST 9 Failed: Expected student balance 15 (5 + 10), got ${studentCredAfterGrant.data?.balance}`);
  }
  console.log("  ✓ TEST 9 PASSED: Admin direct grant updated balance to 15 credits.\n");

  // ----------------------------------------------------
  // TEST 10: Secure JWT Logout & Immediate Invalidation
  // ----------------------------------------------------
  console.log("TEST 10: Testing Secure JWT Logout and Server Revocation...");
  const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: authCookie },
  });
  const logoutData = await logoutRes.json();
  console.log("  Logout response:", logoutData);

  const logoutCookieHeader = logoutRes.headers.get("set-cookie") || "";
  console.log("  Logout Set-Cookie header contains Max-Age=0:", logoutCookieHeader.includes("Max-Age=0") || logoutCookieHeader.includes("max-age=0"));

  // Try calling protected API with the OLD token (must be REJECTED with 401 because tokenVersion was incremented!)
  const postLogoutApiRes = await fetch(`${BASE_URL}/api/credits`, {
    headers: { Cookie: authCookie },
  });
  console.log("  Protected API response status using revoked token:", postLogoutApiRes.status);
  if (postLogoutApiRes.status !== 401) {
    throw new Error(`TEST 10 Failed: Revoked JWT session was still accepted with status ${postLogoutApiRes.status}! Expected 401 Unauthorized.`);
  }
  console.log("  ✓ TEST 10 PASSED: Server-side token revocation verified. Revoked JWT immediately returns 401 Unauthorized.\n");

  console.log("===============================================================");
  console.log("🎉 ALL TESTS PASSED! PRODUCTION CREDIT & AUTH SYSTEM VERIFIED! 🎉");
  console.log("===============================================================");
  await mongoose.disconnect();
}

runTests().catch((err) => {
  console.error("\n❌ TEST FAILED:", err);
  process.exit(1);
});
