-- CreateEnum
CREATE TYPE "IssuerMode" AS ENUM ('PERSONAL', 'COMPANY', 'BOTH');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "invoiceIssuerMode" "IssuerMode" NOT NULL DEFAULT 'COMPANY',
ADD COLUMN     "taxId" TEXT;
