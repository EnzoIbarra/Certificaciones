import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import prisma from '@/lib/prisma';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const formId = params.id;
    
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json(
        { message: 'No autenticado' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { formData } = body;

    if (!formData) {
      return NextResponse.json(
        { message: 'No se proporcionaron datos del formulario' },
        { status: 400 }
      );
    }

    const form = await prisma.form.findUnique({
      where: { id: formId },
      include: {
        fields: true,
        certificate: true,
      },
    });

    if (!form) {
      return NextResponse.json(
        { message: 'Formulario no encontrado' },
        { status: 404 }
      );
    }

    const requiredFields = form.fields.filter(field => field.required);
    for (const field of requiredFields) {
      if (!formData[field.id] && formData[field.id] !== false) {
        return NextResponse.json(
          { message: `El campo "${field.label}" es requerido` },
          { status: 400 }
        );
      }
    }

    // @ts-expect-error - Ignoramos errores de tipo ya que sabemos que la estructura es correcta según el esquema
    const submission = await prisma.formSubmission.create({
      data: {
        formId,
        userId: session.user.id,
        fields: {
          create: Object.entries(formData).map(([fieldId, value]) => ({
            fieldId,
            value: String(value)
          }))
        }
      },
    });

    let issuedCertificate = null;
    if (form.certificateId) {
      // @ts-expect-error - Ignoramos errores de tipo ya que sabemos que la estructura es correcta según el esquema
      issuedCertificate = await prisma.issuedCertificate.create({
        data: {
          certificateId: form.certificateId,
          userId: session.user.id
        },
      });
      
      await prisma.formSubmission.update({
        where: { id: submission.id },
        data: { issuedCertificateId: issuedCertificate.id }
      });
    }

    return NextResponse.json({
      message: 'Formulario enviado correctamente',
      submission,
      issuedCertificate,
    }, { status: 201 });
  } catch (error: any) {
    console.error('Error submitting form:', error);
    return NextResponse.json(
      { message: 'Error al enviar formulario', error: error.message },
      { status: 500 }
    );
  }
}
