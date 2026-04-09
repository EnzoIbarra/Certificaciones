import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";

    let firstName: string;
    let lastName: string;
    let email: string;
    let phone: string;
    let age: string;
    let municipality: string;
    let organizationType: string;
    let description: string | null;
    let image: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      firstName = String(formData.get("firstName") || "");
      lastName = String(formData.get("lastName") || "");
      email = String(formData.get("email") || "");
      phone = String(formData.get("phone") || "");
      age = String(formData.get("age") || "");
      municipality = String(formData.get("municipality") || "");
      organizationType = String(formData.get("organizationType") || "");
      description = (formData.get("description") as string) || null;
      image = (formData.get("image") as string) || null;
    } else {
      const body = await request.json();
      firstName = body.firstName;
      lastName = body.lastName;
      email = body.email;
      phone = body.phone;
      age = body.age;
      municipality = body.municipality;
      organizationType = body.organizationType;
      description = body.description || null;
      image = body.image || null;
    }

		if (
			!firstName ||
			!lastName ||
			!email ||
			!phone ||
			!age ||
			!organizationType ||
			!municipality
		) {
			return NextResponse.json(
				{ error: 'Todos los campos requeridos deben ser completados' },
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

    const ageNumber = parseInt(age);
    if (isNaN(ageNumber) || ageNumber < 1 || ageNumber > 120) {
        return NextResponse.json(
        { error: "La edad debe ser un número entre 1 y 120" },
        { status: 400 }
        );
    }

    const organizationTypeEnum = organizationType.toLowerCase() === "university" 
        ? "UNIVERSIDAD" 
        : organizationType.toLowerCase() === "ngo" 
        ? "ONG" 
        : "SINDICATO";

		let user = await prisma.user.findUnique({ where: { email } });

		if (!user) {
			const plainPassword = Math.random().toString(36).slice(-8);
			const hashedPassword = await bcrypt.hash(plainPassword, 10);

      user = await prisma.user.create({
        data: {
          name: `${firstName} ${lastName}`,
          email,
          password: hashedPassword,
          role: "CLIENT",
          image: image || undefined,
        },
      });
    } else if (image) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { image },
      });
    }

		const existingRequest = await prisma.certificationRequest.findFirst({
			where: { email, status: 'PENDING' },
		});

		let certificationRequest;

		if (existingRequest) {
			certificationRequest = await prisma.certificationRequest.update({
				where: { id: existingRequest.id },
				data: {
					firstName,
					lastName,
					phone,
					age: ageNumber,
					organizationType: organizationTypeEnum,
					municipality,
					description: description || null,
					status: 'APPROVED',
					updatedAt: new Date(),
				},
			});
		} else {
			certificationRequest = await prisma.certificationRequest.create({
				data: {
					firstName,
					lastName,
					email,
					phone,
					age: ageNumber,
					organizationType: organizationTypeEnum,
					municipality,
					description: description || null,
					status: 'PENDING',
					generatedUserId: user.id,
				},
			});
		}

		return NextResponse.json(
			{
				message: 'Solicitud procesada correctamente',
				requestId: certificationRequest.id,
				user: { id: user.id, email: user.email },
			},
			{ status: 201 }
		);
	} catch (error) {
		console.error('Error creando la solicitud:', error);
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
						},
					},
				},
			}),
			prisma.certificationRequest.count({ where }),
		]);

		return NextResponse.json({
			requests,
			pagination: {
				total,
				pages: Math.ceil(total / limit),
				currentPage: page,
				limit,
			},
		});
	} catch (error) {
		console.error('Error fetching certification requests:', error);
		return NextResponse.json(
			{ error: 'Error interno del servidor' },
			{ status: 500 }
		);
	}
}