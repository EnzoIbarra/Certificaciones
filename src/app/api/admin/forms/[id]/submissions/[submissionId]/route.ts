import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';

export async function GET(
  req: Request,
  { params }: { params: { id: string, submissionId: string } }
) {
  try {
    const { id, submissionId } = params;
    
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
      select: {
        id: true,
        title: true,
        fields: {
          select: {
            id: true,
            label: true,
            type: true,
            required: true,
            options: true,
          },
          orderBy: {
            order: 'asc',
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

    const submission = await prisma.formSubmission.findUnique({
      where: { 
        id: submissionId,
        formId: id,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        certificateIssuance: {
          select: {
            id: true,
            status: true,
          },
        },
      },
    });

    if (!submission) {
      return NextResponse.json(
        { message: 'Envío no encontrado' },
        { status: 404 }
      );
    }

    const result = {
      ...form,
      submission,
    };

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error fetching submission details:', error);
    return NextResponse.json(
      { message: 'Error al obtener detalles del envío', error: error.message },
      { status: 500 }
    );
  }
}
