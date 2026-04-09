"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/common/DashboardLayout";
import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  Chip,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  TextField,
  Grid,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  Stack,
} from "@mui/material";
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Visibility as ViewIcon,
  Email as EmailIcon,
  Business as BusinessIcon,
  Person as PersonIcon,
} from "@mui/icons-material";

interface CertificationRequest {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  municipality: string;
  email: string;
  phone: string;
  organizationType: string;
  description?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectedReason?: string;
  generatedUser?: {
    id: string;
    email: string;
    name: string;
    image?: string;
  };
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "PENDING":
      return "warning";
    case "APPROVED":
      return "success";
    case "REJECTED":
      return "error";
    default:
      return "default";
  }
};

const getStatusLabel = (status: string) => {
  switch (status) {
    case "PENDING":
      return "Pendiente";
    case "APPROVED":
      return "Aprobado";
    case "REJECTED":
      return "Rechazado";
    default:
      return status;
  }
};

const getOrganizationTypeLabel = (type: string) => {
  const types: Record<string, string> = {
    UNIVERSIDAD: "Universidad",
    ONG: "ONG",
    SINDICATO: "Sindicato",
    university: "Universidad",
    ngo: "ONG",
    union: "Sindicato",
  };
  return types[type] || type;
};

export default function CertificationRequestsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [requests, setRequests] = useState<CertificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] =
    useState<CertificationRequest | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [alert, setAlert] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [currentTab, setCurrentTab] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalRequests, setTotalRequests] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (session?.user?.role !== "ADMIN") {
      router.push("/client");
    }
  }, [session, status, router]);

  const statusFilters = [
    { label: "Todas", value: "" },
    { label: "Pendientes", value: "PENDING" },
    { label: "Aprobadas", value: "APPROVED" },
    { label: "Rechazadas", value: "REJECTED" },
  ];

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const statusFilter = statusFilters[currentTab].value;
      const params = new URLSearchParams({
        page: (page + 1).toString(),
        limit: rowsPerPage.toString(),
        ...(statusFilter && { status: statusFilter }),
      });

      const response = await fetch(`/api/certification-requests?${params}`);
      const data = await response.json();

      if (response.ok) {
        setRequests(data.requests);
        setTotalRequests(data.pagination.total);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error("Error fetching requests:", error);
      setAlert({
        type: "error",
        message: "Error al cargar las solicitudes",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.role === "ADMIN") {
      fetchRequests();
    }
  }, [session, currentTab, page, rowsPerPage]);

  const handleView = (request: CertificationRequest) => {
    setSelectedRequest(request);
    setViewDialogOpen(true);
  };

  const handleAction = (
    request: CertificationRequest,
    type: "approve" | "reject"
  ) => {
    setSelectedRequest(request);
    setActionType(type);
    setActionDialogOpen(true);
    setRejectionReason("");
  };

  const executeAction = async () => {
    if (!selectedRequest || !actionType) return;

    try {
      setActionLoading(true);
      const response = await fetch(
        `/api/certification-requests/${selectedRequest.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: actionType,
            approvedBy: session?.user?.id,
            ...(actionType === "reject" && { rejectedReason: rejectionReason }),
          }),
        }
      );

      const data = await response.json();
      if (response.ok) {
        setAlert({ type: "success", message: data.message });
        fetchRequests();
        setActionDialogOpen(false);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error("Error executing action:", error);
      setAlert({ type: "error", message: "Error al procesar la solicitud" });
    } finally {
      setActionLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setCurrentTab(newValue);
    setPage(0);
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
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

  return (
    <DashboardLayout title="Gestión de Solicitudes de Certificación">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Solicitudes de Certificación
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Revisa y gestiona las solicitudes de acceso a la plataforma de
          certificación.
        </Typography>
      </Box>

      {alert && (
        <Alert
          severity={alert.type}
          onClose={() => setAlert(null)}
          sx={{ mb: 3 }}
        >
          {alert.message}
        </Alert>
      )}

      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          indicatorColor="primary"
          textColor="primary"
        >
          {statusFilters.map((filter, index) => (
            <Tab key={index} label={filter.label} />
          ))}
        </Tabs>
      </Paper>

      <TableContainer component={Paper}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              <TableCell>Solicitante</TableCell>
              <TableCell>Ubicación y Edad</TableCell>
              <TableCell>Tipo Organización</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell align="center">Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {requests.map((request) => (
              <TableRow key={request.id} hover>
                <TableCell>
                  <Box>
                    <Typography variant="subtitle2">{request.firstName} {request.lastName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {request.email}
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Box>
                    <Typography variant="body2">
                      {request.municipality}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {request.age} años
                    </Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {getOrganizationTypeLabel(request.organizationType)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    label={getStatusLabel(request.status)}
                    color={getStatusColor(request.status) as any}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  {new Date(request.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell align="center">
                  <Stack direction="row" spacing={1} justifyContent="center">
                    <Tooltip title="Ver detalles">
                      <IconButton
                        size="small"
                        onClick={() => handleView(request)}
                        color="primary"
                      >
                        <ViewIcon />
                      </IconButton>
                    </Tooltip>
                    {request.status === "PENDING" && (
                      <>
                        <Tooltip title="Aprobar">
                          <IconButton
                            size="small"
                            onClick={() => handleAction(request, "approve")}
                            color="success"
                          >
                            <ApproveIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Rechazar">
                          <IconButton
                            size="small"
                            onClick={() => handleAction(request, "reject")}
                            color="error"
                          >
                            <RejectIcon />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalRequests}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Filas por página:"
        />
      </TableContainer>

      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Detalles de la Solicitud</DialogTitle>
        <DialogContent>
          {selectedRequest && (
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={12} md={6}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <PersonIcon sx={{ mr: 1, color: "text.secondary" }} />
                  <Typography variant="h6">Información Personal</Typography>
                </Box>
                {selectedRequest.generatedUser?.image && (
                  <Box
                    sx={{
                      mb: 2,
                      display: "flex",
                      justifyContent: "flex-start",
                    }}
                  >
                    <img
                      src={selectedRequest.generatedUser.image}
                      alt={selectedRequest.generatedUser.name || "Usuario"}
                      style={{
                        width: "100px",
                        height: "100px",
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "2px solid #ccc",
                      }}
                    />
                  </Box>
                )}

                <Typography>
                  <strong>Nombre:</strong> {selectedRequest.firstName}
                </Typography>
                <Typography>
                  <strong>Apellido:</strong> {selectedRequest.lastName}
                </Typography>
                <Typography>
                  <strong>Email:</strong> {selectedRequest.email}
                </Typography>
                <Typography>
                  <strong>Teléfono:</strong> {selectedRequest.phone}
                </Typography>
                <Typography>
                  <strong>Edad:</strong> {selectedRequest.age} años
                </Typography>
                <Typography>
                  <strong>Municipio:</strong> {selectedRequest.municipality}
                </Typography>
              </Grid>

              <Grid item xs={12} md={6}>
                <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                  <BusinessIcon sx={{ mr: 1, color: "text.secondary" }} />
                  <Typography variant="h6">
                    Información Organizacional
                  </Typography>
                </Box>
                <Typography>
                  <strong>Organización:</strong>{" "}
                  {getOrganizationTypeLabel(selectedRequest.organizationType)}
                </Typography>
                <Typography>
                  <strong>Tipo:</strong>{" "}
                  {getOrganizationTypeLabel(selectedRequest.organizationType)}
                </Typography>
                
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom>
                    Estado
                  </Typography>
                  <Chip
                    label={getStatusLabel(selectedRequest.status)}
                    color={getStatusColor(selectedRequest.status) as any}
                  />
                  {selectedRequest.status === "APPROVED" &&
                    selectedRequest.generatedUser && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2">
                          Usuario generado:
                        </Typography>
                        <Typography>
                          Email: {selectedRequest.generatedUser.email}
                        </Typography>
                        <Typography>
                          Nombre: {selectedRequest.generatedUser.name}
                        </Typography>
                      </Box>
                    )}
                  {selectedRequest.status === "REJECTED" &&
                    selectedRequest.rejectedReason && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="subtitle2">
                          Razón del rechazo:
                        </Typography>
                        <Typography color="error">
                          {selectedRequest.rejectedReason}
                        </Typography>
                      </Box>
                    )}
                </Grid>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={actionDialogOpen}
        onClose={() => setActionDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {actionType === "approve"
            ? "Aprobar Solicitud"
            : "Rechazar Solicitud"}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {actionType === "approve"
              ? `¿Está seguro de que desea aprobar la solicitud de ${selectedRequest?.firstName} ${selectedRequest?.lastName}? Se creará automáticamente una cuenta de usuario y se enviará un email con las credenciales.`
              : `¿Está seguro de que desea rechazar la solicitud de ${selectedRequest?.firstName} ${selectedRequest?.lastName}?`}
          </DialogContentText>
          {actionType === "reject" && (
            <TextField
              autoFocus
              margin="dense"
              label="Razón del rechazo"
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              required
              sx={{ mt: 2 }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setActionDialogOpen(false)}
            disabled={actionLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={executeAction}
            color={actionType === "approve" ? "success" : "error"}
            variant="contained"
            disabled={
              actionLoading ||
              (actionType === "reject" && !rejectionReason.trim())
            }
            startIcon={actionLoading ? <CircularProgress size={20} /> : null}
          >
            {actionType === "approve" ? "Aprobar" : "Rechazar"}
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}