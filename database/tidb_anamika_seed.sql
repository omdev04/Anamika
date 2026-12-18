-- Anamika Garments Full Database Schema & Seed for TiDB Cloud (Database: anamika)
CREATE DATABASE IF NOT EXISTS `anamika` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `anamika`;

-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    `lastLoginAt` DATETIME(3) NULL,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_status_idx`(`status`),
    INDEX `users_archivedAt_idx`(`archivedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `roles` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isSystem` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `roles_code_key`(`code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `permissions` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `module` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `permissions_code_key`(`code`),
    INDEX `permissions_module_idx`(`module`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `role_permissions` (
    `roleId` VARCHAR(191) NOT NULL,
    `permissionId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`roleId`, `permissionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `user_roles` (
    `userId` VARCHAR(191) NOT NULL,
    `roleId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`userId`, `roleId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `customerId` VARCHAR(191) NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `userAgent` VARCHAR(500) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `sessions_tokenHash_key`(`tokenHash`),
    INDEX `sessions_userId_idx`(`userId`),
    INDEX `sessions_customerId_idx`(`customerId`),
    INDEX `sessions_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NULL,
    `customerId` VARCHAR(191) NULL,
    `tokenHash` VARCHAR(191) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `password_reset_tokens_tokenHash_key`(`tokenHash`),
    INDEX `password_reset_tokens_userId_idx`(`userId`),
    INDEX `password_reset_tokens_customerId_idx`(`customerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `parentId` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `categories_slug_key`(`slug`),
    INDEX `categories_status_idx`(`status`),
    INDEX `categories_parentId_idx`(`parentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `professions` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `professions_slug_key`(`slug`),
    INDEX `professions_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `products` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `shortDescription` VARCHAR(500) NULL,
    `description` TEXT NULL,
    `fabricDetails` TEXT NULL,
    `careInstructions` TEXT NULL,
    `hsnCode` VARCHAR(32) NULL,
    `gstRate` DECIMAL(12, 2) NOT NULL DEFAULT 5.00,
    `basePrice` DECIMAL(12, 2) NOT NULL,
    `compareAtPrice` DECIMAL(12, 2) NULL,
    `isCustomisable` BOOLEAN NOT NULL DEFAULT false,
    `codAllowed` BOOLEAN NOT NULL DEFAULT true,
    `isFeatured` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `metaTitle` VARCHAR(191) NULL,
    `metaDescription` VARCHAR(500) NULL,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `products_slug_key`(`slug`),
    INDEX `products_status_idx`(`status`),
    INDEX `products_isFeatured_idx`(`isFeatured`),
    INDEX `products_archivedAt_idx`(`archivedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_images` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `url` VARCHAR(500) NOT NULL,
    `altText` VARCHAR(191) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `product_images_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_categories` (
    `productId` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(191) NOT NULL,
    `isPrimary` BOOLEAN NOT NULL DEFAULT false,

    INDEX `product_categories_categoryId_idx`(`categoryId`),
    PRIMARY KEY (`productId`, `categoryId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_professions` (
    `productId` VARCHAR(191) NOT NULL,
    `professionId` VARCHAR(191) NOT NULL,

    INDEX `product_professions_professionId_idx`(`professionId`),
    PRIMARY KEY (`productId`, `professionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attributes` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `type` ENUM('SELECT', 'COLOR_SWATCH', 'TEXT') NOT NULL DEFAULT 'SELECT',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `attributes_slug_key`(`slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `attribute_values` (
    `id` VARCHAR(191) NOT NULL,
    `attributeId` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `hexCode` VARCHAR(16) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `attribute_values_attributeId_idx`(`attributeId`),
    UNIQUE INDEX `attribute_values_attributeId_slug_key`(`attributeId`, `slug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_attributes` (
    `productId` VARCHAR(191) NOT NULL,
    `attributeId` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`productId`, `attributeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_attribute_values` (
    `productId` VARCHAR(191) NOT NULL,
    `attributeValueId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`productId`, `attributeValueId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `product_variants` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `sku` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `price` DECIMAL(12, 2) NOT NULL,
    `compareAtPrice` DECIMAL(12, 2) NULL,
    `costPrice` DECIMAL(12, 2) NULL,
    `weightGrams` INTEGER NOT NULL DEFAULT 350,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `product_variants_sku_key`(`sku`),
    INDEX `product_variants_productId_idx`(`productId`),
    INDEX `product_variants_sku_idx`(`sku`),
    INDEX `product_variants_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `variant_attribute_values` (
    `variantId` VARCHAR(191) NOT NULL,
    `attributeValueId` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`variantId`, `attributeValueId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `price_rules` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NULL,
    `categoryId` VARCHAR(191) NULL,
    `minQuantity` INTEGER NOT NULL DEFAULT 1,
    `discountType` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `discountValue` DECIMAL(12, 2) NOT NULL,
    `startsAt` DATETIME(3) NULL,
    `endsAt` DATETIME(3) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `price_rules_productId_idx`(`productId`),
    INDEX `price_rules_categoryId_idx`(`categoryId`),
    INDEX `price_rules_isActive_idx`(`isActive`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupons` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `discountType` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `discountValue` DECIMAL(12, 2) NOT NULL,
    `minOrderAmount` DECIMAL(12, 2) NULL,
    `maxDiscount` DECIMAL(12, 2) NULL,
    `usageLimit` INTEGER NULL,
    `usedCount` INTEGER NOT NULL DEFAULT 0,
    `perUserLimit` INTEGER NOT NULL DEFAULT 1,
    `startsAt` DATETIME(3) NULL,
    `endsAt` DATETIME(3) NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `coupons_code_key`(`code`),
    INDEX `coupons_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `coupon_redemptions` (
    `id` VARCHAR(191) NOT NULL,
    `couponId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NULL,
    `discountAmount` DECIMAL(12, 2) NOT NULL,
    `redeemedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `coupon_redemptions_couponId_idx`(`couponId`),
    INDEX `coupon_redemptions_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory` (
    `id` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NOT NULL,
    `quantityOnHand` INTEGER NOT NULL DEFAULT 0,
    `reservedQuantity` INTEGER NOT NULL DEFAULT 0,
    `lowStockThreshold` INTEGER NOT NULL DEFAULT 5,
    `allowBackorder` BOOLEAN NOT NULL DEFAULT false,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `inventory_variantId_key`(`variantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_movements` (
    `id` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NOT NULL,
    `type` ENUM('INITIAL', 'RESTOCK', 'SALE', 'RESERVE', 'RELEASE', 'ADJUSTMENT', 'RETURN') NOT NULL,
    `quantityDelta` INTEGER NOT NULL,
    `referenceType` VARCHAR(191) NULL,
    `referenceId` VARCHAR(191) NULL,
    `notes` VARCHAR(500) NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `stock_movements_variantId_idx`(`variantId`),
    INDEX `stock_movements_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `inventory_reservations` (
    `id` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NULL,
    `quantity` INTEGER NOT NULL,
    `status` ENUM('ACTIVE', 'COMMITTED', 'RELEASED', 'EXPIRED') NOT NULL DEFAULT 'ACTIVE',
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `inventory_reservations_variantId_idx`(`variantId`),
    INDEX `inventory_reservations_orderId_idx`(`orderId`),
    INDEX `inventory_reservations_status_expiresAt_idx`(`status`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customers` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NULL,
    `passwordHash` VARCHAR(191) NULL,
    `gstin` VARCHAR(32) NULL,
    `archivedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `customers_email_key`(`email`),
    INDEX `customers_phone_idx`(`phone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `customer_addresses` (
    `id` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `addressLine1` VARCHAR(191) NOT NULL,
    `addressLine2` VARCHAR(191) NULL,
    `landmark` VARCHAR(191) NULL,
    `city` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `pincode` VARCHAR(16) NOT NULL,
    `country` VARCHAR(191) NOT NULL DEFAULT 'India',
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `customer_addresses_customerId_idx`(`customerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `carts` (
    `id` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NULL,
    `guestToken` VARCHAR(191) NULL,
    `couponCode` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `carts_guestToken_key`(`guestToken`),
    INDEX `carts_customerId_idx`(`customerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cart_items` (
    `id` VARCHAR(191) NOT NULL,
    `cartId` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,
    `customisationJson` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `cart_items_cartId_idx`(`cartId`),
    INDEX `cart_items_variantId_idx`(`variantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wishlists` (
    `id` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `wishlists_customerId_key`(`customerId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `wishlist_items` (
    `id` VARCHAR(191) NOT NULL,
    `wishlistId` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `wishlist_items_wishlistId_variantId_key`(`wishlistId`, `variantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` VARCHAR(191) NOT NULL,
    `orderNumber` VARCHAR(191) NOT NULL,
    `idempotencyKey` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NULL,
    `guestEmail` VARCHAR(191) NULL,
    `guestPhone` VARCHAR(191) NULL,
    `orderStatus` ENUM('PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLATION_REQUESTED', 'CANCELLED', 'DELIVERY_EXCEPTION_RTO') NOT NULL DEFAULT 'PENDING_PAYMENT',
    `paymentStatus` ENUM('PENDING', 'PAID', 'DUE', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'PENDING',
    `paymentMethod` ENUM('RAZORPAY', 'COD') NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
    `subtotal` DECIMAL(12, 2) NOT NULL,
    `discountTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `shippingTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `taxTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `cgstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `sgstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `igstTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `grandTotal` DECIMAL(12, 2) NOT NULL,
    `couponCode` VARCHAR(191) NULL,
    `shippingAddressJson` TEXT NOT NULL,
    `billingAddressJson` TEXT NULL,
    `customerNotes` TEXT NULL,
    `policyAcceptedAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `orders_orderNumber_key`(`orderNumber`),
    UNIQUE INDEX `orders_idempotencyKey_key`(`idempotencyKey`),
    INDEX `orders_orderStatus_idx`(`orderStatus`),
    INDEX `orders_paymentStatus_idx`(`paymentStatus`),
    INDEX `orders_customerId_idx`(`customerId`),
    INDEX `orders_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_items` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `variantId` VARCHAR(191) NULL,
    `sku` VARCHAR(191) NOT NULL,
    `productName` VARCHAR(191) NOT NULL,
    `variantTitle` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DECIMAL(12, 2) NOT NULL,
    `taxRate` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `taxAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `lineTotal` DECIMAL(12, 2) NOT NULL,
    `isCustomised` BOOLEAN NOT NULL DEFAULT false,

    INDEX `order_items_orderId_idx`(`orderId`),
    INDEX `order_items_variantId_idx`(`variantId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_item_customisations` (
    `id` VARCHAR(191) NOT NULL,
    `orderItemId` VARCHAR(191) NOT NULL,
    `line1Text` VARCHAR(191) NOT NULL,
    `line2Text` VARCHAR(191) NULL,
    `categoryKey` VARCHAR(191) NOT NULL,
    `backgroundHex` VARCHAR(16) NOT NULL,
    `textHex` VARCHAR(16) NOT NULL,
    `attachmentType` VARCHAR(191) NOT NULL DEFAULT 'PIN',
    `materialType` VARCHAR(191) NOT NULL DEFAULT 'STANDARD',
    `surchargeAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `snapshotPayloadJson` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `order_item_customisations_orderItemId_key`(`orderItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_status_history` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `fromStatus` ENUM('PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLATION_REQUESTED', 'CANCELLED', 'DELIVERY_EXCEPTION_RTO') NULL,
    `toStatus` ENUM('PENDING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLATION_REQUESTED', 'CANCELLED', 'DELIVERY_EXCEPTION_RTO') NOT NULL,
    `note` VARCHAR(500) NULL,
    `changedById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `order_status_history_orderId_idx`(`orderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `invoices` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `invoiceNumber` VARCHAR(191) NOT NULL,
    `pdfUrl` VARCHAR(500) NULL,
    `subtotal` DECIMAL(12, 2) NOT NULL,
    `taxTotal` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `grandTotal` DECIMAL(12, 2) NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `invoices_orderId_key`(`orderId`),
    UNIQUE INDEX `invoices_invoiceNumber_key`(`invoiceNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payments` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL DEFAULT 'RAZORPAY',
    `providerOrderId` VARCHAR(191) NULL,
    `providerPaymentId` VARCHAR(191) NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `currency` VARCHAR(8) NOT NULL DEFAULT 'INR',
    `status` ENUM('PENDING', 'PAID', 'DUE', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED') NOT NULL DEFAULT 'PENDING',
    `rawPayloadJson` TEXT NULL,
    `capturedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `payments_providerPaymentId_key`(`providerPaymentId`),
    INDEX `payments_orderId_idx`(`orderId`),
    INDEX `payments_providerOrderId_idx`(`providerOrderId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refunds` (
    `id` VARCHAR(191) NOT NULL,
    `paymentId` VARCHAR(191) NOT NULL,
    `providerRefundId` VARCHAR(191) NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `reason` VARCHAR(500) NULL,
    `status` ENUM('PENDING', 'PROCESSED', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `refunds_providerRefundId_key`(`providerRefundId`),
    INDEX `refunds_paymentId_idx`(`paymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `payment_webhook_events` (
    `id` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL DEFAULT 'RAZORPAY',
    `providerEventId` VARCHAR(191) NOT NULL,
    `eventType` VARCHAR(191) NOT NULL,
    `payloadJson` TEXT NOT NULL,
    `processedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `payment_webhook_events_providerEventId_key`(`providerEventId`),
    INDEX `payment_webhook_events_eventType_idx`(`eventType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pickup_addresses` (
    `id` VARCHAR(191) NOT NULL,
    `label` VARCHAR(191) NOT NULL,
    `contactName` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `addressLine1` VARCHAR(191) NOT NULL,
    `addressLine2` VARCHAR(191) NULL,
    `city` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `pincode` VARCHAR(16) NOT NULL,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipping_provider_configs` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `providerType` ENUM('NIMBUSPOST', 'SHIPROCKET', 'DELHIVERY', 'DTDC', 'BLUEDART', 'XPRESSBEES', 'CUSTOM') NOT NULL,
    `environment` ENUM('SANDBOX', 'PRODUCTION') NOT NULL DEFAULT 'PRODUCTION',
    `baseUrl` VARCHAR(500) NULL,
    `authType` ENUM('TOKEN_LOGIN', 'BEARER', 'API_KEY_HEADER', 'BASIC', 'CUSTOM') NOT NULL DEFAULT 'TOKEN_LOGIN',
    `encryptedCredentials` TEXT NOT NULL,
    `customMappingJson` TEXT NULL,
    `capabilitiesJson` TEXT NULL,
    `webhookSecret` VARCHAR(255) NULL,
    `isEnabled` BOOLEAN NOT NULL DEFAULT true,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `lastTestedAt` DATETIME(3) NULL,
    `lastTestStatus` VARCHAR(32) NULL,
    `lastTestMessage` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shipping_provider_configs_providerType_isEnabled_idx`(`providerType`, `isEnabled`),
    INDEX `shipping_provider_configs_isDefault_idx`(`isDefault`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipments` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(191) NOT NULL,
    `pickupAddressId` VARCHAR(191) NULL,
    `providerConfigId` VARCHAR(191) NULL,
    `provider` VARCHAR(191) NOT NULL DEFAULT 'NIMBUSPOST',
    `providerShipmentId` VARCHAR(191) NULL,
    `awb` VARCHAR(191) NULL,
    `courierName` VARCHAR(191) NULL,
    `trackingUrl` VARCHAR(500) NULL,
    `labelUrl` VARCHAR(500) NULL,
    `manifestUrl` VARCHAR(500) NULL,
    `pickupRequestId` VARCHAR(120) NULL,
    `ndrStatus` VARCHAR(120) NULL,
    `rtoInitiatedAt` DATETIME(3) NULL,
    `freightCharge` DECIMAL(12, 2) NULL,
    `weightGrams` INTEGER NULL,
    `metadataJson` TEXT NULL,
    `status` ENUM('PENDING', 'BOOKED', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RTO') NOT NULL DEFAULT 'PENDING',
    `shippedAt` DATETIME(3) NULL,
    `deliveredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `shipments_orderId_idx`(`orderId`),
    INDEX `shipments_providerConfigId_idx`(`providerConfigId`),
    INDEX `shipments_awb_idx`(`awb`),
    INDEX `shipments_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shipment_events` (
    `id` VARCHAR(191) NOT NULL,
    `shipmentId` VARCHAR(191) NOT NULL,
    `eventHash` VARCHAR(64) NULL,
    `status` VARCHAR(191) NOT NULL,
    `location` VARCHAR(191) NULL,
    `description` VARCHAR(500) NULL,
    `occurredAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `shipment_events_shipmentId_idx`(`shipmentId`),
    UNIQUE INDEX `shipment_events_shipmentId_eventHash_key`(`shipmentId`, `eventHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `banners` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(500) NULL,
    `imageUrl` VARCHAR(500) NOT NULL,
    `ctaLabel` VARCHAR(191) NULL,
    `ctaUrl` VARCHAR(500) NULL,
    `placement` VARCHAR(191) NOT NULL DEFAULT 'HERO',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `banners_status_placement_idx`(`status`, `placement`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `homepage_sections` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `subtitle` VARCHAR(500) NULL,
    `payloadJson` TEXT NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `homepage_sections_key_key`(`key`),
    INDEX `homepage_sections_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `pages` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `slug` VARCHAR(191) NOT NULL,
    `contentMarkdown` TEXT NOT NULL,
    `metaTitle` VARCHAR(191) NULL,
    `metaDescription` VARCHAR(500) NULL,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `pages_slug_key`(`slug`),
    INDEX `pages_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `faqs` (
    `id` VARCHAR(191) NOT NULL,
    `question` VARCHAR(500) NOT NULL,
    `answer` TEXT NOT NULL,
    `category` VARCHAR(191) NOT NULL DEFAULT 'GENERAL',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `faqs_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `testimonials` (
    `id` VARCHAR(191) NOT NULL,
    `authorName` VARCHAR(191) NOT NULL,
    `authorRole` VARCHAR(191) NULL,
    `institution` VARCHAR(191) NULL,
    `quote` TEXT NOT NULL,
    `rating` INTEGER NOT NULL DEFAULT 5,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'PUBLISHED',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `testimonials_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reviews` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `customerId` VARCHAR(191) NULL,
    `authorName` VARCHAR(191) NOT NULL,
    `rating` INTEGER NOT NULL,
    `title` VARCHAR(191) NULL,
    `comment` TEXT NOT NULL,
    `isVerified` BOOLEAN NOT NULL DEFAULT false,
    `status` ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `reviews_productId_status_idx`(`productId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bulk_enquiries` (
    `id` VARCHAR(191) NOT NULL,
    `organisationName` VARCHAR(191) NOT NULL,
    `contactName` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `city` VARCHAR(191) NULL,
    `estimatedQty` INTEGER NOT NULL,
    `productInterest` VARCHAR(500) NOT NULL,
    `notes` TEXT NULL,
    `status` ENUM('NEW', 'IN_REVIEW', 'QUOTED', 'WON', 'CLOSED') NOT NULL DEFAULT 'NEW',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `bulk_enquiries_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `enquiry_notes` (
    `id` VARCHAR(191) NOT NULL,
    `enquiryId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NULL,
    `note` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `enquiry_notes_enquiryId_idx`(`enquiryId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `store_settings` (
    `id` VARCHAR(191) NOT NULL,
    `key` VARCHAR(191) NOT NULL,
    `valueJson` TEXT NOT NULL,
    `description` VARCHAR(500) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `store_settings_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `integration_credentials` (
    `id` VARCHAR(191) NOT NULL,
    `provider` VARCHAR(191) NOT NULL,
    `encryptedPayload` TEXT NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `integration_credentials_provider_key`(`provider`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `notification_logs` (
    `id` VARCHAR(191) NOT NULL,
    `channel` VARCHAR(191) NOT NULL DEFAULT 'EMAIL',
    `recipient` VARCHAR(191) NOT NULL,
    `subject` VARCHAR(191) NOT NULL,
    `template` VARCHAR(191) NOT NULL,
    `status` ENUM('PENDING', 'SENT', 'FAILED') NOT NULL DEFAULT 'PENDING',
    `error` TEXT NULL,
    `sentAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notification_logs_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `payloadJson` TEXT NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_actorId_idx`(`actorId`),
    INDEX `audit_logs_entityType_entityId_idx`(`entityType`, `entityId`),
    INDEX `audit_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `store_branding` (
    `id` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'PUBLISHED') NOT NULL DEFAULT 'DRAFT',
    `storeName` VARCHAR(191) NOT NULL DEFAULT 'Anamika Garments',
    `tagline` VARCHAR(191) NULL,
    `logoUrl` VARCHAR(500) NULL,
    `faviconUrl` VARCHAR(500) NULL,
    `supportEmail` VARCHAR(191) NULL,
    `supportPhone` VARCHAR(191) NULL,
    `whatsappNumber` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `gstin` VARCHAR(32) NULL,
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `store_branding_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `store_theme_settings` (
    `id` VARCHAR(191) NOT NULL,
    `status` ENUM('DRAFT', 'PUBLISHED') NOT NULL DEFAULT 'DRAFT',
    `tokensJson` TEXT NOT NULL,
    `headingFont` VARCHAR(191) NOT NULL DEFAULT 'Poppins',
    `bodyFont` VARCHAR(191) NOT NULL DEFAULT 'Lato',
    `monoFont` VARCHAR(191) NOT NULL DEFAULT 'Spline Sans Mono',
    `publishedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `store_theme_settings_status_idx`(`status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `branding_change_logs` (
    `id` VARCHAR(191) NOT NULL,
    `actorId` VARCHAR(191) NULL,
    `section` VARCHAR(191) NOT NULL,
    `action` VARCHAR(191) NOT NULL,
    `diffJson` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `branding_change_logs_actorId_idx`(`actorId`),
    INDEX `branding_change_logs_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `role_permissions` ADD CONSTRAINT `role_permissions_permissionId_fkey` FOREIGN KEY (`permissionId`) REFERENCES `permissions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `user_roles` ADD CONSTRAINT `user_roles_roleId_fkey` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_tokens` ADD CONSTRAINT `password_reset_tokens_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `categories` ADD CONSTRAINT `categories_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_images` ADD CONSTRAINT `product_images_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_categories` ADD CONSTRAINT `product_categories_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_categories` ADD CONSTRAINT `product_categories_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_professions` ADD CONSTRAINT `product_professions_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_professions` ADD CONSTRAINT `product_professions_professionId_fkey` FOREIGN KEY (`professionId`) REFERENCES `professions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `attribute_values` ADD CONSTRAINT `attribute_values_attributeId_fkey` FOREIGN KEY (`attributeId`) REFERENCES `attributes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attributes` ADD CONSTRAINT `product_attributes_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attributes` ADD CONSTRAINT `product_attributes_attributeId_fkey` FOREIGN KEY (`attributeId`) REFERENCES `attributes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_attribute_values` ADD CONSTRAINT `product_attribute_values_attributeValueId_fkey` FOREIGN KEY (`attributeValueId`) REFERENCES `attribute_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `product_variants` ADD CONSTRAINT `product_variants_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `variant_attribute_values` ADD CONSTRAINT `variant_attribute_values_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `variant_attribute_values` ADD CONSTRAINT `variant_attribute_values_attributeValueId_fkey` FOREIGN KEY (`attributeValueId`) REFERENCES `attribute_values`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `price_rules` ADD CONSTRAINT `price_rules_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `price_rules` ADD CONSTRAINT `price_rules_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_redemptions` ADD CONSTRAINT `coupon_redemptions_couponId_fkey` FOREIGN KEY (`couponId`) REFERENCES `coupons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_redemptions` ADD CONSTRAINT `coupon_redemptions_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `coupon_redemptions` ADD CONSTRAINT `coupon_redemptions_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory` ADD CONSTRAINT `inventory_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `stock_movements` ADD CONSTRAINT `stock_movements_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_reservations` ADD CONSTRAINT `inventory_reservations_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `inventory_reservations` ADD CONSTRAINT `inventory_reservations_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `customer_addresses` ADD CONSTRAINT `customer_addresses_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `carts` ADD CONSTRAINT `carts_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_cartId_fkey` FOREIGN KEY (`cartId`) REFERENCES `carts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cart_items` ADD CONSTRAINT `cart_items_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wishlists` ADD CONSTRAINT `wishlists_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wishlist_items` ADD CONSTRAINT `wishlist_items_wishlistId_fkey` FOREIGN KEY (`wishlistId`) REFERENCES `wishlists`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `wishlist_items` ADD CONSTRAINT `wishlist_items_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `product_variants`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_item_customisations` ADD CONSTRAINT `order_item_customisations_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `order_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_status_history` ADD CONSTRAINT `order_status_history_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_status_history` ADD CONSTRAINT `order_status_history_changedById_fkey` FOREIGN KEY (`changedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `invoices` ADD CONSTRAINT `invoices_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `payments` ADD CONSTRAINT `payments_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refunds` ADD CONSTRAINT `refunds_paymentId_fkey` FOREIGN KEY (`paymentId`) REFERENCES `payments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_pickupAddressId_fkey` FOREIGN KEY (`pickupAddressId`) REFERENCES `pickup_addresses`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipments` ADD CONSTRAINT `shipments_providerConfigId_fkey` FOREIGN KEY (`providerConfigId`) REFERENCES `shipping_provider_configs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `shipment_events` ADD CONSTRAINT `shipment_events_shipmentId_fkey` FOREIGN KEY (`shipmentId`) REFERENCES `shipments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `customers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_notes` ADD CONSTRAINT `enquiry_notes_enquiryId_fkey` FOREIGN KEY (`enquiryId`) REFERENCES `bulk_enquiries`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `enquiry_notes` ADD CONSTRAINT `enquiry_notes_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `branding_change_logs` ADD CONSTRAINT `branding_change_logs_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;



-- Anamika Garments Seed Data (MySQL / InnoDB)
-- Generated from prisma/seed.ts
SET FOREIGN_KEY_CHECKS = 0;
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('catalogue:read', 'catalogue', 'View products, categories, and attributes', 'seed_permissions_7b2a3244-ff8', '2026-12-18 16:13:23.428');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('catalogue:write', 'catalogue', 'Create and edit products, variants, and attributes', 'seed_permissions_90d33c44-0b9', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('inventory:read', 'inventory', 'View stock levels and movements', 'seed_permissions_71326243-dba', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('inventory:write', 'inventory', 'Adjust stock and manage reservations', 'seed_permissions_7bc4d228-b27', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('orders:read', 'orders', 'View customer orders and invoices', 'seed_permissions_411cea46-cc0', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('orders:write', 'orders', 'Update order statuses and process cancellations', 'seed_permissions_b2718ee1-947', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('shipping:write', 'shipping', 'Book and cancel shipments via NimbusPost', 'seed_permissions_bb9a6c6d-9cf', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('payments:read', 'payments', 'View payment transactions and webhook logs', 'seed_permissions_82219054-ed0', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('payments:refund', 'payments', 'Initiate refunds and reconcile COD', 'seed_permissions_1e66deb3-60a', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('enquiries:read', 'enquiries', 'View bulk enquiries', 'seed_permissions_12013879-d22', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('enquiries:write', 'enquiries', 'Update bulk enquiry status and add notes', 'seed_permissions_7ee61033-dc5', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('cms:write', 'cms', 'Manage banners, FAQs, pages, and testimonials', 'seed_permissions_b446e08e-896', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('branding:read', 'branding', 'View store branding and theme settings', 'seed_permissions_3ea4b50b-e28', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('branding:write', 'branding', 'Edit draft branding and publish storefront theme', 'seed_permissions_563f69e7-b10', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('settings:read', 'settings', 'View store settings and masked credentials', 'seed_permissions_2a10fe0d-939', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('settings:write', 'settings', 'Modify store settings and integration credentials', 'seed_permissions_5db02e4a-fa5', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('rbac:manage', 'rbac', 'Manage admin users, roles, and permissions', 'seed_permissions_ad52ee00-397', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `permissions` (`code`, `module`, `description`, `id`, `createdAt`) VALUES ('reports:read', 'reports', 'View GST, sales, and inventory reports', 'seed_permissions_36ca643c-eca', '2026-12-18 16:13:23.431');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('OWNER', 'Owner', 'Full system access including billing, RBAC, and branding', 1, 'seed_roles_0d9724b8-eb9', '2026-12-18 16:13:23.432', '2026-12-18 16:13:23.432');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_7b2a3244-ff8');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_90d33c44-0b9');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_71326243-dba');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_7bc4d228-b27');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_411cea46-cc0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_b2718ee1-947');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_bb9a6c6d-9cf');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_82219054-ed0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_1e66deb3-60a');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_12013879-d22');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_7ee61033-dc5');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_b446e08e-896');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_3ea4b50b-e28');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_563f69e7-b10');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_2a10fe0d-939');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_5db02e4a-fa5');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_ad52ee00-397');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_0d9724b8-eb9', 'seed_permissions_36ca643c-eca');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('STORE_MANAGER', 'Store Manager', 'Manage orders, catalogue, inventory, and enquiries', 1, 'seed_roles_7ca574d1-89c', '2026-12-18 16:13:23.432', '2026-12-18 16:13:23.432');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_7b2a3244-ff8');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_90d33c44-0b9');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_71326243-dba');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_7bc4d228-b27');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_411cea46-cc0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_b2718ee1-947');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_bb9a6c6d-9cf');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_82219054-ed0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_12013879-d22');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_7ee61033-dc5');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_b446e08e-896');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_3ea4b50b-e28');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_7ca574d1-89c', 'seed_permissions_36ca643c-eca');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('ORDER_OPERATOR', 'Order Operator', 'Process orders, invoices, and NimbusPost shipments', 1, 'seed_roles_6cfb9dbe-7d5', '2026-12-18 16:13:23.433', '2026-12-18 16:13:23.433');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_6cfb9dbe-7d5', 'seed_permissions_411cea46-cc0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_6cfb9dbe-7d5', 'seed_permissions_b2718ee1-947');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_6cfb9dbe-7d5', 'seed_permissions_bb9a6c6d-9cf');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_6cfb9dbe-7d5', 'seed_permissions_71326243-dba');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('CATALOGUE_MANAGER', 'Catalogue Manager', 'Manage products, variants, attributes, and pricing', 1, 'seed_roles_2451f940-db1', '2026-12-18 16:13:23.433', '2026-12-18 16:13:23.433');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_2451f940-db1', 'seed_permissions_7b2a3244-ff8');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_2451f940-db1', 'seed_permissions_90d33c44-0b9');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_2451f940-db1', 'seed_permissions_71326243-dba');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_2451f940-db1', 'seed_permissions_7bc4d228-b27');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('BRANDING_MANAGER', 'Branding Manager', 'Manage storefront theme, branding, banners, and CMS pages', 1, 'seed_roles_627d5863-4c9', '2026-12-18 16:13:23.433', '2026-12-18 16:13:23.433');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_627d5863-4c9', 'seed_permissions_3ea4b50b-e28');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_627d5863-4c9', 'seed_permissions_563f69e7-b10');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_627d5863-4c9', 'seed_permissions_b446e08e-896');
INSERT IGNORE INTO `roles` (`code`, `name`, `description`, `isSystem`, `id`, `createdAt`, `updatedAt`) VALUES ('READ_ONLY_ANALYST', 'Read-Only Analyst', 'View reports, orders, and analytics without mutations', 1, 'seed_roles_3a08b4e5-30f', '2026-12-18 16:13:23.433', '2026-12-18 16:13:23.433');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_7b2a3244-ff8');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_71326243-dba');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_411cea46-cc0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_82219054-ed0');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_12013879-d22');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_3ea4b50b-e28');
INSERT IGNORE INTO `role_permissions` (`roleId`, `permissionId`) VALUES ('seed_roles_3a08b4e5-30f', 'seed_permissions_36ca643c-eca');
INSERT IGNORE INTO `users` (`email`, `name`, `passwordHash`, `id`, `createdAt`, `updatedAt`) VALUES ('owner@anamikagarments.in', 'Anamika Owner', 'scrypt:33ef305dc717bd197baad768646fdb2a:9a41257ccbc65046b44b158ccb7493a54d526824c02d0b65ee19699bb57f66d2dfe58517254344988775adb509a1a17a87a33b230f8648c0c2752214483c6f7d', 'seed_users_77e62119-faf', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `user_roles` (`userId`, `roleId`, `createdAt`) VALUES ('seed_users_77e62119-faf', 'seed_roles_0d9724b8-eb9', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Doctor Aprons', 'doctor-aprons', 'Pure cotton, cotton-mix, designer, dental, student and industrial medical aprons', 1, 'seed_categories_577f9d5e-3ad', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Nursing Uniforms', 'nursing-uniforms', 'Stitched female and gents nursing uniforms in camel and clinical white', 2, 'seed_categories_99c690e0-5ec', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Scrubs & OT Dress', 'scrubs-ot-dress', 'Breathable surgical scrub suits, OT dresses and surgical caps', 3, 'seed_categories_d3047290-182', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Sweaters', 'sweaters', 'Hospital uniform woollen-blend sweaters for clinical staff', 4, 'seed_categories_6e930eae-872', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Name Plates', 'name-plates', 'Custom engraved medical name plates with pin, magnetic, or glass shield', 5, 'seed_categories_1688d98f-d89', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Accessories', 'accessories', 'ID card holders, ID card laces, socks and clinical utility accessories', 6, 'seed_categories_8eeeee45-a36', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `categories` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Uniform Fabric', 'uniform-fabric', 'Female and gents unstitched uniform dress material cloth', 7, 'seed_categories_90c22dda-54d', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Doctors', 'doctors', 'Physicians, surgeons, and resident doctors', 1, 'seed_professions_24d7830f-8d6', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Nursing Staff', 'nursing-staff', 'Registered nurses, matrons, and ward staff', 2, 'seed_professions_8fc49d1c-af5', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Paramedical/OT', 'paramedical-ot', 'Operation theatre technicians and paramedics', 3, 'seed_professions_cc8a2fd2-da8', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Dental', 'dental', 'Dentists and dental clinic staff', 4, 'seed_professions_192f9c81-34f', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Students', 'students', 'MBBS, nursing, and paramedical students', 5, 'seed_professions_1ad4d4a7-198', '2026-12-18 16:13:23.478', '2026-12-18 16:13:23.478');
INSERT IGNORE INTO `professions` (`name`, `slug`, `description`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Industrial', 'industrial', 'Laboratory and industrial safety personnel', 6, 'seed_professions_c8fb58ba-bc9', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attributes` (`name`, `slug`, `type`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Size', 'size', 'SELECT', 1, 'seed_attributes_4dabf7d4-6c5', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '30', '30', NULL, 1, 'seed_attribute_values_4ea146de-c52', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '32', '32', NULL, 2, 'seed_attribute_values_d156f4c0-08a', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '34', '34', NULL, 3, 'seed_attribute_values_dfd15b6c-bcf', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '36', '36', NULL, 4, 'seed_attribute_values_aea696d9-a7c', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '38', '38', NULL, 5, 'seed_attribute_values_118686f4-1fc', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '40', '40', NULL, 6, 'seed_attribute_values_17ac5548-f29', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '42', '42', NULL, 7, 'seed_attribute_values_3fba1123-eec', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '44', '44', NULL, 8, 'seed_attribute_values_a9418561-6d2', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '46', '46', NULL, 9, 'seed_attribute_values_09790dc5-f8a', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '48', '48', NULL, 10, 'seed_attribute_values_0cd5a8d7-74c', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'S', 's', NULL, 11, 'seed_attribute_values_8a491427-41d', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'M', 'm', NULL, 12, 'seed_attribute_values_55b2e418-5eb', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'L', 'l', NULL, 13, 'seed_attribute_values_aeb4d8c1-56c', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'XL', 'xl', NULL, 14, 'seed_attribute_values_cba6669e-f7c', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'XXL', 'xxl', NULL, 15, 'seed_attribute_values_7cea49c4-5ed', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'S/M', 's-m', NULL, 16, 'seed_attribute_values_5b338884-965', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'L/XL', 'l-xl', NULL, 17, 'seed_attribute_values_73e555fe-da7', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '2XL', '2xl', NULL, 18, 'seed_attribute_values_41851b9a-dd2', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '2XL/3XL', '2xl-3xl', NULL, 19, 'seed_attribute_values_62bc91fc-6a5', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '3XL-5XL', '3xl-5xl', NULL, 20, 'seed_attribute_values_b3da6e0c-736', '2026-12-18 16:13:23.479', '2026-12-18 16:13:23.479');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '4XL/5XL', '4xl-5xl', NULL, 21, 'seed_attribute_values_bb52a944-f32', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'L-2XL', 'l-2xl', NULL, 22, 'seed_attribute_values_6cd811d4-ca2', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'M-L', 'm-l', NULL, 23, 'seed_attribute_values_542453b8-c57', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'XL-XXL', 'xl-xxl', NULL, 24, 'seed_attribute_values_ee77d0b7-4c2', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'XXXL-4XL', 'xxxl-4xl', NULL, 25, 'seed_attribute_values_258ca2ae-b9d', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'Universal', 'universal', NULL, 26, 'seed_attribute_values_c23b8230-85e', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'Free Size', 'free-size', NULL, 27, 'seed_attribute_values_6626d2a8-79f', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', 'Standard', 'standard', NULL, 28, 'seed_attribute_values_8d19dc1b-552', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '3.5m', '3-5m', NULL, 29, 'seed_attribute_values_bc3788e5-32a', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '4m', '4m', NULL, 30, 'seed_attribute_values_aeb22f97-b5c', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '5m', '5m', NULL, 31, 'seed_attribute_values_3d8cef45-2e3', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_4dabf7d4-6c5', '3.5m Cut', '3-5m-cut', NULL, 32, 'seed_attribute_values_d9450576-f82', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attributes` (`name`, `slug`, `type`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Colour', 'colour', 'COLOR_SWATCH', 2, 'seed_attributes_901f2a80-67d', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'White', 'white', '#FFFFFF', 1, 'seed_attribute_values_8a5f96f9-60f', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Midnight Navy', 'midnight-navy', '#0B1F3A', 2, 'seed_attribute_values_26e3ac8b-bda', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Clinical Teal', 'clinical-teal', '#0F766E', 3, 'seed_attribute_values_c8a89adb-505', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Peacock Green', 'peacock-green', '#005F69', 4, 'seed_attribute_values_9b5d70cf-25a', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Camel', 'camel', '#C19A6B', 5, 'seed_attribute_values_334d941f-168', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Maroon', 'maroon', '#800000', 6, 'seed_attribute_values_6cbd13cc-a11', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Wine', 'wine', '#722F37', 7, 'seed_attribute_values_3e46c312-c25', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Red', 'red', '#DC2626', 8, 'seed_attribute_values_52bddf85-083', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Blue', 'blue', '#2563EB', 9, 'seed_attribute_values_812753ff-e7d', '2026-12-18 16:13:23.480', '2026-12-18 16:13:23.480');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Sky Blue', 'sky-blue', '#87CEEB', 10, 'seed_attribute_values_1c78a6af-5af', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Royal Blue', 'royal-blue', '#4169E1', 11, 'seed_attribute_values_111d7d4a-465', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Bottle Green', 'bottle-green', '#006A4E', 12, 'seed_attribute_values_7d23d1ce-67a', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Olive Green', 'olive-green', '#556B2F', 13, 'seed_attribute_values_378e50d9-c49', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Grey', 'grey', '#6B7280', 14, 'seed_attribute_values_22f2dbf9-09a', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Black', 'black', '#111827', 15, 'seed_attribute_values_aff821a9-812', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Burgundy', 'burgundy', '#800020', 16, 'seed_attribute_values_c44a8337-2da', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Yellow', 'yellow', '#FACC15', 17, 'seed_attribute_values_19d93153-6b7', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Pink', 'pink', '#EC4899', 18, 'seed_attribute_values_4a05ad72-c12', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Baby Pink', 'baby-pink', '#F9A8D4', 19, 'seed_attribute_values_6bf8001c-8cf', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Purple', 'purple', '#7C3AED', 20, 'seed_attribute_values_196c732b-0b3', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Navy Blue', 'navy-blue', '#1E3A8A', 21, 'seed_attribute_values_7bd4c196-623', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_901f2a80-67d', 'Green', 'green', '#16A34A', 22, 'seed_attribute_values_a998938e-f87', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attributes` (`name`, `slug`, `type`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Material', 'material', 'SELECT', 3, 'seed_attributes_46188c71-97c', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Pure Cotton', 'pure-cotton', NULL, 1, 'seed_attribute_values_11911506-4e9', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Cotton Mix', 'cotton-mix', NULL, 2, 'seed_attribute_values_422ca89a-bfd', '2026-12-18 16:13:23.481', '2026-12-18 16:13:23.481');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Poly-Cotton', 'poly-cotton', NULL, 3, 'seed_attribute_values_b6672a40-e8d', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Woollen Blend', 'woollen-blend', NULL, 4, 'seed_attribute_values_501eef0e-638', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Acrylic', 'acrylic', NULL, 5, 'seed_attribute_values_b606438b-e82', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Metal/PVC', 'metal-pvc', NULL, 6, 'seed_attribute_values_7902843d-2fb', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_46188c71-97c', 'Glass', 'glass', NULL, 7, 'seed_attribute_values_63eaa230-e21', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attributes` (`name`, `slug`, `type`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('Fitting', 'fitting', 'SELECT', 4, 'seed_attributes_d959b65b-60e', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_d959b65b-60e', 'Regular Fit', 'regular-fit', NULL, 1, 'seed_attribute_values_5e824403-5cf', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_d959b65b-60e', 'Slim Fit', 'slim-fit', NULL, 2, 'seed_attribute_values_16a1eec8-788', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_d959b65b-60e', 'Unisex', 'unisex', NULL, 3, 'seed_attribute_values_1a259910-397', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `attribute_values` (`attributeId`, `value`, `slug`, `hexCode`, `sortOrder`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_attributes_d959b65b-60e', 'Ladies Fit', 'ladies-fit', NULL, 4, 'seed_attribute_values_1a1ab451-910', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Regular Female Designer Apron – Half Sleeves, Touch Button', 'half-sleeve-designer-doctor-apron', 'Tailored female designer half-sleeve apron with convenient touch button closure.', '520.00', 'PUBLISHED', 1, 1, 1, 'seed_products_80624d3b-7b1', '2026-12-18 16:13:23.482', '2026-12-18 16:13:23.482');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_80624d3b-7b1', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_80624d3b-7b1', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_80624d3b-7b1', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_80624d3b-7b1', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_80624d3b-7b1', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_80624d3b-7b1', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_80624d3b-7b1', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_80624d3b-7b1', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-30', 'White / Size 30', '520.00', 'seed_product_variants_8fa00864-598', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8fa00864-598', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8fa00864-598', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8fa00864-598', 30, 0, 'seed_inventory_a8668c10-1f2', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8fa00864-598', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c31caf2d-b6f', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-32', 'White / Size 32', '520.00', 'seed_product_variants_48b5450a-71b', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_48b5450a-71b', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_48b5450a-71b', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_48b5450a-71b', 30, 0, 'seed_inventory_6b41d5c9-e5b', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_48b5450a-71b', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_47ebc179-67a', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-34', 'White / Size 34', '540.00', 'seed_product_variants_7ebb63b8-9d5', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7ebb63b8-9d5', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7ebb63b8-9d5', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7ebb63b8-9d5', 30, 0, 'seed_inventory_9c96cb33-866', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7ebb63b8-9d5', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_99280ca2-9fe', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-36', 'White / Size 36', '540.00', 'seed_product_variants_5ec04d45-3f3', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_5ec04d45-3f3', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_5ec04d45-3f3', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_5ec04d45-3f3', 30, 0, 'seed_inventory_48b32132-215', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_5ec04d45-3f3', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_52f1ad43-4a1', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-38', 'White / Size 38', '550.00', 'seed_product_variants_4afdabb0-1aa', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4afdabb0-1aa', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4afdabb0-1aa', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_4afdabb0-1aa', 30, 0, 'seed_inventory_53e589c4-519', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_4afdabb0-1aa', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_0fef4881-696', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-40', 'White / Size 40', '550.00', 'seed_product_variants_519d3dca-14a', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_519d3dca-14a', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_519d3dca-14a', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_519d3dca-14a', 30, 0, 'seed_inventory_61d16e6f-99c', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_519d3dca-14a', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_62c2dda7-c33', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-42', 'White / Size 42', '560.00', 'seed_product_variants_13fd5201-7c8', '2026-12-18 16:13:23.483', '2026-12-18 16:13:23.483');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_13fd5201-7c8', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_13fd5201-7c8', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_13fd5201-7c8', 30, 0, 'seed_inventory_58b8750f-a1b', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_13fd5201-7c8', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f7f91784-10b', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-44', 'White / Size 44', '560.00', 'seed_product_variants_4aab6b4d-600', '2026-12-18 16:13:23.484', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4aab6b4d-600', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4aab6b4d-600', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_4aab6b4d-600', 30, 0, 'seed_inventory_c1e6c2f0-107', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_4aab6b4d-600', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d0b2b902-ead', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_80624d3b-7b1', 'AG-ADS-HS-48', 'White / Size 48', '600.00', 'seed_product_variants_558ff224-69e', '2026-12-18 16:13:23.484', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_558ff224-69e', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_558ff224-69e', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_558ff224-69e', 30, 0, 'seed_inventory_d2076788-9e5', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_558ff224-69e', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_72ca48f4-01d', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Full Sleeves Female Designer Apron', 'full-sleeves-female-designer-apron', 'Full-sleeve tailored female designer apron for clinical consultations.', '530.00', 'PUBLISHED', 1, 1, 0, 'seed_products_2db5efd6-40c', '2026-12-18 16:13:23.484', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_2db5efd6-40c', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_2db5efd6-40c', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_2db5efd6-40c', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_2db5efd6-40c', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_2db5efd6-40c', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_2db5efd6-40c', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_2db5efd6-40c', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_2db5efd6-40c', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-32', 'White / Size 32', '530.00', 'seed_product_variants_96785599-162', '2026-12-18 16:13:23.484', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_96785599-162', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_96785599-162', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_96785599-162', 30, 0, 'seed_inventory_e5324ef1-1e4', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_96785599-162', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d0c26880-821', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-34', 'White / Size 34', '550.00', 'seed_product_variants_1f94777e-e68', '2026-12-18 16:13:23.484', '2026-12-18 16:13:23.484');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1f94777e-e68', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1f94777e-e68', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_1f94777e-e68', 30, 0, 'seed_inventory_4fe01054-c88', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_1f94777e-e68', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_84b079f7-06a', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-36', 'White / Size 36', '550.00', 'seed_product_variants_c8b4fe60-953', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c8b4fe60-953', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c8b4fe60-953', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_c8b4fe60-953', 30, 0, 'seed_inventory_d9823d5e-d24', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_c8b4fe60-953', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f8cc86bd-eb2', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-38', 'White / Size 38', '560.00', 'seed_product_variants_0196553a-695', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0196553a-695', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0196553a-695', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_0196553a-695', 30, 0, 'seed_inventory_05af48ea-cd1', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_0196553a-695', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_da9d79d3-7bf', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-40', 'White / Size 40', '560.00', 'seed_product_variants_d3d2adcd-fdb', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d3d2adcd-fdb', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d3d2adcd-fdb', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d3d2adcd-fdb', 30, 0, 'seed_inventory_8f2e102e-944', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d3d2adcd-fdb', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_26d85c4f-c2f', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-42', 'White / Size 42', '600.00', 'seed_product_variants_d75d4334-946', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d75d4334-946', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d75d4334-946', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d75d4334-946', 30, 0, 'seed_inventory_31409b1d-1e0', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d75d4334-946', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f6aaf43e-5d3', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_2db5efd6-40c', 'AG-ADS-FS-44', 'White / Size 44', '600.00', 'seed_product_variants_1ba0ddae-394', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1ba0ddae-394', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1ba0ddae-394', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_1ba0ddae-394', 30, 0, 'seed_inventory_aa90d4f7-56a', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_1ba0ddae-394', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_6ba9d04c-0e7', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Full Sleeves Regular Cloth Male Apron – Big Button', 'full-sleeves-regular-male-apron', 'Full-sleeve regular cloth male doctor apron with durable big button closure.', '550.00', 'PUBLISHED', 1, 1, 0, 'seed_products_fe557c82-82a', '2026-12-18 16:13:23.485', '2026-12-18 16:13:23.485');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_fe557c82-82a', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_fe557c82-82a', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_fe557c82-82a', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_fe557c82-82a', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_fe557c82-82a', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_fe557c82-82a', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_fe557c82-82a', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_fe557c82-82a', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_422ca89a-bfd');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_fe557c82-82a', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-34', 'White / Size 34', '550.00', 'seed_product_variants_f0024c02-6e9', '2026-12-18 16:13:23.486', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f0024c02-6e9', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f0024c02-6e9', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_f0024c02-6e9', 30, 0, 'seed_inventory_3481aae6-a3b', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_f0024c02-6e9', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9e234bbc-7b9', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-36', 'White / Size 36', '550.00', 'seed_product_variants_f0190c4d-c43', '2026-12-18 16:13:23.486', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f0190c4d-c43', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f0190c4d-c43', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_f0190c4d-c43', 30, 0, 'seed_inventory_67579591-76b', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_f0190c4d-c43', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1b3dab16-a62', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-38', 'White / Size 38', '560.00', 'seed_product_variants_01e89600-232', '2026-12-18 16:13:23.486', '2026-12-18 16:13:23.486');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_01e89600-232', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_01e89600-232', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_01e89600-232', 30, 0, 'seed_inventory_186a7386-2e9', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_01e89600-232', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_019e67d8-abc', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-40', 'White / Size 40', '560.00', 'seed_product_variants_1b79168a-e98', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1b79168a-e98', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1b79168a-e98', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_1b79168a-e98', 30, 0, 'seed_inventory_f4591c1e-f29', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_1b79168a-e98', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_e88f55d6-002', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-42', 'White / Size 42', '600.00', 'seed_product_variants_c4ab90a3-310', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c4ab90a3-310', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c4ab90a3-310', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_c4ab90a3-310', 30, 0, 'seed_inventory_47b0f9b7-c07', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_c4ab90a3-310', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d6f5702d-2d3', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-44', 'White / Size 44', '600.00', 'seed_product_variants_517d5f4a-f91', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_517d5f4a-f91', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_517d5f4a-f91', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_517d5f4a-f91', 30, 0, 'seed_inventory_aeaf2116-d9d', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_517d5f4a-f91', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_109d9e00-68b', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-46', 'White / Size 46', '650.00', 'seed_product_variants_72e2ec6b-f11', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_72e2ec6b-f11', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_72e2ec6b-f11', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_72e2ec6b-f11', 30, 0, 'seed_inventory_f348ff3f-126', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_72e2ec6b-f11', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_81490336-266', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_fe557c82-82a', 'AG-ARM-FS-48', 'White / Size 48', '650.00', 'seed_product_variants_ffec47e5-71f', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ffec47e5-71f', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ffec47e5-71f', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_ffec47e5-71f', 30, 0, 'seed_inventory_e7d35af3-3ff', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_ffec47e5-71f', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_ce1d9bc6-3ab', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Full Sleeves Knee-Length Cotton Medico Industrial Apron', 'industrial-safety-coat', 'Knee-length full-sleeve cotton apron for doctors, nursing, paramedical and industrial use.', '600.00', 'PUBLISHED', 1, 1, 0, 'seed_products_9e215966-eb3', '2026-12-18 16:13:23.487', '2026-12-18 16:13:23.487');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_9e215966-eb3', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_9e215966-eb3', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_9e215966-eb3', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_9e215966-eb3', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_9e215966-eb3', 'seed_professions_c8fb58ba-bc9');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_9e215966-eb3', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_9e215966-eb3', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_9e215966-eb3', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_9e215966-eb3', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_542453b8-c57');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_ee77d0b7-4c2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_9e215966-eb3', 'seed_attribute_values_258ca2ae-b9d');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_9e215966-eb3', 'AG-IND-KNE-ML', 'White / M-L', '600.00', 'seed_product_variants_01c5dbbf-d30', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_01c5dbbf-d30', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_01c5dbbf-d30', 'seed_attribute_values_542453b8-c57');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_01c5dbbf-d30', 30, 0, 'seed_inventory_a5d571c2-03c', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_01c5dbbf-d30', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_01ea5a65-391', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_9e215966-eb3', 'AG-IND-KNE-XLXXL', 'White / XL-XXL', '650.00', 'seed_product_variants_569c3d8f-b90', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_569c3d8f-b90', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_569c3d8f-b90', 'seed_attribute_values_ee77d0b7-4c2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_569c3d8f-b90', 30, 0, 'seed_inventory_ed1957a2-c02', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_569c3d8f-b90', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1687c978-c9d', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_9e215966-eb3', 'AG-IND-KNE-3X4X', 'White / XXXL-4XL', '700.00', 'seed_product_variants_2d7c7315-bbd', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2d7c7315-bbd', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2d7c7315-bbd', 'seed_attribute_values_258ca2ae-b9d');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_2d7c7315-bbd', 30, 0, 'seed_inventory_0d84430a-f53', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_2d7c7315-bbd', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_fb5d8ec2-56e', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Female Pure Cotton Apron – Half Sleeves', 'half-sleeve-pure-cotton-doctor-apron', '100% breathable pure cotton half-sleeve female doctor apron with 3 utility pockets.', '600.00', 'PUBLISHED', 1, 1, 1, 'seed_products_1b14073e-813', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_1b14073e-813', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_1b14073e-813', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_1b14073e-813', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_1b14073e-813', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_1b14073e-813', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_1b14073e-813', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_1b14073e-813', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_1b14073e-813', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_1b14073e-813', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-32', 'White / Size 32', '600.00', 'seed_product_variants_992a1f6f-287', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_992a1f6f-287', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_992a1f6f-287', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_992a1f6f-287', 40, 0, 'seed_inventory_5fdcb58b-cca', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_992a1f6f-287', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_843acc53-040', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-34', 'White / Size 34', '650.00', 'seed_product_variants_8b18efdc-304', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8b18efdc-304', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8b18efdc-304', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8b18efdc-304', 40, 0, 'seed_inventory_a8765595-1bc', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8b18efdc-304', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_fc20e751-8da', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-36', 'White / Size 36', '650.00', 'seed_product_variants_3fc732ff-774', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3fc732ff-774', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3fc732ff-774', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_3fc732ff-774', 40, 0, 'seed_inventory_fc3c1e11-099', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_3fc732ff-774', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_7090a831-91a', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-38', 'White / Size 38', '680.00', 'seed_product_variants_800983d7-ffe', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_800983d7-ffe', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_800983d7-ffe', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_800983d7-ffe', 40, 0, 'seed_inventory_482a3fde-d93', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_800983d7-ffe', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_8f15bfc5-2f4', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-40', 'White / Size 40', '680.00', 'seed_product_variants_185757d9-a6b', '2026-12-18 16:13:23.488', '2026-12-18 16:13:23.488');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_185757d9-a6b', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_185757d9-a6b', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_185757d9-a6b', 40, 0, 'seed_inventory_ef087931-823', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_185757d9-a6b', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f98b52b4-b2b', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-42', 'White / Size 42', '700.00', 'seed_product_variants_b7fcdf81-8d9', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b7fcdf81-8d9', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b7fcdf81-8d9', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b7fcdf81-8d9', 40, 0, 'seed_inventory_d1f88ad2-b50', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b7fcdf81-8d9', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_21b9dab2-e6b', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_1b14073e-813', 'AG-APC-HS-44', 'White / Size 44', '700.00', 'seed_product_variants_f049b6d4-a42', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f049b6d4-a42', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f049b6d4-a42', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_f049b6d4-a42', 40, 0, 'seed_inventory_40e48a83-113', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_f049b6d4-a42', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_8705cef1-f66', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Gents Pure Cotton Apron – Half Sleeves, Big Button', 'gents-pure-cotton-apron-half-sleeves', '100% pure cotton half-sleeve gents doctor apron with big button front.', '600.00', 'PUBLISHED', 1, 1, 0, 'seed_products_83b802aa-b28', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_83b802aa-b28', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_83b802aa-b28', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_83b802aa-b28', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_83b802aa-b28', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_83b802aa-b28', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_83b802aa-b28', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_83b802aa-b28', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_83b802aa-b28', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_83b802aa-b28', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-32', 'White / Size 32', '600.00', 'seed_product_variants_58d517c0-5ae', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_58d517c0-5ae', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_58d517c0-5ae', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_58d517c0-5ae', 35, 0, 'seed_inventory_c4910a88-7d4', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_58d517c0-5ae', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_480d7b8c-215', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-34', 'White / Size 34', '650.00', 'seed_product_variants_43f13e77-09a', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_43f13e77-09a', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_43f13e77-09a', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_43f13e77-09a', 35, 0, 'seed_inventory_87802f58-e4c', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_43f13e77-09a', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c684754c-b1c', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-36', 'White / Size 36', '650.00', 'seed_product_variants_6a7223a7-fcf', '2026-12-18 16:13:23.489', '2026-12-18 16:13:23.489');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6a7223a7-fcf', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6a7223a7-fcf', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_6a7223a7-fcf', 35, 0, 'seed_inventory_1ca49a1f-83f', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_6a7223a7-fcf', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_cda64abe-8bf', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-38', 'White / Size 38', '680.00', 'seed_product_variants_b8303253-9f7', '2026-12-18 16:13:23.490', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b8303253-9f7', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b8303253-9f7', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b8303253-9f7', 35, 0, 'seed_inventory_49125b1e-606', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b8303253-9f7', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_81aef2c8-04a', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-40', 'White / Size 40', '680.00', 'seed_product_variants_65f6e1d8-ed4', '2026-12-18 16:13:23.490', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_65f6e1d8-ed4', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_65f6e1d8-ed4', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_65f6e1d8-ed4', 35, 0, 'seed_inventory_e539f01d-d40', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_65f6e1d8-ed4', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_accac3d8-9c3', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-42', 'White / Size 42', '700.00', 'seed_product_variants_6e537542-6b6', '2026-12-18 16:13:23.490', '2026-12-18 16:13:23.490');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6e537542-6b6', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6e537542-6b6', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_6e537542-6b6', 35, 0, 'seed_inventory_926b8792-3ae', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_6e537542-6b6', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_4f5190b9-8f0', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_83b802aa-b28', 'AG-GPC-HS-44', 'White / Size 44', '700.00', 'seed_product_variants_9314ec73-353', '2026-12-18 16:13:23.491', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_9314ec73-353', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_9314ec73-353', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_9314ec73-353', 35, 0, 'seed_inventory_2f5e3b28-ea4', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_9314ec73-353', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d4efb87b-47d', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Female Cotton Mix Apron – Half Sleeves', 'half-sleeve-cotton-mix-doctor-apron', 'Wrinkle-resistant cotton-mix half-sleeve female apron built for long clinical shifts.', '320.00', 'PUBLISHED', 1, 1, 1, 'seed_products_6a32cda2-687', '2026-12-18 16:13:23.491', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_6a32cda2-687', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_6a32cda2-687', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_6a32cda2-687', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_6a32cda2-687', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_6a32cda2-687', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_6a32cda2-687', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_6a32cda2-687', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_6a32cda2-687', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_422ca89a-bfd');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_6a32cda2-687', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-30', 'White / Size 30', '320.00', 'seed_product_variants_a53df82b-363', '2026-12-18 16:13:23.491', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a53df82b-363', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a53df82b-363', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_a53df82b-363', 50, 0, 'seed_inventory_b99fccc3-bfe', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_a53df82b-363', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_ed5fd7f6-101', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-32', 'White / Size 32', '320.00', 'seed_product_variants_8e845736-e85', '2026-12-18 16:13:23.491', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8e845736-e85', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8e845736-e85', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8e845736-e85', 50, 0, 'seed_inventory_663ba430-8a7', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8e845736-e85', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1493474a-c41', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-34', 'White / Size 34', '340.00', 'seed_product_variants_31735301-fa5', '2026-12-18 16:13:23.491', '2026-12-18 16:13:23.491');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_31735301-fa5', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_31735301-fa5', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_31735301-fa5', 50, 0, 'seed_inventory_f21ac909-e86', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_31735301-fa5', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_3d92694c-168', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-36', 'White / Size 36', '340.00', 'seed_product_variants_0bde59e2-837', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0bde59e2-837', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0bde59e2-837', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_0bde59e2-837', 50, 0, 'seed_inventory_f9a6021f-dbb', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_0bde59e2-837', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f2fd81b1-f1a', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-38', 'White / Size 38', '360.00', 'seed_product_variants_56c6b9ff-213', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_56c6b9ff-213', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_56c6b9ff-213', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_56c6b9ff-213', 50, 0, 'seed_inventory_addce0ac-17f', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_56c6b9ff-213', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_da12c540-899', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-40', 'White / Size 40', '360.00', 'seed_product_variants_2b9cfea4-3db', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2b9cfea4-3db', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2b9cfea4-3db', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_2b9cfea4-3db', 50, 0, 'seed_inventory_690f4af2-39c', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_2b9cfea4-3db', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1b401af4-7ab', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-42', 'White / Size 42', '380.00', 'seed_product_variants_89a95ca5-6b9', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_89a95ca5-6b9', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_89a95ca5-6b9', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_89a95ca5-6b9', 50, 0, 'seed_inventory_92007a80-082', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_89a95ca5-6b9', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_85408cfb-866', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-44', 'White / Size 44', '380.00', 'seed_product_variants_7de50af9-4ef', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7de50af9-4ef', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7de50af9-4ef', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7de50af9-4ef', 50, 0, 'seed_inventory_54957abb-ff1', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7de50af9-4ef', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_8d0ce8eb-66a', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-46', 'White / Size 46', '400.00', 'seed_product_variants_dfa6fc31-5ac', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dfa6fc31-5ac', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dfa6fc31-5ac', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_dfa6fc31-5ac', 50, 0, 'seed_inventory_47bf6fa2-940', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_dfa6fc31-5ac', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_aba955b4-f06', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_6a32cda2-687', 'AG-ACM-HS-48', 'White / Size 48', '400.00', 'seed_product_variants_8a8dc0cd-5b5', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8a8dc0cd-5b5', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8a8dc0cd-5b5', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8a8dc0cd-5b5', 50, 0, 'seed_inventory_8ecd9112-0b4', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8a8dc0cd-5b5', 'INITIAL', 50, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_5468de62-e9b', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Gents Cotton Mix Apron – Half Sleeves, Big Button', 'gents-cotton-mix-apron-half-sleeves', 'Durable cotton-mix half-sleeve gents apron with big button closure.', '320.00', 'PUBLISHED', 1, 1, 0, 'seed_products_b20d8952-e5d', '2026-12-18 16:13:23.492', '2026-12-18 16:13:23.492');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_b20d8952-e5d', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_b20d8952-e5d', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_b20d8952-e5d', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_b20d8952-e5d', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_b20d8952-e5d', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_b20d8952-e5d', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_b20d8952-e5d', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_b20d8952-e5d', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_422ca89a-bfd');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_b20d8952-e5d', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-30', 'White / Size 30', '320.00', 'seed_product_variants_7b94a30b-429', '2026-12-18 16:13:23.493', '2026-12-18 16:13:23.493');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7b94a30b-429', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7b94a30b-429', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7b94a30b-429', 45, 0, 'seed_inventory_696a0ca6-db4', '2026-12-18 16:13:23.493');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7b94a30b-429', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_08e76c97-645', '2026-12-18 16:13:23.493');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-32', 'White / Size 32', '320.00', 'seed_product_variants_8c4eb9ac-823', '2026-12-18 16:13:23.493', '2026-12-18 16:13:23.493');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8c4eb9ac-823', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8c4eb9ac-823', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8c4eb9ac-823', 45, 0, 'seed_inventory_f87713c9-1e0', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8c4eb9ac-823', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_039c93dd-20b', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-34', 'White / Size 34', '340.00', 'seed_product_variants_641db631-c93', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_641db631-c93', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_641db631-c93', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_641db631-c93', 45, 0, 'seed_inventory_2eb60d75-1a6', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_641db631-c93', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_0118878c-97e', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-36', 'White / Size 36', '340.00', 'seed_product_variants_72aa7201-1dc', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_72aa7201-1dc', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_72aa7201-1dc', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_72aa7201-1dc', 45, 0, 'seed_inventory_d77faa9b-038', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_72aa7201-1dc', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_58c3e437-83a', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-38', 'White / Size 38', '360.00', 'seed_product_variants_050fcd0e-5e1', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_050fcd0e-5e1', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_050fcd0e-5e1', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_050fcd0e-5e1', 45, 0, 'seed_inventory_0211c38d-308', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_050fcd0e-5e1', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b1de3445-e70', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-40', 'White / Size 40', '360.00', 'seed_product_variants_35752d7d-9fc', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_35752d7d-9fc', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_35752d7d-9fc', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_35752d7d-9fc', 45, 0, 'seed_inventory_bdb0cf3f-834', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_35752d7d-9fc', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b9ef8a99-d48', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-42', 'White / Size 42', '380.00', 'seed_product_variants_8d311694-6fe', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8d311694-6fe', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8d311694-6fe', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8d311694-6fe', 45, 0, 'seed_inventory_5da85fa9-03e', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8d311694-6fe', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9294f60c-2b1', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-44', 'White / Size 44', '380.00', 'seed_product_variants_ac5369eb-4cb', '2026-12-18 16:13:23.494', '2026-12-18 16:13:23.494');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ac5369eb-4cb', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ac5369eb-4cb', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_ac5369eb-4cb', 45, 0, 'seed_inventory_a87641b9-47a', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_ac5369eb-4cb', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_57f96426-0ee', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-46', 'White / Size 46', '400.00', 'seed_product_variants_b1d0e7e3-f37', '2026-12-18 16:13:23.495', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b1d0e7e3-f37', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b1d0e7e3-f37', 'seed_attribute_values_09790dc5-f8a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b1d0e7e3-f37', 45, 0, 'seed_inventory_167019d6-856', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b1d0e7e3-f37', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_3fe4ba72-f72', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_b20d8952-e5d', 'AG-GCM-HS-48', 'White / Size 48', '400.00', 'seed_product_variants_a324e9bc-618', '2026-12-18 16:13:23.495', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a324e9bc-618', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a324e9bc-618', 'seed_attribute_values_0cd5a8d7-74c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_a324e9bc-618', 45, 0, 'seed_inventory_a0c5ac9f-90c', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_a324e9bc-618', 'INITIAL', 45, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d92a063b-d0a', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Dental Apron – Ladies & Gents (Long Sleeves, Button)', 'dental-apron-long-sleeves', 'Long sleeves with button closure — uniform design for both ladies and gents dental professionals.', '610.00', 'PUBLISHED', 1, 1, 0, 'seed_products_bd706774-52c', '2026-12-18 16:13:23.495', '2026-12-18 16:13:23.495');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_bd706774-52c', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_bd706774-52c', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_bd706774-52c', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_bd706774-52c', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_bd706774-52c', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_bd706774-52c', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_bd706774-52c', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_bd706774-52c', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_bd706774-52c', 'AG-DEN-LS-36', 'White / Size 36', '610.00', 'seed_product_variants_48046fc5-423', '2026-12-18 16:13:23.496', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_48046fc5-423', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_48046fc5-423', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_48046fc5-423', 30, 0, 'seed_inventory_fc7d4baf-9c4', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_48046fc5-423', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_cab30ea3-614', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_bd706774-52c', 'AG-DEN-LS-38', 'White / Size 38', '610.00', 'seed_product_variants_a7f7e9f3-fa1', '2026-12-18 16:13:23.496', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a7f7e9f3-fa1', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a7f7e9f3-fa1', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_a7f7e9f3-fa1', 30, 0, 'seed_inventory_e5fd126e-b50', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_a7f7e9f3-fa1', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_023e9c89-a47', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_bd706774-52c', 'AG-DEN-LS-40', 'White / Size 40', '630.00', 'seed_product_variants_0afb1fd9-b91', '2026-12-18 16:13:23.496', '2026-12-18 16:13:23.496');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0afb1fd9-b91', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0afb1fd9-b91', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_0afb1fd9-b91', 30, 0, 'seed_inventory_7b5947ea-ff4', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_0afb1fd9-b91', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_173c8f51-d41', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_bd706774-52c', 'AG-DEN-LS-42', 'White / Size 42', '650.00', 'seed_product_variants_25c1c766-19e', '2026-12-18 16:13:23.497', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_25c1c766-19e', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_25c1c766-19e', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_25c1c766-19e', 30, 0, 'seed_inventory_6ec83e8d-cf4', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_25c1c766-19e', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_5165a330-b2b', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_bd706774-52c', 'AG-DEN-LS-44', 'White / Size 44', '650.00', 'seed_product_variants_de357f50-2d7', '2026-12-18 16:13:23.497', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_de357f50-2d7', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_de357f50-2d7', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_de357f50-2d7', 30, 0, 'seed_inventory_cc3419db-f0e', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_de357f50-2d7', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_75b6f98b-1f6', '2026-12-18 16:13:23.497');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Student Apron – Half Sleeves, Button', 'medical-student-lab-apron', 'Half-sleeve student lab apron with button closure for MBBS, nursing and allied health practicals.', '280.00', 'PUBLISHED', 1, 1, 0, 'seed_products_69fe2a9a-1d0', '2026-12-18 16:13:23.498', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_categories_577f9d5e-3ad', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_422ca89a-bfd');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_69fe2a9a-1d0', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-30', 'White / Size 30', '280.00', 'seed_product_variants_029a9459-ab2', '2026-12-18 16:13:23.498', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_029a9459-ab2', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_029a9459-ab2', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_029a9459-ab2', 60, 0, 'seed_inventory_43a47d8c-0a9', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_029a9459-ab2', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_6df2d165-252', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-32', 'White / Size 32', '280.00', 'seed_product_variants_832bbc54-768', '2026-12-18 16:13:23.498', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_832bbc54-768', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_832bbc54-768', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_832bbc54-768', 60, 0, 'seed_inventory_90faf019-8d6', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_832bbc54-768', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_39f6598a-770', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-34', 'White / Size 34', '300.00', 'seed_product_variants_237d3cce-c15', '2026-12-18 16:13:23.498', '2026-12-18 16:13:23.498');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_237d3cce-c15', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_237d3cce-c15', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_237d3cce-c15', 60, 0, 'seed_inventory_c1076ac2-85b', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_237d3cce-c15', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d9dc111c-185', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-36', 'White / Size 36', '300.00', 'seed_product_variants_31a3f4cc-510', '2026-12-18 16:13:23.499', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_31a3f4cc-510', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_31a3f4cc-510', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_31a3f4cc-510', 60, 0, 'seed_inventory_0521acfc-722', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_31a3f4cc-510', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_39a1e4ec-604', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-38', 'White / Size 38', '320.00', 'seed_product_variants_9440041f-366', '2026-12-18 16:13:23.499', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_9440041f-366', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_9440041f-366', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_9440041f-366', 60, 0, 'seed_inventory_43f687a4-60e', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_9440041f-366', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_157daa16-7b8', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_69fe2a9a-1d0', 'AG-STU-LAB-40', 'White / Size 40', '320.00', 'seed_product_variants_e78426d7-c09', '2026-12-18 16:13:23.499', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e78426d7-c09', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e78426d7-c09', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_e78426d7-c09', 60, 0, 'seed_inventory_68663455-20c', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_e78426d7-c09', 'INITIAL', 60, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_2945fd3b-45f', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Female Nursing Uniform (Top + Salwar)', 'stitched-nursing-uniform', 'Stitched female nursing uniform Top + Salwar set in Camel and Clinical White.', '1050.00', 'PUBLISHED', 1, 1, 1, 'seed_products_ebb3ae97-1e5', '2026-12-18 16:13:23.499', '2026-12-18 16:13:23.499');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_categories_99c690e0-5ec', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_6cd811d4-ca2');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_b3da6e0c-736');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_ebb3ae97-1e5', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-CML-S-M', 'Camel / S/M', '1050.00', 'seed_product_variants_d894a2dd-c94', '2026-12-18 16:13:23.500', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d894a2dd-c94', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d894a2dd-c94', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d894a2dd-c94', 30, 0, 'seed_inventory_510e6196-dbe', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d894a2dd-c94', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9f0bccaa-14b', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-CML-L-2XL', 'Camel / L-2XL', '1100.00', 'seed_product_variants_aaeb1d58-0d2', '2026-12-18 16:13:23.500', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_aaeb1d58-0d2', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_aaeb1d58-0d2', 'seed_attribute_values_6cd811d4-ca2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_aaeb1d58-0d2', 30, 0, 'seed_inventory_9619ee90-fd3', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_aaeb1d58-0d2', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_63f212f2-8d2', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-CML-3XL-5XL', 'Camel / 3XL-5XL', '1150.00', 'seed_product_variants_da99b671-3d4', '2026-12-18 16:13:23.500', '2026-12-18 16:13:23.500');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_da99b671-3d4', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_da99b671-3d4', 'seed_attribute_values_b3da6e0c-736');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_da99b671-3d4', 30, 0, 'seed_inventory_c471734a-9cd', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_da99b671-3d4', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b8c4e227-718', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-WHT-S-M', 'White / S/M', '1050.00', 'seed_product_variants_e58cd839-8b6', '2026-12-18 16:13:23.501', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e58cd839-8b6', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e58cd839-8b6', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_e58cd839-8b6', 30, 0, 'seed_inventory_c1c7bf6e-78b', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_e58cd839-8b6', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9fc8cd48-e70', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-WHT-L-2XL', 'White / L-2XL', '1100.00', 'seed_product_variants_0c4a115d-22e', '2026-12-18 16:13:23.501', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0c4a115d-22e', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0c4a115d-22e', 'seed_attribute_values_6cd811d4-ca2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_0c4a115d-22e', 30, 0, 'seed_inventory_b3914a1a-289', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_0c4a115d-22e', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9779451f-b69', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_ebb3ae97-1e5', 'AG-FNUR-WHT-3XL-5XL', 'White / 3XL-5XL', '1150.00', 'seed_product_variants_079c2fb3-a91', '2026-12-18 16:13:23.501', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_079c2fb3-a91', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_079c2fb3-a91', 'seed_attribute_values_b3da6e0c-736');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_079c2fb3-a91', 30, 0, 'seed_inventory_32aea0d9-6d9', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_079c2fb3-a91', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_82dd9263-cc0', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Gents Nursing Uniform – Shirt (Collar)', 'gents-nursing-uniform-shirt', 'Camel gents nursing collar shirt. Pair with matching Gents Nursing Pant for ₹1,710 set.', '950.00', 'PUBLISHED', 1, 1, 0, 'seed_products_faa0d0db-909', '2026-12-18 16:13:23.501', '2026-12-18 16:13:23.501');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_faa0d0db-909', 'seed_categories_99c690e0-5ec', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_faa0d0db-909', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_faa0d0db-909', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_faa0d0db-909', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_faa0d0db-909', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_faa0d0db-909', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_faa0d0db-909', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-34', 'Camel / Size 34', '950.00', 'seed_product_variants_3474b256-fb7', '2026-12-18 16:13:23.502', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3474b256-fb7', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3474b256-fb7', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_3474b256-fb7', 30, 0, 'seed_inventory_6352bb07-b81', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_3474b256-fb7', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9a14c9bf-b12', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-36', 'Camel / Size 36', '950.00', 'seed_product_variants_99340c18-5f7', '2026-12-18 16:13:23.502', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_99340c18-5f7', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_99340c18-5f7', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_99340c18-5f7', 30, 0, 'seed_inventory_d9338b01-353', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_99340c18-5f7', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_401a51f9-b31', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-38', 'Camel / Size 38', '950.00', 'seed_product_variants_657b0a12-26e', '2026-12-18 16:13:23.502', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_657b0a12-26e', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_657b0a12-26e', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_657b0a12-26e', 30, 0, 'seed_inventory_1701f137-10f', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_657b0a12-26e', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_bfaef5fa-6f2', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-40', 'Camel / Size 40', '950.00', 'seed_product_variants_ed157f45-d30', '2026-12-18 16:13:23.502', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ed157f45-d30', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ed157f45-d30', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_ed157f45-d30', 30, 0, 'seed_inventory_2692b6a9-c35', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_ed157f45-d30', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1effce62-ce2', '2026-12-18 16:13:23.502');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-42', 'Camel / Size 42', '950.00', 'seed_product_variants_a81096fe-770', '2026-12-18 16:13:23.503', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a81096fe-770', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a81096fe-770', 'seed_attribute_values_3fba1123-eec');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_a81096fe-770', 30, 0, 'seed_inventory_75748870-36c', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_a81096fe-770', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_87c9fd34-4c3', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_faa0d0db-909', 'AG-GNUR-SHIRT-44', 'Camel / Size 44', '950.00', 'seed_product_variants_73d7e09f-a74', '2026-12-18 16:13:23.503', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_73d7e09f-a74', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_73d7e09f-a74', 'seed_attribute_values_a9418561-6d2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_73d7e09f-a74', 30, 0, 'seed_inventory_96426795-122', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_73d7e09f-a74', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_e06d2ccf-a86', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Gents Nursing Uniform – Pant', 'gents-nursing-uniform-pant', 'Camel gents nursing trouser (42 inches pant length). Sold alone (₹860) or in Shirt + Pant set (₹1,710).', '860.00', 'PUBLISHED', 1, 1, 0, 'seed_products_3445bc60-0b4', '2026-12-18 16:13:23.503', '2026-12-18 16:13:23.503');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_3445bc60-0b4', 'seed_categories_99c690e0-5ec', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_3445bc60-0b4', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_3445bc60-0b4', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_3445bc60-0b4', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_3445bc60-0b4', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_3445bc60-0b4', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_3445bc60-0b4', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-30', 'Camel / Size 30', '860.00', 'seed_product_variants_e0a1f6dd-005', '2026-12-18 16:13:23.504', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e0a1f6dd-005', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_e0a1f6dd-005', 'seed_attribute_values_4ea146de-c52');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_e0a1f6dd-005', 30, 0, 'seed_inventory_a329df27-76b', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_e0a1f6dd-005', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_09dcf599-955', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-32', 'Camel / Size 32', '860.00', 'seed_product_variants_6f707e9a-0e1', '2026-12-18 16:13:23.504', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6f707e9a-0e1', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6f707e9a-0e1', 'seed_attribute_values_d156f4c0-08a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_6f707e9a-0e1', 30, 0, 'seed_inventory_e0fb933f-e18', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_6f707e9a-0e1', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_54b0854c-6ba', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-34', 'Camel / Size 34', '860.00', 'seed_product_variants_2333c73c-edf', '2026-12-18 16:13:23.504', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2333c73c-edf', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2333c73c-edf', 'seed_attribute_values_dfd15b6c-bcf');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_2333c73c-edf', 30, 0, 'seed_inventory_2396cce4-c0c', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_2333c73c-edf', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b9a4bf08-cbd', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-36', 'Camel / Size 36', '860.00', 'seed_product_variants_ac81dd19-388', '2026-12-18 16:13:23.504', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ac81dd19-388', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_ac81dd19-388', 'seed_attribute_values_aea696d9-a7c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_ac81dd19-388', 30, 0, 'seed_inventory_911156ed-d6e', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_ac81dd19-388', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_7452ba77-737', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-38', 'Camel / Size 38', '860.00', 'seed_product_variants_b21d51e9-5f1', '2026-12-18 16:13:23.504', '2026-12-18 16:13:23.504');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b21d51e9-5f1', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b21d51e9-5f1', 'seed_attribute_values_118686f4-1fc');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b21d51e9-5f1', 30, 0, 'seed_inventory_077ea8f9-772', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b21d51e9-5f1', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f24f114c-34c', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_3445bc60-0b4', 'AG-GNUR-PANT-40', 'Camel / Size 40', '860.00', 'seed_product_variants_8ddc1b5f-e12', '2026-12-18 16:13:23.505', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8ddc1b5f-e12', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8ddc1b5f-e12', 'seed_attribute_values_17ac5548-f29');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8ddc1b5f-e12', 30, 0, 'seed_inventory_01e8926b-6a9', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8ddc1b5f-e12', 'INITIAL', 30, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_3d9bda1a-099', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Scrub Suit / OT Dress (Top + Pyjama)', 'scrub-suit-ot-dress', 'Stitched-to-order OT scrub top and pyjama set in 5 clinical colours for Ladies and Gents.', '950.00', 'PUBLISHED', 1, 1, 1, 'seed_products_475aaf0e-8fc', '2026-12-18 16:13:23.505', '2026-12-18 16:13:23.505');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_475aaf0e-8fc', 'seed_categories_d3047290-182', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_9b5d70cf-25a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_22f2dbf9-09a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_475aaf0e-8fc', 'seed_attribute_values_3e46c312-c25');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-PKG-S-M', 'Peacock Green / S/M', '950.00', 'seed_product_variants_f745c881-e30', '2026-12-18 16:13:23.506', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f745c881-e30', 'seed_attribute_values_9b5d70cf-25a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f745c881-e30', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_f745c881-e30', 35, 0, 'seed_inventory_6bd5efb9-d51', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_f745c881-e30', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_979b74c7-eff', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-PKG-L-XL', 'Peacock Green / L/XL', '1000.00', 'seed_product_variants_b5f7d94a-d15', '2026-12-18 16:13:23.506', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b5f7d94a-d15', 'seed_attribute_values_9b5d70cf-25a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b5f7d94a-d15', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b5f7d94a-d15', 35, 0, 'seed_inventory_e75fa980-06e', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b5f7d94a-d15', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_5e94c10c-ad8', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-PKG-2XL-3XL', 'Peacock Green / 2XL/3XL', '1050.00', 'seed_product_variants_98d22870-29a', '2026-12-18 16:13:23.506', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_98d22870-29a', 'seed_attribute_values_9b5d70cf-25a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_98d22870-29a', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_98d22870-29a', 25, 0, 'seed_inventory_d0acae7f-d5e', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_98d22870-29a', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_60df8bb1-3c4', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-PKG-4XL-5XL', 'Peacock Green / 4XL/5XL', '1150.00', 'seed_product_variants_c90afbd8-e98', '2026-12-18 16:13:23.506', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c90afbd8-e98', 'seed_attribute_values_9b5d70cf-25a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c90afbd8-e98', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_c90afbd8-e98', 20, 0, 'seed_inventory_a95d9bdf-12b', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_c90afbd8-e98', 'INITIAL', 20, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_9dd63e86-67c', '2026-12-18 16:13:23.506');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-GRY-S-M', 'Grey / S/M', '950.00', 'seed_product_variants_742b97e6-ad3', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_742b97e6-ad3', 'seed_attribute_values_22f2dbf9-09a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_742b97e6-ad3', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_742b97e6-ad3', 35, 0, 'seed_inventory_b25d4c25-44b', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_742b97e6-ad3', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b77b3817-ce7', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-GRY-L-XL', 'Grey / L/XL', '1000.00', 'seed_product_variants_54e6c062-983', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_54e6c062-983', 'seed_attribute_values_22f2dbf9-09a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_54e6c062-983', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_54e6c062-983', 35, 0, 'seed_inventory_d0174226-b16', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_54e6c062-983', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b4d6ea1c-bd7', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-GRY-2XL-3XL', 'Grey / 2XL/3XL', '1050.00', 'seed_product_variants_82df70c9-cf3', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_82df70c9-cf3', 'seed_attribute_values_22f2dbf9-09a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_82df70c9-cf3', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_82df70c9-cf3', 25, 0, 'seed_inventory_e499da4b-aaf', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_82df70c9-cf3', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_6433e933-82d', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-GRY-4XL-5XL', 'Grey / 4XL/5XL', '1150.00', 'seed_product_variants_d4946c58-f04', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d4946c58-f04', 'seed_attribute_values_22f2dbf9-09a');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d4946c58-f04', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d4946c58-f04', 20, 0, 'seed_inventory_5969d6ce-a33', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d4946c58-f04', 'INITIAL', 20, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1ac403c2-6c8', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-BLU-S-M', 'Blue / S/M', '950.00', 'seed_product_variants_366061c3-fc9', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_366061c3-fc9', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_366061c3-fc9', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_366061c3-fc9', 35, 0, 'seed_inventory_1f264eaf-2c1', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_366061c3-fc9', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_3af44d7b-5d6', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-BLU-L-XL', 'Blue / L/XL', '1000.00', 'seed_product_variants_d71094f2-705', '2026-12-18 16:13:23.507', '2026-12-18 16:13:23.507');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d71094f2-705', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d71094f2-705', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d71094f2-705', 35, 0, 'seed_inventory_55ddfaa3-596', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d71094f2-705', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_5d26a0e4-af0', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-BLU-2XL-3XL', 'Blue / 2XL/3XL', '1050.00', 'seed_product_variants_fd9330dd-09e', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fd9330dd-09e', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fd9330dd-09e', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_fd9330dd-09e', 25, 0, 'seed_inventory_17689436-55d', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_fd9330dd-09e', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_0421346f-82f', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-BLU-4XL-5XL', 'Blue / 4XL/5XL', '1150.00', 'seed_product_variants_fb7402a5-ab5', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fb7402a5-ab5', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fb7402a5-ab5', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_fb7402a5-ab5', 20, 0, 'seed_inventory_1cc7b907-90c', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_fb7402a5-ab5', 'INITIAL', 20, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_a6e70d9a-cc1', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-NVY-S-M', 'Midnight Navy / S/M', '950.00', 'seed_product_variants_6c82bc53-d1c', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6c82bc53-d1c', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6c82bc53-d1c', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_6c82bc53-d1c', 35, 0, 'seed_inventory_3fba0281-3ab', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_6c82bc53-d1c', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f183e477-828', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-NVY-L-XL', 'Midnight Navy / L/XL', '1000.00', 'seed_product_variants_70bd8c51-a20', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_70bd8c51-a20', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_70bd8c51-a20', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_70bd8c51-a20', 35, 0, 'seed_inventory_4e2353ef-d5f', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_70bd8c51-a20', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c282b107-070', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-NVY-2XL-3XL', 'Midnight Navy / 2XL/3XL', '1050.00', 'seed_product_variants_dd85eb0d-c33', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dd85eb0d-c33', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dd85eb0d-c33', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_dd85eb0d-c33', 25, 0, 'seed_inventory_8ccf45fc-50f', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_dd85eb0d-c33', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_7ccf8ae5-3a8', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-NVY-4XL-5XL', 'Midnight Navy / 4XL/5XL', '1150.00', 'seed_product_variants_1c4b6c6b-cfc', '2026-12-18 16:13:23.508', '2026-12-18 16:13:23.508');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1c4b6c6b-cfc', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_1c4b6c6b-cfc', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_1c4b6c6b-cfc', 20, 0, 'seed_inventory_73c2b4b9-863', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_1c4b6c6b-cfc', 'INITIAL', 20, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_8f8ecc3d-79f', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-WIN-S-M', 'Wine / S/M', '950.00', 'seed_product_variants_a7b85349-1f3', '2026-12-18 16:13:23.509', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a7b85349-1f3', 'seed_attribute_values_3e46c312-c25');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_a7b85349-1f3', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_a7b85349-1f3', 35, 0, 'seed_inventory_4d44006b-0b8', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_a7b85349-1f3', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_123b447b-1c5', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-WIN-L-XL', 'Wine / L/XL', '1000.00', 'seed_product_variants_21fb6265-257', '2026-12-18 16:13:23.509', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_21fb6265-257', 'seed_attribute_values_3e46c312-c25');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_21fb6265-257', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_21fb6265-257', 35, 0, 'seed_inventory_0793e86d-a70', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_21fb6265-257', 'INITIAL', 35, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_a4bdd7e7-e08', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-WIN-2XL-3XL', 'Wine / 2XL/3XL', '1050.00', 'seed_product_variants_c51b28c4-adf', '2026-12-18 16:13:23.509', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c51b28c4-adf', 'seed_attribute_values_3e46c312-c25');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_c51b28c4-adf', 'seed_attribute_values_62bc91fc-6a5');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_c51b28c4-adf', 25, 0, 'seed_inventory_76465af9-5e8', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_c51b28c4-adf', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_bd51933a-abf', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_475aaf0e-8fc', 'AG-SCR-WIN-4XL-5XL', 'Wine / 4XL/5XL', '1150.00', 'seed_product_variants_dbe4ddb3-b7f', '2026-12-18 16:13:23.509', '2026-12-18 16:13:23.509');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dbe4ddb3-b7f', 'seed_attribute_values_3e46c312-c25');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_dbe4ddb3-b7f', 'seed_attribute_values_bb52a944-f32');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_dbe4ddb3-b7f', 20, 0, 'seed_inventory_ff8fb352-155', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_dbe4ddb3-b7f', 'INITIAL', 20, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_385c8f24-69d', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Hospital Uniform Sweater', 'hospital-uniform-sweater', 'Navy Blue woollen-blend hospital uniform sweater for Ladies and Gents.', '1050.00', 'PUBLISHED', 0, 1, 0, 'seed_products_55098f3e-9e2', '2026-12-18 16:13:23.510', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_55098f3e-9e2', 'seed_categories_6e930eae-872', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_55098f3e-9e2', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_55098f3e-9e2', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_55098f3e-9e2', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_55098f3e-9e2', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_55098f3e-9e2', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_55098f3e-9e2', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_55098f3e-9e2', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_501eef0e-638');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_55098f3e-9e2', 'seed_attribute_values_41851b9a-dd2');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_55098f3e-9e2', 'AG-SWT-NVY-S-M', 'Midnight Navy / S/M', '1050.00', 'seed_product_variants_6e9858ff-3a6', '2026-12-18 16:13:23.510', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6e9858ff-3a6', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_6e9858ff-3a6', 'seed_attribute_values_5b338884-965');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_6e9858ff-3a6', 25, 0, 'seed_inventory_0727a5f6-b33', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_6e9858ff-3a6', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c052a60c-660', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_55098f3e-9e2', 'AG-SWT-NVY-L-XL', 'Midnight Navy / L/XL', '1050.00', 'seed_product_variants_8b183330-b46', '2026-12-18 16:13:23.510', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8b183330-b46', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8b183330-b46', 'seed_attribute_values_73e555fe-da7');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8b183330-b46', 25, 0, 'seed_inventory_a2656acf-75e', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8b183330-b46', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_67460f5d-01a', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_55098f3e-9e2', 'AG-SWT-NVY-2XL', 'Midnight Navy / 2XL', '1100.00', 'seed_product_variants_49446bba-fc1', '2026-12-18 16:13:23.510', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_49446bba-fc1', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_49446bba-fc1', 'seed_attribute_values_41851b9a-dd2');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_49446bba-fc1', 25, 0, 'seed_inventory_b8028b4d-e15', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_49446bba-fc1', 'INITIAL', 25, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d64c146b-c39', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('ID Card Holder', 'id-card-holder', 'Protective hospital ID badge holder in White, Black, and Red.', '25.00', 'PUBLISHED', 0, 1, 0, 'seed_products_d63684bf-65f', '2026-12-18 16:13:23.510', '2026-12-18 16:13:23.510');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_d63684bf-65f', 'seed_categories_8eeeee45-a36', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_d63684bf-65f', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_d63684bf-65f', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_d63684bf-65f', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_d63684bf-65f', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_d63684bf-65f', 'seed_professions_c8fb58ba-bc9');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_d63684bf-65f', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_d63684bf-65f', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_d63684bf-65f', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_d63684bf-65f', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_7902843d-2fb');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_c23b8230-85e');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_aff821a9-812');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_d63684bf-65f', 'seed_attribute_values_52bddf85-083');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_d63684bf-65f', 'AG-IDH-WHT', 'White / Universal', '25.00', 'seed_product_variants_4ea53294-841', '2026-12-18 16:13:23.511', '2026-12-18 16:13:23.511');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4ea53294-841', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4ea53294-841', 'seed_attribute_values_c23b8230-85e');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_4ea53294-841', 250, 0, 'seed_inventory_e35754f5-d09', '2026-12-18 16:13:23.511');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_4ea53294-841', 'INITIAL', 250, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_47a51abf-25d', '2026-12-18 16:13:23.511');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_d63684bf-65f', 'AG-IDH-BLK', 'Black / Universal', '25.00', 'seed_product_variants_05f45558-095', '2026-12-18 16:13:23.511', '2026-12-18 16:13:23.511');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_05f45558-095', 'seed_attribute_values_aff821a9-812');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_05f45558-095', 'seed_attribute_values_c23b8230-85e');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_05f45558-095', 250, 0, 'seed_inventory_3ba43db9-352', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_05f45558-095', 'INITIAL', 250, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f8088051-839', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_d63684bf-65f', 'AG-IDH-RED', 'Red / Universal', '25.00', 'seed_product_variants_4b25b7e8-e5f', '2026-12-18 16:13:23.512', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4b25b7e8-e5f', 'seed_attribute_values_52bddf85-083');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4b25b7e8-e5f', 'seed_attribute_values_c23b8230-85e');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_4b25b7e8-e5f', 250, 0, 'seed_inventory_900bb7b7-a6d', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_4b25b7e8-e5f', 'INITIAL', 250, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c892e276-609', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('ID Card Lace', 'id-card-lanyard-with-holder', 'Hospital ID card lace available in all colours with optional custom name or logo printing.', '150.00', 'PUBLISHED', 1, 1, 0, 'seed_products_cd0575fd-607', '2026-12-18 16:13:23.512', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_cd0575fd-607', 'seed_categories_8eeeee45-a36', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_cd0575fd-607', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_cd0575fd-607', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_cd0575fd-607', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_cd0575fd-607', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_cd0575fd-607', 'seed_professions_c8fb58ba-bc9');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_cd0575fd-607', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_cd0575fd-607', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_cd0575fd-607', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_cd0575fd-607', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_7902843d-2fb');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_c8a89adb-505');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_6cbd13cc-a11');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_52bddf85-083');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_cd0575fd-607', 'seed_attribute_values_aff821a9-812');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_cd0575fd-607', 'AG-ACC-LAN-NVY', 'Midnight Navy / Standard', '150.00', 'seed_product_variants_baf255d5-851', '2026-12-18 16:13:23.512', '2026-12-18 16:13:23.512');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_baf255d5-851', 'seed_attribute_values_26e3ac8b-bda');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_baf255d5-851', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_baf255d5-851', 200, 0, 'seed_inventory_3250512e-ebb', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_baf255d5-851', 'INITIAL', 200, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_3568fd93-b72', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_cd0575fd-607', 'AG-ACC-LAN-TEL', 'Clinical Teal / Standard', '150.00', 'seed_product_variants_d2961fb4-8dc', '2026-12-18 16:13:23.513', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d2961fb4-8dc', 'seed_attribute_values_c8a89adb-505');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_d2961fb4-8dc', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_d2961fb4-8dc', 200, 0, 'seed_inventory_0f969c76-01e', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_d2961fb4-8dc', 'INITIAL', 200, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_09422224-4e9', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_cd0575fd-607', 'AG-ACC-LAN-MRN', 'Maroon / Standard', '150.00', 'seed_product_variants_3fa91deb-480', '2026-12-18 16:13:23.513', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3fa91deb-480', 'seed_attribute_values_6cbd13cc-a11');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3fa91deb-480', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_3fa91deb-480', 200, 0, 'seed_inventory_2c2dd490-718', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_3fa91deb-480', 'INITIAL', 200, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_cfc5a99a-0c2', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_cd0575fd-607', 'AG-ACC-LAN-RED', 'Red / Standard', '150.00', 'seed_product_variants_0f6c8f9e-a3f', '2026-12-18 16:13:23.513', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0f6c8f9e-a3f', 'seed_attribute_values_52bddf85-083');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_0f6c8f9e-a3f', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_0f6c8f9e-a3f', 200, 0, 'seed_inventory_9fbf7ed5-d47', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_0f6c8f9e-a3f', 'INITIAL', 200, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_08b7a62b-b18', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_cd0575fd-607', 'AG-ACC-LAN-BLK', 'Black / Standard', '150.00', 'seed_product_variants_140ed260-e69', '2026-12-18 16:13:23.513', '2026-12-18 16:13:23.513');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_140ed260-e69', 'seed_attribute_values_aff821a9-812');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_140ed260-e69', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_140ed260-e69', 200, 0, 'seed_inventory_1fd9df62-6d2', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_140ed260-e69', 'INITIAL', 200, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_c5b4e51f-3cf', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Custom Engraved Name Plate', 'custom-engraved-name-plate', 'Profession-coded engraved name plate in Acrylic (₹150), Acrylic Coated (₹250) or Brass Coated (₹350) with Safety Pin or Magnetic (+₹50).', '150.00', 'PUBLISHED', 1, 0, 1, 'seed_products_60169212-d1a', '2026-12-18 16:13:23.514', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_60169212-d1a', 'seed_categories_1688d98f-d89', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_60169212-d1a', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_60169212-d1a', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_60169212-d1a', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_60169212-d1a', 'seed_professions_192f9c81-34f');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_60169212-d1a', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_60169212-d1a', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_60169212-d1a', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_60169212-d1a', 'seed_attributes_4dabf7d4-6c5', 3);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_60169212-d1a', 'seed_attribute_values_b606438b-e82');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_60169212-d1a', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_60169212-d1a', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_60169212-d1a', 'seed_attribute_values_63eaa230-e21');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_60169212-d1a', 'AG-NP-STD-PIN', 'Acrylic / Safety Pin', '150.00', 'seed_product_variants_187baec8-c9a', '2026-12-18 16:13:23.514', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_187baec8-c9a', 'seed_attribute_values_b606438b-e82');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_187baec8-c9a', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_187baec8-c9a', 500, 0, 'seed_inventory_7f76a6c9-58e', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_187baec8-c9a', 'INITIAL', 500, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_50ce6a16-b8b', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_60169212-d1a', 'AG-NP-STD-MAG', 'Acrylic / Magnetic', '200.00', 'seed_product_variants_4a713bc0-429', '2026-12-18 16:13:23.514', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4a713bc0-429', 'seed_attribute_values_b606438b-e82');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_4a713bc0-429', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_4a713bc0-429', 500, 0, 'seed_inventory_e2319865-529', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_4a713bc0-429', 'INITIAL', 500, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f50ebaf4-50f', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_60169212-d1a', 'AG-NP-GLS-MAG', 'Glass Finish / Magnetic', '250.00', 'seed_product_variants_7809ed57-57f', '2026-12-18 16:13:23.514', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7809ed57-57f', 'seed_attribute_values_63eaa230-e21');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7809ed57-57f', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7809ed57-57f', 500, 0, 'seed_inventory_a66de82c-0cd', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7809ed57-57f', 'INITIAL', 500, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f0f06f34-df8', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Medical Uniform Socks', 'medical-uniform-socks', 'Breathable free-size uniform socks for daily hospital shifts (₹75 per pair).', '75.00', 'PUBLISHED', 0, 1, 0, 'seed_products_97b0804b-104', '2026-12-18 16:13:23.514', '2026-12-18 16:13:23.514');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_97b0804b-104', 'seed_categories_8eeeee45-a36', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_97b0804b-104', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_97b0804b-104', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_97b0804b-104', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_97b0804b-104', 'seed_professions_1ad4d4a7-198');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_97b0804b-104', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_97b0804b-104', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_97b0804b-104', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_97b0804b-104', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_97b0804b-104', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_97b0804b-104', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_97b0804b-104', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_97b0804b-104', 'seed_attribute_values_6626d2a8-79f');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_97b0804b-104', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_97b0804b-104', 'AG-SCK-WHT-FS', 'White / Free Size', '75.00', 'seed_product_variants_52ed190c-a4d', '2026-12-18 16:13:23.515', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_52ed190c-a4d', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_52ed190c-a4d', 'seed_attribute_values_6626d2a8-79f');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_52ed190c-a4d', 150, 0, 'seed_inventory_cd612461-ff3', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_52ed190c-a4d', 'INITIAL', 150, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_868b6aac-866', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_97b0804b-104', 'AG-SCK-CML-FS', 'Camel / Free Size', '75.00', 'seed_product_variants_edb10f69-174', '2026-12-18 16:13:23.515', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_edb10f69-174', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_edb10f69-174', 'seed_attribute_values_6626d2a8-79f');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_edb10f69-174', 150, 0, 'seed_inventory_85b232ba-1d5', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_edb10f69-174', 'INITIAL', 150, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_cba6d28c-0f6', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Female Dress Material (Uniform Cloth)', 'female-dress-material', 'Standard 5-metre unstitched female uniform dress material (₹150/metre · ₹750 per 5m piece).', '750.00', 'PUBLISHED', 0, 1, 0, 'seed_products_28f8d65e-ad2', '2026-12-18 16:13:23.515', '2026-12-18 16:13:23.515');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_28f8d65e-ad2', 'seed_categories_90c22dda-54d', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attribute_values_1a1ab451-910');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attribute_values_3d8cef45-2e3');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_28f8d65e-ad2', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_28f8d65e-ad2', 'AG-FAB-FEM-CML-5M', 'Camel / 5m', '750.00', 'seed_product_variants_7409a378-661', '2026-12-18 16:13:23.516', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7409a378-661', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7409a378-661', 'seed_attribute_values_3d8cef45-2e3');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7409a378-661', 40, 0, 'seed_inventory_7707a410-6f7', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7409a378-661', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_1f90acd1-4ef', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_28f8d65e-ad2', 'AG-FAB-FEM-WHT-5M', 'White / 5m', '750.00', 'seed_product_variants_b3799678-fa8', '2026-12-18 16:13:23.516', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b3799678-fa8', 'seed_attribute_values_8a5f96f9-60f');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_b3799678-fa8', 'seed_attribute_values_3d8cef45-2e3');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_b3799678-fa8', 40, 0, 'seed_inventory_3d6c704c-23f', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_b3799678-fa8', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_dec632e8-8ad', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Gents Dress Material (Uniform Cloth)', 'gents-dress-material', 'Camel gents uniform cloth at ₹250 per metre. Choose 3.5m (₹875), 4m (₹1,000), or 5m (₹1,250).', '875.00', 'PUBLISHED', 0, 1, 0, 'seed_products_57b245a9-21c', '2026-12-18 16:13:23.516', '2026-12-18 16:13:23.516');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_57b245a9-21c', 'seed_categories_90c22dda-54d', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_57b245a9-21c', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_57b245a9-21c', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_57b245a9-21c', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_57b245a9-21c', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_57b245a9-21c', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_57b245a9-21c', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_b6672a40-e8d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_5e824403-5cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_bc3788e5-32a');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_aeb22f97-b5c');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_57b245a9-21c', 'seed_attribute_values_3d8cef45-2e3');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_57b245a9-21c', 'AG-FAB-GNT-CML-35M', 'Camel / 3.5m', '875.00', 'seed_product_variants_7a03cb07-392', '2026-12-18 16:13:23.517', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7a03cb07-392', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_7a03cb07-392', 'seed_attribute_values_bc3788e5-32a');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_7a03cb07-392', 40, 0, 'seed_inventory_b5bb73ff-22b', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_7a03cb07-392', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_2d6eaf3e-0cf', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_57b245a9-21c', 'AG-FAB-GNT-CML-4M', 'Camel / 4m', '1000.00', 'seed_product_variants_036d1fad-b16', '2026-12-18 16:13:23.517', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_036d1fad-b16', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_036d1fad-b16', 'seed_attribute_values_aeb22f97-b5c');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_036d1fad-b16', 40, 0, 'seed_inventory_64aabf1a-64e', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_036d1fad-b16', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_01dce2d2-522', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_57b245a9-21c', 'AG-FAB-GNT-CML-5M', 'Camel / 5m', '1250.00', 'seed_product_variants_fae0bdf8-8d8', '2026-12-18 16:13:23.517', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fae0bdf8-8d8', 'seed_attribute_values_334d941f-168');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fae0bdf8-8d8', 'seed_attribute_values_3d8cef45-2e3');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_fae0bdf8-8d8', 40, 0, 'seed_inventory_5ca39653-a3b', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_fae0bdf8-8d8', 'INITIAL', 40, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f42d1c4f-8db', '2026-12-18 16:13:23.517');
INSERT IGNORE INTO `products` (`name`, `slug`, `shortDescription`, `basePrice`, `status`, `isCustomisable`, `codAllowed`, `isFeatured`, `id`, `createdAt`, `updatedAt`) VALUES ('Surgical Cap', 'surgical-cap', 'Lightweight breathable OT surgical cap (5.5 inch width × 11 inch length) with adjustable back tie-string (no elastic). Ideal companion with Scrub Suit / OT Dress.', '75.00', 'PUBLISHED', 0, 1, 0, 'seed_products_15cd6870-5f7', '2026-12-18 16:13:23.518', '2026-12-18 16:13:23.518');
INSERT IGNORE INTO `product_categories` (`productId`, `categoryId`, `isPrimary`) VALUES ('seed_products_15cd6870-5f7', 'seed_categories_d3047290-182', 1);
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_15cd6870-5f7', 'seed_professions_24d7830f-8d6');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_15cd6870-5f7', 'seed_professions_cc8a2fd2-da8');
INSERT IGNORE INTO `product_professions` (`productId`, `professionId`) VALUES ('seed_products_15cd6870-5f7', 'seed_professions_8fc49d1c-af5');
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_15cd6870-5f7', 'seed_attributes_46188c71-97c', 1);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_15cd6870-5f7', 'seed_attributes_d959b65b-60e', 2);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_15cd6870-5f7', 'seed_attributes_901f2a80-67d', 3);
INSERT IGNORE INTO `product_attributes` (`productId`, `attributeId`, `sortOrder`) VALUES ('seed_products_15cd6870-5f7', 'seed_attributes_4dabf7d4-6c5', 4);
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_11911506-4e9');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_1a259910-397');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_19d93153-6b7');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_4a05ad72-c12');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_6bf8001c-8cf');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_196c732b-0b3');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_7bd4c196-623');
INSERT IGNORE INTO `product_attribute_values` (`productId`, `attributeValueId`) VALUES ('seed_products_15cd6870-5f7', 'seed_attribute_values_a998938e-f87');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-YLW', 'Yellow / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_8c1ca06a-48b', '2026-12-18 16:13:23.518', '2026-12-18 16:13:23.518');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8c1ca06a-48b', 'seed_attribute_values_19d93153-6b7');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_8c1ca06a-48b', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_8c1ca06a-48b', 100, 0, 'seed_inventory_2b4a7a24-357', '2026-12-18 16:13:23.518');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_8c1ca06a-48b', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_86b25ef0-a40', '2026-12-18 16:13:23.518');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-PNK', 'Pink / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_3e5cd076-c12', '2026-12-18 16:13:23.518', '2026-12-18 16:13:23.518');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3e5cd076-c12', 'seed_attribute_values_4a05ad72-c12');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_3e5cd076-c12', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_3e5cd076-c12', 100, 0, 'seed_inventory_3c785589-eb2', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_3e5cd076-c12', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_10900f9f-023', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-BPK', 'Baby Pink / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_fb45b707-bee', '2026-12-18 16:13:23.519', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fb45b707-bee', 'seed_attribute_values_6bf8001c-8cf');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_fb45b707-bee', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_fb45b707-bee', 100, 0, 'seed_inventory_90de794f-7bf', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_fb45b707-bee', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_a800c5dc-aee', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-PRP', 'Purple / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_f96dca9f-fa5', '2026-12-18 16:13:23.519', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f96dca9f-fa5', 'seed_attribute_values_196c732b-0b3');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_f96dca9f-fa5', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_f96dca9f-fa5', 100, 0, 'seed_inventory_a923c9b7-6fc', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_f96dca9f-fa5', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_d0c95408-097', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-BLU', 'Blue / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_2a730e7f-b5f', '2026-12-18 16:13:23.519', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2a730e7f-b5f', 'seed_attribute_values_812753ff-e7d');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2a730e7f-b5f', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_2a730e7f-b5f', 100, 0, 'seed_inventory_e1e9525f-c7c', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_2a730e7f-b5f', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_f493051d-c16', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-NVY', 'Navy Blue / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_2a5a9a65-3dd', '2026-12-18 16:13:23.519', '2026-12-18 16:13:23.519');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2a5a9a65-3dd', 'seed_attribute_values_7bd4c196-623');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_2a5a9a65-3dd', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_2a5a9a65-3dd', 100, 0, 'seed_inventory_468b92fc-494', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_2a5a9a65-3dd', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_a7b70ff0-38d', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `product_variants` (`productId`, `sku`, `title`, `price`, `id`, `createdAt`, `updatedAt`) VALUES ('seed_products_15cd6870-5f7', 'AG-OT-CAP-GRN', 'Green / 5.5"×11" Tie-Back', '75.00', 'seed_product_variants_47dae0b4-9ff', '2026-12-18 16:13:23.520', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_47dae0b4-9ff', 'seed_attribute_values_a998938e-f87');
INSERT IGNORE INTO `variant_attribute_values` (`variantId`, `attributeValueId`) VALUES ('seed_product_variants_47dae0b4-9ff', 'seed_attribute_values_8d19dc1b-552');
INSERT IGNORE INTO `inventory` (`variantId`, `quantityOnHand`, `reservedQuantity`, `id`, `updatedAt`) VALUES ('seed_product_variants_47dae0b4-9ff', 100, 0, 'seed_inventory_1a1dfbd3-fcd', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `stock_movements` (`variantId`, `type`, `quantityDelta`, `referenceType`, `notes`, `createdById`, `id`, `createdAt`) VALUES ('seed_product_variants_47dae0b4-9ff', 'INITIAL', 100, 'SEED', 'Initial seed stock', 'seed_users_77e62119-faf', 'seed_stock_movements_b5bcb95b-d5f', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `store_settings` (`key`, `description`, `valueJson`, `id`, `updatedAt`) VALUES ('nameplate_config', '11 Name Plate category-colour mappings and surcharges', '{"categories":[{"category":"Doctor","colourName":"Black","colourHex":"#111827","textHex":"#FFFFFF"},{"category":"Matron","colourName":"Black","colourHex":"#111827","textHex":"#FFFFFF"},{"category":"Assistant Matron","colourName":"Purple","colourHex":"#6D28D9","textHex":"#FFFFFF"},{"category":"Tutor","colourName":"Russia Pink","colourHex":"#C2597E","textHex":"#FFFFFF"},{"category":"PSY Nursing","colourName":"Yellow","colourHex":"#FACC15","textHex":"#111827"},{"category":"PAED Nursing","colourName":"Baby Pink","colourHex":"#F9A8D4","textHex":"#111827"},{"category":"PHN","colourName":"Cherry Red","colourHex":"#9F1239","textHex":"#FFFFFF"},{"category":"IC","colourName":"Red","colourHex":"#DC2626","textHex":"#FFFFFF"},{"category":"SN","colourName":"Blue","colourHex":"#1D4ED8","textHex":"#FFFFFF"},{"category":"LHV/ANM","colourName":"Green","colourHex":"#15803D","textHex":"#FFFFFF"},{"category":"Student","colourName":"White","colourHex":"#FFFFFF","textHex":"#111827"},{"category":"वैज्ञानिक अधिकारी (Scientific Officer)","colourName":"Blue","colourHex":"#1D4ED8","textHex":"#FFFFFF"},{"category":"औषध निर्माण अधिकारी (Pharmacist)","colourName":"White","colourHex":"#FFFFFF","textHex":"#111827"},{"category":"प्रयोगशाळा तंत्रज्ञ (Laboratory Technician)","colourName":"Yellow","colourHex":"#FACC15","textHex":"#111827"}],"materials":{"Brass Coated":350,"Acrylic":150,"Acrylic Coated":250},"fittings":{"Safety Pin":0,"Magnetic":50},"glassShieldSurcharge":50,"maxNameLength":35,"maxDesignationLength":30,"codAllowed":false,"stockTracking":false}', 'seed_store_settings_af2a9554-0ea', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `store_settings` (`key`, `description`, `valueJson`, `id`, `updatedAt`) VALUES ('gst_config', 'GST invoicing settings', '{"enabled":false,"defaultRate":5,"hsnApron":"6211"}', 'seed_store_settings_68dd0415-bfd', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `store_settings` (`key`, `description`, `valueJson`, `id`, `updatedAt`) VALUES ('shipping_config', 'Free shipping threshold and flat rate', '{"freeShippingThreshold":0,"flatRate":79}', 'seed_store_settings_f1a70e50-f55', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `store_branding` (`status`, `storeName`, `tagline`, `logoUrl`, `faviconUrl`, `supportEmail`, `publishedAt`, `id`, `createdAt`, `updatedAt`) VALUES ('PUBLISHED', 'Anamika Garments', 'Style | Comfort | Confidence', '/images/logo-light.png', '/favicon.png', 'anamika.cloth@gmail.com', '2026-12-18 16:13:23.520', 'seed_store_branding_a41c867d-d40', '2026-12-18 16:13:23.520', '2026-12-18 16:13:23.520');
INSERT IGNORE INTO `store_theme_settings` (`status`, `tokensJson`, `headingFont`, `bodyFont`, `monoFont`, `publishedAt`, `id`, `createdAt`, `updatedAt`) VALUES ('PUBLISHED', '{"primary":"#7A1741","secondary":"#9B2B57","accent":"#B87324","primaryButton":"#7A1741","buttonText":"#FFFFFF","pageBg":"#FCF8F5","surfaceBg":"#F4ECE6","bodyText":"#24141B","mutedText":"#6B4D59","border":"#E5D6CE","headerBg":"#5E1031","footerBg":"#460B24"}', 'Poppins', 'Lato', 'Spline Sans Mono', '2026-12-18 16:13:23.520', 'seed_store_theme_settings_93b175ae-157', '2026-12-18 16:13:23.520', '2026-12-18 16:13:23.520');
SET FOREIGN_KEY_CHECKS = 1;
