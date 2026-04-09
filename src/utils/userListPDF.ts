import jsPDF from 'jspdf';

interface UserForPDF {
	id: string;
	name: string;
	email: string;
	role: string;
	createdAt: string;
	firstName: string;
	lastName: string;
	age: number;
	municipality: string;
	organizationType: string;
}

interface AppliedFilters {
	firstName?: string;
	lastName?: string;
	ageRange?: [number, number];
	municipality?: string;
	organizationType?: string;
}

/**
 * Generates a PDF with a list of users
 * @param users Array of users to include in the PDF
 * @param userType Type of users ('ADMIN' or 'CLIENT') for the title
 * @returns Promise with the PDF blob
 */
export async function generateUserListPDF(
	users: UserForPDF[],
	userType: 'ADMIN' | 'CLIENT',
	appliedFilters?: AppliedFilters
): Promise<Blob> {
	const pdf = new jsPDF({
		orientation: 'landscape',
		unit: 'pt',
		format: 'a4',
	});

	const pageWidth = pdf.internal.pageSize.getWidth();
	const pageHeight = pdf.internal.pageSize.getHeight();
	const margin = 40;
	const contentWidth = pageWidth - margin * 2;

	const primaryColor: [number, number, number] = [33, 150, 243];
	const grayColor: [number, number, number] = [100, 100, 100];
	const lightGrayColor: [number, number, number] = [240, 240, 240];
	const filterColor: [number, number, number] = [76, 175, 80];

	let currentY = margin;

	pdf.setFontSize(20);
	pdf.setFont('helvetica', 'bold');
	pdf.setTextColor(...primaryColor);
	const title = 'Lista de Usuarios del Sistema';
	pdf.text(title, margin, currentY);
	currentY += 35;

	pdf.setFontSize(11);
	pdf.setFont('helvetica', 'normal');
	pdf.setTextColor(...grayColor);
	const currentDate = new Date().toLocaleDateString('es-ES', {
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});
	pdf.text(`Generado el: ${currentDate}`, margin, currentY);
	pdf.text(
		`Total de usuarios: ${users.length}`,
		pageWidth - margin - 120,
		currentY
	);
	currentY += 25;

	if (appliedFilters && hasActiveFilters(appliedFilters)) {
		pdf.setFontSize(10);
		pdf.setFont('helvetica', 'bold');
		pdf.setTextColor(...filterColor);
		pdf.text('Filtros aplicados:', margin, currentY);
		currentY += 15;

		pdf.setFont('helvetica', 'normal');
		pdf.setFontSize(9);
		pdf.setTextColor(...grayColor);

		const filterTexts = getFilterTexts(appliedFilters);
		filterTexts.forEach((filterText) => {
			pdf.text(`• ${filterText}`, margin + 10, currentY);
			currentY += 12;
		});
		currentY += 10;
	}

	const tableStartY = currentY;
	const rowHeight = 29;
	const columns = [
		{ title: 'Nombre', width: contentWidth * 0.12, x: margin },
		{
			title: 'Apellido',
			width: contentWidth * 0.12,
			x: margin + contentWidth * 0.12,
		},
		{
			title: 'Email',
			width: contentWidth * 0.22,
			x: margin + contentWidth * 0.24,
		},
		{
			title: 'Edad',
			width: contentWidth * 0.07,
			x: margin + contentWidth * 0.46,
		},
		{
			title: 'Municipio',
			width: contentWidth * 0.13,
			x: margin + contentWidth * 0.53,
		},
		{
			title: 'Organización',
			width: contentWidth * 0.12,
			x: margin + contentWidth * 0.66,
		},
		{
			title: 'Rol',
			width: contentWidth * 0.11,
			x: margin + contentWidth * 0.78,
		},
		{
			title: 'Registro',
			width: contentWidth * 0.11,
			x: margin + contentWidth * 0.89,
		},
	];

	pdf.setFillColor(...lightGrayColor);
	pdf.rect(margin, currentY - 3, contentWidth, rowHeight, 'F');

	pdf.setFontSize(12);
	pdf.setFont('helvetica', 'bold');
	pdf.setTextColor(0, 0, 0);

	columns.forEach((col) => {
		pdf.text(col.title, col.x + 3, currentY + 10);
	});

	currentY += rowHeight;

	pdf.setFont('helvetica', 'normal');
	pdf.setFontSize(11);

	users.forEach((user, index) => {
		if (currentY + rowHeight > pageHeight - margin) {
			pdf.addPage();
			currentY = margin;

			pdf.setFillColor(...lightGrayColor);
			pdf.rect(margin, currentY - 5, contentWidth, rowHeight, 'F');

			pdf.setFontSize(9);
			pdf.setFont('helvetica', 'bold');
			pdf.setTextColor(0, 0, 0);

			columns.forEach((col) => {
				pdf.text(col.title, col.x + 3, currentY + 10);
			});

			currentY += rowHeight;
			pdf.setFont('helvetica', 'normal');
			pdf.setFontSize(8);
		}

		if (index % 2 === 0) {
			pdf.setFillColor(250, 250, 250);
			pdf.rect(margin, currentY - 3, contentWidth, rowHeight, 'F');
		}

		pdf.setDrawColor(200, 200, 200);
		pdf.setLineWidth(0.3);
		pdf.rect(margin, currentY - 3, contentWidth, rowHeight, 'S');

		const userData = [
			user.firstName || '-',
			user.lastName || '-',
			user.email,
			user.age ? user.age.toString() : '-',
			user.municipality || '-',
			getOrganizationTypeLabel(user.organizationType) || '-',
			user.role === 'ADMIN' ? 'Administrador' : 'Cliente',
			new Date(user.createdAt).toLocaleDateString('es-ES', {
				day: '2-digit',
				month: '2-digit',
				year: 'numeric',
			}),
		];

		columns.forEach((col, colIndex) => {
			const text = userData[colIndex];
			const maxWidth = col.width - 6;

			const splitText = pdf.splitTextToSize(text, maxWidth);
			const textToShow =
				splitText.length > 1 ? splitText[0] + '...' : splitText[0];

			pdf.text(textToShow, col.x + 3, currentY + 10);
		});

		currentY += rowHeight;
	});

	const totalPages = pdf.internal.pages.length - 1;
	for (let i = 1; i <= totalPages; i++) {
		pdf.setPage(i);
		pdf.setFontSize(7);
		pdf.setTextColor(...grayColor);
		pdf.text(
			`Sistema de Certificación IRAM - Página ${i} de ${totalPages}`,
			margin,
			pageHeight - 15
		);
		pdf.text(
			`${userType === 'ADMIN' ? 'Administradores' : 'Usuarios'} - ${users.length} registros`,
			pageWidth - margin - 100,
			pageHeight - 15
		);
	}

	return pdf.output('blob');
}

