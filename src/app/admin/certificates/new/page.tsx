"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import CertificateDesigner from "@/components/admin/CertificateDesigner";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  Grid,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Link from "next/link";

export default function NewCertificate() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [name, setName] = useState("");
  const [width, setWidth] = useState(600);
  const [height, setHeight] = useState(400);
  const [background, setBackground] = useState(
    "https://via.placeholder.com/600x400/FFFFFF/FFFFFF"
  );
  const [elements, setElements] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (session?.user?.role !== "ADMIN") {
      router.push("/client");
    }
  }, [session, status, router]);

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      if (!name) {
        setError("El nombre del certificado es requerido");
        return;
      }
      if (!width || !height) {
        setError("Las dimensiones son requeridas");
        return;
      }

      const sanitizedElements = elements.map((el) => ({
        type: el.type,
        content: el.content,
        x: el.x,
        y: el.y,
        width: el.width,
        height: el.height,
        fontSize: el.fontSize ?? 14,
        fontFamily: el.fontFamily ?? "Arial",
        fontColor: el.fontColor ?? "#000",
        isVariable: el.type === "VARIABLE",
        variableName:
          el.type === "VARIABLE"
            ? (el.variableName || el.content || "").replace(/[{}]/g, "").trim()
            : null,
      }));

      const response = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          width,
          height,
          background,
          elements: sanitizedElements,
        }),
      });

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.message || "Error al crear el certificado");

      setSnackbar({
        open: true,
        message: "Certificado creado correctamente",
        severity: "success",
      });

      setTimeout(
        () => router.push(`/admin/certificates/${data.id}/edit`),
        1500
      );
    } catch (err: any) {
      setError(err.message || "Error al crear el certificado");
      setSnackbar({
        open: true,
        message: `Error: ${err.message || "Error desconocido"}`,
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleElementsChange = (updatedElements: any[]) =>
    setElements(updatedElements);
  const handleCloseSnackbar = () => setSnackbar({ ...snackbar, open: false });

  if (status === "loading")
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

  if (status === "unauthenticated") return null;
  if (session?.user?.role !== "ADMIN") return null;

  return (
    <DashboardLayout title="Nuevo Certificado">
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h4" component="h1">
          Crear Nuevo Certificado
        </Typography>
        <Button
          component={Link}
          href="/admin/certificates"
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

      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              label="Nombre del Certificado"
              fullWidth
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="URL de la imagen de fondo (opcional)"
              fullWidth
              value={background}
              onChange={(e) => setBackground(e.target.value)}
              placeholder="https://ejemplo.com/imagen.jpg"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="Ancho (px)"
              type="number"
              fullWidth
              value={width}
              onChange={(e) => setWidth(Number(e.target.value))}
              InputProps={{ inputProps: { min: 100 } }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField
              label="Alto (px)"
              type="number"
              fullWidth
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              InputProps={{ inputProps: { min: 100 } }}
            />
          </Grid>
        </Grid>
      </Paper>

      <Box sx={{ mb: 4, display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="contained"
          color="primary"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Guardando..." : "Guardar Certificado"}
        </Button>
      </Box>

      <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
        Diseño del Certificado
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Después de guardar, podrás añadir elementos dinámicos al diseño.
      </Typography>

      <Box sx={{ border: "1px dashed #ccc", height: "500px" }}>
        {elements.length > 0 ? (
          <CertificateDesigner
            width={width}
            height={height}
            backgroundImage={background}
            elements={elements}
            onElementsChange={handleElementsChange}
          />
        ) : (
          <Box
            sx={{
              height: "100%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Typography variant="body1" color="text.secondary">
              Guarde el certificado para comenzar a diseñarlo
            </Typography>
          </Box>
        )}
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </DashboardLayout>
  );
}
