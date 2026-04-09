import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { message: 'No autenticado' },
        { status: 401 }
      );
    }

    const certificates = await prisma.issuedCertificate.findMany({
      where: {
        userId: session.user.id,
      },
      include: {
        certificate: {
          select: {
            name: true,
            background: true,
          },
        },
      },
      orderBy: {
        issuedAt: 'desc',
      },
    });

    return NextResponse.json(certificates);
  } catch (error: any) {
    console.error('Error fetching client certificates:', error);
    return NextResponse.json(
      { message: 'Error al obtener certificados', error: error.message },
      { status: 500 }
    );
  }
}
