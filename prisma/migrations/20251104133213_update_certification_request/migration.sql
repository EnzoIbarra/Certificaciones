/*
  Warnings:

  - You are about to drop the column `certificationType` on the `CertificationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `CertificationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `organization` on the `CertificationRequest` table. All the data in the column will be lost.
  - You are about to drop the column `position` on the `CertificationRequest` table. All the data in the column will be lost.
  - Added the required column `age` to the `CertificationRequest` table without a default value. This is not possible if the table is not empty.
  - Added the required column `firstName` to the `CertificationRequest` table without a default value. This is not possible if the table is not empty.
  - Added the required column `lastName` to the `CertificationRequest` table without a default value. This is not possible if the table is not empty.
  - Added the required column `municipality` to the `CertificationRequest` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `organizationType` on the `CertificationRequest` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('UNIVERSIDAD', 'ONG', 'SINDICATO');

-- AlterEnum
ALTER TYPE "ElementType" ADD VALUE 'QR';

-- AlterTable
ALTER TABLE "CertificationRequest" DROP COLUMN "certificationType",
DROP COLUMN "name",
DROP COLUMN "organization",
DROP COLUMN "position",
ADD COLUMN     "age" INTEGER NOT NULL,
ADD COLUMN     "firstName" TEXT NOT NULL,
ADD COLUMN     "lastName" TEXT NOT NULL,
ADD COLUMN     "municipality" TEXT NOT NULL,
DROP COLUMN "organizationType",
ADD COLUMN     "organizationType" "OrganizationType" NOT NULL;

-- AlterTable
ALTER TABLE "Element" ADD COLUMN     "qrUrl" TEXT;