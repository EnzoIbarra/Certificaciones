'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import CertificateEditor from '@/components/client/CertificateEditor'
import { 
  Box, 
  Typography, 
  Paper,
  Button,
  Grid,
  CircularProgress,
  Alert,
  Divider
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import EditIcon from '@mui/icons-material/Edit'

interface Element {
  id?: string
  type: 'TEXT' | 'IMAGE' | 'VARIABLE'
  x: number
  y: number
  width: number
  height: number
  content?: string
  fontSize?: number
  fontFamily?: string
  fontColor?: string
  isVariable: boolean
  variableName?: string
}

interface Certificate {
  id: string
  name: string
  description?: string
  background?: string
  width: number
  height: number
  elements: Element[]
  createdAt: string
  updatedAt: string
}

export default function ViewTemplatePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const templateId = params.id as string
  
  const [certificate, setCertificate] = useState<Certificate | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchTemplate = async () => {
      if (!session?.user?.id) return

      try {
        setLoading(true)
        const response = await fetch(`/api/admin/templates/${templateId}`)
        
        if (!response.ok) {
          throw new Error('Error al cargar la plantilla')
        }
        
        const data = await response.json()
        setCertificate(data)
        setError(null)
      } catch (err: any) {
        console.error('Error fetching template:', err)
        setError(err.message || 'Error al cargar la plantilla')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.id) {
      fetchTemplate()
    }
  }, [session, templateId])

  const handleBack = () => {
    router.push('/admin/templates')
  }

  const handleEdit = () => {
    router.push(`/admin/templates/edit/${templateId}`)
  }

  if (status === 'loading' || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (session?.user?.role !== 'ADMIN') {
    return (
      <DashboardLayout title="Acceso Denegado">
        <Box sx={{ p: 3 }}>
          <Alert severity="error">
            No tienes permiso para acceder a esta página.
          </Alert>
        </Box>
      </DashboardLayout>
    )
  }

  if (!certificate) {
    return (
      <DashboardLayout title="Plantilla no encontrada">
        <Box sx={{ p: 3 }}>
          <Alert severity="error">
            La plantilla no existe o no se pudo cargar.
          </Alert>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handleBack}
            sx={{ mt: 2 }}
          >
            Volver a la lista
          </Button>
        </Box>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Ver Plantilla">
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Button
            variant="outlined"
            startIcon={<ArrowBackIcon />}
            onClick={handleBack}
          >
            Volver
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={<EditIcon />}
            onClick={handleEdit}
          >
            Editar Plantilla
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h5" component="h2" gutterBottom>
            {certificate.name}
          </Typography>
          
          {certificate.description && (
            <Typography variant="body1" color="text.secondary" paragraph>
              {certificate.description}
            </Typography>
          )}
          
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                <strong>Creado:</strong> {new Date(certificate.createdAt).toLocaleString()}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                <strong>Última actualización:</strong> {new Date(certificate.updatedAt).toLocaleString()}
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                <strong>Dimensiones:</strong> {certificate.width} x {certificate.height} puntos
              </Typography>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Typography variant="body2" color="text.secondary">
                <strong>Elementos:</strong> {certificate.elements.length}
              </Typography>
            </Grid>
          </Grid>
        </Paper>

        <Divider sx={{ my: 4 }} />
        
        <Typography variant="h5" component="h2" gutterBottom>
          Vista previa
        </Typography>
        
        <Paper sx={{ p: 0, overflow: 'hidden' }}>
          <CertificateEditor
            elements={certificate.elements}
            onElementsChange={() => {}}
            backgroundImage={certificate.background}
            onBackgroundChange={() => {}}
            width={certificate.width}
            height={certificate.height}
            formFields={[]}
            formData={{}}
            readOnly={true}
          />
        </Paper>
      </Box>
    </DashboardLayout>
  )
}
