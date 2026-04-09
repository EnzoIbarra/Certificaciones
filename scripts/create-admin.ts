import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2] || 'admin@example.com';
  const password = process.argv[3] || 'Admin123!';
  const name = process.argv[4] || 'Administrador';

  if (!email || !password) {
    console.error('Por favor proporcione un email y contraseña');
    process.exit(1);
  }

  try {
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      await prisma.user.update({
        where: { email },
        data: { role: 'ADMIN' },
      });
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          email,
          name,
          password: hashedPassword,
          role: 'ADMIN',
        },
      });
    }
  } catch (error) {
    console.error('Error al crear usuario administrador:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
