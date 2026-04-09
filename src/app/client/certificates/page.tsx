'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import { 
  Box, 
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton
} from '@mui/material'
import DownloadIcon from '@mui/icons-material/Download'
import VisibilityIcon from '@mui/icons-material/Visibility'
import Link from 'next/link'

interface Certificate {
  id: string
  certificateId: string
  certificate: {
    name: string
  }
  status: 'PENDING' | 'ISSUED' | 'REJECTED'
  createdAt: string
  issuedAt: string
  recipientName: string
  recipientEmail: string
  pdfUrl: string | null
}

export default function ClientCertificates() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.role !== 'CLIENT') {
      router.push('/admin')
    }
  }, [session, status, router])

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const response = await fetch('/api/client/certificates')
        const data = await response.json()
        setCertificates(data)
      } catch (error: any) {
        console.error('Error fetching certificates:', error)
        setError(error.message || 'Error al cargar los certificados')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.role === 'CLIENT') {
      fetchCertificates()
    }
  }, [session])

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'ISSUED':
        return <Chip label="Emitido" color="success" size="small" />
      case 'PENDING':
        return <Chip label="Pendiente" color="warning" size="small" />
      case 'REJECTED':
        return <Chip label="Rechazado" color="error" size="small" />
      default:
        return <Chip label={status} size="small" />
    }
  }

  if (status === 'loading' || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <DashboardLayout title="Mis Certificados">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1">
          Mis Certificados
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Visualice y descargue sus certificados emitidos
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {certificates.length === 0 ? (
        <Alert severity="info">
          No tiene certificados emitidos. Complete los formularios disponibles para generar certificados.
        </Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Certificado</TableCell>
                <TableCell>Fecha de emisión</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {certificates.map((cert) => (
                <TableRow key={cert.id}>
                  <TableCell>{cert.certificate.name}</TableCell>
                  <TableCell>
                    {new Date(cert.issuedAt).toLocaleDateString() }
                  </TableCell>
                  <TableCell>
                    <IconButton 
                      component={Link}
                      href={`/client/certificates/${cert.id}`}
                      title="Ver detalles"
                    >
                      <VisibilityIcon />
                    </IconButton>
                    {cert.status === 'ISSUED' && cert.pdfUrl && (
                      <IconButton 
                        component="a"
                        href={cert.pdfUrl}
                        download
                        title="Descargar PDF"
                      >
                        <DownloadIcon />
                      </IconButton>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
        <Button 
          component={Link}
          href="/client/forms"
          variant="contained"
          color="primary"
        >
          Ver Formularios Disponibles
        </Button>
      </Box> */}
    </DashboardLayout>
  )
}
