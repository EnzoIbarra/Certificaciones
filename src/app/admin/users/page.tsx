'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import DashboardLayout from '@/components/common/DashboardLayout';
import { generateUserListPDF, downloadUserListPDF } from '@/utils/userListPDF';
import {
	Box,
	Typography,
	Button,
	Paper,
	Table,
	TableBody,
	TableCell,
	TableContainer,
	TableHead,
	TableRow,
	Chip,
	IconButton,
	Alert,
	CircularProgress,
	Tooltip,
	TextField,
	Select,
	MenuItem,
	FormControl,
	InputLabel,
	Slider,
	Grid,
	Accordion,
	AccordionSummary,
	AccordionDetails,
} from '@mui/material';
import {
	Add as AddIcon,
	Edit as EditIcon,
	Delete as DeleteIcon,
	Refresh as RefreshIcon,
	GetApp as DownloadIcon,
	ExpandMore as ExpandMoreIcon,
	FilterList as FilterIcon,
} from '@mui/icons-material';

interface User {
	id: string;
	name: string;
	email: string;
	role: string;
	createdAt: string;
	updatedAt: string;
	firstName: string;
	lastName: string;
	age: number;
	municipality: string;
	organizationType: string;
}

interface Filters {
	firstName: string;
	lastName: string;
	ageRange: [number, number];
	municipality: string;
	organizationType: string;
}

function a11yProps(index: number) {
	return {
		id: `users-tab-${index}`,
		'aria-controls': `users-tabpanel-${index}`,
	};
}

