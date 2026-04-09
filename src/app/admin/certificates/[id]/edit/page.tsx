"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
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
  Tabs,
  Tab,
} from "@mui/material";
import SaveIcon from "@mui/icons-material/Save";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Link from "next/link";
import CertificateDesigner from "@/components/admin/CertificateDesigner";
import ImageUploader from "@/components/common/ImageUploader";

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
      id={`certificate-tabpanel-${index}`}
      aria-labelledby={`certificate-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export default function EditCertificate({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tabValue, setTabValue] = useState(0);
  const [certificate, setCertificate] = useState<any>(null);
  const [name, setName] = useState("");
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [background, setImageUrl] = useState("");
  const [elements, setElements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

useEffect(()=>{
  if (elements.length > 0) {
    const draftKey = `certificate-draft-${id}`;
    const draftData = {
      elements,
      timestamp: Date.now(),
      name,
      width,
      height,
      background
    };
    localStorage.setItem(draftKey, JSON.stringify(draftData))
  }
}, [elements, id, name, width, height, background]);

useEffect(() => {
  if (certificate && elements.length === 0) {
    const draftKey = `certificate-draft-${id}`;
    const savedDraft = localStorage.getItem(draftKey);

    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        const draftTime = new Date(draft.timestamp)
        const serverTime = new Date(certificate.updatedAt || 0);

        if (draftTime > serverTime) {
          setElements(draft.elements || [])
        }
      } catch (error) {
        console.error('Error cargando borrador:', error);
      }
    }
  }
}, [certificate, id])

  const baseVariables = [
    { name: "firstName", label: "Nombre" },
    { name: "lastName", label: "Apellido" },
    { name: "email", label: "Correo electrónico" },
    { name: "phone", label: "Teléfono" },
    { name: "organizationType", label: "Tipo de organización" },
    { name: "profile_image", label: "Imagen de perfil del usuario" },
    { name: "firstName", label: "Nombre" },
    { name: "lastName", label: "Apellido" },
    { name: "age", label: "Edad" },
    { name: "municipality", label: "Municipio" },
    { name: "description", label: "Descripción" },
  ];

  const formVariables =
    certificate?.form?.fields?.map((f: any) => ({
      name: f.label
        ?.toLowerCase()
        .replace(/\s+/g, "_")
        .replace(/[^\w_]/g, ""),
      label: f.label,
    })) || [];

  const availableVariables = [...baseVariables, ...formVariables];

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (session?.user?.role !== "ADMIN") {
      router.push("/client");
    }
  }, [session, status, router]);

  useEffect(() => {
    const fetchCertificate = async () => {
      try {
        const response = await fetch(`/api/admin/certificates/${id}`);

        if (!response.ok) {
          throw new Error("Error al cargar el certificado");
        }

        const data = await response.json();
        setCertificate(data);
        setName(data.name);
        setWidth(data.width);
        setHeight(data.height);
        setImageUrl(data.background || "");
        setElements(data.elements || []);
      } catch (error: any) {
        setError(error.message || "Error al cargar el certificado");
      } finally {
        setLoading(false);
      }
    };

    if (session?.user?.role === "ADMIN") {
      fetchCertificate();
    }
  }, [id, session]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");

      if (!name) {
        setError("El nombre del certificado es requerido");
        return;
      }

      if (!width || !height) {
        setError("Las dimensiones del certificado son requeridas");
        return;
      }

      const sanitizedElements = elements.map((el) => {
        const variableLabel = el.content?.replace(/[{}]/g, "").trim() || "";

        const matchedBaseVar = baseVariables.find(
          (v) => v.label.toLowerCase() === variableLabel.toLowerCase()
        );

        const variableName = el.variableName
          ? el.variableName
          : matchedBaseVar
            ? matchedBaseVar.name
            : undefined;

        return {
          ...el,
          fontSize: el.fontSize ?? 14,
          fontFamily: el.fontFamily ?? "Arial",
          fontColor: el.fontColor ?? "#000",
          isVariable: !!variableName,
          variableName: variableName ?? null,
        };
      });

      console.log("elementos de certificado", sanitizedElements);

      const response = await fetch(`/api/admin/certificates/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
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
        throw new Error(data.message || "Error al actualizar el certificado");

      localStorage.removeItem(`certificate-draft-${id}`);

      setSnackbar({
        open: true,
        message: "Certificado actualizado correctamente",
        severity: "success",
      });
    } catch (err: any) {
      setError(err.message || "Error al actualizar el certificado");
      setSnackbar({
        open: true,
        message: `Error: ${err.message || "Error desconocido"}`,
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleElementsChange = (updatedElements: any[]) => {
    setElements(updatedElements);
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (status === "loading" || loading) {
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

  if (!certificate) {
    return (
      <DashboardLayout title="Error">
        <Alert severity="error">
          {error || "No se pudo cargar el certificado"}
        </Alert>
        <Button
          component={Link}
          href="/admin/certificates"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver a la lista
        </Button>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Editar Certificado">
      <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h4" component="h1">
          Editar Certificado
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

      <Box
        sx={{
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 2,
          flexDirection: {
            xs: "column",
            sm: "row",
          },
        }}
      >
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          aria-label="certificate tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            flex: 1,
            minWidth: 0,
          }}
        >
          <Tab label="Información General" />
          <Tab label="Diseño del Certificado" />
        </Tabs>

        <Box
          sx={{
            mb: { xs: 1, sm: 2 },
            display: "flex",
            justifyContent: {
              xs: "center",
              sm: "flex-end",
            },
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          <Button
            variant="contained"
            color="primary"
            startIcon={<SaveIcon />}
            onClick={handleSave}
            disabled={saving}
            sx={{
              width: {
                xs: "100%",
                sm: "auto",
              },
            }}
          >
            {saving ? "Guardando..." : "Guardar Cambios"}
          </Button>
        </Box>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Paper sx={{ p: 3 }}>
          <Grid container spacing={4}>
            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <TextField
                  label="Nombre del Certificado"
                  fullWidth
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />

                <TextField
                  label="Ancho (px)"
                  type="number"
                  fullWidth
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  required
                  InputProps={{ inputProps: { min: 100 } }}
                />

                <TextField
                  label="Alto (px)"
                  type="number"
                  fullWidth
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  required
                  InputProps={{ inputProps: { min: 100 } }}
                />
              </Box>
            </Grid>

            <Grid item xs={12} md={6}>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <TextField
                  label="URL de la imagen de fondo (opcional)"
                  fullWidth
                  value={background}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://ejemplo.com/imagen.jpg"
                />

                <ImageUploader
                  label="O sube una imagen desde tu computadora"
                  value={background}
                  onChange={(url) => setImageUrl(url)}
                />
              </Box>
            </Grid>
          </Grid>
        </Paper>
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <CertificateDesigner
          width={width}
          height={height}
          backgroundImage={background}
          elements={elements}
          onElementsChange={handleElementsChange}
          availableVariables={availableVariables}
        />
      </TabPanel>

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
