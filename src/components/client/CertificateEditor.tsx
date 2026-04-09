'use client'

import { useState, useRef, useEffect } from 'react'
import { 
  Box, 
  Paper, 
  Typography, 
  Button, 
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Slider,
  IconButton,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import ImageIcon from '@mui/icons-material/Image'
import TextFieldsIcon from '@mui/icons-material/TextFields'
import SaveIcon from '@mui/icons-material/Save'
// @ts-ignore
import Draggable from 'react-draggable'

interface FormField {
  id: string
  label: string
  type: string
  value?: string
}

interface Element {
  id: string
  type: 'TEXT' | 'IMAGE' | 'VARIABLE'
  x: number
  y: number
  width: number
  height: number
  content?: string
  fontSize?: number
  fontFamily?: string
  fontColor?: string
  isVariable: boolean
  variableName?: string
  fieldId?: string
}

interface CertificateEditorProps {
  certificateId?: string
  elements: Element[]
  onElementsChange: (updatedElements: Element[]) => void
  backgroundImage?: string
  onBackgroundChange: (url: string | undefined) => void
  width: number
  height: number
  formFields: FormField[]
  formData: Record<string, any>
  readOnly: boolean
  onSave?: (elements: Element[]) => Promise<void>
  initialElements?: Element[]
}

export default function CertificateEditor({ 
  certificateId, 
  elements,
  onElementsChange,
  backgroundImage,
  onBackgroundChange,
  width = 800,
  height = 600,
  formFields, 
  formData = {},
  readOnly = false,
  onSave
}: CertificateEditorProps) {
  const [selectedElement, setSelectedElement] = useState<Element | null>(null)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [elementType, setElementType] = useState<'TEXT' | 'IMAGE' | 'VARIABLE'>('TEXT')
  const [content, setContent] = useState('')
  const [fontSize, setFontSize] = useState(16)
  const [fontFamily, setFontFamily] = useState('Arial')
  const [fontColor, setFontColor] = useState('#000000')
  const [selectedField, setSelectedField] = useState('')
  const [saving, setSaving] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const [uploadingImage, setUploadingImage] = useState(false)
  
  const canvasRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const certificateWidth = width
  const certificateHeight = height

  const handleAddElement = () => {
    setElementType('TEXT')
    setContent('')
    setFontSize(16)
    setFontFamily('Arial')
    setFontColor('#000000')
    setSelectedField('')
    setImageUrl('')
    setAddDialogOpen(true)
  }

  const handleSaveElement = () => {
    if (elementType === 'VARIABLE' && !selectedField) return
    if (elementType === 'TEXT' && !content) return
    if (elementType === 'IMAGE' && !imageUrl) return

    const newElement: Element = {
      id: `element-${Date.now()}`,
      type: elementType,
      x: 50,
      y: 50,
      width: elementType === 'IMAGE' ? 200 : 150,
      height: elementType === 'IMAGE' ? 100 : 30,
      content: elementType === 'TEXT' ? content : elementType === 'IMAGE' ? imageUrl : undefined,
      fontSize: elementType === 'TEXT' ? fontSize : undefined,
      fontFamily: elementType === 'TEXT' ? fontFamily : undefined,
      fontColor: elementType === 'TEXT' ? fontColor : undefined,
      isVariable: elementType === 'VARIABLE',
      variableName: elementType === 'VARIABLE' ? 
        formFields.find(f => f.id === selectedField)?.label : undefined,
      fieldId: elementType === 'VARIABLE' ? selectedField : undefined
    }

    onElementsChange([...elements, newElement])
    setAddDialogOpen(false)
  }

  const handleDeleteElement = (id: string) => {
    onElementsChange(elements.filter(el => el.id !== id))
    if (selectedElement?.id === id) {
      setSelectedElement(null)
    }
  }

  const handleElementSelect = (element: Element) => {
    setSelectedElement(element)
  }

  const handleDrag = (id: string, data: any) => {
    onElementsChange(elements.map(el => 
      el.id === id ? { ...el, x: data.x, y: data.y } : el
    ))
  }

  const handleResize = (id: string, property: 'width' | 'height', value: number) => {
    onElementsChange(elements.map(el => 
      el.id === id ? { ...el, [property]: value } : el
    ))
  }

  const handlePropertyChange = (property: string, value: any) => {
    if (!selectedElement) return

    const updatedElements = elements.map(el => 
      el.id === selectedElement.id ? { ...el, [property]: value } : el
    );
    
    onElementsChange(updatedElements);
    setSelectedElement({ ...selectedElement, [property]: value });
  }

  const handleSaveCertificate = async () => {
    if (!onSave) return;
    
    setSaving(true)
    try {
      await onSave(elements)
      alert('Certificado guardado exitosamente')
    } catch (error) {
      console.error('Error al guardar el certificado:', error)
      alert('Error al guardar el certificado')
    } finally {
      setSaving(false)
    }
  }

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })
      
      const data = await response.json()
      
      if (response.ok) {
        setImageUrl(data.url)
      } else {
        throw new Error(data.message || 'Error al subir la imagen')
      }
    } catch (error) {
      console.error('Error uploading image:', error)
      alert('Error al subir la imagen')
    } finally {
      setUploadingImage(false)
    }
  }

  const triggerImageUpload = () => {
    fileInputRef.current?.click()
  }

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">Editor de Certificado</Typography>
        <Button 
          variant="contained" 
          color="primary" 
          startIcon={<SaveIcon />}
          onClick={handleSaveCertificate}
          disabled={saving}
        >
          {saving ? 'Guardando...' : 'Guardar Certificado'}
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper 
            sx={{ 
              p: 0, 
              height: certificateHeight, 
              width: certificateWidth, 
              position: 'relative',
              overflow: 'hidden',
              backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: '1px solid #ccc'
            }}
            ref={canvasRef}
          >
            {elements.map(element => (
              <Draggable
                key={element.id}
                bounds="parent"
                defaultPosition={{ x: element.x, y: element.y }}
                onStop={(_e: any, data: any) => handleDrag(element.id, data)}
                onMouseDown={() => handleElementSelect(element)}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    width: element.width,
                    height: element.height,
                    cursor: 'move',
                    border: selectedElement?.id === element.id ? '2px dashed #1976d2' : 'none',
                    padding: '4px',
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: element.type === 'TEXT' || element.type === 'VARIABLE' ? 'flex-start' : 'center',
                    overflow: 'hidden'
                  }}
                >
                  {element.type === 'TEXT' && (
                    <Typography
                      sx={{
                        fontSize: element.fontSize,
                        fontFamily: element.fontFamily,
                        color: element.fontColor,
                        width: '100%',
                        height: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {element.content}
                    </Typography>
                  )}
                  {element.type === 'IMAGE' && (
                    <Box
                      component="img"
                      src={element.content}
                      alt="Imagen"
                      sx={{
                        maxWidth: '100%',
                        maxHeight: '100%',
                        objectFit: 'contain'
                      }}
                    />
                  )}
                  {element.type === 'VARIABLE' && (
                    <Typography
                      sx={{
                        fontSize: element.fontSize,
                        fontFamily: element.fontFamily,
                        color: element.fontColor,
                        width: '100%',
                        height: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontStyle: 'italic'
                      }}
                    >
                      {`{${element.variableName}}`}
                    </Typography>
                  )}
                </Box>
              </Draggable>
            ))}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Elementos
              </Typography>
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                fullWidth
                onClick={handleAddElement}
                sx={{ mb: 2 }}
              >
                Añadir Elemento
              </Button>

              {selectedElement && (
                <Box>
                  <Typography variant="subtitle1" gutterBottom>
                    Propiedades del Elemento
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <TextField
                        label="Posición X"
                        type="number"
                        value={selectedElement.x}
                        onChange={(e) => handlePropertyChange('x', parseInt(e.target.value))}
                        fullWidth
                        size="small"
                        margin="dense"
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        label="Posición Y"
                        type="number"
                        value={selectedElement.y}
                        onChange={(e) => handlePropertyChange('y', parseInt(e.target.value))}
                        fullWidth
                        size="small"
                        margin="dense"
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        label="Ancho"
                        type="number"
                        value={selectedElement.width}
                        onChange={(e) => handlePropertyChange('width', parseInt(e.target.value))}
                        fullWidth
                        size="small"
                        margin="dense"
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        label="Alto"
                        type="number"
                        value={selectedElement.height}
                        onChange={(e) => handlePropertyChange('height', parseInt(e.target.value))}
                        fullWidth
                        size="small"
                        margin="dense"
                      />
                    </Grid>

                    {(selectedElement.type === 'TEXT' || selectedElement.type === 'VARIABLE') && (
                      <>
                        <Grid item xs={12}>
                          <Typography variant="subtitle2" gutterBottom>
                            Tamaño de Fuente: {selectedElement.fontSize}px
                          </Typography>
                          <Slider
                            value={selectedElement.fontSize || 16}
                            min={8}
                            max={72}
                            step={1}
                            onChange={(e, value) => handlePropertyChange('fontSize', value as number)}
                          />
                        </Grid>
                        <Grid item xs={12}>
                          <FormControl fullWidth size="small" margin="dense">
                            <InputLabel>Fuente</InputLabel>
                            <Select
                              value={selectedElement.fontFamily || 'Arial'}
                              label="Fuente"
                              onChange={(e) => handlePropertyChange('fontFamily', e.target.value)}
                            >
                              <MenuItem value="Arial">Arial</MenuItem>
                              <MenuItem value="Times New Roman">Times New Roman</MenuItem>
                              <MenuItem value="Courier New">Courier New</MenuItem>
                              <MenuItem value="Georgia">Georgia</MenuItem>
                              <MenuItem value="Verdana">Verdana</MenuItem>
                            </Select>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                          <TextField
                            label="Color de Fuente"
                            type="color"
                            value={selectedElement.fontColor || '#000000'}
                            onChange={(e) => handlePropertyChange('fontColor', e.target.value)}
                            fullWidth
                            size="small"
                            margin="dense"
                          />
                        </Grid>
                        {selectedElement.type === 'TEXT' && (
                          <Grid item xs={12}>
                            <TextField
                              label="Contenido"
                              value={selectedElement.content || ''}
                              onChange={(e) => handlePropertyChange('content', e.target.value)}
                              fullWidth
                              multiline
                              rows={2}
                              size="small"
                              margin="dense"
                            />
                          </Grid>
                        )}
                      </>
                    )}

                    <Grid item xs={12}>
                      <Button
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteIcon />}
                        onClick={() => handleDeleteElement(selectedElement.id)}
                        fullWidth
                      >
                        Eliminar Elemento
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              )}
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Campos del Formulario
              </Typography>
              <Typography variant="body2" color="text.secondary" paragraph>
                Estos son los campos que el usuario completará en el formulario. Puedes arrastrarlos al certificado.
              </Typography>
              
              {formFields.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No hay campos disponibles
                </Typography>
              ) : (
                <Box>
                  {formFields.map(field => (
                    <Box 
                      key={field.id} 
                      sx={{ 
                        p: 1, 
                        mb: 1, 
                        border: '1px solid #e0e0e0', 
                        borderRadius: 1,
                        cursor: 'pointer',
                        '&:hover': {
                          bgcolor: 'action.hover'
                        }
                      }}
                      onClick={() => {
                        setElementType('VARIABLE')
                        setSelectedField(field.id)
                        setFontSize(16)
                        setFontFamily('Arial')
                        setFontColor('#000000')
                        setAddDialogOpen(true)
                      }}
                    >
                      <Typography variant="body2">
                        {field.label} ({field.type})
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Añadir Elemento</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Tipo de Elemento</InputLabel>
                <Select
                  value={elementType}
                  label="Tipo de Elemento"
                  onChange={(e) => setElementType(e.target.value as 'TEXT' | 'IMAGE' | 'VARIABLE')}
                >
                  <MenuItem value="TEXT">Texto</MenuItem>
                  <MenuItem value="IMAGE">Imagen</MenuItem>
                  <MenuItem value="VARIABLE">Campo de Formulario</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            {elementType === 'TEXT' && (
              <>
                <Grid item xs={12}>
                  <TextField
                    label="Contenido de Texto"
                    fullWidth
                    multiline
                    rows={3}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Fuente</InputLabel>
                    <Select
                      value={fontFamily}
                      label="Fuente"
                      onChange={(e) => setFontFamily(e.target.value)}
                    >
                      <MenuItem value="Arial">Arial</MenuItem>
                      <MenuItem value="Times New Roman">Times New Roman</MenuItem>
                      <MenuItem value="Courier New">Courier New</MenuItem>
                      <MenuItem value="Georgia">Georgia</MenuItem>
                      <MenuItem value="Verdana">Verdana</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    label="Tamaño de Fuente"
                    type="number"
                    fullWidth
                    value={fontSize}
                    onChange={(e) => setFontSize(parseInt(e.target.value))}
                    InputProps={{ inputProps: { min: 8, max: 72 } }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Color de Fuente"
                    type="color"
                    fullWidth
                    value={fontColor}
                    onChange={(e) => setFontColor(e.target.value)}
                  />
                </Grid>
              </>
            )}

            {elementType === 'IMAGE' && (
              <Grid item xs={12}>
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                  />
                  <Button
                    variant="outlined"
                    startIcon={<ImageIcon />}
                    onClick={triggerImageUpload}
                    disabled={uploadingImage}
                  >
                    {uploadingImage ? 'Subiendo...' : 'Subir Imagen'}
                  </Button>
                  {uploadingImage && (
                    <CircularProgress size={24} sx={{ ml: 2 }} />
                  )}
                  {imageUrl && (
                    <Box sx={{ mt: 2 }}>
                      <img 
                        src={imageUrl} 
                        alt="Imagen cargada" 
                        style={{ maxWidth: '100%', maxHeight: '200px' }} 
                      />
                    </Box>
                  )}
                </Box>
              </Grid>
            )}

            {elementType === 'VARIABLE' && (
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Campo de Formulario</InputLabel>
                  <Select
                    value={selectedField}
                    label="Campo de Formulario"
                    onChange={(e) => setSelectedField(e.target.value)}
                  >
                    {formFields.map(field => (
                      <MenuItem key={field.id} value={field.id}>
                        {field.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancelar</Button>
          <Button 
            onClick={handleSaveElement} 
            variant="contained" 
            color="primary"
            disabled={
              (elementType === 'TEXT' && !content) ||
              (elementType === 'IMAGE' && !imageUrl) ||
              (elementType === 'VARIABLE' && !selectedField)
            }
          >
            Añadir
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
