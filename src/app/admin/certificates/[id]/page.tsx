"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/common/DashboardLayout";
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  Button,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import Image from "next/image";
import Link from "next/link";

interface CertificateElement {
  id: string;
  type: "TEXT" | "IMAGE";
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  fontColor?: string;
  fontFamily?: string;
  content?: string;
}

interface Certificate {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  createdAt: string;
  updatedAt: string;
  elements: CertificateElement[];
}

export default function ViewCertificate() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const { id } = params || {};
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (session?.user?.role !== "ADMIN") {
      router.push("/client");
    }
  }, [session, status, router]);

  useEffect(() => {
    if (!id) return;

    const fetchCertificate = async () => {
      try {
        const res = await fetch(`/api/admin/certificates/${id}`);
        if (!res.ok) throw new Error("Error al obtener el certificado");
        const data = await res.json();
        setCertificate(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchCertificate();
  }, [id]);

  useEffect(() => {
    const handleResize = () => {
      if (certificate) {
        const maxWidth = window.innerWidth - 48; 
        const scaleCalc = Math.min(maxWidth / certificate.width, 1);
        setScale(scaleCalc);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [certificate]);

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
      <DashboardLayout title="Certificado no encontrado">
        <Box sx={{ textAlign: "center", mt: 10 }}>
          <Typography variant="h6">No se encontró el certificado.</Typography>
          <Button
            variant="contained"
            startIcon={<ArrowBackIcon />}
            component={Link}
            href="/admin/certificates"
            sx={{ mt: 2 }}
          >
            Volver
          </Button>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title={`Certificado: ${certificate.name}`}>
      <Box
        sx={{
          mb: 3,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Button
          variant="outlined"
          startIcon={<ArrowBackIcon />}
          component={Link}
          href="/admin/certificates"
        >
          Volver
        </Button>

        <Button
          variant="contained"
          color="primary"
          component={Link}
          href={`/admin/certificates/${certificate.id}/edit`}
        >
          Editar certificado
        </Button>
      </Box>

      <Paper sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <Box
          sx={{
            position: "relative",
            width: certificate.width,
            height: certificate.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            border: "1px solid #ccc",
            borderRadius: "8px",
            overflow: "hidden",
            backgroundColor: "#f0f0f0",
          }}
        >
          {certificate.background && (
            <Image
              src={certificate.background}
              alt={certificate.name}
              fill
              style={{ objectFit: "cover", zIndex: 1 }}
            />
          )}

          {certificate.elements.map((el) => {
            if (el.type === "TEXT") {
              return (
                <Typography
                  key={el.id}
                  sx={{
                    position: "absolute",
                    top: el.y,
                    left: el.x,
                    fontSize: el.fontSize || 16,
                    color: el.fontColor || "#000",
                    fontFamily: el.fontFamily || "Arial",
                    zIndex: 2,
                    pointerEvents: "none",
                    whiteSpace: "pre-wrap",
                    width: el.width,
                    height: el.height,
                  }}
                >
                  {el.content || ""}
                </Typography>
              );
            }

            if (el.type === "IMAGE" && el.content) {
              return (
                <img
                  key={el.id}
                  src={el.content}
                  alt="element"
                  style={{
                    position: "absolute",
                    top: el.y,
                    left: el.x,
                    zIndex: 2,
                    pointerEvents: "none",
                    width: el.width || "auto",
                    height: el.height || "auto",
                  }}
                />
              );
            }

            return null;
          })}
        </Box>
      </Paper>
    </DashboardLayout>
  );
}
