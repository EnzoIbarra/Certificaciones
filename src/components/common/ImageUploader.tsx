"use client";

import { useState } from "react";
import { Box, Button, Typography, CircularProgress } from "@mui/material";

interface ImageUploaderProps {
  label?: string;
  value?: string;
  onChange: (url: string) => void;
}

export default function ImageUploader({ label, value, onChange }: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      setUploading(true);
      const res = await fetch("/api/upload/cloudinary", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Error al subir la imagen");

      onChange(data.url);
    } catch (err: any) {
      alert("Error al subir la imagen: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box sx={{ mb: 2 }}>
      {label && (
        <Typography variant="subtitle1" sx={{ mb: 1 }}>
          {label}
        </Typography>
      )}

      {value && (
        <Box sx={{ mb: 2 }}>
          <img
            src={value}
            alt="Vista previa"
            style={{
              width: 100,
              maxHeight: 100,
              objectFit: "cover",
              borderRadius: 8,
              border: "1px solid #ddd",
            }}
          />
        </Box>
      )}

      <Box sx={{ display: "flex", gap: 1 }}>
        <Button
          variant="contained"
          component="label"
          color="primary"
          disabled={uploading}
        >
          {uploading ? (
            <>
              <CircularProgress size={20} color="inherit" sx={{ mr: 1 }} />
              Subiendo...
            </>
          ) : (
            "Subir imagen"
          )}
          <input
            type="file"
            hidden
            accept="image/*"
            onChange={handleFileChange}
          />
        </Button>

        {value && (
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => onChange("")}
          >
            Quitar
          </Button>
        )}
      </Box>
    </Box>
  );
}
