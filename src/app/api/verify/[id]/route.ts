import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const issuedCertificate = await prisma.issuedCertificate.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          }
        },
        certificate: {
          select: {
            id: true,
            name: true,
            description: true,
          }
        }
      }
    });

    if (!issuedCertificate) {
      return NextResponse.json(
        { error: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    const certificationRequest = await prisma.certificationRequest.findFirst({
      where: {
        generatedUserId: issuedCertificate.userId,
        status: "APPROVED"
      },
      orderBy: { createdAt: "desc" }
    });

    const formSubmission = await prisma.formSubmission.findFirst({
      where: {
        userId: issuedCertificate.userId,
        issuedCertificateId: issuedCertificate.id
      },
      include: {
        fields: {
          include: {
            field: true
          }
        }
      }
    });

    const response = {
      certificate: {
        id: issuedCertificate.id,
        name: issuedCertificate.certificate?.name || "Certificado",
        description: issuedCertificate.certificate?.description,
        issuedAt: issuedCertificate.issuedAt,
        pdfUrl: issuedCertificate.pdfUrl
      },
      user: issuedCertificate.user,
      request: certificationRequest ? {
        firstName: certificationRequest.firstName,
        lastName: certificationRequest.lastName,
        email: certificationRequest.email,
        phone: certificationRequest.phone,
        age: certificationRequest.age,
        organizationType: certificationRequest.organizationType,
        municipality: certificationRequest.municipality,
        description: certificationRequest.description,
        approvedAt: certificationRequest.approvedAt
      } : null,
      formData: formSubmission ? formSubmission.fields.reduce((acc, field) => {
        acc[field.field.label] = field.value;
        return acc;
      }, {} as Record<string, string>) : null
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error al verificar certificado:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
