import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { ElementType } from "@prisma/client";
import prisma from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }
    if (session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });
    }

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        elements: true,
        form: {
          include: { fields: true },
        },
        _count: {
          select: { issuedCertificates: true },
        },
      },
    });

    if (!certificate) {
      return NextResponse.json(
        { message: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(certificate);
  } catch (error: any) {
    console.error("Error fetching certificate:", error);
    return NextResponse.json(
      { message: "Error al obtener certificado", error: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }
    if (session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });
    }

    const body = await req.json();
    const { name, width, height, background, elements } = body;

    if (!name || !width || !height) {
      return NextResponse.json(
        { message: "Nombre, ancho y alto son requeridos" },
        { status: 400 }
      );
    }

    const sanitizedElements = (Array.isArray(elements) ? elements : []).map(
      (el: any) => {
        const safeNumber = (val: any, fallback: number): number =>
          typeof val === "number" && !isNaN(val)
            ? val
            : Number(val ?? fallback);

        const safeString = (val: any, fallback: string): string =>
          typeof val === "string" && val.trim() !== "" ? val : fallback;

        const safeBoolean = (val: any): boolean =>
          val === true || val === "true";

        const typeValue =
          Object.values(ElementType).includes(el?.type as ElementType)
            ? (el.type as ElementType)
            : ElementType.TEXT;

        return {
          type: typeValue,
          content: safeString(el?.content, ""),
          x: safeNumber(el?.x, 0),
          y: safeNumber(el?.y, 0),
          width: safeNumber(el?.width, 100),
          height: safeNumber(el?.height, 30),
          fontSize: safeNumber(el?.fontSize, 14),
          fontFamily: safeString(el?.fontFamily, "Arial"),
          fontColor: safeString(el?.fontColor, "#000000"),
          isVariable: safeBoolean(el?.isVariable),
          variableName: safeBoolean(el?.isVariable)
            ? safeString(el?.variableName, "")
            : null,
        };
      }
    );

    const updatedCertificate = await prisma.certificate.update({
      where: { id },
      data: {
        name,
        width,
        height,
        background,
        elements: {
          deleteMany: {},
          create: sanitizedElements,
        },
      },
      include: { elements: true },
    });

    return NextResponse.json(updatedCertificate);
  } catch (error: any) {
    console.error("Error updating certificate:", error);
    return NextResponse.json(
      { message: "Error al actualizar certificado", error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    }
    if (session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });
    }

    const certificateWithCount = await prisma.certificate.findUnique({
      where: { id },
      include: {
        _count: { select: { issuedCertificates: true } },
      },
    });

    if (!certificateWithCount) {
      return NextResponse.json(
        { message: "Certificado no encontrado" },
        { status: 404 }
      );
    }

    if (certificateWithCount._count.issuedCertificates > 0) {
      return NextResponse.json(
        {
          message:
            "No se puede eliminar un certificado que ya ha sido emitido",
        },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.element.deleteMany({ where: { certificateId: id } }),
      prisma.certificate.delete({ where: { id } }),
    ]);

    return NextResponse.json(
      { message: "Certificado eliminado correctamente" },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting certificate:", error);
    return NextResponse.json(
      { message: "Error al eliminar certificado", error: error.message },
      { status: 500 }
    );
  }
}
