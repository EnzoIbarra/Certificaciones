import Link from 'next/link';
import { Button, Container, Typography, Box, Paper, Grid } from '@mui/material';
import ArticleIcon from '@mui/icons-material/Article';
import SchoolIcon from '@mui/icons-material/School';
import LockIcon from '@mui/icons-material/Lock';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CertificationRequestForm from '@/components/common/CertificationRequestForm';

export default function Home() {
  return (
    <Container maxWidth="lg" sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', py: 8 }}>
      <Box textAlign="center" mb={6}>
        <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 700, color: 'primary.main' }}>
          Sistema de Certificación Digital
        </Typography>
        <Typography variant="h5" color="text.secondary" paragraph>
          Crea, gestiona y distribuye certificados profesionales de manera sencilla y segura
        </Typography>
      </Box>

      <Paper elevation={3} sx={{ p: 4, borderRadius: 4, mb: 6, backgroundColor: 'primary.light', color: 'white' }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={8}>
            <Typography variant="h4" gutterBottom>
              Bienvenido a nuestra plataforma
            </Typography>
            <Typography variant="body1" paragraph>
              Nuestra plataforma te permite crear certificados personalizados, gestionar formularios 
              y entregar documentos oficiales de manera eficiente y profesional.
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button 
                variant="contained" 
                color="secondary" 
                size="large"
                component={Link} 
                href="/login"
                startIcon={<LockIcon />}
              >
                Iniciar Sesión
              </Button>
            </Box>
          </Grid>
          <Grid item xs={12} md={4} sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
            <SchoolIcon sx={{ fontSize: 180, opacity: 0.8 }} />
          </Grid>
        </Grid>
      </Paper>

      <Grid container spacing={4}>
        <Grid item xs={12} md={6}>
          <Paper elevation={2} sx={{ p: 3, height: '100%', borderRadius: 2, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-5px)' } }}>
            <Box display="flex" alignItems="center" mb={2}>
              <ArticleIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
              <Typography variant="h5" component="h2">
                Certificados Personalizados
              </Typography>
            </Box>
            <Typography variant="body1" color="text.secondary" paragraph>
              Diseña certificados profesionales con tu marca, logo y elementos personalizados.
              Controla cada aspecto del diseño para crear documentos de alta calidad.
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={12} md={6}>
          <Paper elevation={2} sx={{ p: 3, height: '100%', borderRadius: 2, transition: 'transform 0.3s', '&:hover': { transform: 'translateY(-5px)' } }}>
            <Box display="flex" alignItems="center" mb={2}>
              <SchoolIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
              <Typography variant="h5" component="h2">
                Formularios Inteligentes
              </Typography>
            </Box>
            <Typography variant="body1" color="text.secondary" paragraph>
              Crea formularios para recopilar información de los participantes y genera
              certificados automáticamente con los datos proporcionados.
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      <Box mt={8}>
        <Paper elevation={3} sx={{ p: 4, borderRadius: 4, backgroundColor: '#f8f9fa' }}>
          <Typography variant="h4" gutterBottom textAlign="center" color="primary.main">
            Solicitud de Certificación
          </Typography>
          <Typography variant="body1" paragraph textAlign="center" color="text.secondary" mb={4}>
            Complete el formulario para solicitar acceso a nuestra plataforma de certificación
          </Typography>
          <CertificationRequestForm />
        </Paper>
      </Box>
    </Container>
  );
}
