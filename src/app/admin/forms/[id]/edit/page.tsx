"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import FormBuilder, { UIFormField } from "@/components/admin/FormBuilder";
import {
  Box,
  Typography,
  Paper,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Snackbar,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import SaveIcon from "@mui/icons-material/Save";
import Link from "next/link";

interface Certificate {
  id: string;
  name: string;
  variables: string[];
}
interface FormData {
  id: string;
  title: string;
  description: string;
  certificateId: string | null;
  fields: UIFormField[];
  _count: { submissions: number };
}

export default function EditForm({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [certificateId, setCertificateId] = useState("");
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [certificateVariables, setCertificateVariables] = useState<string[]>(
    []
  );
  const [fields, setFields] = useState<UIFormField[]>([]);
  const [loading, setLoading] = useState(true);
  const [certificatesLoading, setCertificatesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [hasSubmissions, setHasSubmissions] = useState(false);
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  const baseVariables = [
    "name",
    "email",
    "phone",
    "organization",
    "organizationType",
    "position",
    "certificationType",
  ];

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    else if (session?.user?.role !== "ADMIN") router.push("/client");
  }, [session, status, router]);

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const res = await fetch("/api/admin/certificates");
        const data: Certificate[] = await res.json();
        setCertificates(data);
      } catch (err) {
        console.error(err);
      } finally {
        setCertificatesLoading(false);
      }
    };

    const fetchForm = async () => {
      try {
        const res = await fetch(`/api/admin/forms/${params.id}`);
        if (!res.ok) throw new Error("Formulario no encontrado");
        const data: FormData = await res.json();

        setTitle(data.title);
        setDescription(data.description || "");
        setCertificateId(data.certificateId || "");
        setHasSubmissions(data._count.submissions > 0);
        setFields(data.fields);
        const cert = certificates.find((c) => c.id === data.certificateId);
        setCertificateVariables([...(cert?.variables || []), ...baseVariables]);
      } catch (err: any) {
        setError(err.message || "Error al cargar formulario");
      } finally {
        setLoading(false);
      }
    };

    if (session?.user?.role === "ADMIN") {
      fetchCertificates();
      fetchForm();
    }
  }, [session, params.id]);

  useEffect(() => {
    const cert = certificates.find((c) => c.id === certificateId);
    setCertificateVariables([...(cert?.variables || []), ...baseVariables]);
  }, [certificateId, certificates]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      if (!title) return setError("El título es requerido");

      const payloadFields = fields.map((f) => ({
        ...f,
        options: f.options?.join(",") || null,
      }));

      const res = await fetch(`/api/admin/forms/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          certificateId: certificateId || null,
          fields: payloadFields,
        }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(data.message || "Error al actualizar formulario");
      setSnackbar({
        open: true,
        message: "Formulario actualizado",
        severity: "success",
      });
      setTimeout(() => router.push("/admin/forms"), 1500);
    } catch (err: any) {
      setError(err.message || "Error");
      setSnackbar({
        open: true,
        message: err.message || "Error",
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading" || loading || certificatesLoading)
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

  return (
    <DashboardLayout title="Editar Formulario">
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h4">Editar Formulario</Typography>
        <Button
          component={Link}
          href="/admin/forms"
          startIcon={<ArrowBackIcon />}
          variant="outlined"
        >
          Volver
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {hasSubmissions && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Este formulario tiene envíos, solo se puede editar información
          general.
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              label="Título"
              fullWidth
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Certificado (Opcional)</InputLabel>
              <Select
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
              >
                <MenuItem value="">
                  <em>Ninguno</em>
                </MenuItem>
                {certificates.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Descripción"
              fullWidth
              multiline
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Grid>
        </Grid>
      </Paper>

      <Typography
        variant="h5"
        sx={{ mb: 2, display: "flex", alignItems: "center" }}
      >
        Campos del Formulario{" "}
        {hasSubmissions && (
          <Chip
            label="Solo lectura"
            color="warning"
            size="small"
            sx={{ ml: 2 }}
          />
        )}
      </Typography>
      <FormBuilder
        fields={fields}
        onFieldsChange={setFields}
        certificateVariables={certificateVariables}
      />

      <Box sx={{ mt: 4, display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Guardando..." : "Guardar Cambios"}
        </Button>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
}
