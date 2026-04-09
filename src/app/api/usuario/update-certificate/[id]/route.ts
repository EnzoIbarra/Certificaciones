import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
	req: Request,
	{ params }: { params: { id: string } }
) {
	try {
		const formId = params.id;
		const body = await req.json();
		const { formData, userId, requestData } = body;

		if (!formData || !userId || !requestData) {
			return NextResponse.json(
				{ message: 'Faltan datos requeridos (formData, userId o requestData)' },
				{ status: 400 }
			);
		}

		const form = await prisma.form.findUnique({
			where: { id: formId },
			include: { fields: true, certificate: true },
		});

		if (!form)
			return NextResponse.json(
				{ message: 'Formulario no encontrado' },
				{ status: 404 }
			);

		const requiredFields = form.fields.filter((f) => f.required);
		for (const field of requiredFields) {
			if (!formData[field.id] && formData[field.id] !== false) {
				return NextResponse.json(
					{ message: `El campo "${field.label}" es requerido` },
					{ status: 400 }
				);
			}
		}

		let previousIssued = null;
		if (form.certificateId) {
			previousIssued = await prisma.issuedCertificate.findFirst({
				where: { certificateId: form.certificateId, userId },
			});

			if (previousIssued) {
				await prisma.formSubmission.deleteMany({
					where: { issuedCertificateId: previousIssued.id },
				});
				await prisma.issuedCertificate.delete({
					where: { id: previousIssued.id },
				});
			}
		}

		let certificationRequest = await prisma.certificationRequest.findFirst({
			where: { generatedUserId: userId },
		});

		const { id, role, ...rawRequestData } = requestData;

		let organizationTypeEnum = rawRequestData.organizationType;
		if (organizationTypeEnum && typeof organizationTypeEnum === 'string') {
			organizationTypeEnum = organizationTypeEnum.toLowerCase() === "university" 
				? "UNIVERSIDAD" 
				: organizationTypeEnum.toLowerCase() === "ngo" 
				? "ONG" 
				: organizationTypeEnum.toLowerCase() === "union"
				? "SINDICATO"
				: organizationTypeEnum;
		}

		const certRequestData = {
			firstName: rawRequestData.firstName,
			lastName: rawRequestData.lastName,
			email: rawRequestData.email,
			phone: rawRequestData.phone,
			age: parseInt(rawRequestData.age) || 0,
			municipality: rawRequestData.municipality,
			organizationType: organizationTypeEnum,
			description: rawRequestData.description,
		};

		if (certificationRequest) {
			const originalApprovedAt = certificationRequest.approvedAt;

			certificationRequest = await prisma.certificationRequest.update({
				where: { id: certificationRequest.id },
				data: {
					...certRequestData,
					status: 'PENDING',
					approvedAt: originalApprovedAt,
				},
			});
		} else {
			certificationRequest = await prisma.certificationRequest.create({
				data: {
					...certRequestData,
					generatedUserId: userId,
					certificateId: form.certificateId,
					status: 'PENDING',
				},
			});
		}

		const submission = await prisma.formSubmission.create({
			data: {
				formId,
				userId,
				fields: {
					create: Object.entries(formData).map(([fieldId, value]) => ({
						fieldId,
						value: String(value),
					})),
				},
			},
		});

		let issuedCertificate = null;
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
				message: 'Formulario reenviado y certificado regenerado correctamente',
				submission,
				issuedCertificate,
				certificationRequest,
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