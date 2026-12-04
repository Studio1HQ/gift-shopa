type RejectionReason = "empty_or_invalid_cart" | "invalid_delivery_fields";
type CheckoutEvent =
  | "demo_checkout_attempted"
  | "demo_checkout_rejected"
  | "demo_checkout_completed";

type EventPayload = {
  name: CheckoutEvent;
  attributes: {
    schema_version: number;
    checkout_mode: "demo";
    traffic_classification: "unclassified";
    reason?: RejectionReason;
  };
};

/** A testable boundary. Never pass form values, order references, or cart data. */
export function createDemoCheckoutTracker({
  enabled,
  send,
}: {
  enabled: boolean;
  send: (event: EventPayload) => Promise<unknown> | void;
}) {
  const emit = (name: CheckoutEvent, reason?: RejectionReason) => {
    if (!enabled) return;
    try {
      const result = send({
        name,
        attributes: {
          schema_version: 1,
          checkout_mode: "demo",
          traffic_classification: "unclassified",
          ...(reason ? { reason } : {}),
        },
      });
      // Monitoring failure must not change checkout or create unhandled rejections.
      void Promise.resolve(result).catch(() => {});
    } catch {
      // Includes synchronous SDK and native bridge failures.
    }
  };
  return {
    attempted: () => emit("demo_checkout_attempted"),
    rejected: (reason: RejectionReason) => emit("demo_checkout_rejected", reason),
    completed: () => emit("demo_checkout_completed"),
  };
}

// Deliberately not an environment toggle. Activation needs a reviewed code change
// after collection policy, consent, and internal/test traffic separation are set.
export const DEMO_CHECKOUT_COLLECTION_ENABLED = false;

export const demoCheckoutTelemetry = createDemoCheckoutTracker({
  enabled: DEMO_CHECKOUT_COLLECTION_ENABLED,
  send: async (event) => {
    const { Measure } = await import("@measuresh/react-native");
    await Measure.trackEvent(event);
  },
});
