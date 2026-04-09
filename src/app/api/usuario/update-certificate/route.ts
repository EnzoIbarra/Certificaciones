import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; 

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user?.email) {
      return NextResponse.json(
        { error: "No autorizado: sesión no encontrada" },
        { status: 401 }
      );
    }

    const userEmail = session.user.email;
    const data = await request.json();

    await prisma.certificationRequest.deleteMany({
      where: { generatedUser: { email: userEmail } },
    });

    const newRequest = await prisma.certificationRequest.create({
      data: {
        name: data.name || "",
        email: data.email || userEmail,
        phone: data.phone || "",
        organization: data.organization || "",
        organizationType: data.organizationType || "",
        position: data.position || "",
        certificationType: data.certificationType || "",
        certificateId: data.certificateId || null,
        generatedUser: {
          connect: { email: userEmail },
        },
      },
    });

    return NextResponse.json(newRequest, { status: 201 });
  } catch (error: any) {
    console.error("Error al crear la solicitud de certificación:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
