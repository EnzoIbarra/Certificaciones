import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { emailService } from '@/lib/emailService';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export async function PATCH(
	req: Request,
	{ params }: { params: { id: string } }
) {
	try {
		const { id } = params;
		const body = await req.json();
		const { action, approvedBy, rejectedReason } = body;

		const request = await prisma.certificationRequest.findUnique({
			where: { id },
			include: {
				generatedUser: true,
			},
		});

		if (!request) {
			return NextResponse.json(
				{ ok: false, error: 'Solicitud no encontrada' },
				{ status: 404 }
			);
		}

		if (action === 'reject') {
			await prisma.certificationRequest.update({
				where: { id },
				data: {
					status: 'REJECTED',
					rejectedReason,
					approvedBy,
					approvedAt: new Date(),
				},
			});
			return NextResponse.json({
				ok: true,
				message: 'Solicitud rechazada correctamente',
			});
		}

		if (action !== 'approve') {
			return NextResponse.json(
				{ ok: false, error: 'Acción no válida' },
				{ status: 400 }
			);
		}

		let user = await prisma.user.findUnique({
			where: { email: request.email },
		});
		const isFirstTimeApproval = !request.approvedAt;

		if (isFirstTimeApproval) {
			const plainPassword = Math.random().toString(36).slice(-8);
			const hashedPassword = await bcrypt.hash(plainPassword, 10);

			if (!user) {
				user = await prisma.user.create({
					data: {
						name: `${request.firstName} ${request.lastName}` || 'Usuario',
						email: request.email,
						password: hashedPassword,
						role: 'CLIENT',
					},
				});
			} else {
				await prisma.user.update({
					where: { id: user.id },
					data: { password: hashedPassword },
				});
			}

			await prisma.certificationRequest.update({
				where: { id },
				data: {
					status: 'APPROVED',
					approvedBy,
					approvedAt: new Date(),
					generatedUserId: user.id,
				},
			});

			const existingIssued = await prisma.issuedCertificate.findFirst({
				where: { userId: user.id },
			});

			let certificateFile: Buffer | undefined;
			if (existingIssued) {
				const pdfResponse = await fetch(
					`${process.env.NEXT_PUBLIC_APP_URL || 'https://certificacion-iram.vercel.app'}/api/certificates/${existingIssued.id}/download`
				);
				const pdfBytes = await pdfResponse.arrayBuffer();
				certificateFile = Buffer.from(pdfBytes);
			}

			const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://certificacion-iram.vercel.app'}/login`;
			const attachments = certificateFile
				? [
						{
							filename: `Certificado_${user.name}.pdf`,
							content: certificateFile,
							contentType: 'application/pdf',
						},
					]
				: [];
			await emailService.sendMail({
				to: user.email,
				subject: 'Tu cuenta ha sido aprobada 🎓',
				html: `
					<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
						<h2>¡Felicitaciones, ${user.name}!</h2>
						<p>Tu solicitud de certificación ha sido aprobada exitosamente.</p>
						<p>Podés iniciar sesión con las siguientes credenciales:</p>
						<ul>
							<li><strong>Usuario:</strong> ${user.email}</li>
							<li><strong>Contraseña:</strong> ${plainPassword}</li>
						</ul>
						<p>Al ingresar, te recomendamos cambiar tu contraseña.</p>
						<p>
							<a href="${loginUrl}" style="display:inline-block; padding:10px 20px; background:#007bff; color:white; border-radius:5px; text-decoration:none;">
								Ir al inicio de sesión
							</a>
						</p>
						<p>${certificateFile ? '<p>Adjunto encontrarás tu certificado en formato PDF.</p>' : '<p>Tu certificado estará disponible pronto en tu dashboard.</p>'}</p>
					</div>
				`,
				attachments,
			});
		} else {
			if (!user) {
				return NextResponse.json(
					{ ok: false, error: 'Usuario no encontrado para actualización' },
					{ status: 404 }
				);
			}

			await prisma.certificationRequest.update({
				where: { id },
				data: {
					status: 'APPROVED',
					approvedBy,
					approvedAt: new Date(),
				},
			});

			const existingIssued = await prisma.issuedCertificate.findFirst({
				where: { userId: user.id },
			});

			if (existingIssued) {
				const pdfResponse = await fetch(
					`${process.env.NEXT_PUBLIC_APP_URL || 'https://certificacion-iram.vercel.app'}/api/certificates/${existingIssued.id}/download`
				);
				const pdfBytes = await pdfResponse.arrayBuffer();
				const certificateFile = Buffer.from(pdfBytes);

				await emailService.sendMail({
					to: user.email,
					subject: 'Tu certificado ha sido actualizado 🎓',
					html: `
						<div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
							<h2>Hola ${user.name},</h2>
							<p>Tu certificado ha sido actualizado exitosamente.</p>
							<p>Los cambios que realizaste han sido aprobados.</p>
							<p>Adjunto encontrarás tu certificado actualizado.</p>
						</div>
					`,
					attachments: [
						{
							filename: `Certificado_${user.name}.pdf`,
							content: certificateFile,
							contentType: 'application/pdf',
						},
					],
				});
			}
		}

		return NextResponse.json({
			ok: true,
			message:
				'Solicitud aprobada, usuario aprobado y correo con certificado enviado',
		});
	} catch (error: any) {
		console.error('Error en aprobación:', error);
		return NextResponse.json(
			{ ok: false, error: error.message },
			{ status: 500 }
		);
	}
}