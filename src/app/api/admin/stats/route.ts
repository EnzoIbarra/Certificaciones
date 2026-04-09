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

    if (session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 403 }
      );
    }

    const [
      certificatesCount,
      formsCount,
      usersCount,
      issuedCertificatesCount,
      pendingRequestsCount
    ] = await Promise.all([
      prisma.certificate.count(),
      prisma.form.count(),
      prisma.user.count(),
      prisma.issuedCertificate.count(),
      prisma.certificationRequest.count({
        where: { status: 'PENDING' }
      })
    ]);

    return NextResponse.json({
      certificatesCount,
      formsCount,
      usersCount,
      issuedCertificatesCount,
      pendingRequestsCount
    });
  } catch (error: any) {
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { message: 'Error al obtener estadísticas', error: error.message },
      { status: 500 }
    );
  }
}
