'use client'

import { useState } from 'react'
import { 
  Box, Paper, Typography, Button, TextField, Select, MenuItem, 
  FormControl, InputLabel, FormControlLabel, Switch, Dialog, DialogTitle, 
  DialogContent, DialogActions, Grid, Card, CardContent, CardActions, Chip 
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import DragIndicatorIcon from '@mui/icons-material/DragIndicator'
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd'
import { FieldType } from '@prisma/client'

export interface UIFormField {
  id: string
  label: string
  type: FieldType
  required: boolean
  placeholder?: string
  options?: string[]
  variableName?: string
  formId: string
  order: number | null
}

interface FormBuilderProps {
  fields: UIFormField[]
  onFieldsChange: (fields: UIFormField[]) => void
  certificateVariables?: string[] 
}

export default function FormBuilder({ fields, onFieldsChange, certificateVariables }: FormBuilderProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingField, setEditingField] = useState<UIFormField | null>(null)
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  
  const [fieldLabel, setFieldLabel] = useState('')
  const [fieldType, setFieldType] = useState<FieldType>(FieldType.TEXT)
  const [fieldRequired, setFieldRequired] = useState(false)
  const [fieldPlaceholder, setFieldPlaceholder] = useState('')
  const [fieldOptions, setFieldOptions] = useState('')
  const [fieldVariable, setFieldVariable] = useState('')

  const handleAddField = () => {
    setEditingField(null)
    setEditingIndex(null)
    setFieldLabel('')
    setFieldType(FieldType.TEXT)
    setFieldRequired(false)
    setFieldPlaceholder('')
    setFieldOptions('')
    setFieldVariable('')
    setDialogOpen(true)
  }

  const handleEditField = (field: UIFormField, index: number) => {
    setEditingField(field)
    setEditingIndex(index)
    setFieldLabel(field.label)
    setFieldType(field.type)
    setFieldRequired(field.required)
    setFieldPlaceholder(field.placeholder || '')
    setFieldOptions(field.options ? field.options.join('\n') : '')
    setFieldVariable(field.variableName || '')
    setDialogOpen(true)
  }

  const handleDeleteField = (index: number) => {
    const newFields = [...fields]
    newFields.splice(index, 1)
    onFieldsChange(newFields)
  }

  const handleSaveField = () => {
    if (!fieldLabel) return

    const newField: UIFormField = {
      id: editingField?.id || `field-${Date.now()}`,
      label: fieldLabel,
      type: fieldType,
      required: fieldRequired,
      placeholder: fieldPlaceholder || undefined,
      options: fieldType === FieldType.SELECT ? fieldOptions.split('\n').filter(opt => opt.trim() !== '') : undefined,
      variableName: fieldVariable || undefined,
      formId: editingField?.formId || fields[0]?.formId || '',
      order: editingIndex !== null ? fields[editingIndex]?.order ?? null : fields.length
    }

    let newFields = [...fields]
    if (editingIndex !== null) {
      newFields[editingIndex] = newField
    } else {
      newFields.push(newField)
    }

    onFieldsChange(newFields)
    setDialogOpen(false)
  }

  const handleDragEnd = (result: any) => {
    if (!result.destination) return
    const items = Array.from(fields)
    const [reorderedItem] = items.splice(result.source.index, 1)
    items.splice(result.destination.index, 0, reorderedItem)
    onFieldsChange(items.map((f,i) => ({ ...f, order: i })))
  }

  const getFieldTypeLabel = (type: FieldType) => {
    switch (type) {
      case FieldType.TEXT: return 'Texto'
      case FieldType.EMAIL: return 'Email'
      case FieldType.NUMBER: return 'Número'
      case FieldType.DATE: return 'Fecha'
      case FieldType.SELECT: return 'Selección'
      case FieldType.CHECKBOX: return 'Casilla'
      case FieldType.TEXTAREA: return 'Área de texto'
      default: return type
    }
  }

  return (
    <Box>
      <Paper sx={{ p:3, mb:3 }}>
        <Box sx={{ display:'flex', justifyContent:'space-between', alignItems:'center', mb:2 }}>
          <Typography variant="h6">Campos del Formulario</Typography>
          <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={handleAddField}>Añadir Campo</Button>
        </Box>

        {fields.length === 0 ? (
          <Box sx={{ textAlign:'center', py:4 }}>
            <Typography variant="body1" color="text.secondary">No hay campos en este formulario.</Typography>
          </Box>
        ) : (
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="fields">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef}>
                  {fields.map((field,index)=>(
                    <Draggable key={field.id} draggableId={field.id} index={index}>
                      {(provided)=>(<Card ref={provided.innerRef} {...provided.draggableProps} sx={{ mb:2 }}>
                        <CardContent sx={{ pb:1 }}>
                          <Box sx={{ display:'flex', alignItems:'center' }}>
                            <Box {...provided.dragHandleProps} sx={{ mr:1, color:'text.secondary' }}><DragIndicatorIcon /></Box>
                            <Box sx={{ flexGrow:1 }}>
                              <Box sx={{ display:'flex', alignItems:'center', mb:1 }}>
                                <Typography variant="subtitle1" sx={{ flexGrow:1 }}>{field.label}</Typography>
                                <Chip label={getFieldTypeLabel(field.type)} size="small" color="primary" variant="outlined"/>
                                {field.required && <Chip label="Requerido" size="small" color="error" variant="outlined" sx={{ ml:1 }}/>}
                                {field.variableName && <Chip label={`Variable: ${field.variableName}`} size="small" color="secondary" variant="outlined" sx={{ ml:1 }}/>}
                              </Box>
                              {field.placeholder && <Typography variant="body2" color="text.secondary">Placeholder: {field.placeholder}</Typography>}
                              {field.options && field.options.length>0 && <Typography variant="body2" color="text.secondary">Opciones: {field.options.join(', ')}</Typography>}
                            </Box>
                          </Box>
                        </CardContent>
                        <CardActions>
                          <Button size="small" startIcon={<EditIcon />} onClick={()=>handleEditField(field,index)}>Editar</Button>
                          <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={()=>handleDeleteField(index)}>Eliminar</Button>
                        </CardActions>
                      </Card>)}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        )}
      </Paper>

      <Dialog open={dialogOpen} onClose={()=>setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editingField?'Editar Campo':'Añadir Campo'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt:1 }}>
            <Grid item xs={12}>
              <TextField label="Etiqueta del Campo" fullWidth value={fieldLabel} onChange={e=>setFieldLabel(e.target.value)} required/>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Tipo de Campo</InputLabel>
                <Select value={fieldType} label="Tipo de Campo" onChange={e=>setFieldType(e.target.value as FieldType)}>
                  {Object.values(FieldType).map(type=>(
                    <MenuItem key={type} value={type}>{getFieldTypeLabel(type)}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControlLabel control={<Switch checked={fieldRequired} onChange={e=>setFieldRequired(e.target.checked)}/>} label="Campo requerido"/>
            </Grid>
            {fieldType !== FieldType.CHECKBOX && (
              <Grid item xs={12}>
                <TextField label="Placeholder (opcional)" fullWidth value={fieldPlaceholder} onChange={e=>setFieldPlaceholder(e.target.value)}/>
              </Grid>
            )}
            {fieldType === FieldType.SELECT && (
              <Grid item xs={12}>
                <TextField label="Opciones (una por línea)" fullWidth multiline rows={4} value={fieldOptions} onChange={e=>setFieldOptions(e.target.value)}/>
              </Grid>
            )}
            {certificateVariables && certificateVariables.length>0 && (
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Vincular a variable del certificado</InputLabel>
                  <Select value={fieldVariable} onChange={e=>setFieldVariable(e.target.value)}>
                    <MenuItem value=""><em>Ninguno</em></MenuItem>
                    {certificateVariables.map(v=>(
                      <MenuItem key={v} value={v}>{v}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setDialogOpen(false)}>Cancelar</Button>
          <Button onClick={handleSaveField} variant="contained" color="primary" disabled={!fieldLabel || (fieldType===FieldType.SELECT && !fieldOptions.trim())}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
