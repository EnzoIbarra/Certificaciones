import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { message: 'No autenticado' },
        { status: 401 }
      );
    }

    if (session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 403 }
      );
    }

    const form = await prisma.form.findUnique({
      where: { id },
      include: {
        fields: {
          orderBy: {
            order: 'asc',
          },
        },
        certificate: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            submissions: true,
          },
        },
      },
    });

    if (!form) {
      return NextResponse.json(
        { message: 'Formulario no encontrado' },
        { status: 404 }
      );
    }

    return NextResponse.json(form);
  } catch (error: any) {
    console.error('Error fetching form:', error);
    return NextResponse.json(
      { message: 'Error al obtener formulario', error: error.message },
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
      return NextResponse.json(
        { message: 'No autenticado' },
        { status: 401 }
      );
    }

    if (session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { title, description, certificateId, fields } = body;

    if (!title) {
      return NextResponse.json(
        { message: 'El título del formulario es requerido' },
        { status: 400 }
      );
    }

    const existingForm = await prisma.form.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            submissions: true,
          },
        },
      },
    });

    if (!existingForm) {
      return NextResponse.json(
        { message: 'Formulario no encontrado' },
        { status: 404 }
      );
    }

    const updatedForm = await prisma.$transaction(async (tx) => {
      const form = await tx.form.update({
        where: { id },
        data: {
          name:title,
          description: description || '',
          certificateId: certificateId || null,
        },
      });

      if (existingForm._count.submissions > 0) {
        return form;
      }

      if (fields && Array.isArray(fields)) {
        await tx.formField.deleteMany({
          where: { formId: id },
        });

        if (fields.length > 0) {
          await tx.formField.createMany({
            data: fields.map((field: any, index: number) => ({
              formId: id,
              label: field.label,
              type: field.type,
              required: field.required || false,
              options: field.options || null,
              placeholder: field.placeholder || null,
              order: index,
            })),
          });
        }
      }

      return form;
    });

    return NextResponse.json(updatedForm);
  } catch (error: any) {
    console.error('Error updating form:', error);
    return NextResponse.json(
      { message: 'Error al actualizar formulario', error: error.message },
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
      return NextResponse.json(
        { message: 'No autenticado' },
        { status: 401 }
      );
    }

    if (session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 403 }
      );
    }

    const formWithCount = await prisma.form.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            submissions: true,
          },
        },
      },
    });

    if (!formWithCount) {
      return NextResponse.json(
        { message: 'Formulario no encontrado' },
        { status: 404 }
      );
    }

    if (formWithCount._count.submissions > 0) {
      return NextResponse.json(
        { message: 'No se puede eliminar un formulario que ya tiene envíos' },
        { status: 400 }
      );
    }

    await prisma.$transaction([
      prisma.formField.deleteMany({
        where: { formId: id },
      }),
      prisma.form.delete({
        where: { id },
      }),
    ]);

    return NextResponse.json(
      { message: 'Formulario eliminado correctamente' },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error deleting form:', error);
    return NextResponse.json(
      { message: 'Error al eliminar formulario', error: error.message },
      { status: 500 }
    );
  }
}
