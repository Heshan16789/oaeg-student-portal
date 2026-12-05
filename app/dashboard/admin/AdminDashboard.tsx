
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import AnnouncementManager from "../../../components/AnnouncementManager";

type Application = {
  id: string;
  user_id: string;
  full_name: string;
  name_with_initials: string;
  preferred_name: string | null;
  mobile_number: string;
  status: "pending" | "approved" | "rejected";
  submitted_at: string;
  rejection_reason: string | null;
};

type Student = {
  id: string;
  full_name: string;
  email: string;
  approval_status: string;
};

type ApplicationReview = {
  id: string;
  application_id: string;
  admin_id: string;
  previous_status: string | null;
  new_status: string;
  comments: string | null;
  created_at: string;
};

export default function AdminDashboard() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [reviews, setReviews] = useState<ApplicationReview[]>([]);

  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const [selectedApplication, setSelectedApplication] =
    useState<Application | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const [rejectionReason, setRejectionReason] = useState("");
  const [message, setMessage] = useState("");
  const [reviewsError, setReviewsError] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  // Fetch student applications
  const fetchApplications = useCallback(async () => {
    setLoading(true);

    const supabase = createClient();

    const { data, error } = await supabase
      .from("student_applications")
      .select("*")
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Application loading error:", error);
      setMessage("Unable to load applications. Please try again.");
    } else {
      setApplications((data ?? []) as Application[]);
    }

    setLoading(false);
  }, []);

  // Fetch approved students
  const fetchStudents = useCallback(async () => {
    setStudentsLoading(true);

    const supabase = createClient();

    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, approval_status")
      .eq("approval_status", "approved")
      .order("full_name", { ascending: true });

    if (error) {
      console.error("Student loading error:", error);
      setMessage("Unable to load approved students.");
    } else {
      setStudents((data ?? []) as Student[]);
    }

    setStudentsLoading(false);
  }, []);

  // Fetch application review history
  const fetchReviewHistory = useCallback(async () => {
    setReviewsLoading(true);
    setReviewsError("");

    const supabase = createClient();

    const { data, error } = await supabase
      .from("application_reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Review history loading error:", error);
      setReviewsError("Unable to load application review history.");
    } else {
      setReviews((data ?? []) as ApplicationReview[]);
    }

    setReviewsLoading(false);
  }, []);

  // Refresh all dashboard data
  const refreshDashboard = useCallback(async () => {
    await Promise.all([
      fetchApplications(),
      fetchStudents(),
      fetchReviewHistory(),
    ]);
  }, [fetchApplications, fetchStudents, fetchReviewHistory]);

  useEffect(() => {
    void refreshDashboard();
  }, [refreshDashboard]);

  // Approve or reject an application
  async function updateApplicationStatus(
    application: Application,
    status: "approved" | "rejected"
  ) {
    if (status === "rejected" && !rejectionReason.trim()) {
      setMessage("Please provide a reason for rejecting this application.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${status} this application?`
    );

    if (!confirmed) return;

    setProcessing(application.id);
    setMessage("");

    const supabase = createClient();

    try {
      const { data, error } = await supabase
        .from("student_applications")
        .update({
          status,
          rejection_reason:
            status === "rejected" ? rejectionReason.trim() : null,
        })
        .eq("id", application.id)
        .eq("status", "pending")
        .select("id");

      if (error) {
        throw error;
      }

      // No returned row means the application was no longer pending,
      // or the update did not match an application.
      if (!data || data.length === 0) {
        setMessage(
          "This application has already been reviewed or is no longer pending. Refresh the dashboard."
        );
        await refreshDashboard();
        return;
      }

      // The database trigger synchronizes the profile and records the review.
      // The database decision is saved before attempting to send an email.
      setMessage(`Application successfully ${status}.`);
      setSelectedApplication(null);
      setRejectionReason("");

      await refreshDashboard();

      // Send the decision notification through the server-side Resend API.
      // Email failure must not undo the saved approval/rejection.
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error("Your session has expired. Please sign in again.");
        }

        const emailResponse = await fetch(
          "/api/admin/send-application-decision-email",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({
              applicationId: application.id,
            }),
          }
        );

        const emailResult = await emailResponse.json();

        if (!emailResponse.ok) {
          console.error("Decision email could not be sent:", emailResult);
          setMessage(
            `Application ${status} successfully, but the notification email could not be sent: ${
              emailResult.error || "Unknown email error"
            }`
          );
        } else {
          setMessage(
            `Application ${status} successfully. Student notification email sent.`
          );
        }
      } catch (emailError) {
        console.error("Decision notification error:", emailError);
        setMessage(
          `Application ${status} successfully, but the notification email could not be sent.`
        );
      }
    } catch (error) {
      console.error("Application review error:", error);

      setMessage(
        error instanceof Error
          ? `Unable to ${status} application: ${error.message}`
          : "An unexpected error occurred while reviewing the application."
      );
    } finally {
      setProcessing(null);
    }
  }

  // Application statistics
  const pendingCount = applications.filter(
    (application) => application.status === "pending"
  ).length;

  const approvedCount = applications.filter(
    (application) => application.status === "approved"
  ).length;

  const rejectedCount = applications.filter(
    (application) => application.status === "rejected"
  ).length;

  // Search approved students
  const filteredStudents = useMemo(() => {
    const search = studentSearch.trim().toLowerCase();

    if (!search) return students;

    return students.filter(
      (student) =>
        student.full_name.toLowerCase().includes(search) ||
        student.email.toLowerCase().includes(search)
    );
  }, [students, studentSearch]);

  // Find registration details belonging to the selected student
  const selectedStudentApplication = selectedStudent
    ? applications.find(
        (application) => application.user_id === selectedStudent.id
      )
    : null;

  return (
    <div className="min-h-screen bg-[#f7f6f3] p-5 text-slate-900 md:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Dashboard header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#9a6a13]">
              OAEG Student Chapter
            </p>

            <h1 className="mt-2 text-3xl font-bold text-[#681b18]">
              Admin Dashboard
            </h1>

            <p className="mt-2 text-slate-600">
              Manage student registrations and membership applications.
            </p>
          </div>

          <button
            onClick={() => void refreshDashboard()}
            disabled={loading || studentsLoading || reviewsLoading}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh dashboard
          </button>
        </header>

        {/* Dashboard messages */}
        {message && (
          <div
            role="alert"
            className="rounded-lg border border-slate-200 bg-white p-4 text-sm"
          >
            {message}
          </div>
        )}

        {/* Application statistics */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total applications" value={applications.length} />
          <StatCard title="Pending" value={pendingCount} />
          <StatCard title="Approved" value={approvedCount} />
          <StatCard title="Rejected" value={rejectedCount} />
        </section>

        {/* Student applications */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-xl font-bold">Student applications</h2>
            <p className="mt-1 text-sm text-slate-500">
              Review student registration requests.
            </p>
          </div>

          {loading ? (
            <p className="p-8 text-center text-slate-500">
              Loading applications...
            </p>
          ) : applications.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              No student applications found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Mobile</th>
                    <th className="px-5 py-4">Submitted</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {applications.map((application) => (
                    <tr key={application.id}>
                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {application.full_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {application.name_with_initials}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        {application.mobile_number}
                      </td>

                      <td className="px-5 py-4">
                        {new Date(
                          application.submitted_at
                        ).toLocaleDateString()}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={application.status} />
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => {
                            setSelectedApplication(application);
                            setRejectionReason(
                              application.rejection_reason ?? ""
                            );
                            setMessage("");
                          }}
                          className="font-semibold text-[#702216] underline-offset-4 hover:underline"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Application details */}
        {selectedApplication && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Application details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Review the submitted student information.
                </p>
              </div>

              <button
                onClick={() => {
                  setSelectedApplication(null);
                  setRejectionReason("");
                  setMessage("");
                }}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Detail
                label="Full name"
                value={selectedApplication.full_name}
              />

              <Detail
                label="Name with initials"
                value={selectedApplication.name_with_initials}
              />

              <Detail
                label="Preferred name"
                value={selectedApplication.preferred_name || "Not provided"}
              />

              <Detail
                label="Mobile number"
                value={selectedApplication.mobile_number}
              />

              <Detail
                label="Application status"
                value={selectedApplication.status}
              />

              {selectedApplication.status === "rejected" && (
                <Detail
                  label="Rejection reason"
                  value={
                    selectedApplication.rejection_reason ||
                    "No rejection reason recorded."
                  }
                />
              )}

              <Detail
                label="Submitted date"
                value={new Date(
                  selectedApplication.submitted_at
                ).toLocaleString()}
              />
            </div>

            {/* Approval and rejection controls */}
            {selectedApplication.status === "pending" && (
              <div className="mt-7 border-t border-slate-100 pt-6">
                <label
                  htmlFor="rejection-reason"
                  className="block text-sm font-semibold"
                >
                  Rejection reason (required when rejecting)
                </label>

                <textarea
                  id="rejection-reason"
                  value={rejectionReason}
                  onChange={(event) =>
                    setRejectionReason(event.target.value)
                  }
                  rows={3}
                  placeholder="Enter a reason if you decide to reject this application..."
                  className="mt-2 w-full rounded-lg border border-slate-300 p-3 text-sm outline-none focus:border-[#702216]"
                />

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    onClick={() =>
                      void updateApplicationStatus(
                        selectedApplication,
                        "approved"
                      )
                    }
                    disabled={processing === selectedApplication.id}
                    className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {processing === selectedApplication.id
                      ? "Processing..."
                      : "Approve application"}
                  </button>

                  <button
                    onClick={() =>
                      void updateApplicationStatus(
                        selectedApplication,
                        "rejected"
                      )
                    }
                    disabled={processing === selectedApplication.id}
                    className="rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                  >
                    Reject application
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Student management */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-xl font-bold">Student Management</h2>
              <p className="mt-1 text-sm text-slate-500">
                View and search approved OAEG student accounts.
              </p>
            </div>

            <div className="rounded-lg bg-[#f7f6f3] px-4 py-2">
              <span className="text-sm text-slate-500">
                Approved students:{" "}
              </span>
              <span className="font-bold text-[#681b18]">
                {students.length}
              </span>
            </div>
          </div>

          <div className="p-5">
            <input
              type="search"
              value={studentSearch}
              onChange={(event) => setStudentSearch(event.target.value)}
              placeholder="Search by student name or email..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#702216] sm:max-w-md"
            />
          </div>

          {studentsLoading ? (
            <p className="p-8 text-center text-slate-500">
              Loading students...
            </p>
          ) : filteredStudents.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              {students.length === 0
                ? "No approved students found."
                : "No students match your search."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Student name</th>
                    <th className="px-5 py-4">Email address</th>
                    <th className="px-5 py-4">Account status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td className="px-5 py-4 font-semibold">
                        {student.full_name}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {student.email}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status="approved" />
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setMessage("");
                          }}
                          className="font-semibold text-[#702216] underline-offset-4 hover:underline"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Approved student details */}
        {selectedStudent && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Student Details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Complete information about this approved student.
                </p>
              </div>

              <button
                onClick={() => setSelectedStudent(null)}
                className="text-sm font-semibold text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <Detail
                label="Full name"
                value={selectedStudent.full_name}
              />

              <Detail
                label="Name with initials"
                value={
                  selectedStudentApplication?.name_with_initials ??
                  "Not available"
                }
              />

              <Detail
                label="Preferred name"
                value={
                  selectedStudentApplication?.preferred_name ||
                  "Not provided"
                }
              />

              <Detail
                label="Email address"
                value={selectedStudent.email}
              />

              <Detail
                label="Mobile number"
                value={
                  selectedStudentApplication?.mobile_number ??
                  "Not available"
                }
              />

              <Detail
                label="Account status"
                value={selectedStudent.approval_status}
              />

              <Detail
                label="Application submitted"
                value={
                  selectedStudentApplication
                    ? new Date(
                        selectedStudentApplication.submitted_at
                      ).toLocaleString()
                    : "Not available"
                }
              />
            </div>
          </section>
        )}

        {/* Application Review History */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-xl font-bold">
              Application Review History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View the history of student application approvals and rejections.
            </p>
          </div>

          {reviewsLoading ? (
            <p className="p-8 text-center text-slate-500">
              Loading review history...
            </p>
          ) : reviewsError ? (
            <p className="p-8 text-center text-red-600">
              {reviewsError}
            </p>
          ) : reviews.length === 0 ? (
            <p className="p-8 text-center text-slate-500">
              No application reviews found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-4">Student</th>
                    <th className="px-5 py-4">Previous status</th>
                    <th className="px-5 py-4">New status</th>
                    <th className="px-5 py-4">Reviewed by</th>
                    <th className="px-5 py-4">Comments</th>
                    <th className="px-5 py-4">Reviewed at</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {reviews.map((review) => {
                    const application = applications.find(
                      (item) => item.id === review.application_id
                    );

                    return (
                      <tr key={review.id}>
                        <td className="px-5 py-4 font-semibold">
                          {application?.full_name ?? "Unknown student"}
                        </td>

                        <td className="px-5 py-4 capitalize">
                          {review.previous_status ?? "—"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                              review.new_status === "approved"
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {review.new_status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className="text-xs text-slate-600">
                            {review.admin_id}
                          </span>
                        </td>

                        <td className="max-w-xs px-5 py-4 text-slate-600">
                          {review.comments || "No comments"}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          {new Date(review.created_at).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Announcement Management */}
        <AnnouncementManager />
      </div>
    </div>
  );
}

// Statistics card
function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-3 text-3xl font-bold text-[#681b18]">{value}</p>
    </div>
  );
}

// Application status badge
function StatusBadge({
  status,
}: {
  status: "pending" | "approved" | "rejected";
}) {
  const styles = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-green-100 text-green-800",
    rejected: "bg-red-100 text-red-800",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}

// Reusable detail component
function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
    </div>
  );
}
