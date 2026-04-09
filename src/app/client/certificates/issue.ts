export const runtime = "nodejs"

import { NextResponse } from "next/server"
import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import prisma from "@/lib/prisma"

export async function POST(req: Request) {
  try {
    const { certificateId, submissionId, elements } = await req.json()

    const certificate = await prisma.certificate.findUnique({
      where: { id: certificateId },
    })

    const submission = await prisma.formSubmission.findUnique({
      where: { id: submissionId },
      include: {
        fields: {
          include: { field: true },
        },
      },
    })

    if (!certificate || !submission) {
      return NextResponse.json({ message: "Datos no encontrados" }, { status: 404 })
    }

    const backgroundRes = await fetch(certificate.background, { cache: "no-store" })
    const backgroundBytes = await backgroundRes.arrayBuffer()

    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([certificate.width || 800, certificate.height || 600])

    let backgroundImage
    if (certificate.background.endsWith(".png")) {
      backgroundImage = await pdfDoc.embedPng(backgroundBytes)
    } else {
      backgroundImage = await pdfDoc.embedJpg(backgroundBytes)
    }

    page.drawImage(backgroundImage, {
      x: 0,
      y: 0,
      width: certificate.width || 800,
      height: certificate.height || 600,
    })

    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)

    for (const el of elements || []) {
      if (!el || typeof el.x !== "number" || typeof el.y !== "number") continue

      if (el.type === "TEXT" || el.isVariable) {
        let text = el.content || ""
        if (el.isVariable && el.fieldId) {
          const fieldData = submission.fields.find((f) => f.fieldId === el.fieldId)
          text = fieldData?.value || ""
        }

        page.drawText(text, {
          x: el.x,
          y: el.y,
          size: el.fontSize || 16,
          font,
          color: rgb(0, 0, 0),
        })
      }
    }

    const pdfBytes = await pdfDoc.save()
    const pdfBase64 = Buffer.from(pdfBytes).toString("base64")

    const issued = await prisma.issuedCertificate.create({
      data: {
        name: `Certificado ${submission.id}`,
        certificateId,
        submissionId,
        file: pdfBase64,
        issuedAt: new Date(),
        userId: submission.userId,
      },
    })

    return NextResponse.json({ id: issued.id })
  } catch (error) {
    console.error("❌ Error generando PDF:", error)
    return NextResponse.json({ message: "Error generando certificado" }, { status: 500 })
  }
}
