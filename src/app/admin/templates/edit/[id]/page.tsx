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
  TextField,
  Grid,
  CircularProgress,
  Alert,
  Snackbar,
  Divider
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'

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
}

export default function EditTemplatePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const templateId = params.id as string
  const isNewTemplate = templateId === 'create'
  
  const [certificate, setCertificate] = useState<Certificate>({
    id: '',
    name: '',
    description: '',
    width: 842,
    height: 595,
    elements: []
  })
  
  const [loading, setLoading] = useState(!isNewTemplate)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [elements, setElements] = useState<Element[]>([])
  const [background, setBackground] = useState<string | undefined>(undefined)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchTemplate = async () => {
      if (isNewTemplate || !session?.user?.id) return

      try {
        setLoading(true)
        const response = await fetch(`/api/admin/templates/${templateId}`)
        
        if (!response.ok) {
          throw new Error('Error al cargar la plantilla')
        }
        
        const data = await response.json()
        setCertificate(data)
        setElements(data.elements || [])
        setBackground(data.background)
        setError(null)
      } catch (err: any) {
        console.error('Error fetching template:', err)
        setError(err.message || 'Error al cargar la plantilla')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.id && !isNewTemplate) {
      fetchTemplate()
    }
  }, [session, templateId, isNewTemplate])

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCertificate({
      ...certificate,
      name: e.target.value
    })
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCertificate({
      ...certificate,
      description: e.target.value
    })
  }

  const handleElementsChange = (updatedElements: Element[]) => {
    setElements(updatedElements)
  }

  const handleBackgroundChange = (url: string | undefined) => {
    setBackground(url)
    setCertificate({
      ...certificate,
      background: url
    })
  }

  const handleSave = async () => {
    if (!certificate.name.trim()) {
      setSnackbar({
        open: true,
        message: 'El nombre de la plantilla es obligatorio',
        severity: 'error'
      })
      return
    }

    setSaving(true)
    try {
      const method = isNewTemplate ? 'POST' : 'PUT'
      const url = isNewTemplate 
        ? '/api/admin/templates' 
        : `/api/admin/templates/${templateId}`

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: certificate.name,
          description: certificate.description,
          background,
          width: certificate.width,
          height: certificate.height,
          elements
        })
      })

      if (!response.ok) {
        throw new Error(`Error al ${isNewTemplate ? 'crear' : 'actualizar'} la plantilla`)
      }

      const savedTemplate = await response.json()
      
      setSnackbar({
        open: true,
        message: `Plantilla ${isNewTemplate ? 'creada' : 'actualizada'} correctamente`,
        severity: 'success'
      })

      setTimeout(() => {
        router.push('/admin/templates')
      }, 1500)
    } catch (err: any) {
      console.error('Error saving template:', err)
      setSnackbar({
        open: true,
        message: err.message || `Error al ${isNewTemplate ? 'crear' : 'actualizar'} la plantilla`,
        severity: 'error'
      })
    } finally {
      setSaving(false)
    }
  }

  const handleBack = () => {
    router.push('/admin/templates')
  }

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false })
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

  return (
    <DashboardLayout title={isNewTemplate ? 'Nueva Plantilla' : 'Editar Plantilla'}>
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
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Guardando...' : 'Guardar Plantilla'}
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Paper sx={{ p: 3, mb: 4 }}>
          <Typography variant="h5" component="h2" gutterBottom>
            Información de la Plantilla
          </Typography>
          
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Nombre de la Plantilla"
                value={certificate.name}
                onChange={handleNameChange}
                required
                disabled={saving}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Descripción (opcional)"
                value={certificate.description || ''}
                onChange={handleDescriptionChange}
                disabled={saving}
              />
            </Grid>
          </Grid>
        </Paper>

        <Divider sx={{ my: 4 }} />
        
        <Typography variant="h5" component="h2" gutterBottom>
          Editor de Plantilla
        </Typography>
        
        <Paper sx={{ p: 0, overflow: 'hidden' }}>
          <CertificateEditor
            elements={elements}
            onElementsChange={handleElementsChange}
            backgroundImage={background}
            onBackgroundChange={handleBackgroundChange}
            width={certificate.width}
            height={certificate.height}
            formFields={[]}
            formData={{}}
            readOnly={false}
          />
        </Paper>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  )
}
