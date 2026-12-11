// Built-in copy of the audit log filters response.
// Used when the filters API is unavailable, so every tab always works.
// Each tab calls: GET {BASE_URL}/logs/admin/<key>/?page=1&page_size=10&entity_type=...&action=...
const roles = ["admin", "doctor", "patient", "system", "vendor"];
const base = ["id", "search", "created_from", "created_to", "ordering", "page", "page_size"];
const ent = ["entity_type", "action", "actor_role", "entity_id", "actor_id"];
const L = (key, filters, choices) => ({ key, path: `/logs/admin/${key}/`, filters, choices });

export const STATIC_AUDIT_CONFIG = {
  actor_roles: roles,
  logs: [
    L("doctors", [...base, ...ent, "doctor_id"], {
      entity_type: ["appointment", "appointment_document", "bank_detail", "consultation", "diet_plan", "do_donts_template", "doctor_document", "doctor_profile", "payment", "prescription", "review", "slot"],
      action: ["approved", "call_ended", "call_started", "cancellation_requested", "cancelled", "completed", "confirmed", "created", "deleted", "follow_up_set", "missed", "payment_captured", "refund_failed", "refund_requested", "refunded", "rejected", "replied", "reschedule_requested", "rescheduled", "suggested", "suspended", "updated"],
      actor_role: roles,
    }),
    L("customers", [...base, ...ent, "customer_id"], {
      entity_type: ["customer_profile", "delivery_address"],
      action: ["created", "deleted", "updated"],
      actor_role: roles,
    }),
    L("vendors", [...base, ...ent, "vendor_id"], {
      entity_type: ["bank_detail", "product", "product_media", "variant", "vendor_document", "vendor_profile"],
      action: ["approved", "created", "deleted", "rejected", "suspended", "updated"],
      actor_role: roles,
    }),
    L("payments", [...base, ...ent, "amount_min", "amount_max"], {
      entity_type: ["consultation_payment", "diet_purchase", "order_payment", "package_purchase", "refund", "return_cart"],
      action: ["activated", "captured", "created", "failed", "refund_approved", "refund_failed", "refund_rejected", "refund_requested", "refunded", "return_approved", "return_rejected", "return_requested"],
      actor_role: roles,
    }),
    L("platform", [...base, ...ent], {
      entity_type: ["banner", "brand", "coupon", "doctor", "health_category", "inventory", "package", "package_capability", "package_kind", "policy", "product", "product_category", "product_subcategory", "service_category"],
      action: ["activated", "approved", "archived", "created", "deactivated", "deleted", "published", "redeemed", "rejected", "sequenced", "updated"],
      actor_role: roles,
    }),
    L("inventory", [...base, "action", "sync_status", "actor_role", "inventory_id", "vendor_id", "variant_id", "actor_id"], {
      action: ["add", "set"],
      sync_status: ["failed", "pending", "success"],
      actor_role: roles,
    }),

  ],
};
