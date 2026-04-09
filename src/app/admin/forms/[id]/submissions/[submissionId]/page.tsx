'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import { 
  Box, 
  Typography,
  Paper,
  Grid,
  Divider,
  CircularProgress,
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import PersonIcon from '@mui/icons-material/Person'
import EmailIcon from '@mui/icons-material/Email'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import Link from 'next/link'

interface FormField {
  id: string
  label: string
  type: string
}

interface FormSubmission {
  id: string
  createdAt: string
  data: Record<string, any>
  user: {
    id: string
    name: string
    email: string
  }
  issuedCertificate: {
    id: string
    issuedAt: string
    pdfUrl: string | null
  } | null
}

interface FormData {
  id: string
  title: string
  fields: FormField[]
  submission: FormSubmission
}

export default function SubmissionDetails({ 
  params 
}: { 
  params: { id: string, submissionId: string } 
}) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [formData, setFormData] = useState<FormData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.role !== 'ADMIN') {
      router.push('/client')
    }
  }, [session, status, router])

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const response = await fetch(`/api/admin/forms/${params.id}/submissions/${params.submissionId}`)
        
        if (!response.ok) {
          throw new Error('Envío no encontrado')
        }
        
        const data = await response.json()
        setFormData(data)
      } catch (error: any) {
        console.error('Error fetching submission:', error)
        setError(error.message || 'Error al cargar los datos del envío')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.role === 'ADMIN') {
      fetchSubmission()
    }
  }, [session, params.id, params.submissionId])

  const getFieldTypeLabel = (type: string) => {
    switch (type) {
      case 'TEXT': return 'Texto'
      case 'EMAIL': return 'Email'
      case 'NUMBER': return 'Número'
      case 'DATE': return 'Fecha'
      case 'SELECT': return 'Selección'
      case 'CHECKBOX': return 'Casilla de verificación'
      case 'TEXTAREA': return 'Área de texto'
      default: return type
    }
  }

  const formatFieldValue = (value: any, type: string) => {
    if (value === undefined || value === null) return 'No proporcionado'
    
    if (type === 'CHECKBOX') {
      return value ? 'Sí' : 'No'
    }
    
    if (type === 'DATE' && typeof value === 'string') {
      try {
        return new Date(value).toLocaleDateString()
      } catch (e) {
        return value
      }
    }
    
    return value.toString()
  }

  if (status === 'loading' || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (error) {
    return (
      <DashboardLayout title="Error">
        <Alert severity="error">{error}</Alert>
        <Button 
          component={Link}
          href={`/admin/forms/${params.id}`}
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver al formulario
        </Button>
      </DashboardLayout>
    )
  }

  if (!formData) {
    return (
      <DashboardLayout title="Envío no encontrado">
        <Alert severity="warning">El envío solicitado no existe o ha sido eliminado.</Alert>
        <Button 
          component={Link}
          href={`/admin/forms/${params.id}`}
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver al formulario
        </Button>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={`Detalles del Envío - ${formData.title}`}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" component="h1">
          Detalles del Envío
        </Typography>
        <Button 
          component={Link}
          href={`/admin/forms/${params.id}`}
          startIcon={<ArrowBackIcon />}
          variant="outlined"
        >
          Volver al formulario
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Información del Usuario
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <List dense>
                <ListItem>
                  <PersonIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Nombre" 
                    secondary={formData.submission.user.name} 
                  />
                </ListItem>
                <ListItem>
                  <EmailIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Email" 
                    secondary={formData.submission.user.email} 
                  />
                </ListItem>
                <ListItem>
                  <CalendarTodayIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Fecha de envío" 
                    secondary={new Date(formData.submission.createdAt).toLocaleString()} 
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>

          {formData.submission.issuedCertificate && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Certificado Asociado
                </Typography>
                <Divider sx={{ mb: 2 }} />
                
                <Box sx={{ mt: 2 }}>
                  <Chip 
                    label={`Estado: ${formData.submission.issuedCertificate.pdfUrl ? 'Emitido' : 'Pendiente'}`} 
                    color={formData.submission.issuedCertificate.pdfUrl ? 'success' : 'warning'} 
                  />
                </Box>
                
                <Box sx={{ mt: 2 }}>
                  <Button 
                    component={Link}
                    href={`/admin/certificates/issuances/${formData.submission.issuedCertificate.id}`}
                    variant="contained"
                    size="small"
                  >
                    Ver Certificado
                  </Button>
                </Box>
              </CardContent>
            </Card>
          )}
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Respuestas del Formulario
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Grid container spacing={3}>
              {formData.fields.map((field) => (
                <Grid item xs={12} key={field.id}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      {field.label}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      Tipo: {getFieldTypeLabel(field.type)}
                    </Typography>
                    <Paper 
                      variant="outlined" 
                      sx={{ 
                        p: 2, 
                        mt: 1, 
                        minHeight: field.type === 'TEXTAREA' ? '100px' : 'auto',
                        bgcolor: 'background.default'
                      }}
                    >
                      <Typography variant="body1">
                        {formatFieldValue(formData.submission.data[field.id], field.type)}
                      </Typography>
                    </Paper>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </DashboardLayout>
  )
}
