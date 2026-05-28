-- AlterTable
ALTER TABLE `tenants` ADD COLUMN `inadimplenciaAt` DATETIME(3) NULL,
    ADD COLUMN `inadimplenciaFase` INTEGER NOT NULL DEFAULT 0;
