const { z } = require("zod");
const {
  ListingType,
  ListingStatus,
  ProductCondition,
  ServiceStatus,
  MilestoneStatus,
} = require("@prisma/client");
const { validate } = require("../utils/validate");

const positiveMoneySchema = (fieldLabel = "Price") =>
  z.preprocess(
    (val) => {
      if (typeof val === "string" && val.trim() !== "") {
        return Number(val);
      }
      return val;
    },
    z
      .number({
        required_error: `${fieldLabel} is required`,
        invalid_type_error: `${fieldLabel} must be a valid number`,
      })
      .finite(`${fieldLabel} must be a finite number`)
      .positive(`${fieldLabel} must be greater than 0`)
      .max(99999999.99, `${fieldLabel} exceeds the maximum allowed value`)
      .refine((n) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6, {
        message: `${fieldLabel} can have at most 2 decimal places`,
      })
  );

const optionalMoneyQuerySchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null || val === "") return undefined;
    return Number(val);
  },
  z.number().finite().nonnegative().max(99999999.99).optional()
);

const booleanQuerySchema = z.preprocess((val) => {
  if (val === "true" || val === true) return true;
  if (val === "false" || val === false) return false;
  return undefined;
}, z.boolean().optional());

const optionalTrimmedString = (maxLength) =>
  z
    .string()
    .trim()
    .max(maxLength, `Value must not exceed ${maxLength} characters`)
    .optional()
    .transform((val) => (val === "" ? undefined : val));

const imagesSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Image URL/path cannot be empty")
      .max(500, "Image URL/path must not exceed 500 characters")
  )
  .max(10, "A maximum of 10 images is allowed")
  .optional();

const stringArraySchema = z.array(z.string().trim().max(250)).max(25).optional();

const specsSchema = z.record(z.string(), z.string().max(300)).optional();

const checklistItemSchema = z.object({
  id: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  status: z.enum(["Pass", "Issue Noted", "Not Checked"]),
  notes: z.string().trim().max(300).optional().default(""),
});

const createListingSchema = z.object({
  title: z
    .string({ required_error: "Title is required" })
    .trim()
    .min(3, "Title must be at least 3 characters long")
    .max(150, "Title must not exceed 150 characters"),
  description: z
    .string({ required_error: "Description is required" })
    .trim()
    .min(10, "Description must be at least 10 characters long")
    .max(5000, "Description must not exceed 5000 characters"),
  price: positiveMoneySchema("Price"),
  type: z.nativeEnum(ListingType, {
    required_error: "Listing type is required",
    invalid_type_error: "Listing type must be PRODUCT or SERVICE",
  }),
  status: z
    .enum([ListingStatus.DRAFT, ListingStatus.ACTIVE])
    .optional()
    .default(ListingStatus.DRAFT),
  category: optionalTrimmedString(80),
  location: optionalTrimmedString(120),
  images: imagesSchema,
  condition: z.nativeEnum(ProductCondition).optional(),
  brand: optionalTrimmedString(80),
  model: optionalTrimmedString(100),
  variant: optionalTrimmedString(120),
  batteryHealth: optionalTrimmedString(120),
  knownDefects: stringArraySchema,
  accessories: stringArraySchema,
  specs: specsSchema,
  sellerChecklist: z.array(checklistItemSchema).max(20).optional(),
});

const updateListingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters long")
      .max(150, "Title must not exceed 150 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters long")
      .max(5000, "Description must not exceed 5000 characters")
      .optional(),
    price: positiveMoneySchema("Price").optional(),
    type: z.nativeEnum(ListingType).optional(),
    status: z
      .enum([ListingStatus.DRAFT, ListingStatus.ACTIVE, ListingStatus.SOLD, ListingStatus.INACTIVE])
      .optional(),
    category: optionalTrimmedString(80).nullable(),
    location: optionalTrimmedString(120).nullable(),
    images: imagesSchema.nullable(),
    condition: z.nativeEnum(ProductCondition).nullable().optional(),
    brand: optionalTrimmedString(80).nullable(),
    model: optionalTrimmedString(100).nullable(),
    variant: optionalTrimmedString(120).nullable(),
    batteryHealth: optionalTrimmedString(120).nullable(),
    knownDefects: stringArraySchema.nullable(),
    accessories: stringArraySchema.nullable(),
    specs: specsSchema.nullable(),
    sellerChecklist: z.array(checklistItemSchema).max(20).nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const baseMarketplaceQueryFields = {
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  minPrice: optionalMoneyQuerySchema,
  maxPrice: optionalMoneyQuerySchema,
  q: optionalTrimmedString(100),
  search: optionalTrimmedString(100),
  mine: booleanQuerySchema,
  sortBy: z.enum(["newest", "oldest", "price_asc", "price_desc"]).optional().default("newest"),
};

const listListingsQuerySchema = z
  .object({
    ...baseMarketplaceQueryFields,
    type: z.nativeEnum(ListingType).optional(),
    status: z.nativeEnum(ListingStatus).optional(),
    category: optionalTrimmedString(80),
    location: optionalTrimmedString(120),
    condition: z.nativeEnum(ProductCondition).optional(),
    ownerId: optionalTrimmedString(64),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "minPrice cannot be greater than maxPrice",
      path: ["minPrice"],
    }
  );

const milestoneInputSchema = z.object({
  title: z
    .string({ required_error: "Milestone title is required" })
    .trim()
    .min(2, "Milestone title must be at least 2 characters long")
    .max(150, "Milestone title must not exceed 150 characters"),
  description: optionalTrimmedString(1000),
  amount: positiveMoneySchema("Milestone amount"),
  status: z.nativeEnum(MilestoneStatus).optional().default(MilestoneStatus.PENDING),
});

const createServiceSchema = z.object({
  title: z
    .string({ required_error: "Service title is required" })
    .trim()
    .min(3, "Service title must be at least 3 characters long")
    .max(150, "Service title must not exceed 150 characters"),
  description: z
    .string({ required_error: "Service description is required" })
    .trim()
    .min(10, "Service description must be at least 10 characters long")
    .max(5000, "Service description must not exceed 5000 characters"),
  price: positiveMoneySchema("Service price"),
  status: z
    .enum([ServiceStatus.ACTIVE, ServiceStatus.INACTIVE])
    .optional()
    .default(ServiceStatus.ACTIVE),
  milestones: z.array(milestoneInputSchema).max(20, "Maximum 20 milestones allowed").optional(),
});

const updateServiceSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Service title must be at least 3 characters long")
      .max(150, "Service title must not exceed 150 characters")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "Service description must be at least 10 characters long")
      .max(5000, "Service description must not exceed 5000 characters")
      .optional(),
    price: positiveMoneySchema("Service price").optional(),
    status: z.nativeEnum(ServiceStatus).optional(),
    milestones: z.array(milestoneInputSchema).max(20, "Maximum 20 milestones allowed").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

const listServicesQuerySchema = z
  .object({
    ...baseMarketplaceQueryFields,
    status: z.nativeEnum(ServiceStatus).optional(),
    freelancerId: optionalTrimmedString(64),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    {
      message: "minPrice cannot be greater than maxPrice",
      path: ["minPrice"],
    }
  );

module.exports = {
  createListingSchema,
  updateListingSchema,
  listListingsQuerySchema,
  createServiceSchema,
  updateServiceSchema,
  listServicesQuerySchema,
  validate,
};
