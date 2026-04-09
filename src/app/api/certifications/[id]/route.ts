import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { emailService } from "@/lib/emailService";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await req.json();
    const { action, approvedBy, rejectedReason } = body;

    const request = await prisma.certificationRequest.findUnique({
      where: { id },
      include: {
        generatedUser: true,
        certificate: {
          include: {
            elements: true,
          },
        },
      },
    });

    if (!request) {
      return NextResponse.json(
        { ok: false, error: "Solicitud no encontrada" },
        { status: 404 }
      );
    }

    if (action === "reject") {
      await prisma.certificationRequest.update({
        where: { id },
        data: {
          status: "REJECTED",
          rejectedReason,
          approvedBy,
          approvedAt: new Date(),
        },
      });

      return NextResponse.json({
        ok: true,
        message: "Solicitud rechazada correctamente",
      });
    }

    if (action !== "approve") {
      return NextResponse.json(
        { ok: false, error: "Acción no válida" },
        { status: 400 }
      );
    }

    const plainPassword = Math.random().toString(36).slice(-8);
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    let user = await prisma.user.findUnique({
      where: { email: request.email },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: request.firstName || "Usuario",
          email: request.email,
          password: hashedPassword,
          role: "CLIENT",
        },
      });
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });
    }

    await prisma.certificationRequest.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedBy,
        approvedAt: new Date(),
        generatedUserId: user.id,
      },
    });

    const submission = await prisma.formSubmission.findFirst({
      where: { userId: user.id },
      orderBy: { submittedAt: "desc" },
      include: {
        fields: { include: { field: true } },
      },
    });

    const formValues: Record<string, string> = {};
    if (submission) {
      for (const fieldSubmission of submission.fields) {
        const key = fieldSubmission.field.label
          .trim()
          .toLowerCase()
          .replace(/\s+/g, "_");
        formValues[key] = fieldSubmission.value;
      }
    }

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([
      request.certificate?.width || 842,
      request.certificate?.height || 595,
    ]);
    const { width, height } = page.getSize();

    if (request.certificate?.background) {
      try {
        const bgBytes = await fetch(request.certificate.background).then((r) =>
          r.arrayBuffer()
        );
        const isPng = request.certificate.background.endsWith(".png");
        const bgImg = isPng
          ? await pdfDoc.embedPng(bgBytes)
          : await pdfDoc.embedJpg(bgBytes);

        page.drawImage(bgImg, { x: 0, y: 0, width, height });
      } catch {
        console.warn("No se pudo cargar la imagen de fondo");
      }
    }

    if (request.certificate?.elements) {
      for (const el of request.certificate.elements) {
        const y = height - el.y - (el.height || 0);

        if (el.type === "TEXT" || el.type === "VARIABLE") {
          const font = await pdfDoc.embedFont(
            el.fontFamily?.toLowerCase().includes("bold")
              ? StandardFonts.HelveticaBold
              : StandardFonts.Helvetica
          );

          const color = hexToRgb(el.fontColor || "#000000");
          const fontSize = el.fontSize || 16;

          let text = el.content || "";
          if (el.isVariable && el.variableName) {
            const key = el.variableName.toLowerCase().trim().replace(/\s+/g, "_");
            text = formValues[key] || text;
          }

          page.drawText(text, {
            x: el.x,
            y: y + (el.height ? el.height / 2 : 0),
            size: fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
          });
        }

        if (el.type === "IMAGE") {
          let imageUrl = el.content;
          if (el.isVariable && el.variableName) {
            const key = el.variableName.toLowerCase().trim().replace(/\s+/g, "_");
            imageUrl = formValues[key] || el.content;
          }

          if (!imageUrl) continue;

          try {
            const imgBytes = await fetch(imageUrl).then((r) => r.arrayBuffer());
            const isPng = imageUrl.endsWith(".png");
            const img = isPng
              ? await pdfDoc.embedPng(imgBytes)
              : await pdfDoc.embedJpg(imgBytes);

            page.drawImage(img, {
              x: el.x,
              y,
              width: el.width || 120,
              height: el.height || 60,
            });
          } catch {
            console.warn("No se pudo cargar la imagen del elemento:", imageUrl);
          }
        }
      }
    }

    const pdfBytes = await pdfDoc.save();

    await prisma.issuedCertificate.create({
      data: {
        userId: user.id,
        certificateId: request.certificateId!,
        pdfUrl: "",
      },
    });

    const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://certificacion-iram.vercel.app'}/login`;
    await emailService.sendMail({
      to: user.email,
      subject: "Tu cuenta ha sido aprobada 🎓",
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>¡Felicitaciones, ${user.name}!</h2>
          <p>Tu solicitud de certificación ha sido aprobada.</p>
          <p>Podés ingresar con:</p>
          <ul>
            <li><strong>Email:</strong> ${user.email}</li>
            <li><strong>Contraseña:</strong> ${plainPassword}</li>
          </ul>
          <a href="${loginUrl}" style="padding:10px 20px; background:#007bff; color:white; border-radius:5px; text-decoration:none;">
            Ir al login
          </a>
          <p>Adjuntamos tu certificado en formato PDF.</p>
        </div>
      `,
      attachments: [
        {
          filename: `Certificado_${user.name}.pdf`,
          content: Buffer.from(pdfBytes),
        },
      ],
    });

    return NextResponse.json({
      ok: true,
      message: "Solicitud aprobada, usuario aprobado y certificado enviado",
    });
  } catch (error: any) {
    console.error("Error en PATCH:", error);
    return NextResponse.json(
      { ok: false, error: error.message },
      { status: 500 }
    );
  }
}

function hexToRgb(hex: string) {
  const sanitized = hex.replace("#", "");
  const bigint = parseInt(sanitized, 16);
  const r = ((bigint >> 16) & 255) / 255;
  const g = ((bigint >> 8) & 255) / 255;
  const b = (bigint & 255) / 255;
  return { r, g, b };
}
