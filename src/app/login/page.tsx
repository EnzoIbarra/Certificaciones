'use client'

import { useState } from 'react'
import { getSession, signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Alert,
  Avatar,
  TextField,
  Divider,
  InputAdornment,
  IconButton
} from '@mui/material'
import {
  AdminPanelSettings as AdminIcon,
  Lock as LockIcon,
  Email as EmailIcon,
  Visibility,
  VisibilityOff
} from '@mui/icons-material'
import Navigation from '@/components/common/Navigation'

export default function Login() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email || !password) {
      setError('Por favor ingrese email y contraseña')
      return
    }

    try {
      setError('')
      setLoading(true)
      const result = await signIn('credentials', {
        redirect: false,
        email,
        password,
      })

      if (result?.error) {
        setError('Credenciales incorrectas. Verifique su email y contraseña.')
        return
      }

      const session = await getSession()

      if (session?.user?.role === 'ADMIN') {
        router.push('/dashboard')
      } else {
        router.push('/client')
      }

      router.refresh()
    } catch (err: any) {
      setError('Error al iniciar sesión: ' + (err.message || 'Error desconocido'))
    } finally {
      setLoading(false)
    }
  }

  const handleAdminQuickAccess = async () => {
    setEmail('admin@adbize.com')
    setPassword('@Test123')

    try {
      setError('')
      setLoading(true)

      const result = await signIn('credentials', {
        redirect: false,
        email: 'admin@adbize.com',
        password: '@Test123',
      })

      if (result?.error) {
        setError('Error al acceder como administrador. Por favor, contacte al soporte técnico.')
        return
      }

      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      setError('Error al iniciar sesión: ' + (err.message || 'Error desconocido'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Navigation />
      <Container component="main" maxWidth="xs">
        <Box
          sx={{
            marginTop: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <Paper 
            elevation={3} 
            sx={{ 
              p: 4, 
              width: '100%', 
              borderRadius: 2,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <Avatar sx={{ m: 1, bgcolor: 'primary.main', width: 56, height: 56 }}>
              <LockIcon fontSize="large" />
            </Avatar>
            <Typography component="h1" variant="h5" fontWeight="bold" gutterBottom>
              Acceso al Sistema
            </Typography>
            <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 3 }}>
              Sistema de Gestión de Certificados
            </Typography>

            {error && (
              <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
              <TextField
                margin="normal"
                required
                fullWidth
                id="email"
                label="Correo electrónico"
                name="email"
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                name="password"
                label="Contraseña"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LockIcon color="action" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{ mt: 3, mb: 2, py: 1.5 }}
              >
                {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
              </Button>

              <Divider sx={{ my: 2 }}>
                <Typography variant="body2" color="text.secondary">
                  o
                </Typography>
              </Divider>

              <Button
                fullWidth
                variant="outlined"
                color="primary"
                disabled={loading}
                onClick={handleAdminQuickAccess}
                startIcon={<AdminIcon />}
                sx={{ py: 1.5 }}
              >
                Acceso Rápido Admin
              </Button>

              <Typography variant="caption" color="text.secondary" align="center" sx={{ mt: 2, display: 'block' }}>
                Para usuarios aprobados: Use las credenciales enviadas a su email
              </Typography>
            </Box>
          </Paper>
        </Box>
      </Container>
    </>
  )
}
