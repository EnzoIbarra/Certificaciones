'use client'

import { useState, useRef, useEffect } from 'react'
import { 
  Box, 
  Button, 
  CircularProgress, 
  Typography, 
  Paper,
  Alert,
  Snackbar
} from '@mui/material'
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf'
import DownloadIcon from '@mui/icons-material/Download'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'

interface CertificateElement {
  id: string
  type: string
  x: number
  y: number
  width: number
  height: number
  content: string
  fontSize?: number
  fontFamily?: string
  fontColor?: string
  fontWeight?: string
  fontStyle?: string
  textDecoration?: string
  field?: string
}

interface CertificatePDFGeneratorProps {
  certificateId: string
  issuanceId: string
  imageUrl: string | null
  elements: CertificateElement[]
  formData: Record<string, any>
  recipientName: string
  onPDFGenerated?: (pdfUrl: string) => void
}

export default function CertificatePDFGenerator({
  certificateId,
  issuanceId,
  imageUrl,
  elements,
  formData,
  recipientName,
  onPDFGenerated
}: CertificatePDFGeneratorProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const certificateRef = useRef<HTMLDivElement>(null)

  const getElementValue = (element: CertificateElement) => {
    if (element.type === 'text') {
      return element.content
    } else if (element.type === 'dynamic' && element.field) {
      return formData[element.field] || 'N/A'
    }
    return ''
  }

  const generatePDF = async () => {
    if (!certificateRef.current) return
    
    try {
      setLoading(true)
      setError(null)
      
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        logging: false
      })
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0)
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      })
      
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight)
      
      pdf.setFontSize(8)
      pdf.setTextColor(100, 100, 100)
      pdf.text(`Certificate ID: ${issuanceId}`, pdfWidth - 10, pdfHeight - 5, {
        align: 'right'
      })
      
      const pdfBase64 = pdf.output('datauristring')
      
      const response = await fetch(`/api/admin/certificates/${issuanceId}/generate-pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ pdfBase64 }),
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.message || 'Error al guardar el PDF')
      }
      
      setPdfUrl(data.pdfUrl)
      setSuccess('PDF generado correctamente')
      
      if (onPDFGenerated) {
        onPDFGenerated(data.pdfUrl)
      }
    } catch (err: any) {
      console.error('Error generating PDF:', err)
      setError(err.message || 'Error al generar el PDF')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank')
    }
  }

  return (
    <Box sx={{ mt: 3 }}>
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Generación de PDF
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Genere el PDF del certificado para su almacenamiento y distribución. 
            Una vez generado, el certificado se marcará como emitido.
          </Typography>
        </Box>
        
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PictureAsPdfIcon />}
            onClick={generatePDF}
            disabled={loading || !!pdfUrl}
          >
            {loading ? <CircularProgress size={24} /> : 'Generar PDF'}
          </Button>
          
          {pdfUrl && (
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={handleDownload}
            >
              Descargar PDF
            </Button>
          )}
        </Box>
      </Paper>
      
      <Box 
        ref={certificateRef}
        sx={{ 
          position: 'fixed',
          left: '-9999px',
          top: '-9999px',
          width: '842px',
          height: '595px',
          backgroundColor: '#ffffff',
          overflow: 'hidden'
        }}
      >
        {imageUrl && (
          <Box
            component="img"
            src={imageUrl}
            alt="Certificate background"
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain'
            }}
          />
        )}
        
        {elements.map((element) => (
          <Box
            key={element.id}
            sx={{
              position: 'absolute',
              left: `${element.x}%`,
              top: `${element.y}%`,
              width: `${element.width}%`,
              height: `${element.height}%`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              fontSize: element.fontSize ? `${element.fontSize}px` : 'inherit',
              fontFamily: element.fontFamily || 'inherit',
              color: element.fontColor || 'inherit',
              fontWeight: element.fontWeight || 'inherit',
              fontStyle: element.fontStyle || 'inherit',
              textDecoration: element.textDecoration || 'inherit',
            }}
          >
            {element.type === 'image' ? (
              <Box
                component="img"
                src={element.content}
                alt="Certificate element"
                sx={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                }}
              />
            ) : (
              <Typography
                variant="body1"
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
      
      <Snackbar 
        open={!!error} 
        autoHideDuration={6000} 
        onClose={() => setError(null)}
      >
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
      
      <Snackbar 
        open={!!success} 
        autoHideDuration={6000} 
        onClose={() => setSuccess(null)}
      >
        <Alert severity="success" onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      </Snackbar>
    </Box>
  )
}
