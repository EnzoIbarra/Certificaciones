import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const id = params.id;

    const template = await prisma.certificate.findUnique({
      where: { id },
      include: { elements: true }
    });

    if (!template) {
      return NextResponse.json(
        { message: 'Plantilla no encontrada' },
        { status: 404 }
      );
    }

    return NextResponse.json(template);
  } catch (error) {
    console.error('Error fetching template:', error);
    return NextResponse.json(
      { message: 'Error al obtener la plantilla' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const id = params.id;
    const { name, description, background, width, height, elements } = await request.json();

    if (!name) {
      return NextResponse.json(
        { message: 'El nombre es obligatorio' },
        { status: 400 }
      );
    }

    const existingTemplate = await prisma.certificate.findUnique({
      where: { id }
    });

    if (!existingTemplate) {
      return NextResponse.json(
        { message: 'Plantilla no encontrada' },
        { status: 404 }
      );
    }

    const updatedTemplate = await prisma.$transaction(async (prisma) => {
      await prisma.element.deleteMany({
        where: { certificateId: id }
      });

      return prisma.certificate.update({
        where: { id },
        data: {
          name,
          description,
          background,
          width: width || 842,
          height: height || 595,
          elements: {
            create: elements || []
          }
        },
        include: {
          elements: true
        }
      });
    });

    return NextResponse.json(updatedTemplate);
  } catch (error) {
    console.error('Error updating template:', error);
    return NextResponse.json(
      { message: 'Error al actualizar la plantilla' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const id = params.id;

    const existingTemplate = await prisma.certificate.findUnique({
      where: { id }
    });

    if (!existingTemplate) {
      return NextResponse.json(
        { message: 'Plantilla no encontrada' },
        { status: 404 }
      );
    }

    const associatedForms = await prisma.form.findFirst({
      where: { certificateId: id }
    });

    if (associatedForms) {
      return NextResponse.json(
        { message: 'No se puede eliminar la plantilla porque está asociada a uno o más formularios' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (prisma) => {
      await prisma.element.deleteMany({
        where: { certificateId: id }
      });

      await prisma.certificate.delete({
        where: { id }
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting template:', error);
    return NextResponse.json(
      { message: 'Error al eliminar la plantilla' },
      { status: 500 }
    );
  }
}
