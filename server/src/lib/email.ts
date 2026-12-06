import { Resend } from 'resend';

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * Thin wrapper around the Resend SDK. Every send goes through here so the
 * trigger points (confirmation + reminder) share one place that knows how
 * to talk to Resend, and so sends degrade gracefully in local dev when
 * RESEND_API_KEY isn't set rather than crashing the request.
 */
export async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  if (!resend) {
    console.warn(`[email] RESEND_API_KEY not set — would have sent "${subject}" to ${to}`);
    return;
  }

  await resend.emails.send({
    from: process.env.RESEND_FROM ?? 'Stagecraft <notifications@stagecraft.dev>',
    to,
    subject,
    html,
  });
}

export function applicationConfirmationEmail(company: string, role: string): { subject: string; html: string } {
  return {
    subject: `Logged: ${role} at ${company}`,
    html: `<p>Added to your tracker: <strong>${role}</strong> at <strong>${company}</strong>.</p>`,
  };
}

export function interviewReminderEmail(company: string, role: string, interviewDate: string): { subject: string; html: string } {
  return {
    subject: `Reminder: interview with ${company} coming up`,
    html: `<p>Your <strong>${role}</strong> interview with <strong>${company}</strong> is on <strong>${interviewDate}</strong>.</p>`,
  };
}
