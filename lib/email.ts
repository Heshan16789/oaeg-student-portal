
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = "OAEG Student Portal <noreply@oaeg.lk>";

export async function sendApplicationNotification(
  studentName: string,
  studentEmail: string
) {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: process.env.ADMIN_EMAIL!,
    subject: "New OAEG Student Application",
    html: `
      <h2>New Student Application</h2>
      <p>A new student has submitted an application.</p>
      <p><strong>Name:</strong> ${studentName}</p>
      <p><strong>Email:</strong> ${studentEmail}</p>
      <p>Please log in to the OAEG Admin Dashboard to review it.</p>
    `,
  });

  if (error) {
    console.error("Application notification failed:", error);
    throw new Error("Unable to send application notification");
  }

  return data;
}
