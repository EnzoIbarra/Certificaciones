import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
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

    const issuance = await prisma.issuedCertificate.findUnique({
      where: { id },
      include: {
        certificate: {
          include: {
            elements: true,
          },
        },
        submissions: {
          include: {
            fields: true,
          },
        },
        user: true,
      },
    });

    if (!issuance) {
      return NextResponse.json(
        { message: 'Certificado no encontrado' },
        { status: 404 }
      );
    }

    if (issuance.pdfUrl) {
      return NextResponse.json({
        message: 'El PDF del certificado ya ha sido generado',
        pdfUrl: issuance.pdfUrl,
      });
    }

    const { pdfBase64 } = await req.json();
    
    if (!pdfBase64) {
      return NextResponse.json(
        { message: 'No se proporcionaron datos del PDF' },
        { status: 400 }
      );
    }

    const pdfBuffer = Buffer.from(pdfBase64.split(',')[1], 'base64');
    
    const filename = `certificates/${issuance.id}/${crypto.randomUUID()}.pdf`;
    
    const uploadParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME || 'certificates-bucket',
      Key: filename,
      Body: pdfBuffer,
      ContentType: 'application/pdf',
    };
    
    await s3Client.send(new PutObjectCommand(uploadParams));
    
    const getObjectParams = {
      Bucket: process.env.AWS_S3_BUCKET_NAME || 'certificates-bucket',
      Key: filename,
    };
    
    const signedUrl = await getSignedUrl(s3Client, new PutObjectCommand(getObjectParams), { expiresIn: 3600 * 24 * 7 });
    
    const updatedIssuance = await prisma.issuedCertificate.update({
      where: { id },
      data: {
        pdfUrl: signedUrl,
        issuedAt: new Date(),
      },
    });
    
    return NextResponse.json({
      message: 'PDF generado y almacenado correctamente',
      pdfUrl: updatedIssuance.pdfUrl,
    });
  } catch (error: any) {
    console.error('Error generating certificate PDF:', error);
    return NextResponse.json(
      { message: 'Error al generar el PDF del certificado', error: error.message },
      { status: 500 }
    );
  }
}
