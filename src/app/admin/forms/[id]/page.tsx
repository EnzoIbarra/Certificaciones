"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import {
  Box,
  Typography,
  Paper,
  Button,
  Grid,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemText,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Tabs,
  Tab,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import DownloadIcon from "@mui/icons-material/Download";
import VisibilityIcon from "@mui/icons-material/Visibility";
import Link from "next/link";

interface Certificate {
  id: string;
  name: string;
}
interface FormField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  placeholder?: string;
  options?: string[];
}
interface FormSubmission {
  id: string;
  createdAt: string;
  data: Record<string, any>;
  user: { id: string; name: string; email: string };
}
interface FormData {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  certificateId: string | null;
  certificate: Certificate | null;
  fields: FormField[];
  submissions: FormSubmission[];
  _count: { submissions: number };
}

export default function FormDetails({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [form, setForm] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    else if (session?.user?.role !== "ADMIN") router.push("/client");
  }, [session, status, router]);
  useEffect(() => {
    const fetchForm = async () => {
      try {
        const res = await fetch(`/api/admin/forms/${params.id}`);
        if (!res.ok) throw new Error("Formulario no encontrado");
        setForm(await res.json());
      } catch (err: any) {
        setError(err.message || "Error al cargar");
      } finally {
        setLoading(false);
      }
    };
    if (session?.user?.role === "ADMIN") fetchForm();
  }, [session, params.id]);

  const handleTabChange = (e: any, newVal: number) => setTabValue(newVal);
  const getFieldTypeLabel = (type: string) => {
    switch (type) {
      case "TEXT":
        return "Texto";
      case "EMAIL":
        return "Email";
      case "NUMBER":
        return "Número";
      case "DATE":
        return "Fecha";
      case "SELECT":
        return "Selección";
      case "CHECKBOX":
        return "Casilla de verificación";
      case "TEXTAREA":
        return "Área de texto";
      default:
        return type;
    }
  };

  const handleExportSubmissions = () => {
    if (!form) return;
    const headers = [
      "ID",
      "Usuario",
      "Email",
      "Fecha",
      ...form.fields.map((f) => f.label),
    ];
    const rows = form.submissions.map((s) => [
      s.id,
      s.user.name,
      s.user.email,
      new Date(s.createdAt).toLocaleString(),
      ...form.fields.map((f) =>
        f.type === "CHECKBOX"
          ? s.data[f.id]
            ? "Sí"
            : "No"
          : s.data[f.id] || ""
      ),
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${form.title.replace(/\s+/g, "_")}_submissions.csv`;
    link.click();
  };

  if (status === "loading" || loading)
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
  if (error)
    return (
      <DashboardLayout title="Error">
        <Alert severity="error">{error}</Alert>
        <Button
          component={Link}
          href="/admin/forms"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver
        </Button>
      </DashboardLayout>
    );
  if (!form)
    return (
      <DashboardLayout title="Formulario no encontrado">
        <Alert severity="warning">El formulario solicitado no existe.</Alert>
        <Button
          component={Link}
          href="/admin/forms"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver
        </Button>
      </DashboardLayout>
    );

  return (
    <DashboardLayout title={`Formulario: ${form.title}`}>
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h4">{form.title}</Typography>
        <Box>
          <Button
            component={Link}
            href={`/admin/forms/${params.id}/edit`}
            startIcon={<EditIcon />}
            variant="contained"
            sx={{ mr: 2 }}
          >
            Editar
          </Button>
          <Button
            component={Link}
            href="/admin/forms"
            startIcon={<ArrowBackIcon />}
            variant="outlined"
          >
            Volver
          </Button>
        </Box>
      </Box>

      <Tabs value={tabValue} onChange={handleTabChange} sx={{ mb: 3 }}>
        <Tab label="Información General" />
        <Tab label="Vista Previa" />
        <Tab label={`Envíos (${form._count.submissions})`} />
      </Tabs>

      {tabValue === 0 && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, height: "100%" }}>
              <Typography variant="h6" gutterBottom>
                Detalles
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Título:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>{form.title}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Descripción:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>
                    {form.description || "Sin descripción"}
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Certificado:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  {form.certificate ? (
                    <Chip
                      label={form.certificate.name}
                      color="primary"
                      size="small"
                    />
                  ) : (
                    <Typography>Sin certificado</Typography>
                  )}
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Creación:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>
                    {new Date(form.createdAt).toLocaleString()}
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Actualización:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>
                    {new Date(form.updatedAt).toLocaleString()}
                  </Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Campos:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>{form.fields.length}</Typography>
                </Grid>
                <Grid item xs={4}>
                  <Typography variant="body2" color="text.secondary">
                    Envíos:
                  </Typography>
                </Grid>
                <Grid item xs={8}>
                  <Typography>{form._count.submissions}</Typography>
                </Grid>
              </Grid>
            </Paper>
          </Grid>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, height: "100%" }}>
              <Typography variant="h6" gutterBottom>
                Campos
              </Typography>
              <Divider sx={{ mb: 2 }} />
              {form.fields.length === 0 ? (
                <Typography color="text.secondary">Sin campos.</Typography>
              ) : (
                <List>
                  {form.fields.map((f, i) => (
                    <ListItem key={f.id} divider={i < form.fields.length - 1}>
                      <ListItemText
                        primary={f.label}
                        secondary={`Tipo: ${getFieldTypeLabel(f.type)}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </Paper>
          </Grid>
        </Grid>
      )}

      {tabValue === 1 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Vista Previa
          </Typography>
          <Divider sx={{ mb: 3 }} />
          {form.description && (
            <Typography paragraph>{form.description}</Typography>
          )}
          {form.fields.length === 0 ? (
            <Alert severity="info">No hay campos definidos</Alert>
          ) : (
            <Box component="form" sx={{ mt: 2 }}>
              {form.fields.map((f) => (
                <Box
                  key={f.id}
                  sx={{
                    mb: 2,
                    p: 2,
                    border: "1px solid #ccc",
                    borderRadius: 1,
                    bgcolor: "#f9f9f9",
                    minHeight: f.type === "TEXTAREA" ? "100px" : "40px",
                  }}
                >
                  {f.placeholder || `[Campo tipo ${getFieldTypeLabel(f.type)}]`}
                </Box>
              ))}
            </Box>
          )}
        </Paper>
      )}

      {tabValue === 2 && (
        <Paper sx={{ p: 3 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6">Envíos</Typography>
            {(form._count?.submissions || 0) > 0 && (
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportSubmissions}
              >
                Exportar CSV
              </Button>
            )}
          </Box>
          <Divider sx={{ mb: 3 }} />

          {(form._count?.submissions || 0) === 0 ? (
            <Alert severity="info">No hay envíos.</Alert>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Usuario</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Fecha</TableCell>
                    <TableCell align="right">Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(form.submissions || []).map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.user?.name || "N/A"}</TableCell>
                      <TableCell>{s.user?.email || "N/A"}</TableCell>
                      <TableCell>
                        {s.createdAt
                          ? new Date(s.createdAt).toLocaleString()
                          : "N/A"}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          component={Link}
                          href={`/admin/forms/${params.id}/submissions/${s.id}`}
                          title="Ver detalles"
                        >
                          <VisibilityIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      )}
    </DashboardLayout>
  );
}
