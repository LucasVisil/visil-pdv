-- CreateTable
CREATE TABLE `onboardings` (
    `id` VARCHAR(191) NOT NULL,
    `tenantId` VARCHAR(191) NOT NULL,
    `day1` BOOLEAN NOT NULL DEFAULT false,
    `day2` BOOLEAN NOT NULL DEFAULT false,
    `day3` BOOLEAN NOT NULL DEFAULT false,
    `day4` BOOLEAN NOT NULL DEFAULT false,
    `day5` BOOLEAN NOT NULL DEFAULT false,
    `day6` BOOLEAN NOT NULL DEFAULT false,
    `day7` BOOLEAN NOT NULL DEFAULT false,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `onboardings_tenantId_key`(`tenantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `onboardings` ADD CONSTRAINT `onboardings_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
