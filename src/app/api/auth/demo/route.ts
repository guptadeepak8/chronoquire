import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";

export async function POST() {
  try {
    const demoUser = await prisma.user.findUnique({
      where: { email: "demo@chronoquire.app" },
      select: {
        id: true,
        email: true,
        name: true,
        businessName: true,
        businessAddress: true,
        taxId: true,
        invoiceIssuerMode: true,
        currency: true,
      },
    });

    if (!demoUser) {
      return NextResponse.json(
        { error: "Demo workspace is not seeded yet. Run npm run db:seed." },
        { status: 404 }
      );
    }

    await createSession(demoUser.id);
    return NextResponse.json({ user: demoUser });
  } catch (error) {
    console.error("Demo login error:", error);
    return NextResponse.json({ error: "Failed to open demo workspace" }, { status: 500 });
  }
}
