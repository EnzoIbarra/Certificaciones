import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import prisma from '@/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      )
    }

    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'Acceso denegado. Se requiere rol de administrador.' },
        { status: 403 }
      )
    }

    const { name, email, password, role } = await request.json()

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: 'Faltan campos requeridos' },
        { status: 400 }
      )
    }

    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { message: 'El correo electrónico ya está registrado' },
        { status: 400 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || 'CLIENT'
      }
    })

    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json(
      { 
        message: 'Usuario creado exitosamente',
        user: userWithoutPassword
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error al crear usuario:', error)
    return NextResponse.json(
      { message: 'Error al crear usuario: ' + error.message },
      { status: 500 }
    )
  }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { message: 'No autorizado' },
        { status: 401 }
      )
    }

    if ((session.user as any).role !== 'ADMIN') {
      return NextResponse.json(
        { message: 'Acceso denegado. Se requiere rol de administrador.' },
        { status: 403 }
      )
    }

    const users = await prisma.user.findMany({
      include: {
        certificationRequests: {
          select: {
            firstName: true,
            lastName: true,
            age: true,
            municipality: true,
            organizationType: true,
            status: true,
          },
          orderBy: {
            createdAt: 'desc'
          },
          take: 1
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

      const enrichedUsers = users.map(user => {
      const latestRequest = user.certificationRequests[0]
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        firstName: latestRequest?.firstName || '',
        lastName: latestRequest?.lastName || '',
        age: latestRequest?.age || 0,
        municipality: latestRequest?.municipality || '',
        organizationType: latestRequest?.organizationType || '',
      }
    })

    return NextResponse.json(enrichedUsers)
  } catch (error: any) {
    console.error('Error al obtener usuarios:', error)
    return NextResponse.json(
      { message: 'Error al obtener usuarios: ' + error.message },
      { status: 500 }
    )
  }
}
