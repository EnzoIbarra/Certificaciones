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
  CircularProgress
} from '@mui/material'
import DescriptionIcon from '@mui/icons-material/Description'
import PeopleIcon from '@mui/icons-material/People'
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted'
import RequestPageIcon from '@mui/icons-material/RequestPage'

export default function AdminDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState({
    certificatesCount: 0,
    formsCount: 0,
    usersCount: 0,
    issuedCertificatesCount: 0,
    pendingRequestsCount: 0
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    } else if (session?.user?.role !== 'ADMIN') {
      router.push('/client')
    }
  }, [session, status, router])

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/admin/stats')
        const data = await response.json()
        setStats(data)
      } catch (error) {
        console.error('Error fetching stats:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session?.user?.role === 'ADMIN') {
      fetchStats()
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
    <DashboardLayout title="Panel de Administración">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Bienvenido, {session?.user?.name}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Panel de control para administrar certificados, formularios y usuarios.
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <RequestPageIcon sx={{ fontSize: 40, color: 'warning.main', mr: 2 }} />
                <Typography variant="h5" component="div">
                  Solicitudes
                </Typography>
              </Box>
              <Typography variant="h3" component="div">
                {stats.pendingRequestsCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Solicitudes pendientes
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DescriptionIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" component="div">
                  Certificados
                </Typography>
              </Box>
              <Typography variant="h3" component="div">
                {stats.certificatesCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Plantillas de certificados creadas
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <FormatListBulletedIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" component="div">
                  Formularios
                </Typography>
              </Box>
              <Typography variant="h3" component="div">
                {stats.formsCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Formularios creados
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <PeopleIcon sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Typography variant="h5" component="div">
                  Usuarios
                </Typography>
              </Box>
              <Typography variant="h3" component="div">
                {stats.usersCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Usuarios registrados
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DescriptionIcon sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Typography variant="h5" component="div">
                  Emitidos
                </Typography>
              </Box>
              <Typography variant="h3" component="div">
                {stats.issuedCertificatesCount}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Certificados emitidos
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  )
}
