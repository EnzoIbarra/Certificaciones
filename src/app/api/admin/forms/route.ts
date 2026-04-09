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

    const forms = await prisma.form.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        certificate: {
          select: { name: true },
        },
        _count: {
          select: { fields: true, submissions: true },
        },
      },
    });

    return NextResponse.json(forms);
  } catch (error: any) {
    console.error("Error fetching forms:", error);
    return NextResponse.json(
      { message: "Error al obtener formularios", error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session)
      return NextResponse.json({ message: "No autenticado" }, { status: 401 });
    if (session.user?.role !== "ADMIN")
      return NextResponse.json({ message: "No autorizado" }, { status: 403 });

    const body = await req.json();
    const { title, description, certificateId, fields } = body;

    if (!title)
      return NextResponse.json(
        { message: "El título del formulario es requerido" },
        { status: 400 }
      );

    if (certificateId) {
      const existingForm = await prisma.form.findUnique({
        where: { certificateId },
      });

      if (existingForm) {
        return NextResponse.json(
          { message: "Ya existe un formulario para este certificado" },
          { status: 400 }
        );
      }
    }

    const form = await prisma.form.create({
      data: {
        name: title,
        description: description || "",
        certificateId: certificateId || null,
        fields: {
          create:
            fields?.map((field: any) => ({
              label: field.label,
              type: field.type,
              required: field.required || false,
              options: field.options || null,
            })) || [],
        },
      },
      include: { certificate: true },
    });

    return NextResponse.json(form, { status: 201 });
  } catch (error: any) {
    console.error("Error creating form:", error);
    return NextResponse.json(
      { message: "Error al crear formulario", error: error.message },
      { status: 500 }
    );
  }
}
export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions)
    if(!session) return NextResponse.json({ message:"No autenticado" }, { status:401 })
    if(session.user?.role !== 'ADMIN') return NextResponse.json({ message:"No autorizado" }, { status:403 })

    const { title, description, certificateId, fields } = await req.json()
    if(!title) return NextResponse.json({ message:"El título es requerido" }, { status:400 })

    const formId = req.url.split('/').pop()!

    const updatedForm = await prisma.form.update({
      where: { id: formId },
      data: {
        name: title,
        description: description || '',
        certificateId: certificateId || null,
        fields: {
          deleteMany:{},
          create: fields?.map((f:any)=>({
            label: f.label,
            type: f.type,
            required: f.required || false,
            options: f.options || null,
            variableName: f.variableName || null
          })) || []
        }
      },
      include:{ certificate:true }
    })

    return NextResponse.json(updatedForm, { status:200 })
  } catch(err:any){
    console.error("Error actualizando formulario:", err)
    return NextResponse.json({ message:"Error al actualizar formulario", error:err.message }, { status:500 })
  }
}
