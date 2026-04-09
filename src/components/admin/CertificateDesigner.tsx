"use client";

import { useState, useEffect, useRef } from "react";
import {
  Box,
  Paper,
  Typography,
  Button,
  Slider,
  TextField,
  Select,
  MenuItem,
  IconButton,
  Tabs,
  Tab,
  Tooltip,
  InputLabel,
  FormControl,
} from "@mui/material";
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ContentCopy as DuplicateIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
  QrCode as QrCodeIcon,
} from "@mui/icons-material";
import { Rnd } from "react-rnd";
import ImageUploader from "../common/ImageUploader";
import { QRCodeSVG as QRCode } from "qrcode.react";

export interface VariableOption {
  name: string;
  label: string;
}

export interface Element {
  id: string;
  type: "TEXT" | "IMAGE" | "VARIABLE" | "DECORATION" | "QR";
  content: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize?: number;
  fontFamily?: string;
  fontColor?: string;
  fontWeight?: string;
  fontStyle?: string;
  textDecoration?: string;
  variableName?: string | null;
  isVariable?: boolean;
  qrUrl?: string;
}

interface CertificateDesignerProps {
  width: number;
  height: number;
  backgroundImage?: string;
  elements: Element[];
  onElementsChange: (elements: Element[]) => void;
  availableVariables?: VariableOption[];
}

