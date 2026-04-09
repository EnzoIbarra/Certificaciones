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
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const formId = params.id;

    const form = await prisma.form.findUnique({
      where: {
        id: formId
      },
      include: {
        certificate: {
          include: {
            elements: true
          }
        }
      }
    });

    if (!form || !form.certificate) {
      return NextResponse.json(
        { message: 'No se encontró ningún certificado asociado a este formulario' },
        { status: 404 }
      );
    }

    if (form.certificate.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No tienes permiso para acceder a este certificado' },
        { status: 403 }
      );
    }

    return NextResponse.json(form.certificate);
  } catch (error) {
    console.error('Error fetching certificate:', error);
    return NextResponse.json(
      { message: 'Error al obtener el certificado' },
      { status: 500 }
    );
  }
}
