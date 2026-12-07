import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateKdsSchema } from "@/lib/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateKdsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Statut KDS invalide." }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { kdsStatus: parsed.data.kdsStatus },
    });
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: "Erreur mise à jour KDS." }, { status: 500 });
  }
}