function hasActiveFilters(filters: AppliedFilters): boolean {
	return !!(
		filters.firstName ||
		filters.lastName ||
		filters.municipality ||
		filters.organizationType ||
		(filters.ageRange &&
			(filters.ageRange[0] !== 18 || filters.ageRange[1] !== 80))
	);
}

function getFilterTexts(filters: AppliedFilters): string[] {
	const texts: string[] = [];

	if (filters.firstName) {
		texts.push(`Nombre: "${filters.firstName}"`);
	}
	if (filters.lastName) {
		texts.push(`Apellido: "${filters.lastName}"`);
	}
	if (filters.municipality) {
		texts.push(`Municipio: "${filters.municipality}"`);
	}
	if (filters.organizationType) {
		texts.push(
			`Organización: ${getOrganizationTypeLabel(filters.organizationType)}`
		);
	}
	if (
		filters.ageRange &&
		(filters.ageRange[0] !== 18 || filters.ageRange[1] !== 80)
	) {
		texts.push(`Edad: ${filters.ageRange[0]} - ${filters.ageRange[1]} años`);
	}

	return texts;
}

function getOrganizationTypeLabel(type: string): string {
	switch (type) {
		case 'UNIVERSIDAD':
			return 'Universidad';
		case 'ONG':
			return 'ONG';
		case 'SINDICATO':
			return 'Sindicato';
		default:
			return type || 'N/A';
	}
}

/**
 * Downloads the PDF file
 * @param blob PDF blob
 * @param userType Type of users for filename
 */
export function downloadUserListPDF(
	blob: Blob,
	userType: 'ADMIN' | 'CLIENT'
): void {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;

	const timestamp = new Date().toISOString().split('T')[0];
	const filename =
		userType === 'ADMIN'
			? `administradores_${timestamp}.pdf`
			: `usuarios_${timestamp}.pdf`;

	link.download = filename;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
