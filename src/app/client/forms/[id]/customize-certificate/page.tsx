'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import DashboardLayout from '@/components/common/DashboardLayout'
import CertificateEditor from '@/components/client/CertificateEditor'
import { 
  Box, 
  Typography, 
  Paper,
  Button,
  CircularProgress,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from '@mui/material'
import SaveIcon from '@mui/icons-material/Save'
import DownloadIcon from '@mui/icons-material/Download'

interface FormField {
  id: string
  label: string
  type: string
  value?: string
}

interface FormSubmission {
  id: string
  formId: string
  submittedAt: string
  fields: {
    id: string
    fieldId: string
    value: string
    field: {
      id: string
      label: string
      type: string
    }
  }[]
}

interface Certificate {
  id: string
  name: string
  description?: string
  background?: string
  width: number
  height: number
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

export default function CustomizeCertificatePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const formId = params.id as string
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [certificate, setCertificate] = useState<Certificate | null>(null)
  const [formFields, setFormFields] = useState<FormField[]>([])
  const [submission, setSubmission] = useState<FormSubmission | null>(null)
  const [elements, setElements] = useState<Element[]>([])
  const [saving, setSaving] = useState(false)
  const [successDialog, setSuccessDialog] = useState(false)
  const [issuedCertificateId, setIssuedCertificateId] = useState<string | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchData = async () => {
      if (!session?.user?.id) return

      try {
        setLoading(true)
        
        const submissionRes = await fetch(`/api/client/forms/${formId}/submissions/latest`)
        
        if (!submissionRes.ok) {
          throw new Error('No se encontró ninguna presentación de formulario')
        }
        
        const submissionData = await submissionRes.json()
        setSubmission(submissionData)
        
        const fields = submissionData.fields.map((field: any) => ({
          id: field.fieldId,
          label: field.field.label,
          type: field.field.type,
          value: field.value
        }))
        setFormFields(fields)
        
        const certRes = await fetch(`/api/client/forms/${formId}/certificate`)
        
        if (!certRes.ok) {
          throw new Error('No se encontró ningún certificado asociado a este formulario')
        }
        
        const certData = await certRes.json()
        setCertificate(certData)
        
        if (certData.elements && certData.elements.length > 0) {
          setElements(certData.elements)
        }
        
        setError(null)
      } catch (err: any) {
        console.error('Error fetching data:', err)
        setError(err.message || 'Error al cargar los datos')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [session, formId])

  const handleSaveCertificate = async (updatedElements: Element[]) => {
    if (!certificate || !submission) return
    
    setSaving(true)
    try {
      const response = await fetch('/api/client/certificates/issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          certificateId: certificate.id,
          submissionId: submission.id,
          elements: updatedElements,
        }),
      })
      
      if (!response.ok) {
        throw new Error('Error al guardar el certificado')
      }
      
      const data = await response.json()
      setIssuedCertificateId(data.id)
      setSuccessDialog(true)
    } catch (err: any) {
      console.error('Error saving certificate:', err)
      setError(err.message || 'Error al guardar el certificado')
    } finally {
      setSaving(false)
    }
  }

  const handleViewCertificate = () => {
    setSuccessDialog(false)
    if (issuedCertificateId) {
      router.push(`/client/certificates/${issuedCertificateId}`)
    }
  }

  const handleDownloadCertificate = () => {
    if (issuedCertificateId) {
      window.open(`/api/certificates/${issuedCertificateId}/download`, '_blank')
    }
  }

  if (status === 'loading' || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <DashboardLayout title="Personalizar Certificado">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Personaliza tu Certificado
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          Ahora puedes personalizar cómo se verá tu certificado. Arrastra y suelta los elementos para posicionarlos.
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        <Paper sx={{ p: 3, mb: 4 }}>
          <Stepper activeStep={1} alternativeLabel sx={{ mb: 4 }}>
            <Step>
              <StepLabel>Completar Formulario</StepLabel>
            </Step>
            <Step>
              <StepLabel>Personalizar Certificado</StepLabel>
            </Step>
            <Step>
              <StepLabel>Certificado Emitido</StepLabel>
            </Step>
          </Stepper>
          
          {certificate && (
            <CertificateEditor
              certificateId={certificate.id}
              formFields={formFields}
              backgroundUrl={certificate.background}
              initialElements={elements}
              onSave={handleSaveCertificate}
            />
          )}
        </Paper>
      </Box>
      
      <Dialog
        open={successDialog}
        onClose={() => setSuccessDialog(false)}
      >
        <DialogTitle>¡Certificado Creado Exitosamente!</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tu certificado ha sido personalizado y guardado correctamente. Ahora puedes verlo o descargarlo.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={handleDownloadCertificate} 
            startIcon={<DownloadIcon />}
          >
            Descargar PDF
          </Button>
          <Button 
            onClick={handleViewCertificate} 
            variant="contained" 
            color="primary"
          >
            Ver Certificado
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  )
}
