'use client';

import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Alert,
  CircularProgress,
  SelectChangeEvent
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: string;
  organizationType: string;
  municipality: string;
  description: string;
}

const CertificationRequestForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    age: '',
    organizationType: '',
    municipality: '',
    description: ''
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const organizationTypes = [
    { value: 'university', label: 'Universidad' },
    { value: 'ngo', label: 'ONG' },
    { value: 'union', label: 'Sindicato' },
  ];

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSelectChange = (event: SelectChangeEvent) => {
    const { name, value } = event.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/certification-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Error al enviar la solicitud');
      }

      setSuccess(true);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        age: '',
        organizationType: '',
        municipality: '',
        description: ''
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar la solicitud');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <Box textAlign="center" py={4}>
        <Alert severity="success" sx={{ mb: 3 }}>
          ¡Solicitud enviada exitosamente!
        </Alert>
        <Typography variant="h6" gutterBottom>
          Gracias por su interés
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Su solicitud ha sido recibida y será revisada por nuestro equipo.
          Le contactaremos pronto a través del correo electrónico proporcionado.
        </Typography>
        <Button
          variant="outlined"
          onClick={() => setSuccess(false)}
        >
          Enviar otra solicitud
        </Button>
      </Box>
    );
  }

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Nombre"
            name="firstName"
            value={formData.firstName}
            onChange={handleInputChange}
            required
            variant="outlined"
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Apellido"
            name="lastName"
            value={formData.lastName}
            onChange={handleInputChange}
            required
            variant="outlined"
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Correo electrónico"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
            variant="outlined"
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Teléfono"
            name="phone"
            value={formData.phone}
            onChange={handleInputChange}
            required
            variant="outlined"
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Edad"
            name="age"
            type="number"
            value={formData.age}
            onChange={handleInputChange}
            required
            variant="outlined"
            inputProps={{ min: 1, max: 120 }}
          />
        </Grid>

        <Grid item xs={12}>
          <FormControl fullWidth required>
            <InputLabel>Tipo de organización</InputLabel>
            <Select
              name="organizationType"
              value={formData.organizationType}
              onChange={handleSelectChange}
              label="Tipo de organización"
            >
              {organizationTypes.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Municipio"
            name="municipality"
            value={formData.municipality}
            onChange={handleInputChange}
            required
            variant="outlined"
          />
        </Grid>


        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Descripción del proyecto o certificación"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            multiline
            rows={4}
            variant="outlined"
            placeholder="Describa brevemente el tipo de certificaciones que necesita, cantidad estimada, características especiales, etc."
          />
        </Grid>

        <Grid item xs={12}>
          <Box textAlign="center" mt={2}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
              disabled={loading}
              sx={{ minWidth: 200 }}
            >
              {loading ? 'Enviando...' : 'Enviar Solicitud'}
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CertificationRequestForm;