import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

type EmailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export const emailService = {
  async sendMail({
    to,
    subject,
    html,
    attachments,
  }: {
    to: string;
    subject: string;
    html: string;
    attachments?: EmailAttachment[];
  }) {
    try {
      const info = await transporter.sendMail({
        from: `"Certificaciones IRAM" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
        attachments,
      });
      return { ok: true, info };
    } catch (error) {
      console.error("Error enviando email:", error);
      return { ok: false, error };
    }
  },
};
