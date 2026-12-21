import "server-only";

import { z } from "zod";

import { getServerEnv } from "@/env";
import { DONATION_CURRENCIES } from "@/lib/constants/enums";

/**
 * Network International's N-Genius, the payment gateway for online donations. The donor pays on
 * N-Genius's own payment page, so card details never reach this app. API reference:
 * https://docs.ngenius-payments.com (identity token, then orders under the outlet).
 *
 * Nothing the gateway or the browser sends us is trusted on its own: a payment's result is always
 * read back from the N-Genius API with our key.
 */
const IDENTITY_TYPE = "application/vnd.ni-identity.v1+json";
const PAYMENT_TYPE = "application/vnd.ni-payment.v2+json";
const REQUEST_TIMEOUT_MS = 20_000;
/** Renew the access token this long before N-Genius says it expires. */
const TOKEN_MARGIN_MS = 30_000;
/** AED and USD both have two decimal places; N-Genius takes amounts in minor units. */
const MINOR_UNITS = 100;

/** N-Genius payment states, by what they mean for a donation. Others (still in progress) are ignored. */
const OUTCOMES = {
  PAID: ["PURCHASED", "CAPTURED"],
  FAILED: ["FAILED", "DECLINED"],
  CANCELLED: ["CANCELLED", "REVERSED"],
} as const;

interface GatewayConfig {
  apiUrl: string;
  apiKey: string;
  outletRef: string;
}

function getConfig(): GatewayConfig | null {
  const {
    NGENIUS_API_URL: apiUrl,
    NGENIUS_API_KEY: apiKey,
    NGENIUS_OUTLET_REF: outletRef,
  } = getServerEnv();
  return apiUrl && apiKey && outletRef
    ? { apiUrl: apiUrl.replace(/\/+$/, ""), apiKey, outletRef }
    : null;
}

function requireConfig(): GatewayConfig {
  const config = getConfig();
  if (!config) {
    throw new Error("The payment gateway is not configured.");
  }
  return config;
}

/** True once the three gateway variables are set, so online donations can open. */
export function isPaymentGatewayReady(): boolean {
  return getConfig() !== null;
}

let cachedToken: { value: string; expiresAt: number } | null = null;

const tokenSchema = z.object({ access_token: z.string().min(1), expires_in: z.number() });

async function getAccessToken(config: GatewayConfig): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.value;
  }
  const response = await fetch(`${config.apiUrl}/identity/auth/access-token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${config.apiKey}`,
      "Content-Type": IDENTITY_TYPE,
      Accept: IDENTITY_TYPE,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`The gateway refused the API key (HTTP ${String(response.status)}).`);
  }
  const token = tokenSchema.parse(await response.json());
  cachedToken = {
    value: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000 - TOKEN_MARGIN_MS,
  };
  return cachedToken.value;
}

async function callOrders(path: string, init: RequestInit): Promise<unknown> {
  const config = requireConfig();
  const response = await fetch(
    `${config.apiUrl}/transactions/outlets/${encodeURIComponent(config.outletRef)}/orders${path}`,
    {
      ...init,
      headers: {
        Authorization: `Bearer ${await getAccessToken(config)}`,
        "Content-Type": PAYMENT_TYPE,
        Accept: PAYMENT_TYPE,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    },
  );
  if (!response.ok) {
    // The reply body is left out: it may repeat the donor's details.
    throw new Error(`The gateway refused the request (HTTP ${String(response.status)}).`);
  }
  return response.json();
}

export interface PaymentOrderInput {
  /** Our donation reference, kept on the order as the merchant order reference. */
  reference: string;
  /** Whole units of `currency`. */
  amount: number;
  currency: (typeof DONATION_CURRENCIES)[number];
  donorName: string;
  donorEmail: string;
  /** Where the payment page sends the donor afterwards, paid or cancelled. */
  returnUrl: string;
}

export interface PaymentOrder {
  orderId: string;
  /** N-Genius's payment page for this order. */
  paymentUrl: string;
}

const orderReplySchema = z.object({
  reference: z.string().min(1),
  _links: z.object({ payment: z.object({ href: z.url().regex(/^https:\/\//) }) }),
});

/** Splits a name into the first and last name N-Genius asks for. */
function splitName(name: string): { firstName: string; lastName: string } {
  const [firstName = name, ...rest] = name.trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") || firstName };
}

/** Creates a payment order and returns the page the donor pays on. Throws on any failure. */
export async function createPaymentOrder(input: PaymentOrderInput): Promise<PaymentOrder> {
  const reply = orderReplySchema.parse(
    await callOrders("", {
      method: "POST",
      body: JSON.stringify({
        action: "PURCHASE",
        amount: { currencyCode: input.currency, value: input.amount * MINOR_UNITS },
        merchantOrderReference: input.reference,
        emailAddress: input.donorEmail,
        billingAddress: splitName(input.donorName),
        merchantAttributes: {
          redirectUrl: input.returnUrl,
          cancelUrl: input.returnUrl,
          skipConfirmationPage: true,
        },
      }),
    }),
  );
  return { orderId: reply.reference, paymentUrl: reply._links.payment.href };
}

const orderStatusSchema = z.object({
  merchantOrderReference: z.string().optional(),
  _embedded: z
    .object({
      payment: z.array(
        z.object({
          state: z.string().transform((value) => value.trim().toUpperCase()),
          amount: z.object({ currencyCode: z.string(), value: z.number() }),
        }),
      ),
    })
    .optional(),
});

type PaymentOutcome = keyof typeof OUTCOMES;

export interface PaymentResult {
  /** Our reference as N-Genius holds it, to check against the donation. */
  reference: string | undefined;
  /** What the payment came to, or null while it is still in progress. */
  outcome: PaymentOutcome | null;
  /** Whole units, or null when there is no payment attempt yet. */
  amount: number | null;
  currency: string | null;
}

function toOutcome(state: string): PaymentOutcome | null {
  const match = Object.entries(OUTCOMES).find(([, states]) =>
    (states as readonly string[]).includes(state),
  );
  return match ? (match[0] as PaymentOutcome) : null;
}

/** Reads an order's latest payment straight from N-Genius. Throws when it cannot be reached. */
export async function getPaymentResult(orderId: string): Promise<PaymentResult> {
  const order = orderStatusSchema.parse(
    await callOrders(`/${encodeURIComponent(orderId)}`, { method: "GET" }),
  );
  const payment = order._embedded?.payment.at(-1);
  return {
    reference: order.merchantOrderReference,
    outcome: payment ? toOutcome(payment.state) : null,
    amount: payment ? payment.amount.value / MINOR_UNITS : null,
    currency: payment ? payment.amount.currencyCode : null,
  };
}
