import { NextResponse } from "next/server";
import { emailService } from "@/lib/emailService";

export async function GET() {
  try {
    const testEmail = await emailService.sendEmail({
      to: "enzofarid.ibarra@gmail.com",
      subject: "Prueba de envío con Nodemailer",
      html: "<h2>¡Funciona!</h2><p>Este es un correo de prueba enviado desde Next.js con Nodemailer.</p>",
    });

    return NextResponse.json({ ok: true, messageId: testEmail.messageId });
  } catch (error: any) {
    console.error("Error:", error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}
