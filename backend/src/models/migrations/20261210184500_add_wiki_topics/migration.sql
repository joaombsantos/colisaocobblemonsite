-- CreateTable
CREATE TABLE `WikiTopic` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `icon` VARCHAR(191) NULL,
    `order` INTEGER NOT NULL DEFAULT 0,
    `isFolder` BOOLEAN NOT NULL DEFAULT true,
    `parentId` VARCHAR(191) NULL,
    `content` JSON NULL,
    `summary` TEXT NULL,
    `published` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `WikiTopic_slug_key`(`slug`),
    INDEX `WikiTopic_parentId_idx`(`parentId`),
    INDEX `WikiTopic_order_idx`(`order`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `WikiTopic` ADD CONSTRAINT `WikiTopic_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `WikiTopic`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;