import { AttributeType } from "@prisma/client";
import { prisma } from "@/lib/db";
import { slugify } from "@/modules/catalogue/service";

export class AttributeValidationError extends Error {
  readonly statusCode = 400;

  constructor(message: string) {
    super(message);
    this.name = "AttributeValidationError";
  }
}

export class AttributeNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = "Attribute not found") {
    super(message);
    this.name = "AttributeNotFoundError";
  }
}

export class AttributeConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "AttributeConflictError";
  }
}

const HEX_COLOR_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export async function listAttributes(includeArchived = false) {
  return prisma.attribute.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      values: {
        where: includeArchived ? undefined : { archivedAt: null },
        orderBy: { sortOrder: "asc" },
      },
    },
  });
}

export async function createAttribute(input: {
  name: string;
  slug?: string;
  type?: AttributeType;
  sortOrder?: number;
}) {
  const name = input.name.trim();
  if (!name) {
    throw new AttributeValidationError("Attribute name is required");
  }

  const slug = slugify(input.slug ?? name);
  if (!slug) {
    throw new AttributeValidationError("Attribute slug cannot be empty");
  }

  const existing = await prisma.attribute.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (existing) {
    throw new AttributeConflictError(`Attribute slug already exists: ${slug}`);
  }

  return prisma.attribute.create({
    data: {
      name,
      slug,
      type: input.type ?? AttributeType.SELECT,
      sortOrder: input.sortOrder ?? 0,
    },
    include: { values: true },
  });
}

export async function createAttributeValue(input: {
  attributeId: string;
  value: string;
  slug?: string;
  hexCode?: string | null;
  sortOrder?: number;
}) {
  const value = input.value.trim();
  if (!value) {
    throw new AttributeValidationError("Attribute value is required");
  }

  const attribute = await prisma.attribute.findUnique({
    where: { id: input.attributeId },
    select: { id: true },
  });
  if (!attribute) {
    throw new AttributeNotFoundError("Parent attribute not found");
  }

  const slug = slugify(input.slug ?? value);
  if (!slug) {
    throw new AttributeValidationError("Attribute value slug cannot be empty");
  }

  const hexCode = input.hexCode?.trim() || null;
  if (hexCode && !HEX_COLOR_RE.test(hexCode)) {
    throw new AttributeValidationError("hexCode must be a valid hex color such as #1B365D");
  }

  const existing = await prisma.attributeValue.findUnique({
    where: {
      attributeId_slug: {
        attributeId: input.attributeId,
        slug,
      },
    },
    select: { id: true },
  });

  if (existing) {
    throw new AttributeConflictError(`Attribute value slug already exists: ${slug}`);
  }

  return prisma.attributeValue.create({
    data: {
      attributeId: input.attributeId,
      value,
      slug,
      hexCode,
      sortOrder: input.sortOrder ?? 0,
    },
  });
}

export async function archiveAttributeValue(id: string) {
  const existing = await prisma.attributeValue.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new AttributeNotFoundError("Attribute value not found");
  }

  return prisma.attributeValue.update({
    where: { id },
    data: { archivedAt: new Date() },
  });
}
