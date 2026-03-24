import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'arhamajaz18@gmail.com';
  const password = 'Arham_123';
  
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    console.log('User already exists');
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name: 'Arham',
      email,
      password: hashedPassword,
    },
  });
  console.log('User created successfully');
}

main().catch(console.error).finally(() => prisma.$disconnect());
