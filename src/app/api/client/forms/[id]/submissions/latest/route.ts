import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';

export async function GET(
	request: NextRequest,
	{ params }: { params: { id: string } }
) {
	try {
		const session = await getServerSession(authOptions);
		if (!session?.user?.id) {
			return NextResponse.json({ message: 'No autorizado' }, { status: 401 });
		}

		const formId = params.id;

		const submission = await prisma.formSubmission.findFirst({
			where: {
				formId,
				userId: session.user.id,
			},
			orderBy: {
				submittedAt: 'desc',
			},
			include: {
				fields: {
					include: {
						field: true,
					},
				},
			},
		});

		if (!submission) {
			return NextResponse.json(
				{ message: 'No se encontró ninguna presentación para este formulario' },
				{ status: 404 }
			);
		}

		return NextResponse.json(submission);
	} catch (error) {
		console.error('Error fetching latest submission:', error);
		return NextResponse.json(
			{ message: 'Error al obtener la presentación del formulario' },
			{ status: 500 }
		);
	}
}
