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

    if (session.user?.role !== 'CLIENT') {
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
      },
    });

    if (!form) {
      return NextResponse.json(
        { message: 'Formulario no encontrado' },
        { status: 404 }
      );
    }

    // const existingSubmission = await prisma.formSubmission.findFirst({
    //   where: {
    //     formId: id,
    //     userId: session.user.id,
    //   },
    // });

    // if (existingSubmission) {
    //   return NextResponse.json(
    //     { message: 'Ya has enviado este formulario anteriormente' },
    //     { status: 400 }
    //   );
    // }

    return NextResponse.json(form);
  } catch (error: any) {
    console.error('Error fetching form for client:', error);
    return NextResponse.json(
      { message: 'Error al obtener formulario', error: error.message },
      { status: 500 }
    );
  }
}
