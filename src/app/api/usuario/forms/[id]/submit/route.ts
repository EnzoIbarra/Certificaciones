import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME!,
  api_key: process.env.CLOUDINARY_API_KEY!,
  api_secret: process.env.CLOUDINARY_API_SECRET!,
});

async function uploadToCloudinary(file: File, folder = 'certificados'): Promise<string> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const result: any = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error || !result) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
  return result.secure_url as string;
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const formId = params.id;
    const contentType = req.headers.get('content-type') || '';

    let userId: string;
    let formDataObj: Record<string, any> = {};

    if (contentType.includes('multipart/form-data')) {
      const fd = await req.formData();
      const entries = Array.from(fd.entries());

      userId = String(fd.get('userId') || '');

      for (const [key, value] of entries) {
        if (key === 'userId') continue;
        if (value instanceof File) {
          if (value.size > 0) {
            const url = await uploadToCloudinary(value, 'formularios');
            formDataObj[key] = url;
          }
        } else if (typeof value === 'string') {
          formDataObj[key] = value;
        }
      }
    } else {
      const body = await req.json();
      userId = String(body.userId || '');
      formDataObj = body.formData || {};
    }

    if (!userId || !formDataObj) {
      return NextResponse.json(
        { message: 'Faltan datos requeridos (formData o userId)' },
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

    const requiredFields = form.fields.filter((f) => f.required);
    for (const field of requiredFields) {
      if (formDataObj[field.id] === undefined || formDataObj[field.id] === null || formDataObj[field.id] === '') {
        return NextResponse.json(
          { message: `El campo "${field.label}" es requerido` },
          { status: 400 }
        );
      }
    }

    const submission = await prisma.formSubmission.create({
      data: {
        formId,
        userId,
        fields: {
          create: Object.entries(formDataObj).map(([fieldId, value]) => ({
            fieldId,
            value: String(value),
          })),
        },
      },
    });

    let issuedCertificate = null as any;
    if (form.certificateId) {
      issuedCertificate = await prisma.issuedCertificate.create({
        data: {
          certificateId: form.certificateId,
          userId,
          issuedAt: new Date(),
        },
      });

      await prisma.formSubmission.update({
        where: { id: submission.id },
        data: { issuedCertificateId: issuedCertificate.id },
      });
    }

    return NextResponse.json(
      {
        message: 'Formulario enviado y certificado emitido correctamente',
        submission,
        issuedCertificate,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error al enviar formulario:', error);
    return NextResponse.json(
      { message: 'Error al enviar formulario', error: error.message },
      { status: 500 }
    );
  }
}