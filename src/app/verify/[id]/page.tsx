"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Box,
  Paper,
  Typography,
  Chip,
  Grid,
  CircularProgress,
  Alert,
  Container,
  Card,
  CardContent,
  Avatar,
  Divider,
  Button,
} from "@mui/material";
import {
  CheckCircle as CheckCircleIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Work as WorkIcon,
  CalendarToday as CalendarIcon,
  Description as DescriptionIcon,
  Download as DownloadIcon,
} from "@mui/icons-material";

interface CertificateData {
  certificate: {
    id: string;
    name: string;
    description?: string;
    issuedAt: string;
    pdfUrl?: string;
  };
  user: {
    id: string;
    name: string;
    email: string;
    image?: string;
  };
  request: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    age: number;
    municipality: string;
    organizationType: string;
    description?: string;
    approvedAt: string;
  } | null;
  formData: Record<string, string> | null;
}

const getOrganizationTypeLabel = (type: string) => {
  const types: Record<string, string> = {
    UNIVERSIDAD: "Universidad",
    ONG: "ONG",
    SINDICATO: "Sindicato",
    university: "Universidad",
    ngo: "ONG",
    union: "Sindicato",
  };
  return types[type] || type;
};


export default function VerifyPage() {
  const params = useParams();
  const [data, setData] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCertificateData = async () => {
      try {
        const response = await fetch(`/api/verify/${params.id}`);
        const result = await response.json();

        if (response.ok) {
          setData(result);
        } else {
          setError(result.error || "Error al verificar el certificado");
        }
      } catch (err) {
        setError("Error de conexión");
      } finally {
        setLoading(false);
      }
    };

    if (params.id) {
      fetchCertificateData();
    }
  }, [params.id]);

  if (loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: "50vh",
          }}
        >
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  if (!data) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="warning">
          No se encontraron datos del certificado
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Paper
        sx={{
          p: 3,
          mb: 3,
          textAlign: "center",
          background: "linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)",
          color: "white",
        }}
      >
        <CheckCircleIcon sx={{ fontSize: 48, mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          Certificado Verificado
        </Typography>
        <Typography variant="subtitle1">
          Este certificado es válido y ha sido emitido oficialmente
        </Typography>
      </Paper>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
            <DescriptionIcon sx={{ mr: 1, color: "primary.main" }} />
            <Typography variant="h6">Información del Certificado</Typography>
          </Box>
          <Typography variant="h5" gutterBottom color="primary">
            {data.certificate.name}
          </Typography>
          {data.certificate.description && (
            <Typography variant="body1" color="text.secondary" paragraph>
              {data.certificate.description}
            </Typography>
          )}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 2 }}>
            <CalendarIcon sx={{ color: "text.secondary" }} />
            <Typography variant="body2">
              <strong>Fecha de emisión:</strong>{" "}
              {new Date(data.certificate.issuedAt).toLocaleDateString("es-ES", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Typography>
          </Box>
          {data.certificate.pdfUrl && (
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              href={data.certificate.pdfUrl}
              target="_blank"
              sx={{ mt: 2 }}
            >
              Descargar Certificado
            </Button>
          )}
        </CardContent>
      </Card>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <PersonIcon sx={{ mr: 1, color: "primary.main" }} />
                <Typography variant="h6">Información Personal</Typography>
              </Box>

              <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
                <Avatar
                  src={data.user.image}
                  alt={data.user.name}
                  sx={{ width: 80, height: 80, mr: 2 }}
                >
                  {data.user.name.charAt(0).toUpperCase()}
                </Avatar>
                <Box>
                  <Typography variant="h6">{data.request ? `${data.request.firstName} ${data.request.lastName}` : data.user.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Titular del certificado
                  </Typography>
                </Box>
              </Box>

              {data.request && (
                <>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                    <EmailIcon sx={{ mr: 1, color: "text.secondary", fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>Email:</strong> {data.request.email}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                    <PhoneIcon sx={{ mr: 1, color: "text.secondary", fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>Teléfono:</strong> {data.request.phone}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                    <WorkIcon sx={{ mr: 1, color: "text.secondary", fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>Edad:</strong> {data.request.age} años
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                    <PersonIcon sx={{ mr: 1, color: "text.secondary", fontSize: 20 }} />
                    <Typography variant="body2">
                      <strong>Municipio:</strong> {data.request.municipality}
                    </Typography>
                  </Box>
                </>
              )}
            </Grid>

            {data.request && (
              <Grid item xs={12} md={6}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <BusinessIcon sx={{ mr: 1, color: "primary.main" }} />
                  <Typography variant="h6">Información Organizacional</Typography>
                </Box>
                <Typography variant="body2" gutterBottom>
                  <strong>Tipo de Organización:</strong>{" "}
                  {getOrganizationTypeLabel(data.request.organizationType)}
                </Typography>
                {data.request.description && (
                  <Typography variant="body2" gutterBottom>
                    <strong>Descripción:</strong> {data.request.description}
                  </Typography>
                )}
                <Box sx={{ mt: 2 }}>
                  <Chip
                    label="Certificado Válido"
                    color="success"
                    icon={<CheckCircleIcon />}
                  />
                </Box>
              </Grid>
            )}
          </Grid>
        </CardContent>
      </Card>

      {data.formData && Object.keys(data.formData).length > 0 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Información Adicional
            </Typography>
            <Divider sx={{ mb: 2 }} />
            <Grid container spacing={2}>
              {Object.entries(data.formData).map(([key, value]) => (
                <Grid item xs={12} sm={6} key={key}>
                  <Typography variant="body2">
                    <strong>{key}:</strong> {value}
                  </Typography>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      )}

      <Box sx={{ textAlign: "center", mt: 4, py: 2 }}>
        <Typography variant="caption" color="text.secondary">
          ID del certificado: {data.certificate.id}
        </Typography>
      </Box>
    </Container>
  );
}