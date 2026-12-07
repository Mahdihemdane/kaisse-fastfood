import { z } from "zod";

export const pinLoginSchema = z.object({
  pinCode: z.string().regex(/^\d{4}$/, "Code PIN à 4 chiffres requis."),
});

export const createFastFoodOrderSchema = z.object({
  clientOrderId: z.string().uuid(),
  establishmentId: z.string().min(1),
  userId: z.string().optional(),
  channel: z.enum(["COUNTER", "TAKEAWAY", "DELIVERY"]).default("COUNTER"),
  discountPct: z.number().min(0).max(100).default(0),
  includeFiscalStamp: z.boolean().default(false),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        productNameSnapshot: z.string().min(1),
        isCombo: z.boolean().default(false),
        optionsSummary: z.string().max(240).default(""),
        quantity: z.number().int().min(1).max(99),
        unitPriceMillimes: z.number().int().min(0),
        taxRateBps: z.number().int().min(0).max(10000),
      })
    )
    .min(1),
  payments: z
    .array(
      z.object({
        method: z.enum(["CASH", "CARD_TPE", "MIXED"]),
        amountMillimes: z.number().int().min(0),
        tenderedMillimes: z.number().int().min(0).default(0),
        changeMillimes: z.number().int().min(0).default(0),
      })
    )
    .min(1),
});

export const updateKdsSchema = z.object({
  kdsStatus: z.enum(["TO_PREPARE", "PREPARING", "READY", "SERVED"]),
});
