import jsPDF from 'jspdf';
import { prisma } from '@/lib/prisma';

interface Element {
  id: string;
  type: 'TEXT' | 'IMAGE' | 'VARIABLE' | 'QR';
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  fontSize?: number;
  fontFamily?: string;
  fontColor?: string;
  isVariable: boolean;
  variableName?: string;
  qrUrl?: string;
}

/**
 * Generates a PDF certificate based on certificate ID and form data
 * @param certificateId The ID of the certificate template
 * @param formData Form data to populate dynamic fields
 * @param issuedCertificateId Optional ID of the issued certificate for QR codes
 * @returns Promise with the URL of the saved PDF
 */
export async function generatePDF(certificateId: string, formData: Record<string, string>, issuedCertificateId?: string): Promise<string> {
  const certificate = await prisma.certificate.findUnique({
    where: { id: certificateId },
    include: { elements: true }
  });

  if (!certificate) {
    throw new Error('Certificate not found');
  }

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [certificate.width, certificate.height]
  });
  
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  
  if (certificate.background) {
    try {
      const imageData = await loadImageAsBase64(certificate.background);
      pdf.addImage(imageData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
    } catch (error) {
      console.error('Error loading certificate background image:', error);
    }
  }
  
  for (const element of certificate.elements) {
    if (element.fontFamily) {
      pdf.setFont(element.fontFamily || 'helvetica');
    }
    
    if (element.fontSize) {
      pdf.setFontSize(element.fontSize);
    }
    
    if (element.fontColor) {
      const hex = element.fontColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      pdf.setTextColor(r, g, b);
    } else {
      pdf.setTextColor(0, 0, 0);
    }
    
    if (element.type === 'TEXT') {
      pdf.text(element.content || '', element.x, element.y);
    } else if (element.type === 'VARIABLE' && element.variableName) {
      const value = formData[element.variableName] || '';
      pdf.text(value.toString(), element.x, element.y);
    } else if (element.type === 'IMAGE' && element.content) {
      try {
        const imageData = await loadImageAsBase64(element.content);
        pdf.addImage(imageData, 'PNG', element.x, element.y, element.width, element.height);
      } catch (error) {
        console.error('Error adding image element to PDF:', error);
      }
    } else if (element.type === 'QR') {
      try {
        let qrUrl = (element as any).qrUrl || element.content || '';
        
        if (issuedCertificateId && qrUrl.includes('{CERTIFICATE_ID}')) {
          qrUrl = qrUrl.replace('{CERTIFICATE_ID}', issuedCertificateId);
        }
        
        const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${element.width}x${element.height}&data=${encodeURIComponent(qrUrl)}`;
        const qrImageData = await loadImageAsBase64(qrImageUrl);
        pdf.addImage(qrImageData, 'PNG', element.x, element.y, element.width, element.height);
      } catch (error) {
        console.error('Error adding QR element to PDF:', error);
        pdf.setFontSize(8);
        pdf.text(`QR: ${(element as any).qrUrl || element.content || ''}`, element.x, element.y);
      }
    }
  }
  
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);
  const displayId = issuedCertificateId || certificateId;
  pdf.text(`Certificate ID: ${displayId}`, pdfWidth - 10, pdfHeight - 5, {
    align: 'right'
  });
  
  const timestamp = Date.now();
  const filename = `certificate_${certificateId}_${timestamp}.pdf`;
  
  const pdfBlob = pdf.output('blob');
  const pdfBuffer = await blobToBuffer(pdfBlob);
  
  const { uploadFile } = await import('./fileStorage');
  const pdfUrl = await uploadFile(pdfBuffer, filename, 'certificates');
  
  return pdfUrl;
}

/**
 * Loads an image from a URL and converts it to base64
 * @param url Image URL
 * @returns Promise with base64 encoded image
 */
async function loadImageAsBase64(url: string): Promise<string> {
  if (url.startsWith('data:')) {
    return url;
  }
  
  try {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');
    const mimeType = response.headers.get('content-type') || 'image/jpeg';
    return `data:${mimeType};base64,${base64}`;
  } catch (error) {
    console.error('Error loading image:', error);
    throw new Error(`Failed to load image from URL: ${url}`);
  }
}

/**
 * Converts a Blob to Buffer
 * @param blob The blob to convert
 * @returns Promise with the buffer
 */
async function blobToBuffer(blob: Blob): Promise<Buffer> {
  const arrayBuffer = await blob.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