export default function UsersPage() {
	const { data: session, status } = useSession();
	const router = useRouter();
	const [users, setUsers] = useState<User[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');
	const [deleteSuccess, setDeleteSuccess] = useState('');
	const [downloadingPDF, setDownloadingPDF] = useState(false);

	const [filters, setFilters] = useState<Filters>({
		firstName: '',
		lastName: '',
		ageRange: [18, 80],
		municipality: '',
		organizationType: '',
	});

	const getFilteredUsers = () => {
		return users.filter((user) => {
			const matchesFirstName =
				!filters.firstName ||
				(user.firstName &&
					user.firstName
						.toLowerCase()
						.includes(filters.firstName.toLowerCase()));

			const matchesLastName =
				!filters.lastName ||
				(user.lastName &&
					user.lastName.toLowerCase().includes(filters.lastName.toLowerCase()));

			const matchesAge =
				!user.age ||
				(user.age >= filters.ageRange[0] && user.age <= filters.ageRange[1]);

			const matchesMunicipality =
				!filters.municipality ||
				(user.municipality &&
					user.municipality
						.toLowerCase()
						.includes(filters.municipality.toLowerCase()));

			const matchesOrgType =
				!filters.organizationType ||
				user.organizationType === filters.organizationType;

			return (
				matchesFirstName &&
				matchesLastName &&
				matchesAge &&
				matchesMunicipality &&
				matchesOrgType
			);
		});
	};
	const clearFilters = () => {
		setFilters({
			firstName: '',
			lastName: '',
			ageRange: [18, 80],
			municipality: '',
			organizationType: '',
		});
	};
	const fetchUsers = async () => {
		try {
			setLoading(true);
			setError('');
			const response = await fetch('/api/admin/users');

			if (!response.ok) {
				throw new Error('Error al cargar usuarios');
			}

			const data = await response.json();
			setUsers(data);
		} catch (err: any) {
			setError('Error al cargar usuarios: ' + err.message);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		if (status === 'unauthenticated') {
			router.push('/login');
			return;
		}

		if (session?.user && (session.user as any).role !== 'ADMIN') {
			router.push('/dashboard');
			return;
		}

		if (session?.user) {
			fetchUsers();
		}
	}, [session, status, router]);

	const handleDeleteUser = async (userId: string) => {
		if (
			!confirm(
				'¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.'
			)
		) {
			return;
		}

		try {
			const response = await fetch(`/api/admin/users/${userId}`, {
				method: 'DELETE',
			});

			if (!response.ok) {
				throw new Error('Error al eliminar usuario');
			}

			setDeleteSuccess('Usuario eliminado exitosamente');
			fetchUsers();

			setTimeout(() => {
				setDeleteSuccess('');
			}, 3000);
		} catch (err: any) {
			setError('Error al eliminar usuario: ' + err.message);
		}
	};

	const handleDownloadPDF = async () => {
		try {
			setDownloadingPDF(true);
			const filteredUsers = getFilteredUsers();

			if (filteredUsers.length === 0) {
				setError(
					'No hay usuarios que coincidan con los filtros para descargar'
				);
				return;
			}

			const pdfBlob = await generateUserListPDF(filteredUsers, 'CLIENT');
			downloadUserListPDF(pdfBlob, 'CLIENT');
		} catch (err: any) {
			setError('Error al generar PDF: ' + err.message);
		} finally {
			setDownloadingPDF(false);
		}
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

	const filteredUsers = getFilteredUsers();

	return (
		<DashboardLayout title='Gestión de Usuarios'>
			<Box
				sx={{
					mb: 4,
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
				}}
			>
				<div>
					<Typography variant='h4' component='h1' gutterBottom>
						Usuarios
					</Typography>
					<Typography variant='body1' color='text.secondary'>
						Administra los usuarios del sistema ({filteredUsers.length}{' '}
						usuarios)
					</Typography>
				</div>
				<Box>
					<Button
						variant='outlined'
						startIcon={<DownloadIcon />}
						onClick={handleDownloadPDF}
						disabled={downloadingPDF || filteredUsers.length === 0}
						sx={{ mr: 1 }}
					>
						{downloadingPDF ? <CircularProgress size={16} /> : 'Descargar PDF'}
					</Button>

					<Button
						variant='outlined'
						startIcon={<RefreshIcon />}
						onClick={fetchUsers}
						sx={{ mr: 1 }}
					>
						Actualizar
					</Button>

					<Button
						variant='contained'
						startIcon={<AddIcon />}
						component={Link}
						href='/admin/users/new'
					>
						Nuevo Usuario
					</Button>
				</Box>
			</Box>

			{error && (
				<Alert severity='error' sx={{ mb: 3 }}>
					{error}
				</Alert>
			)}

			{deleteSuccess && (
				<Alert severity='success' sx={{ mb: 3 }}>
					{deleteSuccess}
				</Alert>
			)}

			<Paper sx={{ mb: 3 }}>
				<Accordion>
					<AccordionSummary expandIcon={<ExpandMoreIcon />}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
							<FilterIcon />
							<Typography variant='h6'>Filtros de búsqueda</Typography>
							{(filters.firstName ||
								filters.lastName ||
								filters.municipality ||
								filters.organizationType ||
								filters.ageRange[0] !== 18 ||
								filters.ageRange[1] !== 80) && (
								<Chip
									label={`${filteredUsers.length} resultados`}
									size='small'
									color='primary'
								/>
							)}
						</Box>
					</AccordionSummary>
					<AccordionDetails>
						<Grid container spacing={3}>
							<Grid item xs={12} sm={6} md={3}>
								<TextField
									fullWidth
									label='Nombre'
									variant='outlined'
									value={filters.firstName}
									onChange={(e) =>
										setFilters({ ...filters, firstName: e.target.value })
									}
									placeholder='Buscar por nombre...'
								/>
							</Grid>
							<Grid item xs={12} sm={6} md={3}>
								<TextField
									fullWidth
									label='Apellido'
									variant='outlined'
									value={filters.lastName}
									onChange={(e) =>
										setFilters({ ...filters, lastName: e.target.value })
									}
									placeholder='Buscar por apellido...'
								/>
							</Grid>
							<Grid item xs={12} sm={6} md={3}>
								<TextField
									fullWidth
									label='Municipio'
									variant='outlined'
									value={filters.municipality}
									onChange={(e) =>
										setFilters({ ...filters, municipality: e.target.value })
									}
									placeholder='Buscar por municipio...'
								/>
							</Grid>
							<Grid item xs={12} sm={6} md={3}>
								<FormControl fullWidth>
									<InputLabel>Tipo de Organización</InputLabel>
									<Select
										value={filters.organizationType}
										label='Tipo de Organización'
										onChange={(e) =>
											setFilters({
												...filters,
												organizationType: e.target.value,
											})
										}
									>
										<MenuItem value=''>Todos</MenuItem>
										<MenuItem value='UNIVERSIDAD'>Universidad</MenuItem>
										<MenuItem value='ONG'>ONG</MenuItem>
										<MenuItem value='SINDICATO'>Sindicato</MenuItem>
									</Select>
								</FormControl>
							</Grid>
							<Grid item xs={12} md={6}>
								<Typography gutterBottom>
									Rango de Edad: {filters.ageRange[0]} - {filters.ageRange[1]}{' '}
									años
								</Typography>
								<Slider
									value={filters.ageRange}
									onChange={(_, newValue) =>
										setFilters({
											...filters,
											ageRange: newValue as [number, number],
										})
									}
									valueLabelDisplay='auto'
									min={18}
									max={80}
									sx={{ mt: 1 }}
								/>
							</Grid>
							<Grid
								item
								xs={12}
								md={6}
								sx={{ display: 'flex', alignItems: 'center', gap: 2 }}
							>
								<Button variant='outlined' onClick={clearFilters}>
									Limpiar Filtros
								</Button>
								<Typography variant='body2' color='text.secondary'>
									Mostrando {filteredUsers.length} de {users.length} usuarios
								</Typography>
							</Grid>
						</Grid>
					</AccordionDetails>
				</Accordion>
			</Paper>

			<Paper elevation={3} sx={{ width: '100%', overflow: 'hidden' }}>
				<TableContainer sx={{ maxHeight: 'calc(100vh - 350px)' }}>
					<Table stickyHeader>
						<TableHead>
							<TableRow>
								<TableCell>Nombre</TableCell>
								<TableCell>Apellido</TableCell>
								<TableCell>Email</TableCell>
								<TableCell>Edad</TableCell>
								<TableCell>Municipio</TableCell>
								<TableCell>Organización</TableCell>
								<TableCell>Rol</TableCell>
								<TableCell align='center'>Acciones</TableCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{filteredUsers.length === 0 ? (
								<TableRow>
									<TableCell colSpan={8} align='center'>
										{users.length === 0
											? 'No hay usuarios registrados'
											: 'No hay usuarios que coincidan con los filtros'}
									</TableCell>
								</TableRow>
							) : (
								filteredUsers.map((user) => (
									<TableRow key={user.id} hover>
										<TableCell>{user.firstName || '-'}</TableCell>
										<TableCell>{user.lastName || '-'}</TableCell>
										<TableCell>{user.email}</TableCell>
										<TableCell>{user.age || '-'}</TableCell>
										<TableCell>{user.municipality || '-'}</TableCell>
										<TableCell>
											<Chip
												label={user.organizationType || 'No especificado'}
												size='small'
												variant='outlined'
											/>
										</TableCell>
										<TableCell>
											<Chip
												label={
													user.role === 'ADMIN' ? 'Administrador' : 'Cliente'
												}
												color={user.role === 'ADMIN' ? 'primary' : 'default'}
												size='small'
											/>
										</TableCell>
										<TableCell align='center'>
											<Tooltip title='Editar usuario'>
												<IconButton
													color='primary'
													component={Link}
													href={`/admin/users/edit/${user.id}`}
												>
													<EditIcon />
												</IconButton>
											</Tooltip>
											<Tooltip title='Eliminar usuario'>
												<IconButton
													color='error'
													onClick={() => handleDeleteUser(user.id)}
												>
													<DeleteIcon />
												</IconButton>
											</Tooltip>
										</TableCell>
									</TableRow>
								))
							)}
						</TableBody>
					</Table>
				</TableContainer>
			</Paper>
		</DashboardLayout>
	);
}
