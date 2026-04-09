import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }

    if (session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });
    }

    const certificates = await prisma.certificate.findMany({
      include: {
        _count: {
          select: {
            elements: true,
            issuedCertificates: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(certificates);
  } catch (error: any) {
    console.error("Error fetching certificates:", error);
    return NextResponse.json(
      { message: "Error al obtener certificados", error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }

    if (session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });
    }

    const body = await req.json();
    const { name, width, height, imageUrl } = body;

    if (!name || !width || !height) {
      return NextResponse.json(
        { message: "Nombre, ancho y alto son requeridos" },
        { status: 400 }
      );
    }
    if (!session.user?.id) {
      return NextResponse.json(
        { message: "Usuario no válido en la sesión" },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.create({
      data: {
        name,
        width,
        height,
        background: imageUrl,
        userId: session.user.id,
        //createdBy: session.user.id,
      },
    });

    return NextResponse.json(certificate, { status: 201 });
  } catch (error: any) {
    console.error("Error creating certificate:", error);
    return NextResponse.json(
      { message: "Error al crear certificado", error: error.message },
      { status: 500 }
    );
  }
}
