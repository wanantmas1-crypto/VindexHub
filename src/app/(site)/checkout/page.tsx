"use client";

import { Suspense, useActionState, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight, CreditCard } from "lucide-react";
import { Container } from "@/components/container";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useCartStore, cartTotal } from "@/lib/cart-store";
import { createCheckout, type ActionState } from "@/lib/actions";
import { formatPrice } from "@/lib/utils";

declare global {
  interface Window {
    PaystackPop?: any;
  }
}

function loadPaystackScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.PaystackPop) return Promise.resolve(true);
  const existing = document.querySelector('script[data-paystack-inline="1"]') as HTMLScriptElement | null;
  if (existing) {
    return new Promise<boolean>((resolve) => {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
    });
  }
  return new Promise<boolean>((resolve) => {
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v1/inline.js";
    s.async = true;
    s.defer = true;
    s.dataset.paystackInline = "1";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

const initial: ActionState = { ok: false, message: "" };

function CheckoutContent() {
  const { items } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [state, action, pending] = useActionState(createCheckout, initial);
  const [popupError, setPopupError] = useState("");
  const [popupLaunched, setPopupLaunched] = useState(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const canceled = searchParams.get("canceled") === "1";
  const handledRef = useRef<string | null>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => { document.title = "Checkout | Vindex Hub"; }, []);

  useEffect(() => {
    const p = state.paystack;
    if (!state.ok || !p) return;
    if (handledRef.current === p.reference) return;
    handledRef.current = p.reference;
    let cancelled = false;

    (async () => {
      const loaded = await loadPaystackScript();
      if (cancelled) return;
      if (!loaded || !window.PaystackPop) {
        setPopupError("Could not load secure payment. Please disable blockers and try again.");
        setPopupLaunched(false);
        return;
      }
      const handler = window.PaystackPop.setup({
        key: p.publicKey,
        email: p.email,
        amount: p.amount,
        currency: p.currency,
        ref: p.reference,
        access_code: p.accessCode,
        callback: (response: any) => {
          const ref = encodeURIComponent(response?.reference || p.reference);
          router.push(`/checkout/success?order=${p.orderId}&token=${p.downloadToken}&reference=${ref}`);
        },
        onClose: () => {
          setPopupError("Payment window closed. If you completed payment, wait a moment and check your order status.");
          setPopupLaunched(false);
        },
      });
      handler.openIframe();
      setPopupLaunched(true);
    })();

    return () => { cancelled = true; };
  }, [state, router]);

  if (!mounted) return <main className="py-14 sm:py-16"><Container><p className="text-muted">Loading...</p></Container></main>;
  const total = cartTotal(items);
  const currency = items[0]?.currency ?? "KES";

  return (
    <main className="py-14 sm:py-16">
      <Container className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div data-reveal>
            <p className="text-sm font-semibold uppercase tracking-wider text-primary">Checkout</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Secure Checkout</h1>
            <p className="mt-3 max-w-2xl leading-7 text-muted">Pay securely with Paystack (M-Pesa, card, or bank, depending on availability). You’ll get download access only after payment is confirmed.</p>
          </div>

          {items.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-8">
              <p className="font-medium text-text">Your cart is empty.</p>
              <Link href="/products" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Browse products <ArrowRight className="h-4 w-4" /></Link>
            </div>
          ) : (
            <form action={action} data-reveal className="mt-8 rounded-2xl border border-border bg-surface p-6 space-y-5">
              <input type="hidden" name="items" value={JSON.stringify(items.map((i) => ({ productId: i.productId, quantity: i.quantity })))} />
              <input type="hidden" name="paymentMethod" value="paystack" />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text">Email address</label>
                <Input name="email" type="email" required placeholder="you@example.com" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text">Phone number (optional)</label>
                <Input name="phone" type="tel" placeholder="07XXXXXXXX" />
              </div>
              {canceled && <p className="text-sm text-warning">Checkout was canceled. Your cart is still here.</p>}
              {state.message && !state.ok && <p className="text-sm text-danger">{state.message}</p>}
              {popupError && <p className="text-sm text-warning">{popupError}</p>}
              <Button type="submit" disabled={pending || popupLaunched || items.length === 0} className="w-full sm:w-auto">
                <Lock className="h-4 w-4" />
                {pending ? "Preparing secure payment..." : popupLaunched ? "Payment window opened..." : `Pay ${formatPrice(total, currency)}`}
              </Button>
              <p className="text-xs text-muted flex items-center gap-1.5"><CreditCard className="h-3.5 w-3.5" />Secure payment via Paystack. Download access is granted only after confirmed payment.</p>
            </form>
          )}
        </div>
        <div data-reveal className="h-fit rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-semibold text-lg">Summary</h2>
          <div className="mt-5 space-y-3">
            {items.map((item) => (
              <div key={item.productId} className="flex justify-between gap-4 text-sm">
                <span className="text-muted">{item.name} × {item.quantity}</span>
                <span className="font-medium text-text">{formatPrice(item.priceCents * item.quantity, item.currency)}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-border pt-4 flex justify-between font-semibold text-text">
            <span>Total</span>
            <span>{formatPrice(total, currency)}</span>
          </div>
        </div>
      </Container>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<main className="py-14"><Container><p className="text-muted">Loading checkout...</p></Container></main>}>
      <CheckoutContent />
    </Suspense>
  );
}
