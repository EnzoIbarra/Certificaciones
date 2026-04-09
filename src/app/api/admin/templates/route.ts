import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const templates = await prisma.certificate.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        description: true,
        background: true,
        createdAt: true,
        updatedAt: true
      }
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error('Error fetching templates:', error);
    return NextResponse.json(
      { message: 'Error al obtener las plantillas' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const { name, description, background, width, height, elements } = await request.json();

    if (!name) {
      return NextResponse.json(
        { message: 'El nombre es obligatorio' },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.create({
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

    return NextResponse.json(certificate);
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { message: 'Error al crear la plantilla' },
      { status: 500 }
    );
  }
}
