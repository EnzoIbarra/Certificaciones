'use client';

import React from 'react';
import {
  Box,
  TextField,
  Grid,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
} from "@mui/material";

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  age: string;
  municipality: string;
  organizationType: string;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  age?: string;
  municipality?: string;
  organizationType?: string;
}

interface Props {
  formData: FormData;
  onChange: (field: keyof FormData, value: string) => void;
  errors?: FormErrors;
}

const UpdateForm: React.FC<Props> = ({ formData, onChange, errors = {} }) => {
  const organizationTypes = [
    { value: 'university', label: 'Universidad' },
    { value: 'ngo', label: 'ONG' },
    { value: 'union', label: 'Sindicato' },
  ];


  return (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Nombre"
            name="firstName"
            value={formData.firstName}
            onChange={(e) => onChange('firstName', e.target.value)}
            required
            error={!!errors.firstName}
            helperText={errors.firstName}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Apellido"
            name="lastName"
            value={formData.lastName}
            onChange={(e) => onChange('lastName', e.target.value)}
            required
            error={!!errors.lastName}
            helperText={errors.lastName}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Correo electrónico"
            name="email"
            type="email"
            value={formData.email}
            onChange={(e) => onChange('email', e.target.value)}
            required
            disabled
            error={!!errors.email}
            helperText={errors.email || "El email no se puede modificar"}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Teléfono"
            name="phone"
            value={formData.phone}
            onChange={(e) => onChange('phone', e.target.value)}
            required
            error={!!errors.phone}
            helperText={errors.phone}
            placeholder="Ej: +54 11 1234-5678"
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Edad"
            name="age"
            type='number'
            value={formData.age}
            onChange={(e) => onChange('age', e.target.value)}
            required
            inputProps={{ min: 18, max: 120 }}
            error={!!errors.age}
            helperText={errors.age}
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <TextField
            fullWidth
            label="Municipio"
            name="municipality"
            value={formData.municipality}
            onChange={(e) => onChange('municipality', e.target.value)}
            required
            error={!!errors.municipality}
            helperText={errors.municipality}
          />
        </Grid>

        <Grid item xs={12}>
          <FormControl fullWidth required error={!!errors.organizationType}>
            <InputLabel>Tipo de organización</InputLabel>
            <Select
              name="organizationType"
              value={formData.organizationType}
              onChange={(e) => onChange('organizationType', e.target.value)}
              label="Tipo de organización"
            >
              {organizationTypes.map((type) => (
                <MenuItem key={type.value} value={type.value}>
                  {type.label}
                </MenuItem>
              ))}
            </Select>
            {errors.organizationType && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.75 }}>
                {errors.organizationType}
              </Typography>
            )}
          </FormControl>
        </Grid>
      </Grid>
    </Box>
  );
};

export default UpdateForm;