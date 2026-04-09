import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function POST(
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

    const originalTemplate = await prisma.certificate.findUnique({
      where: { id },
      include: { elements: true }
    });

    if (!originalTemplate) {
      return NextResponse.json(
        { message: 'Plantilla no encontrada' },
        { status: 404 }
      );
    }

    const duplicatedTemplate = await prisma.certificate.create({
      data: {
        name: `${originalTemplate.name} (Copia)`,
        description: originalTemplate.description,
        background: originalTemplate.background,
        width: originalTemplate.width,
        height: originalTemplate.height,
        elements: {
          create: originalTemplate.elements.map(element => ({
            type: element.type,
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
            content: element.content,
            fontSize: element.fontSize,
            fontFamily: element.fontFamily,
            fontColor: element.fontColor,
            isVariable: element.isVariable,
            variableName: element.variableName
          }))
        }
      },
      include: {
        elements: true
      }
    });

    return NextResponse.json(duplicatedTemplate);
  } catch (error) {
    console.error('Error duplicating template:', error);
    return NextResponse.json(
      { message: 'Error al duplicar la plantilla' },
      { status: 500 }
    );
  }
}
