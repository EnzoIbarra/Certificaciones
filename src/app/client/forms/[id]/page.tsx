'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/common/DashboardLayout';
import {
	Box,
	Typography,
	Paper,
	TextField,
	Button,
	FormControl,
	InputLabel,
	Select,
	MenuItem,
	FormControlLabel,
	Checkbox,
	Grid,
	Snackbar,
	Alert,
	CircularProgress,
	FormHelperText,
	Divider,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import UpdateForm from '@/app/usuario/components/UpdateForm';
import { useSession } from 'next-auth/react';

interface FormField {
	id: string;
	label: string;
	type:
		| 'TEXT'
		| 'EMAIL'
		| 'NUMBER'
		| 'DATE'
		| 'SELECT'
		| 'CHECKBOX'
		| 'TEXTAREA';
	required: boolean;
	placeholder?: string;
	options?: string[];
}

interface Form {
	id: string;
	title: string;
	description: string;
	certificateId: string | null;
	certificate: {
		id: string;
		name: string;
	} | null;
	fields: FormField[];
}

interface FormData {
	id?: string;
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	age: string;
	organizationType: string;
	municipality: string;
	role: string;
}

export default function FormSubmission({ params }: { params: { id: string } }) {
	const router = useRouter();
	const { data: session, status } = useSession();

	const [form, setForm] = useState<Form | null>(null);
	const [formValues, setFormValues] = useState<Record<string, any>>({});
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [snackbar, setSnackbar] = useState({
		open: false,
		message: '',
		severity: 'success' as 'success' | 'error',
	});

	const [requestFormData, setRequestFormData] = useState<FormData>({
		id: undefined,
		firstName: '',
		lastName: '',
		email: '',
		phone: '',
		age: '',
		organizationType: '',
		municipality: '',
		role: '',
	});

	const handleRequestFormChange = (field: keyof FormData, value: string) => {
		setRequestFormData((prev) => ({ ...prev, [field]: value }));
		if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
	};

	const handleInputChange = (fieldId: string, value: any) => {
		setFormValues((prev) => ({ ...prev, [fieldId]: value }));
		if (errors[fieldId]) setErrors((prev) => ({ ...prev, [fieldId]: '' }));
	};

	useEffect(() => {
		const fetchData = async () => {
			try {
				setLoading(true);

				if (status === 'unauthenticated') {
					router.push('/login');
					return;
				}

				const formRes = await fetch(`/api/usuario/forms/${params.id}`);
				if (!formRes.ok) throw new Error('Formulario no encontrado');
				const formData = await formRes.json();
				setForm(formData);

				const initialFormValues: Record<string, any> = {};
				formData.fields.forEach((field: FormField) => {
					initialFormValues[field.id] = field.type === 'CHECKBOX' ? false : '';
				});
				setFormValues(initialFormValues);

				const basicUserData: FormData = {
					id: session?.user?.id || '',
					firstName: session?.user?.name?.split(' ')[0] || '',
					lastName: session?.user?.name?.split(' ').slice(1).join(' ') || '',
					email: session?.user?.email || '',
					phone: '',
					age: '',
					organizationType: '',
					municipality: '',
					role: session?.user?.role || '',
				};

				try {
					const certReqRes = await fetch(
						`/api/usuario/certification-requests/${formData.certificateId}`
					);
					if (certReqRes.ok) {
						const existingRequest = await certReqRes.json();
						const prefilledData: FormData = {
							id: session?.user?.id || '',
							firstName: existingRequest.firstName || session?.user?.name?.split(' ')[0] || '',
							lastName: existingRequest.lastName || session?.user?.name?.split(' ').slice(1).join(' ') || '',
							email: session?.user?.email || '',
							phone: existingRequest.phone || '',
							age: existingRequest.age?.toString() || '',
							organizationType: existingRequest.organizationType || '',
							municipality: existingRequest.municipality  || '',
							role: session?.user?.role || '',
						};
						setRequestFormData(prefilledData);
					} else {
						setRequestFormData(basicUserData);
					}
				} catch (certReqError) {
					console.log('No se encontraron datos previos');
					setRequestFormData(basicUserData);
				}

				try {
					const submissionRes = await fetch(
						`/api/client/forms/${params.id}/submissions/latest`
					);
					if (submissionRes.ok) {
						const latestSubmission = await submissionRes.json();
						const prefilledFormValues: Record<string, any> = {};

						latestSubmission.fields?.forEach((field: any) => {
							prefilledFormValues[field.fieldId] = field.value;
						});

						const combinedFormValues = {
							...initialFormValues,
							...prefilledFormValues,
						};
						setFormValues(combinedFormValues);
					}
				} catch (submissionError) {
					console.log(
						'No se encontraron submissions previas, usando valores iniciales'
					);
				}
			} catch (err: any) {
				console.error('Error fetchData:', err);
				setSnackbar({
					open: true,
					message: err.message || 'Error al cargar el formulario',
					severity: 'error',
				});
			} finally {
				setLoading(false);
			}
		};

		if (status === 'authenticated') fetchData();
	}, [params.id, status, router, session]);

	const validateAll = () => {
		const newErrors: Record<string, string> = {};
		let isValid = true;

		Object.entries(requestFormData).forEach(([key, value]) => {
			if (!value || value.trim() === '') {
				newErrors[key] = 'Este campo es requerido';
				isValid = false;
			}
			if (key === 'email' && value) {
				const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
				if (!emailRegex.test(value)) {
					newErrors[key] = 'Email inválido';
					isValid = false;
				}
			}
		});

		if (form) {
			form.fields.forEach((field) => {
				const value = formValues[field.id];
				if (field.required) {
					if (
						value === undefined ||
						value === null ||
						(typeof value === 'string' && value.trim() === '') ||
						(field.type === 'CHECKBOX' && !value)
					) {
						newErrors[field.id] = 'Este campo es requerido';
						isValid = false;
					}
				}
				if (field.type === 'EMAIL' && value) {
					const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
					if (!emailRegex.test(value)) {
						newErrors[field.id] = 'Email inválido';
						isValid = false;
					}
				}
			});
		}

		setErrors(newErrors);
		return isValid;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!validateAll()) return;

		try {
			setSubmitting(true);

			if (!requestFormData.id)
				throw new Error('No se encontró usuario a actualizar');

			const userRes = await fetch(`/api/admin/users/${requestFormData.id}`, {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: `${requestFormData.firstName} ${requestFormData.lastName}`,
					email: requestFormData.email,
					role: requestFormData.role,
				}),
			});

			const userResText = await userRes.text();
			console.log('User update response:', userRes.status, userResText);

			if (!userRes.ok)
				throw new Error(`Error al actualizar usuario: ${userResText}`);

			const { user } = JSON.parse(userResText);

			const formRes = await fetch(
				`/api/usuario/update-certificate/${params.id}`,
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						formData: formValues,
						userId: user.id,
						requestData: requestFormData,
					}),
				}
			);

			const formResText = await formRes.text();
			console.log('Form submission response:', formRes.status, formResText);

			if (!formRes.ok)
				throw new Error(`Error al enviar formulario dinámico: ${formResText}`);

			setSnackbar({
				open: true,
				message: 'Usuario y formulario actualizados correctamente',
				severity: 'success',
			});

			setTimeout(() => router.push('/client'), 2000);
		} catch (err: any) {
			console.error('handleSubmit error:', err);
			setSnackbar({
				open: true,
				message: err.message || 'Error al enviar el formulario',
				severity: 'error',
			});
		} finally {
			setSubmitting(false);
		}
	};

	const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

	if (loading)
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

	return (
		<DashboardLayout title={`Formulario: ${form?.title || ''}`}>
			<Paper sx={{ p: 4, borderRadius: 4, mb: 4 }}>
				<Typography
					variant='h4'
					gutterBottom
					textAlign='center'
					color='primary.main'
				>
					Solicitud de Certificación
				</Typography>

				<UpdateForm
					formData={requestFormData}
					onChange={handleRequestFormChange}
				/>

				{form?.description && (
					<Typography variant='body1' paragraph>
						{form.description}
					</Typography>
				)}

				{form?.certificate && (
					<Alert severity='info' sx={{ my: 2 }}>
						Este formulario está asociado al certificado{' '}
						<strong>{form.certificate.name}</strong>. Al completarlo, se
						generará un certificado para usted.
					</Alert>
				)}

				<Box component='form' onSubmit={handleSubmit}>
					<Grid container spacing={3} mt={2}>
						{form?.fields.map((field) => (
							<Grid
								item
								xs={12}
								sm={field.type === 'TEXTAREA' ? 12 : 6}
								key={field.id}
							>
								{['TEXT', 'EMAIL', 'NUMBER', 'DATE', 'TEXTAREA'].includes(
									field.type
								) && (
									<TextField
										label={field.label}
										fullWidth
										type={
											field.type === 'NUMBER'
												? 'number'
												: field.type === 'DATE'
													? 'date'
													: 'text'
										}
										value={formValues[field.id] || ''}
										onChange={(e) =>
											handleInputChange(field.id, e.target.value)
										}
										placeholder={field.placeholder}
										required={field.required}
										error={!!errors[field.id]}
										helperText={errors[field.id]}
										multiline={field.type === 'TEXTAREA'}
										rows={field.type === 'TEXTAREA' ? 4 : undefined}
										InputLabelProps={
											field.type === 'DATE' ? { shrink: true } : undefined
										}
									/>
								)}
								{field.type === 'SELECT' && field.options && (
									<FormControl
										fullWidth
										error={!!errors[field.id]}
										required={field.required}
									>
										<InputLabel>{field.label}</InputLabel>
										<Select
											value={formValues[field.id] || ''}
											onChange={(e) =>
												handleInputChange(field.id, e.target.value)
											}
										>
											{field.options.map((opt) => (
												<MenuItem key={opt} value={opt}>
													{opt}
												</MenuItem>
											))}
										</Select>
										{errors[field.id] && (
											<FormHelperText>{errors[field.id]}</FormHelperText>
										)}
									</FormControl>
								)}
								{field.type === 'CHECKBOX' && (
									<FormControl
										fullWidth
										error={!!errors[field.id]}
										required={field.required}
									>
										<FormControlLabel
											control={
												<Checkbox
													checked={!!formValues[field.id]}
													onChange={(e) =>
														handleInputChange(field.id, e.target.checked)
													}
												/>
											}
											label={field.label}
										/>
										{errors[field.id] && (
											<FormHelperText>{errors[field.id]}</FormHelperText>
										)}
									</FormControl>
								)}
							</Grid>
						))}
					</Grid>

					<Divider sx={{ my: 3 }} />

					<Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
						<Button
							type='submit'
							variant='contained'
							color='primary'
							startIcon={<SendIcon />}
							disabled={submitting}
						>
							{submitting ? 'Enviando...' : 'Enviar Formularios'}
						</Button>
					</Box>
				</Box>

				<Snackbar
					open={snackbar.open}
					autoHideDuration={6000}
					onClose={handleCloseSnackbar}
					anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
				>
					<Alert
						onClose={handleCloseSnackbar}
						severity={snackbar.severity}
						sx={{ width: '100%' }}
					>
						{snackbar.message}
					</Alert>
				</Snackbar>
			</Paper>
		</DashboardLayout>
	);
}
