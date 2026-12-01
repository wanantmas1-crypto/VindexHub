import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { orderItems, orders, products, receipts } from "./db/schema";
import { createLicenseKey, createReceiptNumber, downloadExpiryDate } from "./orders";
import { sendPurchaseReceiptEmail } from "./email";

export type FulfillPaymentInput = {
  orderId: number;
  paymentReference?: string | null;
  phone?: string | null;
  paymentMethod?: string | null;
  expectedAmountCents?: number | null;
  expectedCurrency?: string | null;
};

/**
 * Marks an order as paid and issues licenses/receipt. Idempotent and transactional.
 * Only call after payment has been confirmed by the payment provider.
 */
export async function fulfillPaidOrder(input: FulfillPaymentInput) {
  const result = await db.transaction(async (tx) => {
    const order = await tx.query.orders.findFirst({ where: eq(orders.id, input.orderId) });
    if (!order) throw new Error("Order not found");

    // Idempotency: if already paid, ensure receipt exists and return.
    if (order.status === "paid") {
      const existingReceipt = await tx.query.receipts.findFirst({ where: eq(receipts.orderId, order.id) });
      return { order, alreadyPaid: true as const, receiptId: existingReceipt?.id ?? null, items: [] as any[] };
    }

    if (order.status !== "pending") {
      throw new Error(`Order cannot be fulfilled from status ${order.status}`);
    }

    if (input.expectedAmountCents != null && Number(input.expectedAmountCents) !== Number(order.totalCents)) {
      throw new Error("Payment amount mismatch");
    }
    if (input.expectedCurrency && String(input.expectedCurrency).toUpperCase() !== String(order.currency).toUpperCase()) {
      throw new Error("Payment currency mismatch");
    }

    const paidAt = new Date().toISOString();
    const receiptNumber = order.receiptNumber ?? createReceiptNumber(order.id);
    const downloadExpiresAt = order.downloadExpiresAt ?? downloadExpiryDate(7);

    await tx
      .update(orders)
      .set({
        status: "paid",
        paidAt,
        downloadExpiresAt,
        receiptNumber,
        mpesaReceiptNumber: input.paymentReference ?? order.mpesaReceiptNumber,
        stripePaymentIntentId: input.paymentReference ?? order.stripePaymentIntentId,
        phone: input.phone ?? order.phone,
        paymentMethod: input.paymentMethod ?? order.paymentMethod,
      })
      .where(and(eq(orders.id, order.id), eq(orders.status, "pending")));

    // Re-read to ensure we won the status transition (guards against races).
    const updated = await tx.query.orders.findFirst({ where: eq(orders.id, order.id) });
    if (!updated || updated.status !== "paid") {
      const existingReceipt = await tx.query.receipts.findFirst({ where: eq(receipts.orderId, order.id) });
      return { order: updated ?? order, alreadyPaid: true as const, receiptId: existingReceipt?.id ?? null, items: [] as any[] };
    }

    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    const allProducts = await tx.select().from(products);
    for (const item of items) {
      if (!item.licenseKey) {
        const product = allProducts.find((p) => p.id === item.productId);
        await tx
          .update(orderItems)
          .set({ licenseKey: createLicenseKey(product?.slug ?? "product") })
          .where(eq(orderItems.id, item.id));
      }
    }

    const existingReceipt = await tx.query.receipts.findFirst({ where: eq(receipts.orderId, order.id) });
    let receiptId = existingReceipt?.id ?? null;
    if (!existingReceipt) {
      const [receipt] = await tx
        .insert(receipts)
        .values({
          orderId: order.id,
          receiptNumber,
          email: updated.email,
          phone: updated.phone,
          paymentMethod: updated.paymentMethod,
          paymentReference: input.paymentReference ?? updated.mpesaReceiptNumber ?? updated.stripePaymentIntentId ?? null,
          currency: updated.currency,
          subtotalCents: updated.totalCents,
          totalCents: updated.totalCents,
          status: "issued",
          issuedAt: paidAt,
          payload: JSON.stringify({
            orderId: order.id,
            items: items.map((i) => ({
              productName: i.productName,
              quantity: i.quantity,
              unitPriceCents: i.unitPriceCents,
              lineTotalCents: i.unitPriceCents * i.quantity,
            })),
          }),
        })
        .returning();
      receiptId = receipt.id;
    }

    return { order: updated, alreadyPaid: false as const, receiptId, items };
  });

  if (!result.alreadyPaid) {
    try {
      const items = result.items as any[];
      await sendPurchaseReceiptEmail({
        to: result.order.email,
        orderId: result.order.id,
        receiptNumber: result.order.receiptNumber ?? `VINDEX-${result.order.id}`,
        issuedAt: result.order.paidAt ?? new Date().toISOString(),
        paidAt: result.order.paidAt,
        paymentMethod: result.order.paymentMethod,
        reference: result.order.mpesaReceiptNumber ?? result.order.stripePaymentIntentId ?? null,
        currency: result.order.currency,
        totalCents: result.order.totalCents,
        downloadToken: result.order.downloadToken,
        items: items.map((i) => ({ name: i.productName, quantity: i.quantity, unitPriceCents: i.unitPriceCents })),
      });
    } catch (e) {
      console.error("[fulfillment.email]", e);
    }
  }

  return { order: result.order, alreadyPaid: result.alreadyPaid, receiptId: result.receiptId };
}
