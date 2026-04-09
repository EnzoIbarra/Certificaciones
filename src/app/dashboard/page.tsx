"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Container,
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Divider,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Chip,
} from "@mui/material";
import {
  Description as DescriptionIcon,
  Assignment as AssignmentIcon,
  FileCopy as FileCopyIcon,
  Add as AddIcon,
} from "@mui/icons-material";
import Navigation from "@/components/common/Navigation";

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
      style={{ width: "100%" }}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function Dashboard() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState(0);
  const [certificates, setCertificates] = useState([]);
  const [forms, setForms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  const isAdmin = session?.user && (session.user as any).role === "ADMIN";

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString("es-AR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (status === "authenticated") {
      const fetchData = async () => {
        try {
          setIsLoading(true);
          const certResponse = await fetch("/api/admin/certificates");
          const certData = await certResponse.json();
          setCertificates(certData);

          const formsResponse = await fetch("/api/admin/forms");
          const formsData = await formsResponse.json();
          setForms(formsData);

          setIsLoading(false);
        } catch (err: any) {
          setError(
            "Error al cargar los datos: " + (err.message || "Error desconocido")
          );
          setIsLoading(false);
        }
      };

      fetchData();
    }
  }, [status, router]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  if (status === "loading") {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <Navigation />
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 3, borderRadius: 2 }}>
          <Box sx={{ mb: 4 }}>
            <Typography
              variant="h4"
              component="h1"
              gutterBottom
              fontWeight="bold"
            >
              Panel de Control
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Bienvenido{session?.user?.name ? `, ${session.user.name}` : ""}.
              Aquí puedes gestionar tus certificados y formularios.
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            aria-label="dashboard tabs"
            sx={{
              borderBottom: 1,
              borderColor: "divider",
              mb: 2,
            }}
          >
            <Tab label="Resumen" />
            <Tab label="Certificados" />
            <Tab label="Formularios" />
          </Tabs>

          <TabPanel value={activeTab} index={0}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                      <DescriptionIcon color="primary" sx={{ mr: 1 }} />
                      <Typography variant="h6" component="h2">
                        Certificados Recientes
                      </Typography>
                    </Box>
                    <Divider sx={{ mb: 2 }} />

                    {isLoading ? (
                      <Box
                        sx={{ display: "flex", justifyContent: "center", p: 2 }}
                      >
                        <CircularProgress size={24} />
                      </Box>
                    ) : certificates.length > 0 ? (
                      certificates.slice(0, 3).map((cert: any) => (
                        <Box
                          key={cert.id}
                          sx={{
                            mb: 2,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Box>
                            <Typography variant="body1">{cert.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              Fecha: {formatDate(cert.createdAt)}
                            </Typography>
                          </Box>
                          {/* <Chip
                            label={cert.status}
                            color={
                              cert.status === "Emitido" ? "success" : "warning"
                            }
                            size="small"
                          /> */}
                        </Box>
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No hay certificados disponibles.
                      </Typography>
                    )}
                  </CardContent>
                  <CardActions>
                    <Button
                      size="small"
                      onClick={() => setActiveTab(1)}
                      startIcon={<FileCopyIcon />}
                    >
                      Ver todos
                    </Button>
                  </CardActions>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                      <AssignmentIcon color="primary" sx={{ mr: 1 }} />
                      <Typography variant="h6" component="h2">
                        Formularios Recientes
                      </Typography>
                    </Box>
                    <Divider sx={{ mb: 2 }} />

                    {isLoading ? (
                      <Box
                        sx={{ display: "flex", justifyContent: "center", p: 2 }}
                      >
                        <CircularProgress size={24} />
                      </Box>
                    ) : forms.length > 0 ? (
                      forms.slice(0, 3).map((form: any) => (
                        <Box
                          key={form.id}
                          sx={{
                            mb: 2,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <Box>
                            <Typography variant="body1">{form.name}</Typography>
                            <Typography variant="body2" color="text.secondary">
                              Fecha: {formatDate(form.createdAt)}
                            </Typography>
                          </Box>
                          {/* <Chip
                            label={form.status}
                            color={
                              form.status === "Completado"
                                ? "success"
                                : "warning"
                            }
                            size="small"
                          /> */}
                        </Box>
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No hay formularios disponibles.
                      </Typography>
                    )}
                  </CardContent>
                  <CardActions>
                    <Button
                      size="small"
                      onClick={() => setActiveTab(2)}
                      startIcon={<FileCopyIcon />}
                    >
                      Ver todos
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={activeTab} index={1}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 3,
              }}
            >
              <Typography variant="h6" component="h2">
                Mis Certificados
              </Typography>
              {isAdmin && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => router.push("/admin/certificates/new")}
                >
                  Nuevo Certificado
                </Button>
              )}
            </Box>

            {isLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                <CircularProgress />
              </Box>
            ) : certificates.length > 0 ? (
              <Grid container spacing={3}>
                {certificates.map((cert: any) => (
                  <Grid item xs={12} sm={6} md={4} key={cert.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" component="h3">
                          {cert.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 1 }}
                        >
                          Fecha: {formatDate(cert.createdAt)}
                        </Typography>
                        {/* <Chip
                          label={cert.status}
                          color={
                            cert.status === "Emitido" ? "success" : "warning"
                          }
                          size="small"
                        /> */}
                      </CardContent>
                      <CardActions>
                        <Button size="small">Ver</Button>
                        <Button size="small">Descargar</Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box sx={{ textAlign: "center", py: 4 }}>
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No hay certificados disponibles.
                </Typography>
                {isAdmin && (
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => router.push("/admin/certificates/new")}
                    sx={{ mt: 2 }}
                  >
                    Crear Certificado
                  </Button>
                )}
              </Box>
            )}
          </TabPanel>

          <TabPanel value={activeTab} index={2}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 3,
              }}
            >
              <Typography variant="h6" component="h2">
                Mis Formularios
              </Typography>
              {isAdmin && (
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => router.push("/admin/forms/new")}
                >
                  Nuevo Formulario
                </Button>
              )}
            </Box>

            {isLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                <CircularProgress />
              </Box>
            ) : forms.length > 0 ? (
              <Grid container spacing={3}>
                {forms.map((form: any) => (
                  <Grid item xs={12} sm={6} md={4} key={form.id}>
                    <Card variant="outlined">
                      <CardContent>
                        <Typography variant="h6" component="h3">
                          {form.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 1 }}
                        >
                          Fecha: {formatDate(form.createdAt)}
                        </Typography>
                        {/* <Chip
                          label={form.status}
                          color={
                            form.status === "Completado" ? "success" : "warning"
                          }
                          size="small"
                        /> */}
                      </CardContent>
                      <CardActions>
                        <Button size="small">Ver</Button>
                        <Button size="small">Editar</Button>
                      </CardActions>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Box sx={{ textAlign: "center", py: 4 }}>
                <Typography variant="body1" color="text.secondary" gutterBottom>
                  No hay formularios disponibles.
                </Typography>
                {isAdmin && (
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => router.push("/admin/forms/new")}
                    sx={{ mt: 2 }}
                  >
                    Crear Formulario
                  </Button>
                )}
              </Box>
            )}
          </TabPanel>
        </Paper>
      </Container>
    </>
  );
}
