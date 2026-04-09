'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/common/DashboardLayout';
import {
	Box,
	Typography,
	Paper,
	Grid,
	Button,
	Chip,
	Divider,
	CircularProgress,
	Alert,
	Card,
	CardContent,
	List,
	ListItem,
	ListItemText,
	IconButton,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ArticleIcon from '@mui/icons-material/Article';
import Link from 'next/link';
import Image from 'next/image';

interface CertificateElement {
	id: string;
	type: string;
	x: number;
	y: number;
	width: number;
	height: number;
	content: string;
	fontSize?: number;
	fontFamily?: string;
	fontColor?: string;
	fontWeight?: string;
	fontStyle?: string;
	textDecoration?: string;
	field?: string;
}

interface Certificate {
	id: string;
	status: 'PENDING' | 'ISSUED' | 'REJECTED';
	createdAt: string;
	updatedAt: string;
	recipientName: string;
	recipientEmail: string;
	pdfUrl: string | null;
	data: Record<string, any>;
	certificate: {
		id: string;
		name: string;
		description: string;
		background: string;
		elements: CertificateElement[];
	};
	formSubmission: {
		id: string;
		data: Record<string, any>;
		createdAt: string;
		form: {
			id: string;
			name: string;
			createdAt: string;
		};
    fields?: Array<{
			id: string;
			value: any;
			fieldId: string;
			submissionId: string;
			field: {
				id: string;
				label: string;
				type: string;
				required: boolean;
			};
		}>;
	};
}

export default function CertificateDetails({
	params,
}: {
	params: { id: string };
}) {
	const { data: session, status } = useSession();
	const router = useRouter();
	const [certificate, setCertificate] = useState<Certificate | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const certificateRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (status === 'unauthenticated') {
			router.push('/login');
		} else if (session?.user?.role !== 'CLIENT') {
			router.push('/admin');
		}
	}, [session, status, router]);

	useEffect(() => {
		const fetchCertificate = async () => {
			try {
				const response = await fetch(`/api/client/certificates/${params.id}`);

				if (!response.ok) {
					throw new Error('Certificado no encontrado');
				}

				const data = await response.json();
				setCertificate(data);
			} catch (error: any) {
				console.error('Error fetching certificate:', error);
				setError(error.message || 'Error al cargar el certificado');
			} finally {
				setLoading(false);
			}
		};

		if (session?.user?.role === 'CLIENT') {
			fetchCertificate();
		}
	}, [session, params.id]);

	const getStatusChip = (status: string) => {
		switch (status) {
			case 'ISSUED':
				return <Chip label='Emitido' color='success' />;
			case 'PENDING':
				return <Chip label='Pendiente' color='warning' />;
			case 'REJECTED':
				return <Chip label='Rechazado' color='error' />;
			default:
				return <Chip label={status} />;
		}
	};

	const getElementValue = (element: CertificateElement) => {
		if (element.type === 'TEXT') {
			return element.content;
		} else if (element.type === 'dynamic' && element.field && certificate) {
			return certificate.formSubmission.data[element.field] || 'N/A';
		}
		return '';
	};

	if (status === 'loading' || loading) {
		return (
			<Box
				sx={{
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'center',
					height: '100vh',
				}}
			>
				<CircularProgress />
			</Box>
		);
	}

	if (error) {
		return (
			<DashboardLayout title='Error'>
				<Alert severity='error'>{error}</Alert>
				<Button
					component={Link}
					href='/client/certificates'
					startIcon={<ArrowBackIcon />}
					sx={{ mt: 2 }}
				>
					Volver a mis certificados
				</Button>
			</DashboardLayout>
		);
	}

	if (!certificate) {
		return (
			<DashboardLayout title='Certificado no encontrado'>
				<Alert severity='warning'>
					El certificado solicitado no existe o ha sido eliminado.
				</Alert>
				<Button
					component={Link}
					href='/client/certificates'
					startIcon={<ArrowBackIcon />}
					sx={{ mt: 2 }}
				>
					Volver a mis certificados
				</Button>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout title={`Certificado: ${certificate.certificate.name}`}>
			<Box
				sx={{
					mb: 4,
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
				}}
			>
				<Typography variant='h4' component='h1'>
					Detalles del Certificado
				</Typography>
				<Box>
					{certificate.status === 'ISSUED' && certificate.pdfUrl && (
						<Button
							component='a'
							href={certificate.pdfUrl}
							download
							startIcon={<DownloadIcon />}
							variant='contained'
							sx={{ mr: 2 }}
						>
							Descargar PDF
						</Button>
					)}
					<Button
						component={Link}
						href='/client/certificates'
						startIcon={<ArrowBackIcon />}
						variant='outlined'
					>
						Volver
					</Button>
				</Box>
			</Box>

			<Grid container spacing={3}>
				<Grid item xs={12} md={4}>
					<Card sx={{ mb: 3 }}>
						<CardContent>
							<Typography variant='h6' gutterBottom>
								Información del Certificado
							</Typography>
							<Divider sx={{ mb: 2 }} />

							{/* <Box sx={{ mb: 2 }}>{getStatusChip(certificate.status)}</Box> */}

							<List dense>
								<ListItem>
									<ArticleIcon sx={{ mr: 2, color: 'primary.main' }} />
									<ListItemText
										primary='Nombre'
										secondary={certificate.certificate.name}
									/>
								</ListItem>
								<ListItem>
									<CalendarTodayIcon sx={{ mr: 2, color: 'primary.main' }} />
									<ListItemText
										primary='Fecha de solicitud'
										secondary={new Date(
											certificate.formSubmission.form.createdAt
										).toLocaleDateString()}
									/>
								</ListItem>
								{certificate.status === 'ISSUED' && (
									<ListItem>
										<CalendarTodayIcon sx={{ mr: 2, color: 'success.main' }} />
										<ListItemText
											primary='Fecha de emisión'
											secondary={new Date(
												certificate.updatedAt
											).toLocaleDateString()}
										/>
									</ListItem>
								)}
							</List>

							{certificate.certificate.description && (
								<>
									<Typography variant='subtitle2' sx={{ mt: 2, mb: 1 }}>
										Descripción:
									</Typography>
									<Typography variant='body2' color='text.secondary'>
										{certificate.certificate.description}
									</Typography>
								</>
							)}
						</CardContent>
					</Card>

					<Card>
						<CardContent>
							<Typography variant='h6' gutterBottom>
								Datos del Formulario
							</Typography>
							<Divider sx={{ mb: 2 }} />

							<Typography variant='subtitle2' gutterBottom>
								{certificate.formSubmission?.form?.name ||
									'Formulario no disponible'}
							</Typography>

							<List dense>
								{certificate.formSubmission?.fields &&
								certificate.formSubmission.fields.length > 0 ? (
									certificate.formSubmission.fields.map((fieldData: any) => (
										<ListItem key={fieldData.id}>
											<ListItemText
												primary={fieldData.field.label}
												secondary={
													fieldData.value === true
														? 'Sí'
														: fieldData.value === false
															? 'No'
															: fieldData.value || 'N/A'
												}
											/>
										</ListItem>
									))
								) : (
									<ListItem>
										<ListItemText
											primary='Sin datos'
											secondary='No hay información disponible para este formulario'
										/>
									</ListItem>
								)}
							</List>
						</CardContent>
					</Card>
				</Grid>
				<Grid item xs={12} md={8}>
					<Paper sx={{ p: 3 }}>
						<Typography variant='h6' gutterBottom>
							Vista Previa del Certificado
						</Typography>
						<Divider sx={{ mb: 3 }} />

						{certificate.status === 'PENDING' && (
							<Alert severity='info' sx={{ mb: 3 }}>
								Este certificado está pendiente de emisión. La vista previa
								puede no reflejar el diseño final.
							</Alert>
						)}

						{certificate.status === 'REJECTED' && (
							<Alert severity='error' sx={{ mb: 3 }}>
								Este certificado ha sido rechazado. Por favor contacte al
								administrador para más información.
							</Alert>
						)}

						<Box
							ref={certificateRef}
							sx={{
								position: 'relative',
								width: '100%',
								height: 0,
								paddingBottom: '70%',
								backgroundColor: '#f5f5f5',
								border: '1px solid #ddd',
								borderRadius: 1,
								overflow: 'hidden',
							}}
						>
							{certificate.certificate.background && (
								<Box
									component='img'
									src={certificate.certificate.background}
									alt='Certificate background'
									sx={{
										position: 'absolute',
										top: 0,
										left: 0,
										width: '100%',
										height: '100%',
										objectFit: 'contain',
									}}
								/>
							)}

							{certificate.certificate.elements.map((element) => (
								<Box
									key={element.id}
									sx={{
										position: 'absolute',
										left: `${element.x}px`,
										top: `${element.y}px`,
										width: `${element.width}px`,
										height: `${element.height}px`,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										overflow: 'hidden',
										fontSize: element.fontSize
											? `${element.fontSize}px`
											: 'inherit',
										fontFamily: element.fontFamily || 'inherit',
										color: element.fontColor || 'inherit',
										fontWeight: element.fontWeight || 'inherit',
										fontStyle: element.fontStyle || 'inherit',
										textDecoration: element.textDecoration || 'inherit',
									}}
								>
									{element.type === 'IMAGE' ? (
										<Box
											component='img'
											src={element.content}
											alt='Certificate element'
											sx={{
												maxWidth: '100%',
												maxHeight: '100%',
											}}
										/>
									) : (
										<Typography
											variant='body1'
											sx={{
												width: '100%',
												textAlign: 'center',
												wordBreak: 'break-word',
											}}
										>
											{getElementValue(element)}
										</Typography>
									)}
								</Box>
							))}
						</Box>
					</Paper>
				</Grid>
			</Grid>
		</DashboardLayout>
	);
}
