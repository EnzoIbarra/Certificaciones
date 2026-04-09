'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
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
  IconButton,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Alert
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import VisibilityIcon from '@mui/icons-material/Visibility'
import Link from 'next/link'

interface Certificate {
  id: string
  name: string
  width: number
  height: number
  createdAt: string
  updatedAt: string
  _count: {
    elements: number
    issuedCertificates: number
  }
}

export default function CertificatesList() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [certificates, setCertificates] = useState<Certificate[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [certificateToDelete, setCertificateToDelete] = useState<string | null>(null)
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: '',
    severity: 'success' as 'success' | 'error'
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.role !== 'ADMIN') {
      router.push('/client')
    }
  }, [session, status, router])

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const response = await fetch('/api/admin/certificates')
        const data = await response.json()
        setCertificates(data)
      } catch (error) {
        console.error('Error fetching certificates:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.role === 'ADMIN') {
      fetchCertificates()
    }
  }, [session])

  const handleDeleteClick = (id: string) => {
    setCertificateToDelete(id)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!certificateToDelete) return

    try {
      const response = await fetch(`/api/admin/certificates/${certificateToDelete}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        setCertificates(certificates.filter(cert => cert.id !== certificateToDelete))
        setSnackbar({
          open: true,
          message: 'Certificado eliminado correctamente',
          severity: 'success'
        })
      } else {
        const error = await response.json()
        throw new Error(error.message || 'Error al eliminar certificado')
      }
    } catch (error: any) {
      setSnackbar({
        open: true,
        message: `Error: ${error.message}`,
        severity: 'error'
      })
    } finally {
      setDeleteDialogOpen(false)
      setCertificateToDelete(null)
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

  return (
    <DashboardLayout title="Gestión de Certificados">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1">
          Certificados
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<AddIcon />}
          component={Link}
          href="/admin/certificates/new"
        >
          Nuevo Certificado
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Nombre</TableCell>
              <TableCell>Dimensiones</TableCell>
              <TableCell>Elementos</TableCell>
              <TableCell>Emitidos</TableCell>
              <TableCell>Fecha de creación</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {!Array.isArray(certificates) || certificates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  No hay certificados disponibles
                </TableCell>
              </TableRow>
            ) : (
              certificates.map((certificate) => (
                <TableRow key={certificate.id}>
                  <TableCell>{certificate.name}</TableCell>
                  <TableCell>{certificate.width} x {certificate.height} px</TableCell>
                  <TableCell>{certificate._count.elements}</TableCell>
                  <TableCell>{certificate._count.issuedCertificates}</TableCell>
                  <TableCell>{new Date(certificate.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <IconButton 
                      component={Link}
                      href={`/admin/certificates/${certificate.id}`}
                      title="Ver"
                    >
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton 
                      component={Link}
                      href={`/admin/certificates/${certificate.id}/edit`}
                      title="Editar"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton 
                      onClick={() => handleDeleteClick(certificate.id)}
                      title="Eliminar"
                      disabled={certificate._count.issuedCertificates > 0}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <DialogTitle>Confirmar eliminación</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ¿Estás seguro de que deseas eliminar este certificado? Esta acción no se puede deshacer.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleDeleteConfirm} color="error" autoFocus>
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar 
        open={snackbar.open} 
        autoHideDuration={6000} 
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  )
}
