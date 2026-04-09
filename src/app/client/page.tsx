'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import { 
  Box, 
  Card, 
  CardContent, 
  Typography, 
  Grid,
  CircularProgress,
  Button,
  CardActions,
  CardMedia
} from '@mui/material'
import DescriptionIcon from '@mui/icons-material/Description'
import DownloadIcon from '@mui/icons-material/Download'
import Link from 'next/link'

interface IssuedCertificate {
  id: string
  name: string
  issuedAt: string
  certificateId: string
  certificate: {
    name: string
    background: string
  }
}

export default function ClientDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [certificates, setCertificates] = useState<IssuedCertificate[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const response = await fetch('/api/client/certificates')
        const data = await response.json()
        console.log("certificados",data)
        setCertificates(data)
      } catch (error) {
        console.error('Error fetching certificates:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.id) {
      fetchCertificates()
    }
  }, [session])

  if (status === 'loading' || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <DashboardLayout title="Panel de Cliente">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Bienvenido, {session?.user?.name}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Aquí puedes ver y descargar tus certificados.
        </Typography>
      </Box>

      <Box sx={{ mb: 4 }}>
        <Typography variant="h5" component="h2" gutterBottom>
          Mis Certificados
        </Typography>
        
        {!Array.isArray(certificates) || certificates.length === 0 ? (
          <Card sx={{ p: 3, textAlign: 'center' }}>
            <CardContent>
              <DescriptionIcon sx={{ fontSize: 60, color: 'text.secondary', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                No tienes certificados
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Aún no se te ha emitido ningún certificado.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={3}>
            {certificates.map((cert) => (
              <Grid item xs={12} sm={6} md={4} key={cert.id}>
                <Card>
                  {/* <CardMedia
                    component="img"
                    height="140"
                    image={cert.certificate.background || '/placeholder-certificate.jpg'}
                    alt={cert.certificate.name}
                  /> */}
                  <CardContent>
                    <Typography variant="h6" component="div">
                      {cert.certificate.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Emitido: {new Date(cert.issuedAt).toLocaleDateString()}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <Button 
                      size="small" 
                      startIcon={<DownloadIcon />}
                      component={Link}
                      href={`/api/certificates/${cert.id}/download`}
                      target="_blank"
                    >
                      Descargar PDF
                    </Button>
                    <Button 
                      size="small"
                      component={Link}
                      href={`/client/certificates/${cert.id}`}
                    >
                      Ver detalles
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    </DashboardLayout>
  )
}
