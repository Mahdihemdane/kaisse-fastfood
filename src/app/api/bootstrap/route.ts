import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureFastFoodSeeded } from "@/lib/seed-data";

export async function GET() {
  try {
    const establishmentId = await ensureFastFoodSeeded();
    const [establishment, categories, products, kdsOrders] = await Promise.all([
      prisma.establishment.findUnique({ where: { id: establishmentId } }),
      prisma.category.findMany({
        where: { establishmentId },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.product.findMany({
        where: { establishmentId },
        orderBy: { nameFr: "asc" },
      }),
      prisma.order.findMany({
        where: {
          establishmentId,
          kdsStatus: { in: ["TO_PREPARE", "PREPARING", "READY"] },
        },
        include: { items: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    return NextResponse.json({ establishment, categories, products, kdsOrders });
  } catch {
    return NextResponse.json({ error: "Erreur bootstrap." }, { status: 500 });
  }
}
