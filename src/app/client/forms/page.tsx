"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActions,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ArticleIcon from "@mui/icons-material/Article";
import Link from "next/link";

interface Form {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  certificate: {
    id: string;
    name: string;
  } | null;
  _count: {
    fields: number;
  };
  submitted: boolean;
}

export default function ClientForms() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (session?.user?.role !== "CLIENT") {
      router.push("/admin");
    }
  }, [session, status, router]);

  useEffect(() => {
    const fetchForms = async () => {
      try {
        const response = await fetch("/api/client/forms");
        const data = await response.json();
        console.log("formularios", data);
        setForms(data);
      } catch (error: any) {
        console.error("Error fetching forms:", error);
        setError(error.message || "Error al cargar los formularios");
      } finally {
        setLoading(false);
      }
    };

    if (session?.user?.role === "CLIENT") {
      fetchForms();
    }
  }, [session]);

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

  return (
    <DashboardLayout title="Actualizar certificado">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1">
          Actualizar certificado
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Aquí puedes volver a completar los formularios que ya enviaste si
          necesitas cambiar algún dato. Una vez actualizado, recibirás un nuevo
          certificado en tu correo.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {forms.filter((f) => f.submitted).length === 0 ? (
        <Alert severity="info">
          No tienes certificados enviados para actualizar.
        </Alert>
      ) : (
        <Grid container spacing={3}>
          {forms
            .filter((form) => form.submitted)
            .map((form) => (
              <Grid item xs={12} md={6} lg={4} key={form.id}>
                <Card
                  sx={{
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    bgcolor: "action.hover",
                  }}
                >
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                      <CheckCircleIcon color="success" sx={{ mr: 1 }} />
                      <Typography variant="h6" component="h2">
                        {form.title}
                      </Typography>
                    </Box>

                    <Chip
                      label="Completado"
                      color="success"
                      size="small"
                      sx={{ mb: 2 }}
                    />

                    <Typography
                      variant="body2"
                      color="text.secondary"
                      paragraph
                    >
                      {form.description || "Sin descripción"}
                    </Typography>

                    <Divider sx={{ my: 1 }} />

                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 1,
                        mt: 2,
                      }}
                    >
                      <Chip
                        label={`${form._count.fields} campos`}
                        size="small"
                        variant="outlined"
                      />

                      {form.certificate && (
                        <Chip
                          icon={<ArticleIcon />}
                          label={`Certificado: ${form.certificate.name}`}
                          color="primary"
                          size="small"
                        />
                      )}
                    </Box>
                  </CardContent>
                  <CardActions>
                    <Button
                      component={Link}
                      href={`/client/forms/${form.id}`}
                      size="small"
                      color="primary"
                      fullWidth
                    >
                      Actualizar certificado
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
        </Grid>
      )}
    </DashboardLayout>
  );
}
