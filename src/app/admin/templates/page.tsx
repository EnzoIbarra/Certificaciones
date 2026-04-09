'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import { 
  Box, 
  Typography, 
  Paper,
  Button,
  TextField,
  Grid,
  Card,
  CardContent,
  CardActions,
  CardMedia,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  CircularProgress,
  Alert,
  Snackbar
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import FileCopyIcon from '@mui/icons-material/FileCopy'
import VisibilityIcon from '@mui/icons-material/Visibility'

interface CertificateTemplate {
  id: string
  name: string
  description?: string
  background?: string
  createdAt: string
  updatedAt: string
}

export default function TemplatesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  const [templates, setTemplates] = useState<CertificateTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchTemplates = async () => {
      if (session?.user?.role !== 'ADMIN') return

      try {
        setLoading(true)
        const response = await fetch('/api/admin/templates')
        
        if (!response.ok) {
          throw new Error('Error al cargar las plantillas')
        }
        
        const data = await response.json()
        setTemplates(data)
        setError(null)
      } catch (err: any) {
        console.error('Error fetching templates:', err)
        setError(err.message || 'Error al cargar las plantillas')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.id) {
      fetchTemplates()
    }
  }, [session])

  const handleCreateTemplate = () => {
    router.push('/admin/templates/create')
  }

  const handleEditTemplate = (id: string) => {
    router.push(`/admin/templates/edit/${id}`)
  }

  const handleViewTemplate = (id: string) => {
    router.push(`/admin/templates/view/${id}`)
  }

  const handleDeleteClick = (id: string) => {
    setTemplateToDelete(id)
    setDeleteDialogOpen(true)
  }

  const handleDeleteCancel = () => {
    setTemplateToDelete(null)
    setDeleteDialogOpen(false)
  }

  const handleDeleteConfirm = async () => {
    if (!templateToDelete) return

    setDeleteLoading(true)
    try {
      const response = await fetch(`/api/admin/templates/${templateToDelete}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        throw new Error('Error al eliminar la plantilla')
      }

      setTemplates(templates.filter(template => template.id !== templateToDelete))
      setSnackbar({
        open: true,
        message: 'Plantilla eliminada correctamente',
        severity: 'success'
      })
    } catch (err: any) {
      console.error('Error deleting template:', err)
      setSnackbar({
        open: true,
        message: err.message || 'Error al eliminar la plantilla',
        severity: 'error'
      })
    } finally {
      setDeleteLoading(false)
      setDeleteDialogOpen(false)
      setTemplateToDelete(null)
    }
  }

  const handleDuplicateTemplate = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/templates/${id}/duplicate`, {
        method: 'POST'
      })

      if (!response.ok) {
        throw new Error('Error al duplicar la plantilla')
      }

      const newTemplate = await response.json()
      
      setTemplates([...templates, newTemplate])
      setSnackbar({
        open: true,
        message: 'Plantilla duplicada correctamente',
        severity: 'success'
      })
    } catch (err: any) {
      console.error('Error duplicating template:', err)
      setSnackbar({
        open: true,
        message: err.message || 'Error al duplicar la plantilla',
        severity: 'error'
      })
    }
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
    <DashboardLayout title="Plantillas de Certificados">
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            Plantillas de Certificados
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={handleCreateTemplate}
          >
            Nueva Plantilla
          </Button>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {templates.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body1" color="text.secondary">
              No hay plantillas de certificados disponibles.
            </Typography>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              sx={{ mt: 2 }}
              onClick={handleCreateTemplate}
            >
              Crear Primera Plantilla
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={3}>
            {templates.map((template) => (
              <Grid item xs={12} sm={6} md={4} key={template.id}>
                <Card>
                  <CardMedia
                    component="img"
                    height="160"
                    image={template.background || '/placeholder-certificate.jpg'}
                    alt={template.name}
                  />
                  <CardContent>
                    <Typography variant="h6" component="div">
                      {template.name}
                    </Typography>
                    {template.description && (
                      <Typography variant="body2" color="text.secondary">
                        {template.description}
                      </Typography>
                    )}
                    <Typography variant="caption" color="text.secondary" display="block">
                      Creado: {new Date(template.createdAt).toLocaleDateString()}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Actualizado: {new Date(template.updatedAt).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleViewTemplate(template.id)}
                      title="Ver plantilla"
                    >
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleEditTemplate(template.id)}
                      title="Editar plantilla"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="primary"
                      onClick={() => handleDuplicateTemplate(template.id)}
                      title="Duplicar plantilla"
                    >
                      <FileCopyIcon />
                    </IconButton>
                    <IconButton 
                      size="small" 
                      color="error"
                      onClick={() => handleDeleteClick(template.id)}
                      title="Eliminar plantilla"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteCancel}
      >
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Estás seguro de que deseas eliminar esta plantilla de certificado? Esta acción no se puede deshacer.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteCancel} disabled={deleteLoading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleDeleteConfirm} 
            color="error" 
            disabled={deleteLoading}
            startIcon={deleteLoading ? <CircularProgress size={20} /> : null}
          >
            {deleteLoading ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </DialogActions>
      </Dialog>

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
