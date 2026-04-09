import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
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

    const forms = await prisma.form.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        createdAt: true,
        certificate: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            fields: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const userSubmissions = await prisma.formSubmission.findMany({
      where: {
        userId: session.user.id,
      },
      select: {
        formId: true,
      },
    });

    const submittedFormIds = new Set(userSubmissions.map(sub => sub.formId));

    const formsWithStatus = forms.map(form => ({
      ...form,
      submitted: submittedFormIds.has(form.id),
    }));

    return NextResponse.json(formsWithStatus);
  } catch (error: any) {
    console.error('Error fetching forms for client:', error);
    return NextResponse.json(
      { message: 'Error al obtener formularios', error: error.message },
      { status: 500 }
    );
  }
}
