import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { uploadFile, getPresignedUploadUrl } from '@/utils/fileStorage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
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

    const { fileName, fileType, folder = 'certificates', generatePresignedUrl = false } = await req.json();
    
    if (!fileName) {
      return NextResponse.json(
        { message: 'Nombre de archivo requerido' },
        { status: 400 }
      );
    }

    if (generatePresignedUrl) {
      const { url, key } = await getPresignedUploadUrl(fileName, folder, fileType);
      
      return NextResponse.json({
        presignedUrl: url,
        key,
        message: 'URL de carga generada correctamente',
      });
    }
    
    const { fileData } = await req.json();
    
    if (!fileData) {
      return NextResponse.json(
        { message: 'Datos del archivo requeridos' },
        { status: 400 }
      );
    }
    
    const fileUrl = await uploadFile(fileData, fileName, folder);
    
    return NextResponse.json({
      url: fileUrl,
      message: 'Archivo subido correctamente',
    });
  } catch (error: any) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { message: 'Error al subir el archivo', error: error.message },
      { status: 500 }
    );
  }
}
