"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Grid,
  Snackbar,
  Alert,
  CircularProgress,
  FormHelperText,
  Divider,
  IconButton,
} from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DeleteIcon from "@mui/icons-material/Delete";
import ImageIcon from "@mui/icons-material/Image";
import Link from "next/link";
import RequestForm from "../components/RequestForm";
import ImageUploader from "@/components/admin/ImageUploader";

interface FormField {
  id: string;
  label: string;
  type:
    | "TEXT"
    | "EMAIL"
    | "NUMBER"
    | "DATE"
    | "SELECT"
    | "CHECKBOX"
    | "TEXTAREA"
    | "IMAGE";
  required: boolean;
  placeholder?: string;
  options?: string[];
}

interface Form {
  id: string;
  title: string;
  description: string;
  certificateId: string | null;
  certificate: {
    id: string;
    name: string;
  } | null;
  fields: FormField[];
}

export default function FormSubmission({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestFormErrors, setRequestFormErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [imageError, setImageError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [snackbar, setSnackbar] = useState({
    open: false,
    message: "",
    severity: "success" as "success" | "error",
  });

  const [certificateImageUrl, setCertificateImageUrl] = useState<string>("");

  const handleImageUpload = (url: string) => {
    setCertificateImageUrl(url);
    if (url) {
      setImageError('');
    }
  };

  const [imagePreviews, setImagePreviews] = useState<Record<string, string>>(
    {}
  );

  const [requestFormData, setRequestFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    age: "",
    municipality: "",
    organizationType: "",
  });

  const validateRequestField = (name: string, value: string): string | undefined => {
    if (name === 'firstName' || name === 'lastName') {
      if (!value || value.trim() === '') return 'Este campo es requerido';
      if (value.length < 3) return 'Mínimo 3 caracteres';
      if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(value)) return 'Solo se permiten letras, espacios y acentos';
    }

    if (name === 'email') {
      if (!value || value.trim() === '') return 'Este campo es requerido';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Formato de email inválido';
    }

    if (name === 'phone') {
      if (!value || value.trim() === '') return 'Este campo es requerido';
      if (value.length < 8) return 'Mínimo 8 dígitos';
      if (!/^[\d\s\-\(\)\+]+$/.test(value)) return 'Formato de teléfono inválido';
    }

    if (name === 'age') {
      if (!value || value.trim() === '') return 'Este campo es requerido';
      const ageNum = parseInt(value);
      if (isNaN(ageNum) || ageNum < 18 || ageNum > 80) return 'La edad debe estar entre 18 y 80 años';
    }

    if (name === 'municipality') {
      if (!value || value.trim() === '') return 'Este campo es requerido';
      if (value.length < 2) return 'Mínimo 2 caracteres';
    }

    if (name === 'organizationType') {
      if (!value || value.trim() === '') return 'Debe seleccionar un tipo de organización';
    }

    return undefined;
  };

  const handleRequestFormChange = (field: string, value: string) => {
    setRequestFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setTouched(prev => ({ ...prev, [field]: true }));

    const error = validateRequestField(field, value);
    setRequestFormErrors((prev) => ({
      ...prev,
      [field]: error || '',
    }));
  };

  useEffect(() => {
    const fetchForm = async () => {
      try {
        const response = await fetch(`/api/usuario/forms/${params.id}`);

        if (!response.ok) throw new Error("Formulario no encontrado");

        const data = await response.json();
        setForm(data);

        const initialValues: Record<string, any> = {};
        data.fields.forEach((field: FormField) => {
          if (field.type === "CHECKBOX") {
            initialValues[field.id] = false;
          } else if (field.type === "IMAGE") {
            initialValues[field.id] = null;
          } else {
            initialValues[field.id] = "";
          }
        });
        setFormValues(initialValues);
      } catch (error: any) {
        console.error("Error fetching form:", error);
        setError(error.message || "Error al cargar el formulario");
      } finally {
        setLoading(false);
      }
    };
    fetchForm();
  }, [params.id]);

  const handleInputChange = (fieldId: string, value: any) => {
    setFormValues({
      ...formValues,
      [fieldId]: value,
    });

    setTouched(prev => ({ ...prev, [fieldId]: true }));

    const field = form?.fields.find(f => f.id === fieldId);
    if (field) {
      let error: string | undefined;
      
      if (field.required && (
        value === undefined ||
        value === null ||
        (typeof value === 'string' && value.trim() === '') ||
        (field.type === 'CHECKBOX' && !value)
      )) {
        error = `${field.label} es requerido`;
      } else if (value && typeof value === 'string' && value.trim() !== '') {
        if (field.type === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          error = 'Formato de email inválido';
        } else if (field.type === 'NUMBER' && isNaN(Number(value))) {
          error = 'Debe ser un número válido';
        }
      }
      
      setErrors(prev => ({ ...prev, [fieldId]: error || '' }));
    }
  };

  const handleImageChange = (fieldId: string, file: File | null) => {
    if (!file) {
      setFormValues({ ...formValues, [fieldId]: null });
      setImagePreviews({ ...imagePreviews, [fieldId]: "" });
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setErrors({
        ...errors,
        [fieldId]: "Solo se permiten imágenes (JPEG, PNG, GIF, WEBP)",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors({
        ...errors,
        [fieldId]: "La imagen no debe superar los 5MB",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreviews({
        ...imagePreviews,
        [fieldId]: reader.result as string,
      });
    };
    reader.readAsDataURL(file);

    setFormValues({ ...formValues, [fieldId]: file });

    if (errors[fieldId]) {
      setErrors({ ...errors, [fieldId]: "" });
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    const newRequestFormErrors: Record<string, string> = {};
    let isValid = true;

    Object.entries(requestFormData).forEach(([key, value]) => {
      const error = validateRequestField(key, value);
      if (error) {
        newRequestFormErrors[key] = error;
        isValid = false;
      }
    });

    if (!certificateImageUrl || certificateImageUrl.trim() === '') {
      setImageError('La imagen de tu rostro es requerida');
      isValid = false;
    } else {
      setImageError('');
    }

    if (form) {
      form.fields.forEach((field) => {
        const value = formValues[field.id];
        
        if (field.required) {
          if (
            value === undefined ||
            value === null ||
            (typeof value === "string" && value.trim() === "") ||
            (field.type === "CHECKBOX" && !value)
          ) {
            newErrors[field.id] = `${field.label} es requerido`;
            isValid = false;
          }
        }

        if (value && typeof value === 'string' && value.trim() !== '') {
          if (field.type === "EMAIL") {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
              newErrors[field.id] = "Formato de email inválido";
              isValid = false;
            }
          }

          if (field.type === "NUMBER") {
            if (isNaN(Number(value))) {
              newErrors[field.id] = "Debe ser un número válido";
              isValid = false;
            }
          }
        }
      });
    }

    setErrors(newErrors);
    setRequestFormErrors(newRequestFormErrors);
    return isValid;
  };

  const isFormValid = () => {
    const hasRequestFormErrors = Object.values(requestFormErrors).some(error => error !== '');
    
    const requestFormComplete = Object.entries(requestFormData).every(([key, value]) => {
      return value && value.trim() !== '';
    });

    const imageComplete = certificateImageUrl && certificateImageUrl.trim() !== '';
    const hasImageError = imageError !== '';

    const hasDynamicErrors = Object.values(errors).some(error => error !== '');
    
    const dynamicFormComplete = form?.fields.every(field => {
      if (!field.required) return true;
      const value = formValues[field.id];
      if (field.type === 'CHECKBOX') return !!value;
      return value !== undefined && value !== null && value !== '';
    }) ?? true;

    return !hasRequestFormErrors && requestFormComplete && !hasDynamicErrors && dynamicFormComplete && imageComplete && !hasImageError;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isValid = validateForm();
    if (!isValid) {
      let errorMessage = 'Por favor, corrija los errores en el formulario antes de enviar';
      if (!certificateImageUrl) {
        errorMessage = 'Por favor, suba una imagen de su rostro para continuar';
      }
      
      setSnackbar({
        open: true,
        message: errorMessage,
        severity: 'error',
      });
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const requestFormData2 = new FormData();
      Object.entries(requestFormData).forEach(([key, value]) => {
        requestFormData2.append(key, value);
      });

      if (certificateImageUrl) {
        requestFormData2.append("image", certificateImageUrl);
      }

      const requestRes = await fetch("/api/usuario/certification-requests", {
        method: "POST",
        body: requestFormData2,
      });

      if (!requestRes.ok) throw new Error("Error al crear usuario");

      const { user } = await requestRes.json();

      const dynamicFormData = new FormData();
      dynamicFormData.append("userId", user.id);

      Object.keys(formValues).forEach((fieldId) => {
        const field = form?.fields.find((f) => f.id === fieldId);
        const value = formValues[fieldId];

        if (field?.type === "IMAGE" && value instanceof File) {
          dynamicFormData.append(fieldId, value);
        } else if (value !== null && value !== undefined) {
          dynamicFormData.append(fieldId, String(value));
        }
      });

      const formRes = await fetch(`/api/usuario/forms/${params.id}/submit`, {
        method: "POST",
        body: dynamicFormData,
      });

      if (!formRes.ok) {
        throw new Error("Error al enviar el formulario personalizado");
      }

      setSnackbar({
        open: true,
        message: "¡El formulario se envió correctamente! 🎉",
        severity: "success",
      });

      setTimeout(() => {
        router.push("/");
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Error al enviar los formularios");
      setSnackbar({
        open: true,
        message: `Error: ${err.message || "Error desconocido"}`,
        severity: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  if (loading) {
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

  if (!form || error) {
    return (
      <DashboardLayout title="Formulario no encontrado">
        <Alert severity="warning">
          El formulario solicitado no existe o ha sido eliminado.
        </Alert>
        <Button
          component={Link}
          href="/"
          startIcon={<ArrowBackIcon />}
          sx={{ mt: 2 }}
        >
          Volver al dashboard
        </Button>
      </DashboardLayout>
    );
  }

  return (
    <Box
      sx={{
        width: "90%",
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: 3,
        mb: 8,
      }}
    >
      <Box mt={8}>
        <Paper
          elevation={3}
          sx={{ p: 4, borderRadius: 4, backgroundColor: "#f8f9fa" }}
        >
          <Typography
            variant="h4"
            gutterBottom
            textAlign="center"
            color="primary.main"
          >
            Solicitud de Certificación
          </Typography>
          <Typography
            variant="body1"
            paragraph
            textAlign="center"
            color="text.secondary"
            mb={4}
          >
            Complete el formulario para solicitar acceso a nuestra plataforma de
            certificación
          </Typography>

          <RequestForm
            formData={requestFormData}
            onChange={handleRequestFormChange}
            errors={requestFormErrors}
          />

          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}>
              Imagen de tu rostro *
            </Typography>
            <ImageUploader
              label="Sube una imagen de tu rostro"
              initialImage={certificateImageUrl}
              onImageUploaded={handleImageUpload}
              folder="certificados"
            />
            {imageError && (
              <Box 
                component="p" 
                sx={{ 
                  color: 'error.main', 
                  fontSize: '0.75rem', 
                  mt: 1, 
                  ml: 1.75,
                  margin: '8px 14px 0 14px'
                }}
              >
                {imageError}
              </Box>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, ml: 1.75 }}>
              Formatos permitidos: JPG, PNG, GIF, WEBP. Tamaño máximo: 5MB
            </Typography>
          </Box>

          {form.description && (
            <Typography variant="body1" paragraph sx={{ mt: 3 }}>
              {form.description}
            </Typography>
          )}

          {form.certificate && (
            <Alert severity="info" sx={{ mb: 3, mt: 3 }}>
              Este formulario está asociado al certificado{" "}
              <strong>{form.certificate.name}</strong>. Al completarlo, se
              generará un certificado para usted.
            </Alert>
          )}

          <Paper sx={{ p: 3 }}>
            <Box component="form" onSubmit={handleSubmit}>
              <Grid container spacing={3}>
                {form.fields.map((field) => (
                  <Grid
                    item
                    xs={12}
                    sm={
                      field.type === "TEXTAREA" || field.type === "IMAGE"
                        ? 12
                        : 6
                    }
                    key={field.id}
                  >
                    {["TEXT", "EMAIL", "NUMBER", "DATE", "TEXTAREA"].includes(
                      field.type
                    ) && (
                      <TextField
                        label={field.label}
                        fullWidth
                        type={
                          field.type === "NUMBER"
                            ? "number"
                            : field.type === "DATE"
                              ? "date"
                              : "text"
                        }
                        value={formValues[field.id] || ""}
                        onChange={(e) =>
                          handleInputChange(field.id, e.target.value)
                        }
                        placeholder={field.placeholder}
                        required={field.required}
                        error={!!errors[field.id]}
                        helperText={errors[field.id] || (field.required ? 'Campo requerido' : '')}
                        multiline={field.type === "TEXTAREA"}
                        rows={field.type === "TEXTAREA" ? 4 : undefined}
                        InputLabelProps={
                          field.type === "DATE" ? { shrink: true } : undefined
                        }
                      />
                    )}

                    {field.type === "SELECT" && field.options && (
                      <FormControl
                        fullWidth
                        error={!!errors[field.id]}
                        required={field.required}
                      >
                        <InputLabel>{field.label}</InputLabel>
                        <Select
                          value={formValues[field.id] || ""}
                          label={field.label}
                          onChange={(e) =>
                            handleInputChange(field.id, e.target.value)
                          }
                        >
                          {field.options.map((option, index) => (
                            <MenuItem key={index} value={option}>
                              {option}
                            </MenuItem>
                          ))}
                        </Select>
                        {errors[field.id] && (
                          <FormHelperText>{errors[field.id]}</FormHelperText>
                        )}
                      </FormControl>
                    )}

                    {field.type === "CHECKBOX" && (
                      <FormControl
                        fullWidth
                        error={!!errors[field.id]}
                        required={field.required}
                      >
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={!!formValues[field.id]}
                              onChange={(e) =>
                                handleInputChange(field.id, e.target.checked)
                              }
                            />
                          }
                          label={field.label}
                        />
                        {errors[field.id] && (
                          <FormHelperText>{errors[field.id]}</FormHelperText>
                        )}
                      </FormControl>
                    )}

                    {field.type === "IMAGE" && (
                      <FormControl fullWidth error={!!errors[field.id]}>
                        <Box>
                          <Typography variant="subtitle1" gutterBottom>
                            {field.label} {field.required && "*"}
                          </Typography>
                          <Button
                            variant="outlined"
                            component="label"
                            startIcon={<ImageIcon />}
                            fullWidth
                          >
                            Seleccionar Imagen
                            <input
                              type="file"
                              hidden
                              accept="image/*"
                              onChange={(e) =>
                                handleImageChange(
                                  field.id,
                                  e.target.files?.[0] || null
                                )
                              }
                            />
                          </Button>

                          {imagePreviews[field.id] && (
                            <Alert
                              severity="success"
                              sx={{ mt: 2 }}
                              action={
                                <IconButton
                                  aria-label="delete"
                                  color="inherit"
                                  size="small"
                                  onClick={() =>
                                    handleImageChange(field.id, null)
                                  }
                                >
                                  <DeleteIcon fontSize="inherit" />
                                </IconButton>
                              }
                            >
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                }}
                              >
                                <ImageIcon />
                                <Typography variant="body2">
                                  Imagen seleccionada:{" "}
                                  <strong>
                                    {(formValues[field.id] as File)?.name}
                                  </strong>
                                </Typography>
                              </Box>
                            </Alert>
                          )}

                          {errors[field.id] && (
                            <FormHelperText error>
                              {errors[field.id]}
                            </FormHelperText>
                          )}
                        </Box>
                      </FormControl>
                    )}
                  </Grid>
                ))}
              </Grid>

              <Divider sx={{ my: 3 }} />

              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  startIcon={<SendIcon />}
                  disabled={submitting || !isFormValid()}
                  size="large"
                  sx={{ mt: 2, px: 4, py: 1.5 }}
                >
                  {submitting ? "Enviando..." : !isFormValid() ? "Complete todos los campos" : "Enviar Formulario"}
                </Button>
              </Box>
            </Box>
          </Paper>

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
        </Paper>
      </Box>
      {/* <Box
        sx={{
          mb: 4,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h4" component="h1">
          {form.title}
        </Typography>
        <Button
          component={Link}
          href="/"
          startIcon={<ArrowBackIcon />}
          variant="outlined"
        >
          Volver
        </Button>
      </Box> */}
    </Box>
  );
}