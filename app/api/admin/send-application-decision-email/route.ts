
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // 1. Validate environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const resendApiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("Supabase environment variables are missing.");

      return NextResponse.json(
        { error: "Server configuration error." },
        { status: 500 }
      );
    }

    if (!resendApiKey || !fromEmail) {
      console.error("Resend environment variables are missing.");

      return NextResponse.json(
        { error: "Email service is not configured." },
        { status: 500 }
      );
    }

    // 2. Authenticate the requesting user
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return NextResponse.json(
        { error: "Invalid authentication token." },
        { status: 401 }
      );
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      }
    );

    // 3. Verify the authenticated user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return NextResponse.json(
        { error: "Invalid or expired session." },
        { status: 401 }
      );
    }

    // 4. Verify administrator privileges
    const { data: isAdmin, error: adminError } =
      await supabase.rpc("is_current_user_admin");

    if (adminError || isAdmin !== true) {
      console.error("Admin verification failed:", adminError);

      return NextResponse.json(
        { error: "Administrator access required." },
        { status: 403 }
      );
    }

    // 5. Validate request body
    let body: { applicationId?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const applicationId = body.applicationId;

    if (
      typeof applicationId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        applicationId
      )
    ) {
      return NextResponse.json(
        { error: "Invalid application ID." },
        { status: 400 }
      );
    }

    // 6. Retrieve the actual application decision
    const { data: application, error: applicationError } =
      await supabase
        .from("student_applications")
        .select("id, user_id, full_name, status, rejection_reason")
        .eq("id", applicationId)
        .maybeSingle();

    if (applicationError) {
      console.error("Application retrieval error:", applicationError);

      return NextResponse.json(
        { error: "Unable to retrieve application." },
        { status: 500 }
      );
    }

    if (!application) {
      return NextResponse.json(
        { error: "Application not found." },
        { status: 404 }
      );
    }

    if (!["approved", "rejected"].includes(application.status)) {
      return NextResponse.json(
        { error: "Application has not been reviewed." },
        { status: 400 }
      );
    }

    // 7. Retrieve the student's email address
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", application.user_id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile retrieval error:", profileError);

      return NextResponse.json(
        { error: "Unable to retrieve student information." },
        { status: 500 }
      );
    }

    if (
      !profile?.email ||
      typeof profile.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)
    ) {
      return NextResponse.json(
        { error: "Valid student email address not found." },
        { status: 404 }
      );
    }

    // 8. Prepare the email
    const resend = new Resend(resendApiKey);

    const approved = application.status === "approved";

    const subject = approved
      ? "Your OAEG Student Portal application has been approved"
      : "Update on your OAEG Student Portal application";

    const rejectionReason =
      application.rejection_reason?.trim() ||
      "Please contact the OAEG administration for further information.";

    const text = approved
      ? `Dear ${application.full_name},

Congratulations! Your OAEG Student Portal application has been approved.

You can now sign in to the OAEG Student Portal.

Best regards,
OAEG Student Chapter`
      : `Dear ${application.full_name},

Thank you for applying to the OAEG Student Portal.

Unfortunately, your application has not been approved at this time.

Reason: ${rejectionReason}

Best regards,
OAEG Student Chapter`;

    // 9. Send the notification email
    const { data: emailData, error: emailError } =
      await resend.emails.send({
        from: fromEmail,
        to: profile.email,
        subject,
        text,
      });

    if (emailError) {
      console.error("Resend email error:", emailError);

      return NextResponse.json(
        {
          error:
            "The application decision was saved, but the notification email could not be sent.",
        },
        { status: 502 }
      );
    }

    console.log(
      `Decision email sent for application ${applicationId}. Resend ID: ${emailData?.id}`
    );

    return NextResponse.json({
      success: true,
      message: "Decision email sent successfully.",
    });
  } catch (error) {
    console.error("Decision email API error:", error);

    return NextResponse.json(
      { error: "An unexpected error occurred." },
      { status: 500 }
    );
  }
}

