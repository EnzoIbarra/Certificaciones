import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      firstName,
      lastName,
      email,
      phone,
      age,
      municipality,
      organizationType,
      description
    } = body;

    if (!firstName || !lastName || !email || !phone || !age || !organizationType || !municipality) {
      return NextResponse.json(
        { error: 'Todos los campos requeridos deben ser completados' },
        { status: 400 }
      );
    }
const ageNumber = parseInt(age);
if (isNaN(ageNumber) || ageNumber < 1 || ageNumber > 120) {
  return NextResponse.json(
    { error: 'La edad debe ser un número entre 1 y 120' },
    { status: 400 }
  );
}

const validOrganizationTypes = ["university", "ngo", "union"];
if (!validOrganizationTypes.includes(organizationType.toLowerCase())) {
  return NextResponse.json(
    { error: "Tipo de organización no válido" },
    { status: 400 }
  );
}

  const organizationTypeEnum = organizationType.toLowerCase() === "university" 
      ? "UNIVERSIDAD" 
      : organizationType.toLowerCase() === "ngo" 
      ? "ONG" 
      : "SINDICATO";



    const existingRequest = await prisma.certificationRequest.findFirst({
      where: {
        email,
        status: 'PENDING'
      }
    });

    if (existingRequest) {
      return NextResponse.json(
        { error: 'Ya existe una solicitud pendiente para este correo electrónico' },
        { status: 400 }
      );
    }

    const certificationRequest = await prisma.certificationRequest.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        age: ageNumber,
        organizationType: organizationTypeEnum,
        municipality,
        description: description || null,
        status: 'PENDING'
      }
    });

    return NextResponse.json({
      message: 'Solicitud de certificación creada exitosamente',
      id: certificationRequest.id
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating certification request:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const skip = (page - 1) * limit;

    const where = status ? { status: status as any } : {};

    const [requests, total] = await Promise.all([
      prisma.certificationRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          generatedUser: {
            select: {
              id: true,
              email: true,
              name: true,
              image: true,
            }
          }
        }
      }),
      prisma.certificationRequest.count({ where })
    ]);

    return NextResponse.json({
      requests,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        currentPage: page,
        limit
      }
    });

  } catch (error) {
    console.error('Error fetching certification requests:', error);
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    );
  }
}