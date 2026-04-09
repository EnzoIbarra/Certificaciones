import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { generatePDF } from '@/utils/pdfGenerator';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      );
    }

    const { certificateId, submissionId, elements } = await request.json();

    if (!certificateId || !submissionId) {
      return NextResponse.json(
        { message: 'Faltan datos requeridos' },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.findUnique({
      where: { id: certificateId },
      include: { form: true }
    });

    if (!certificate) {
      return NextResponse.json(
        { message: 'Certificado no encontrado' },
        { status: 404 }
      );
    }

    if (certificate.userId !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'No tienes permiso para acceder a este certificado' },
        { status: 403 }
      );
    }

    const submission = await prisma.formSubmission.findUnique({
      where: { id: submissionId },
      include: {
        fields: {
          include: {
            field: true
          }
        }
      }
    });

    if (!submission || submission.formId !== certificate.form?.id) {
      return NextResponse.json(
        { message: 'Presentación de formulario no encontrada o no corresponde a este certificado' },
        { status: 404 }
      );
    }

    if (elements && Array.isArray(elements)) {
      await prisma.element.deleteMany({
        where: { certificateId }
      });

      for (const element of elements) {
        await prisma.element.create({
          data: {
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
            variableName: element.variableName,
            qrUrl: element.qrUrl,
            certificateId
          } as any
        });
      }
    }

    const issuedCertificate = await prisma.issuedCertificate.create({
      data: {
        certificateId: certificateId,
        userId: session.user.id,
        pdfUrl: null
      }
    });

    const certificationRequest = await prisma.certificationRequest.findFirst({
      where: { generatedUserId: session.user.id }
    });

    const formData = submission.fields.reduce((acc, field) => {
      acc[field.field.label] = field.value;
      return acc;
    }, {} as Record<string, string>);

    if (certificationRequest) {
      formData['name'] = (certificationRequest as any).firstName && (certificationRequest as any).lastName 
        ? `${(certificationRequest as any).firstName} ${(certificationRequest as any).lastName}` 
        : session.user.name || '';
      formData['email'] = (certificationRequest as any).email || session.user.email || '';
      formData['phone'] = (certificationRequest as any).phone || '';
      formData['firstName'] = (certificationRequest as any).firstName || '';
      formData['lastName'] = (certificationRequest as any).lastName || '';
      formData['age'] = (certificationRequest as any).age?.toString() || '';
      formData['municipality'] = (certificationRequest as any).municipality || '';
      formData['organizationType'] = (certificationRequest as any).organizationType || '';
      formData['description'] = (certificationRequest as any).description || '';
    }

    const pdfUrl = await generatePDF(certificateId, formData, issuedCertificate.id);

    await prisma.issuedCertificate.update({
      where: { id: issuedCertificate.id },
      data: { pdfUrl: pdfUrl }
    });
    
    await prisma.formSubmission.update({
      where: { id: submissionId },
      data: {
        issuedCertificateId: issuedCertificate.id
      }
    });

    return NextResponse.json(issuedCertificate);
  } catch (error) {
    console.error('Error issuing certificate:', error);
    return NextResponse.json(
      { message: 'Error al emitir el certificado' },
      { status: 500 }
    );
  }
}
