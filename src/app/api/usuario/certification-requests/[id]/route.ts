import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";


export async function GET(
  request: Request,
  { params }: { params: { certificateId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.email) {
      return NextResponse.json(
        { error: "No autorizado: sesión no encontrada" },
        { status: 401 }
      );
    }

    const userEmail = session.user.email;
    const { certificateId } = params;

    const certificationRequest = await prisma.certificationRequest.findFirst({
      where: {
        OR: [
          { certificateId },
          { generatedUser: { email: userEmail } },
        ],
      },
      orderBy: { createdAt: "desc" },
    });

    if (!certificationRequest) {
      return NextResponse.json(
        { error: "No se encontró solicitud de certificación para este usuario o certificado" },
        { status: 404 }
      );
    }

    const organizationTypeMapping: Record<string, string> = {
      UNIVERSIDAD: "university",
      ONG: "ngo", 
      SINDICATO: "union",
      university: "university",
      ngo: "ngo",
      union: "union",
    };

    const responseData = {
      ...certificationRequest,
      organizationType: organizationTypeMapping[certificationRequest.organizationType] || certificationRequest.organizationType
    };

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error("Error al obtener la solicitud:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}