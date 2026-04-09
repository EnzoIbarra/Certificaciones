'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import CertificatePDFGenerator from '@/components/admin/CertificatePDFGenerator'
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel
} from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DownloadIcon from '@mui/icons-material/Download'
import PersonIcon from '@mui/icons-material/Person'
import EmailIcon from '@mui/icons-material/Email'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import ArticleIcon from '@mui/icons-material/Article'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import Link from 'next/link'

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

interface CertificateIssuance {
  id: string
  status: 'PENDING' | 'ISSUED' | 'REJECTED'
  createdAt: string
  updatedAt: string
  issueDate: string | null
  recipientName: string
  recipientEmail: string
  pdfUrl: string | null
  rejectionReason: string | null
  certificate: {
    id: string
    name: string
    description: string
    imageUrl: string
    elements: CertificateElement[]
  }
  formSubmission: {
    id: string
    data: Record<string, any>
    createdAt: string
    form: {
      id: string
      title: string
    }
  }
  user: {
    id: string
    name: string
    email: string
  }
}

export default function CertificateIssuanceDetails({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [issuance, setIssuance] = useState<CertificateIssuance | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.role !== 'ADMIN') {
      router.push('/client')
    }
  }, [session, status, router])

  useEffect(() => {
    const fetchIssuance = async () => {
      try {
        const response = await fetch(`/api/admin/certificates/issuances/${params.id}`)
        
        if (!response.ok) {
          throw new Error('Certificado no encontrado')
        }
        
        const data = await response.json()
        setIssuance(data)
      } catch (error: any) {
        console.error('Error fetching certificate issuance:', error)
        setError(error.message || 'Error al cargar los datos del certificado')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.role === 'ADMIN') {
      fetchIssuance()
    }
  }, [session, params.id])

  const handleReject = async () => {
    if (!issuance) return
    
    try {
      setUpdateStatus('loading')
      
      const response = await fetch(`/api/admin/certificates/issuances/${issuance.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'REJECTED',
          rejectionReason,
        }),
      })
      
      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || 'Error al rechazar el certificado')
      }
      
      const updatedIssuance = await response.json()
      setIssuance(updatedIssuance)
      setUpdateStatus('success')
      setStatusMessage('Certificado rechazado correctamente')
      setRejectDialogOpen(false)
    } catch (error: any) {
      console.error('Error rejecting certificate:', error)
      setUpdateStatus('error')
      setStatusMessage(error.message || 'Error al rechazar el certificado')
    }
  }

  const handlePDFGenerated = (pdfUrl: string) => {
    if (issuance) {
      setIssuance({
        ...issuance,
        status: 'ISSUED',
        pdfUrl,
        issueDate: new Date().toISOString(),
      })
    }
  }

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'ISSUED':
        return <Chip label="Emitido" color="success" icon={<CheckCircleIcon />} />
      case 'PENDING':
        return <Chip label="Pendiente" color="warning" />
      case 'REJECTED':
        return <Chip label="Rechazado" color="error" icon={<CancelIcon />} />
      default:
        return <Chip label={status} />
    }
  }

  const getElementValue = (element: CertificateElement) => {
    if (!issuance) return ''
    
    if (element.type === 'text') {
      return element.content
    } else if (element.type === 'dynamic' && element.field) {
      return issuance.formSubmission.data[element.field] || 'N/A'
    }
    return ''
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
          href="/admin/certificates/issuances"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver a certificados
        </Button>
      </DashboardLayout>
    )
  }

  if (!issuance) {
    return (
      <DashboardLayout title="Certificado no encontrado">
        <Alert severity="warning">El certificado solicitado no existe o ha sido eliminado.</Alert>
        <Button 
          component={Link}
          href="/admin/certificates/issuances"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver a certificados
        </Button>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title={`Certificado: ${issuance.certificate.name}`}>
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4" component="h1">
          Detalles del Certificado
        </Typography>
        <Box>
          <Button 
            component={Link}
            href="/admin/certificates/issuances"
            startIcon={<ArrowBackIcon />}
            variant="outlined"
          >
            Volver
          </Button>
        </Box>
      </Box>

      {updateStatus === 'success' && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {statusMessage}
        </Alert>
      )}

      {updateStatus === 'error' && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {statusMessage}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Estado del Certificado
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
                {getStatusChip(issuance.status)}
                
                {issuance.status === 'REJECTED' && issuance.rejectionReason && (
                  <Typography variant="body2" color="error" sx={{ ml: 2 }}>
                    Motivo: {issuance.rejectionReason}
                  </Typography>
                )}
              </Box>
              
              {issuance.status === 'PENDING' && (
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button 
                    variant="outlined" 
                    color="error"
                    onClick={() => setRejectDialogOpen(true)}
                  >
                    Rechazar
                  </Button>
                </Box>
              )}
              
              {issuance.status === 'ISSUED' && issuance.pdfUrl && (
                <Button 
                  component="a"
                  href={issuance.pdfUrl}
                  download
                  startIcon={<DownloadIcon />}
                  variant="contained"
                >
                  Descargar PDF
                </Button>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Información del Certificado
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <List dense>
                <ListItem>
                  <ArticleIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Nombre" 
                    secondary={issuance.certificate.name} 
                  />
                </ListItem>
                <ListItem>
                  <CalendarTodayIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Fecha de solicitud" 
                    secondary={new Date(issuance.createdAt).toLocaleDateString()} 
                  />
                </ListItem>
                {issuance.status === 'ISSUED' && issuance.issueDate && (
                  <ListItem>
                    <CalendarTodayIcon sx={{ mr: 2, color: 'success.main' }} />
                    <ListItemText 
                      primary="Fecha de emisión" 
                      secondary={new Date(issuance.issueDate).toLocaleDateString()} 
                    />
                  </ListItem>
                )}
              </List>
              
              {issuance.certificate.description && (
                <>
                  <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                    Descripción:
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {issuance.certificate.description}
                  </Typography>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Información del Destinatario
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <List dense>
                <ListItem>
                  <PersonIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Nombre" 
                    secondary={issuance.user.name} 
                  />
                </ListItem>
                <ListItem>
                  <EmailIcon sx={{ mr: 2, color: 'primary.main' }} />
                  <ListItemText 
                    primary="Email" 
                    secondary={issuance.user.email} 
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Vista Previa del Certificado
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Box 
              sx={{ 
                position: 'relative',
                width: '100%',
                height: 0,
                paddingBottom: '70%',
                backgroundColor: '#f5f5f5',
                border: '1px solid #ddd',
                borderRadius: 1,
                overflow: 'hidden'
              }}
            >
              {issuance.certificate.imageUrl && (
                <Box
                  component="img"
                  src={issuance.certificate.imageUrl}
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
              
              {issuance.certificate.elements.map((element) => (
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
          </Paper>

          {issuance.status === 'PENDING' && (
            <CertificatePDFGenerator
              certificateId={issuance.certificate.id}
              issuanceId={issuance.id}
              imageUrl={issuance.certificate.imageUrl}
              elements={issuance.certificate.elements}
              formData={issuance.formSubmission.data}
              recipientName={issuance.user.name}
              onPDFGenerated={handlePDFGenerated}
            />
          )}

          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Datos del Formulario
            </Typography>
            <Divider sx={{ mb: 3 }} />
            
            <Typography variant="subtitle2" gutterBottom>
              {issuance.formSubmission.form.title}
            </Typography>
            
            <Grid container spacing={2}>
              {Object.entries(issuance.formSubmission.data).map(([key, value]) => (
                <Grid item xs={12} sm={6} key={key}>
                  <Paper variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      {key}:
                    </Typography>
                    <Typography variant="body1">
                      {value === true ? 'Sí' : value === false ? 'No' : value || 'N/A'}
                    </Typography>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)}>
        <DialogTitle>Rechazar Certificado</DialogTitle>
        <DialogContent>
          <Typography variant="body2" paragraph>
            ¿Está seguro que desea rechazar este certificado? Esta acción no se puede deshacer.
          </Typography>
          <TextField
            autoFocus
            margin="dense"
            id="rejectionReason"
            label="Motivo del rechazo"
            type="text"
            fullWidth
            multiline
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancelar</Button>
          <Button 
            onClick={handleReject} 
            color="error"
            disabled={!rejectionReason.trim() || updateStatus === 'loading'}
          >
            {updateStatus === 'loading' ? <CircularProgress size={24} /> : 'Rechazar'}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  )
}
