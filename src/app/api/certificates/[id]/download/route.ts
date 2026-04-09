import { NextResponse } from "next/server";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import prisma from "@/lib/prisma";

/** 🔧 Convierte HEX → RGB normalizado */
function hexToRgb(hex: string) {
  const sanitized = hex.replace("#", "");
  const bigint = parseInt(sanitized, 16);
  const r = ((bigint >> 16) & 255) / 255;
  const g = ((bigint >> 8) & 255) / 255;
  const b = (bigint & 255) / 255;
  return { r, g, b };
}

function calcularVigencia(fechaActual: Date): string {
  const año = fechaActual.getFullYear();
  const mes = fechaActual.getMonth() + 1;
  let añoVigencia = año;
  let fechaVigencia: Date;

  if (mes >= 2 && mes <= 7) {
    fechaVigencia = new Date(año, 6, 31);
  } else {
    añoVigencia = mes === 1 ? año : año + 1;
    fechaVigencia = new Date(añoVigencia, 0, 31);
  }

  return fechaVigencia.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const issued = await prisma.issuedCertificate.findUnique({
      where: { id },
      include: {
        user: true,
        certificate: { include: { elements: true } },
        submissions: { include: { fields: { include: { field: true } } } },
      },
    });

    if (!issued || !issued.certificate || !issued.user) {
      return NextResponse.json(
        { error: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    const { certificate, submissions, user } = issued;

    const request = await prisma.certificationRequest.findFirst({
      where: { generatedUserId: user.id },
    });

    const formValues: Record<string, string> = {};

    if (submissions?.length) {
      const formSubmission = submissions[0];
      for (const fs of formSubmission.fields) {
        const key = fs.field.label.trim().toLowerCase().replace(/\s+/g, "_");
        formValues[key] = fs.value;
      }
    }

    const defaultValues: Record<string, string> = {
      name: user.name ?? "",
      email: user.email ?? "",
      phone: (request as any)?.phone ?? "",
      firstName: (request as any)?.firstName ?? "",
      lastName: (request as any)?.lastName ?? "",
      age: (request as any)?.age?.toString() ?? "",
      municipality: (request as any)?.municipality ?? "",
      organizationType: (request as any)?.organizationType ?? "",
      description: (request as any)?.description ?? "",
      certification_type: certificate.name ?? "",
      date: new Date().toLocaleDateString(),
    };

    Object.entries(defaultValues).forEach(([k, v]) => {
      formValues[k.toLowerCase().replace(/\s+/g, "_")] = v;
    });

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([
      certificate.width || 842,
      certificate.height || 595,
    ]);
    const { width, height } = page.getSize();

    if (certificate.background) {
      const bgBytes = await fetch(certificate.background).then((r) =>
        r.arrayBuffer()
      );
      const bgImg = certificate.background.endsWith(".png")
        ? await pdfDoc.embedPng(bgBytes)
        : await pdfDoc.embedJpg(bgBytes);
      page.drawImage(bgImg, { x: 0, y: 0, width, height });
    }

    for (const el of certificate.elements) {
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
          if (key === "sindicato" || key === "universidad") {
            text = calcularVigencia(new Date());
          } else {
            text = formValues[key] ?? el.content ?? "";
          }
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
          if (key === "profile_image") {
            imageUrl = user.image || el.content;
          } else {
            imageUrl = formValues[key] ?? el.content;
          }
        }

        if (!imageUrl) continue;

        try {
          const imgBytes = await fetch(imageUrl).then((r) => r.arrayBuffer());
          const img = imageUrl.endsWith(".png")
            ? await pdfDoc.embedPng(imgBytes)
            : await pdfDoc.embedJpg(imgBytes);

          page.drawImage(img, {
            x: el.x,
            y,
            width: el.width || 120,
            height: el.height || 60,
          });
        } catch {
          console.warn("⚠️ No se pudo cargar imagen", imageUrl);
        }
      }

      if (el.type === "QR") {
        try {
          let qrUrl = (el as any).qrUrl || el.content || '';
          
          if (qrUrl.includes('{CERTIFICATE_ID}')) {
            qrUrl = qrUrl.replace('{CERTIFICATE_ID}', issued.id);
          }
          
          const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${el.width || 120}x${el.height || 120}&data=${encodeURIComponent(qrUrl)}`;
          const qrImageBytes = await fetch(qrImageUrl).then((r) => r.arrayBuffer());
          const qrImage = await pdfDoc.embedPng(qrImageBytes);
          
          page.drawImage(qrImage, {
            x: el.x,
            y,
            width: el.width || 120,
            height: el.height || 120,
          });
        } catch (error) {
          console.warn("⚠️ No se pudo generar código QR:", error);
          const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
          page.drawText(`QR: ${(el as any).qrUrl || el.content || ''}`, {
            x: el.x,
            y: y + (el.height ? el.height / 2 : 0),
            size: 8,
            font,
            color: rgb(0, 0, 0),
          });
        }
      }
    }

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="certificado-${user.name ?? "usuario"}.pdf"`,
      },
    });
  } catch (error) {
    console.error("❌ Error generando PDF:", error);
    return NextResponse.json(
      { error: "Error al generar PDF" },
      { status: 500 }
    );
  }
}
