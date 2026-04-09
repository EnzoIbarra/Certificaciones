'use client'

import { useState, useRef } from 'react'
import { 
  Box, 
  Button, 
  CircularProgress, 
  Typography, 
  Paper,
  Alert,
  Snackbar,
  IconButton
} from '@mui/material'
import CloudUploadIcon from '@mui/icons-material/CloudUpload'
import DeleteIcon from '@mui/icons-material/Delete'
import ImageIcon from '@mui/icons-material/Image'

interface ImageUploaderProps {
  onImageUploaded: (imageUrl: string) => void
  initialImage?: string
  label?: string
  folder?: string
}

export default function ImageUploader({
  onImageUploaded,
  initialImage = '',
  label = 'Subir Imagen',
  folder = 'certificados'
}: ImageUploaderProps) {
  const [image, setImage] = useState<string>(initialImage)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.includes('image/')) {
      setError('Por favor seleccione un archivo de imagen válido')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('El tamaño máximo de archivo es 5MB')
      return
    }

    try {
      setLoading(true)
      setError(null)

      const formData = new FormData()
      formData.append('file', file)

      const uploadResponse = await fetch('/api/upload/cloudinary', {
        method: 'POST',
        body: formData,
      })

      if (!uploadResponse.ok) {
        const errJson = await uploadResponse.json().catch(() => ({}))
        throw new Error(errJson?.error || 'Error al subir imagen')
      }

      const { url } = await uploadResponse.json()

      setImage(url)
      onImageUploaded(url)
    } catch (err: any) {
      console.error('Error uploading image:', err)
      setError(err.message || 'Error al subir imagen')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveImage = () => {
    setImage('')
    onImageUploaded('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <Box sx={{ width: '100%' }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: 'none' }}
        id="image-upload-input"
      />

      {!image ? (
        <Paper 
          variant="outlined" 
          sx={{ 
            p: 3, 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center',
            minHeight: 200,
            cursor: 'pointer',
            bgcolor: 'background.default',
            '&:hover': {
              bgcolor: 'action.hover',
            }
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          {loading ? (
            <CircularProgress size={40} />
          ) : (
            <>
              <CloudUploadIcon sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
              <Typography variant="subtitle1" gutterBottom>
                {label}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Arrastra una imagen o haz clic para seleccionar
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                Formatos: JPG, PNG, GIF, SVG (Máx. 5MB)
              </Typography>
            </>
          )}
        </Paper>
      ) : (
        <Box sx={{ position: 'relative' }}>
          <Paper 
            variant="outlined" 
            sx={{ 
              p: 1,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <Box
              component="img"
              src={image}
              alt="Uploaded image"
              sx={{
                width: '100%',
                height: 'auto',
                maxHeight: '300px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
            <Box 
              sx={{ 
                position: 'absolute', 
                top: 8, 
                right: 8, 
                bgcolor: 'rgba(0,0,0,0.5)',
                borderRadius: '50%',
              }}
            >
              <IconButton 
                size="small" 
                onClick={handleRemoveImage}
                sx={{ color: 'white' }}
              >
                <DeleteIcon />
              </IconButton>
            </Box>
          </Paper>
          <Button
            variant="outlined"
            startIcon={<ImageIcon />}
            onClick={() => fileInputRef.current?.click()}
            sx={{ mt: 1 }}
            size="small"
          >
            Cambiar imagen
          </Button>
        </Box>
      )}

      <Snackbar 
        open={!!error} 
        autoHideDuration={6000} 
        onClose={() => setError(null)}
      >
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      </Snackbar>
    </Box>
  )
}