export default function CertificateDesigner({
  width,
  height,
  backgroundImage,
  elements,
  onElementsChange,
  availableVariables = [],
}: CertificateDesignerProps) {
  const [selected, setSelected] = useState<Element | null>(null);
  const [selectedVariable, setSelectedVariable] = useState<string>("");
  const [scale, setScale] = useState(1);
  const [tab, setTab] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const containerWidth = containerRef.current.clientWidth;
    setScale(Math.min(1, containerWidth / width));
  }, [width]);

  const getVisiblePosition = () => {
    const container = containerRef.current;
    if (!container) return { x: 60, y: 60 };
    const scrollX = container.scrollLeft;
    const scrollY = container.scrollTop;
    return { x: 60 + scrollX / scale, y: 60 + scrollY / scale };
  };

  const handleAdd = (type: "TEXT" | "IMAGE" | "DYNAMIC_FIELD" | "QR") => {
    const pos = getVisiblePosition();
    const newEl: Element = {
      id: `el-${Date.now()}`,
      type: type === "DYNAMIC_FIELD" ? "VARIABLE" : type,
      content:
        type === "TEXT"
          ? "Nuevo texto"
          : type === "DYNAMIC_FIELD"
            ? `{${selectedVariable || "campo_personalizado"}}`
            : type === "QR"
              ? `${process.env.NEXT_PUBLIC_APP_URL}/verify/{CERTIFICATE_ID}`
              : "",
      x: pos.x,
      y: pos.y,
      width: type === "QR" ? 120 : 200,
      height: type === "QR" ? 120 : 50,
      fontSize: 18,
      fontFamily: "Arial",
      fontColor: "#000",
      fontWeight: "normal",
      fontStyle: "normal",
      textDecoration: "none",
      variableName:
        type === "DYNAMIC_FIELD"
          ? selectedVariable || "campo_personalizado"
          : null,
      isVariable: type === "DYNAMIC_FIELD",
      qrUrl: type === "QR" ? `${process.env.NEXT_PUBLIC_APP_URL}/verify/{CERTIFICATE_ID}` : undefined,
    };
    onElementsChange([...elements, newEl]);
    setSelected(newEl);
    setSelectedVariable("");
  };

  const handleAddVariable = (name: string) => {
    const variableObj = availableVariables.find((v) => v.name === name);
    const variableLabel = variableObj ? variableObj.label : name;

    const isProfileImage = name === "profile_image";

    const newEl: Element = {
      id: `el-${Date.now()}`,
      type: isProfileImage ? "IMAGE" : "VARIABLE",
      content: isProfileImage
        ? "https://ik.imagekit.io/paymgohpy/ejemplo.jpg?updatedAt=1761973726936"
        : `{${variableLabel}}`,
      x: 50,
      y: 50,
      width: isProfileImage ? 120 : 200,
      height: isProfileImage ? 120 : 50,
      fontSize: 18,
      fontFamily: "Arial",
      fontColor: "#000",
      variableName: name,
      isVariable: true,
    };

    onElementsChange([...elements, newEl]);
    setSelected(newEl);
    setSelectedVariable("");
  };

  const handleUpdate = (updated: Partial<Element>, id?: string) => {
    const targetId = id || selected?.id;
    if (!targetId) return;
    const updatedElements = elements.map((el) =>
      el.id === targetId ? { ...el, ...updated } : el
    );
    onElementsChange(updatedElements);
    if (selected && selected.id === targetId) {
      setSelected((prev) => (prev ? { ...prev, ...updated } : prev));
    }
  };

  const handleDelete = () => {
    if (!selected) return;
    onElementsChange(elements.filter((el) => el.id !== selected.id));
    setSelected(null);
  };

  const handleDuplicate = () => {
    if (!selected) return;
    const clone = {
      ...selected,
      id: `el-${Date.now()}`,
      x: selected.x + 20,
      y: selected.y + 20,
    };
    onElementsChange([...elements, clone]);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!selected) return;
      if (e.key === "Delete") handleDelete();
      if (e.ctrlKey && e.key.toLowerCase() === "d") handleDuplicate();
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const move = {
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
        }[e.key]!;
        handleUpdate({ x: selected.x + move[0], y: selected.y + move[1] });
      }
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [selected, elements, scale]);

  return (
    <Box>
      <Box
        sx={{
          mb: 2,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="h6">Diseñador de Certificados</Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Tooltip title="Agregar imagen de perfil (profile_image)">
            <IconButton
              color="primary"
              onClick={() => handleAddVariable("profile_image")}
            >
              👤
            </IconButton>
          </Tooltip>

          <Tooltip title="Agregar texto">
            <IconButton color="primary" onClick={() => handleAdd("TEXT")}>
              <AddIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Agregar variable predefinida">
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <Select
                displayEmpty
                value={selectedVariable}
                onChange={(e) => {
                  const value = e.target.value as string;
                  setSelectedVariable(value);
                  if (value) handleAddVariable(value);
                }}
              >
                <MenuItem value="">Agregar variable...</MenuItem>
                {availableVariables.map((v) => (
                  <MenuItem key={v.name} value={v.name}>
                    {v.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Tooltip>

          <Tooltip title="Agregar campo dinámico personalizado">
            <IconButton
              color="primary"
              onClick={() => handleAdd("DYNAMIC_FIELD")}
            >
              {"{"}
              {"}"}
            </IconButton>
          </Tooltip>

          <Tooltip title="Agregar imagen">
            <IconButton color="primary" onClick={() => handleAdd("IMAGE")}>
              🖼️
            </IconButton>
          </Tooltip>

          <Tooltip title="Agregar código QR">
            <IconButton color="primary" onClick={() => handleAdd("QR")}>
              <QrCodeIcon />
            </IconButton>
          </Tooltip>

          <Tooltip title="Zoom -">
            <IconButton onClick={() => setScale((s) => Math.max(0.3, s - 0.1))}>
              <ZoomOutIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Zoom +">
            <IconButton onClick={() => setScale((s) => Math.min(2, s + 0.1))}>
              <ZoomInIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 2,
        }}
      >
        <Box
          ref={containerRef}
          sx={{
            flex: 1,
            border: "1px solid #ddd",
            p: 2,
            pt: 6,
            height: "70vh",
            overflow: "auto",
            backgroundColor: "#fafafa",
            position: "relative",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          <Paper
            sx={{
              width,
              height,
              position: "relative",
              backgroundImage: backgroundImage
                ? `url(${backgroundImage})`
                : "none",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            onMouseDown={() => setSelected(null)}
          >
            {elements.map((el) => (
              <Rnd
                key={el.id}
                size={{ width: el.width * scale, height: el.height * scale }}
                position={{ x: el.x * scale, y: el.y * scale }}
                bounds="parent"
                onDragStop={(e, d) =>
                  handleUpdate({ x: d.x / scale, y: d.y / scale }, el.id)
                }
                onResizeStop={(e, dir, ref, delta, pos) =>
                  handleUpdate(
                    {
                      width: parseInt(ref.style.width) / scale,
                      height: parseInt(ref.style.height) / scale,
                      x: pos.x / scale,
                      y: pos.y / scale,
                    },
                    el.id
                  )
                }
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setSelected(el);
                }}
                style={{
                  border:
                    selected?.id === el.id
                      ? "2px solid #1976d2"
                      : "1px dashed transparent",
                  cursor: "move",
                  backgroundColor:
                    selected?.id === el.id
                      ? "rgba(25,118,210,0.1)"
                      : "transparent",
                }}
              >
                {el.type === "TEXT" || el.type === "VARIABLE" ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      fontSize: el.fontSize,
                      fontFamily: el.fontFamily,
                      color: el.fontColor,
                      fontWeight: el.fontWeight,
                      fontStyle: el.fontStyle,
                      textDecoration: el.textDecoration,
                      overflow: "hidden",
                      wordWrap: "break-word",
                      padding: "4px",
                      userSelect: "none",
                    }}
                    contentEditable={selected?.id === el.id}
                    suppressContentEditableWarning
                    onInput={(e) => {
                      setSelected((prev) =>
                        prev
                          ? {
                              ...prev,
                              content: e.currentTarget.textContent || "",
                            }
                          : prev
                      );
                    }}
                    onBlur={(e) => {
                      handleUpdate(
                        { content: e.currentTarget.textContent || "" },
                        el.id
                      );
                    }}
                  >
                    {el.content}
                  </div>
                ) : el.type === "QR" ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "white",
                      padding: "4px",
                    }}
                  >
                    <QRCode
                      value={el.qrUrl || el.content}
                      size={Math.min(el.width * scale - 8, el.height * scale - 8)}
                      level="M"
                      includeMargin={false}
                    />
                  </div>
                ) : (
                  <img
                    src={el.content || "/placeholder-image.jpg"}
                    alt="Imagen"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      pointerEvents: "none",
                      userSelect: "none",
                    }}
                  />
                )}
              </Rnd>
            ))}
          </Paper>
        </Box>

        <Paper sx={{ width: { xs: "100%", md: 320 }, p: 2 }}>
          {selected ? (
            <>
              <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="fullWidth"
              >
                <Tab label="Contenido" />
                <Tab label="Estilo" />
              </Tabs>

              {tab === 0 && (
                <Box sx={{ mt: 2 }}>
                  {selected.type !== "IMAGE" &&
                    selected.type !== "DECORATION" && (
                      <>
                        {selected.type === "QR" ? (
                          <TextField
                            label="URL del QR"
                            fullWidth
                            value={selected.qrUrl || selected.content}
                            InputProps={{
                              readOnly: true,
                            }}
                            sx={{ mb: 2 }}
                            helperText="La URL del QR es fija y no se puede modificar"
                          />
                        ) : (
                          <TextField
                            label="Contenido"
                            fullWidth
                            multiline
                            value={selected.content}
                            onChange={(e) => handleUpdate({ content: e.target.value })}
                            sx={{ mb: 2 }}
                          />
                        )}
                      </>
                    )}

                  {(selected.type === "IMAGE" ||
                    selected.type === "DECORATION") && (
                    <>
                      {selected.variableName ? (
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ fontStyle: "italic", mb: 1 }}
                        >
                          Imagen dinámica:{" "}
                          <strong>{`{${selected.variableName}}`}</strong>
                        </Typography>
                      ) : (
                        <ImageUploader
                          label="Imagen del elemento"
                          value={selected.content}
                          onChange={(url: string) =>
                            handleUpdate({
                              content: url,
                              variableName: selected.variableName,
                            })
                          }
                        />
                      )}
                    </>
                  )}

                  <Typography variant="body2" color="text.secondary">
                    Posición: X:{selected.x}, Y:{selected.y}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Tamaño: {selected.width}x{selected.height}
                  </Typography>
                </Box>
              )}

              {tab === 1 && (
                <Box sx={{ mt: 2 }}>
                  <Box sx={{ mb: 2 }}>
                    <Typography gutterBottom>Tamaño de Fuente</Typography>
                    <Slider
                      value={selected.fontSize || 16}
                      min={8}
                      max={72}
                      step={1}
                      onChange={(_, v) =>
                        handleUpdate({ fontSize: v as number })
                      }
                    />
                  </Box>
                  <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel>Fuente</InputLabel>
                    <Select
                      value={selected.fontFamily}
                      label="Fuente"
                      onChange={(e) =>
                        handleUpdate({ fontFamily: e.target.value })
                      }
                    >
                      {[
                        "Arial",
                        "Times New Roman",
                        "Courier New",
                        "Roboto",
                        "Montserrat",
                      ].map((f) => (
                        <MenuItem key={f} value={f}>
                          {f}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Color de texto"
                    type="color"
                    value={selected.fontColor}
                    onChange={(e) =>
                      handleUpdate({ fontColor: e.target.value })
                    }
                    fullWidth
                  />
                </Box>
              )}

              <Box sx={{ display: "flex", gap: 1, mt: 3 }}>
                <Button
                  fullWidth
                  color="error"
                  onClick={handleDelete}
                  startIcon={<DeleteIcon />}
                >
                  Eliminar
                </Button>
                <Button
                  fullWidth
                  onClick={handleDuplicate}
                  startIcon={<DuplicateIcon />}
                >
                  Duplicar
                </Button>
              </Box>
            </>
          ) : (
            <Typography
              sx={{ textAlign: "center", mt: 4 }}
              color="text.secondary"
            >
              Selecciona un elemento para editar
            </Typography>
          )}
        </Paper>
      </Box>
    </Box>
  );
}
