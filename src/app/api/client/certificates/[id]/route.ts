import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;

    const session = await getServerSession(authOptions);

    if (!session || !session.user?.id) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }

    const certificate = await prisma.issuedCertificate.findUnique({
      where: {
        id,
      },
    });

    if (!certificate) {
      return NextResponse.json(
        { message: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    const userCertificate = await prisma.issuedCertificate.findFirst({
      where: {
        id: certificate.id,
        userId: session.user.id,
      },
    });

    if (!userCertificate) {
      return NextResponse.json(
        { message: "No autorizado para ver este certificado" },
        { status: 403 }
      );
    }

    const fullCertificate = await prisma.issuedCertificate.findUnique({
      where: { id },
      include: {
        certificate: {
          select: {
            id: true,
            name: true,
            description: true,
            background: true,
            elements: true,
          },
        },
        submissions: {
          include: {
            form: true,
            fields: {
              include: { field: true },
            },
          },
        },
      },
    });

    const formSubmission = fullCertificate?.submissions?.[0] || null;

    if (!certificate) {
      return NextResponse.json(
        { message: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...fullCertificate,
      formSubmission,
    });
  } catch (error: any) {
    console.error("Error fetching certificate details:", error);
    return NextResponse.json(
      {
        message: "Error al obtener detalles del certificado",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
