import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureFastFoodSeeded } from "@/lib/seed-data";

export async function GET() {
  try {
    const establishmentId = await ensureFastFoodSeeded();
    const orders = await prisma.order.findMany({
      where: { establishmentId, isPaid: true },
      include: { items: true, payments: true },
      orderBy: { createdAt: "desc" },
    });

    const totalRevenueMillimes = orders.reduce((s, o) => s + o.totalMillimes, 0);
    const totalOrders = orders.length;
    const avgBasketMillimes =
      totalOrders > 0 ? Math.round(totalRevenueMillimes / totalOrders) : 0;
    const comboCount = orders.reduce(
      (s, o) => s + o.items.filter((i) => i.isCombo).reduce((a, b) => a + b.quantity, 0),
      0
    );

    const topMap = new Map<string, { name: string; qty: number; rev: number }>();
    for (const o of orders) {
      for (const item of o.items) {
        const cur = topMap.get(item.productNameSnapshot) ?? {
          name: item.productNameSnapshot,
          qty: 0,
          rev: 0,
        };
        cur.qty += item.quantity;
        cur.rev += item.lineTotalMillimes;
        topMap.set(item.productNameSnapshot, cur);
      }
    }

    return NextResponse.json({
      kpis: {
        totalRevenueMillimes,
        totalOrders,
        avgBasketMillimes,
        comboCount,
      },
      topProducts: Array.from(topMap.values())
        .sort((a, b) => b.rev - a.rev)
        .slice(0, 6),
    });
  } catch {
    return NextResponse.json({ error: "Erreur dashboard." }, { status: 500 });
  }
}
