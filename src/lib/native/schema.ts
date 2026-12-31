// Schema metadata from MOPC public tables; no records or credentials.
export type ColumnKind =
  | "uuid"
  | "text"
  | "jsonb"
  | "timestamp with time zone"
  | "boolean"
  | "bigint"
  | "integer";
export type TableMeta = {
  columns: Record<string, ColumnKind>;
  primary: string[];
  foreign: { column: string; table: string; referenced: string }[];
};
export const nativeTables: Record<string, TableMeta> = {
  admin_audit_logs: {
    columns: {
      id: "uuid",
      user_id: "uuid",
      action: "text",
      details: "jsonb",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  admins: {
    columns: {
      user_id: "uuid",
      enabled: "boolean",
    },
    primary: ["user_id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  analytics_events: {
    columns: {
      id: "uuid",
      event: "text",
      product_id: "text",
      amount: "bigint",
      dedupe_key: "text",
      created_at: "timestamp with time zone",
      context: "jsonb",
    },
    primary: ["id"],
    foreign: [
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  campaigns: {
    columns: {
      id: "uuid",
      title: "jsonb",
      body: "jsonb",
      image: "text",
      href: "text",
      starts_at: "timestamp with time zone",
      ends_at: "timestamp with time zone",
      enabled: "boolean",
    },
    primary: ["id"],
    foreign: [],
  },
  categories: {
    columns: {
      slug: "text",
      name: "jsonb",
      parent_slug: "text",
      sort_order: "integer",
      description: "jsonb",
      seo: "jsonb",
    },
    primary: ["slug"],
    foreign: [
      {
        column: "parent_slug",
        table: "categories",
        referenced: "slug",
      },
    ],
  },
  cms_pages: {
    columns: {
      slug: "text",
      title: "jsonb",
      body: "jsonb",
      published: "boolean",
      seo: "jsonb",
      seo_updated_at: "timestamp with time zone",
    },
    primary: ["slug"],
    foreign: [],
  },
  contact_messages: {
    columns: {
      id: "uuid",
      name: "text",
      phone: "text",
      email: "text",
      body: "text",
      status: "text",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [],
  },
  coupon_redemptions: {
    columns: {
      order_id: "uuid",
      code: "text",
    },
    primary: ["order_id"],
    foreign: [
      {
        column: "code",
        table: "coupons",
        referenced: "code",
      },
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  coupons: {
    columns: {
      code: "text",
      kind: "text",
      amount: "integer",
      starts_at: "timestamp with time zone",
      ends_at: "timestamp with time zone",
      max_redemptions: "integer",
      redemptions: "integer",
      per_customer_limit: "integer",
      scope_category: "text",
    },
    primary: ["code"],
    foreign: [
      {
        column: "scope_category",
        table: "categories",
        referenced: "slug",
      },
    ],
  },
  customer_notes: {
    columns: {
      id: "uuid",
      user_id: "uuid",
      author: "uuid",
      body: "text",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "author",
        table: "auth_users",
        referenced: "id",
      },
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  garage_vehicles: {
    columns: {
      id: "uuid",
      user_id: "uuid",
      vehicle_config_id: "text",
      nickname: "text",
      is_active: "boolean",
    },
    primary: ["id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
      {
        column: "vehicle_config_id",
        table: "vehicle_configs",
        referenced: "id",
      },
    ],
  },
  hero_slides: {
    columns: {
      id: "uuid",
      path: "text",
      alt: "jsonb",
      enabled: "boolean",
      position: "integer",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [],
  },
  manual_transfers: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      method: "text",
      reference: "text",
      proof_path: "text",
      amount: "bigint",
      status: "text",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  manufacturers: {
    columns: {
      name: "text",
    },
    primary: ["name"],
    foreign: [],
  },
  member_carts: {
    columns: {
      user_id: "uuid",
      items: "jsonb",
      updated_at: "timestamp with time zone",
    },
    primary: ["user_id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  newsletter_subscribers: {
    columns: {
      email: "text",
      locale: "text",
      subscribed_at: "timestamp with time zone",
    },
    primary: ["email"],
    foreign: [],
  },
  notification_outbox: {
    columns: {
      id: "uuid",
      kind: "text",
      recipient: "text",
      locale: "text",
      payload: "jsonb",
      status: "text",
      attempts: "integer",
      available_at: "timestamp with time zone",
      created_at: "timestamp with time zone",
      sent_at: "timestamp with time zone",
      last_error: "text",
    },
    primary: ["id"],
    foreign: [],
  },
  order_inventory_reservations: {
    columns: {
      order_id: "uuid",
      product_id: "text",
      quantity: "integer",
      reserved_at: "timestamp with time zone",
      released_at: "timestamp with time zone",
    },
    primary: ["order_id", "product_id"],
    foreign: [
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  order_items: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      product_id: "text",
      snapshot: "jsonb",
      quantity: "integer",
      vehicle_config_id: "text",
      cost_snapshot: "bigint",
    },
    primary: ["id"],
    foreign: [
      {
        column: "vehicle_config_id",
        table: "vehicle_configs",
        referenced: "id",
      },
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  order_status_events: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      status: "text",
      created_at: "timestamp with time zone",
      note: "text",
      actor: "uuid",
    },
    primary: ["id"],
    foreign: [
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
      {
        column: "actor",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  orders: {
    columns: {
      id: "uuid",
      public_token: "text",
      idempotency_key: "uuid",
      request_hash: "text",
      user_id: "uuid",
      customer: "jsonb",
      shipping: "jsonb",
      subtotal: "bigint",
      discount: "bigint",
      shipping_amount: "bigint",
      total: "bigint",
      demo: "boolean",
      status: "text",
      payment_status: "text",
      created_at: "timestamp with time zone",
      order_number: "text",
      tracking_number: "text",
      carrier: "text",
      staff_notes: "text",
      tax_amount: "bigint",
      payment_method: "text",
      payment_reference: "text",
    },
    primary: ["id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  part_requests: {
    columns: {
      id: "uuid",
      user_id: "uuid",
      contact: "text",
      vehicle_config_id: "text",
      description: "text",
      consent: "boolean",
      status: "text",
      image_path: "text",
      created_at: "timestamp with time zone",
      vehicle_details: "jsonb",
      quoted_amount: "bigint",
      staff_notes: "text",
    },
    primary: ["id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
      {
        column: "vehicle_config_id",
        table: "vehicle_configs",
        referenced: "id",
      },
    ],
  },
  payment_events: {
    columns: {
      provider: "text",
      event_id: "text",
      metadata: "jsonb",
      processed_at: "timestamp with time zone",
    },
    primary: ["provider", "event_id"],
    foreign: [],
  },
  payments: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      provider: "text",
      reference: "text",
      amount: "bigint",
      status: "text",
      idempotency_key: "text",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  pending_uploads: {
    columns: {
      token: "uuid",
      path: "text",
      created_at: "timestamp with time zone",
      claimed: "boolean",
    },
    primary: ["token"],
    foreign: [],
  },
  product_fitments: {
    columns: {
      product_id: "text",
      vehicle_config_id: "text",
    },
    primary: ["product_id", "vehicle_config_id"],
    foreign: [
      {
        column: "vehicle_config_id",
        table: "vehicle_configs",
        referenced: "id",
      },
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  product_images: {
    columns: {
      id: "uuid",
      product_id: "text",
      path: "text",
      alt: "jsonb",
      position: "integer",
    },
    primary: ["id"],
    foreign: [
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  product_inventory: {
    columns: {
      product_id: "text",
      quantity: "integer",
      low_stock_threshold: "integer",
      updated_at: "timestamp with time zone",
      updated_by: "uuid",
    },
    primary: ["product_id"],
    foreign: [
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  product_relations: {
    columns: {
      product_id: "text",
      related_id: "text",
      kind: "text",
    },
    primary: ["product_id", "related_id", "kind"],
    foreign: [
      {
        column: "related_id",
        table: "products",
        referenced: "id",
      },
      {
        column: "product_id",
        table: "products",
        referenced: "id",
      },
    ],
  },
  products: {
    columns: {
      id: "text",
      sku: "text",
      slug: "text",
      name: "jsonb",
      description: "jsonb",
      manufacturer: "text",
      category: "text",
      family: "text",
      type: "text",
      price: "bigint",
      sale: "bigint",
      partNumber: "text",
      demo: "boolean",
      orderable: "boolean",
      status: "text",
      specs: "jsonb",
      created_at: "timestamp with time zone",
      cost: "bigint",
      warranty: "jsonb",
      editorial: "jsonb",
      partNumbers: "jsonb",
      synonyms: "jsonb",
      seo: "jsonb",
      policy_refs: "jsonb",
      condition: "text",
      seo_updated_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "category",
        table: "categories",
        referenced: "slug",
      },
      {
        column: "manufacturer",
        table: "manufacturers",
        referenced: "name",
      },
    ],
  },
  profiles: {
    columns: {
      user_id: "uuid",
      name: "text",
      phone: "text",
      locale: "text",
    },
    primary: ["user_id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  rate_limits: {
    columns: {
      key: "text",
      count: "integer",
      window_at: "timestamp with time zone",
    },
    primary: ["key"],
    foreign: [],
  },
  refunds: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      amount: "bigint",
      reason: "text",
      status: "text",
      reference: "text",
      idempotency_key: "uuid",
      actor: "uuid",
      created_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "actor",
        table: "auth_users",
        referenced: "id",
      },
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  saved_addresses: {
    columns: {
      id: "uuid",
      user_id: "uuid",
      name: "text",
      phone: "text",
      area_id: "text",
      details: "text",
    },
    primary: ["id"],
    foreign: [
      {
        column: "area_id",
        table: "shipping_areas",
        referenced: "id",
      },
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
  shipping_areas: {
    columns: {
      id: "text",
      governorate: "text",
      name: "text",
      enabled: "boolean",
      amount: "bigint",
      starts_at: "timestamp with time zone",
      ends_at: "timestamp with time zone",
      service_type: "text",
      delivery_min_hours: "integer",
      delivery_max_hours: "integer",
      business_days: "boolean",
    },
    primary: ["id"],
    foreign: [],
  },
  site_media: {
    columns: {
      slot: "text",
      path: "text",
      alt: "jsonb",
    },
    primary: ["slot"],
    foreign: [],
  },
  site_settings: {
    columns: {
      key: "text",
      value: "jsonb",
    },
    primary: ["key"],
    foreign: [],
  },
  tracking_challenges: {
    columns: {
      id: "uuid",
      order_id: "uuid",
      code_hash: "text",
      attempts: "integer",
      expires_at: "timestamp with time zone",
      used_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "order_id",
        table: "orders",
        referenced: "id",
      },
    ],
  },
  vehicle_brands: {
    columns: {
      slug: "text",
      name: "text",
    },
    primary: ["slug"],
    foreign: [],
  },
  vehicle_configs: {
    columns: {
      id: "text",
      model_id: "text",
      year: "integer",
      engine: "text",
      generation_id: "text",
      engine_code: "text",
      engine_capacity: "integer",
      body: "text",
      trim: "text",
      fuel_type: "text",
      forced_induction: "text",
      transmission: "text",
    },
    primary: ["id"],
    foreign: [
      {
        column: "model_id",
        table: "vehicle_models",
        referenced: "id",
      },
      {
        column: "generation_id",
        table: "vehicle_generations",
        referenced: "id",
      },
    ],
  },
  vehicle_generations: {
    columns: {
      id: "text",
      model_id: "text",
      name: "text",
      year_start: "integer",
      year_end: "integer",
    },
    primary: ["id"],
    foreign: [
      {
        column: "model_id",
        table: "vehicle_models",
        referenced: "id",
      },
    ],
  },
  vehicle_model_years: {
    columns: {
      model_id: "text",
      year: "integer",
    },
    primary: ["model_id", "year"],
    foreign: [
      {
        column: "model_id",
        table: "vehicle_models",
        referenced: "id",
      },
    ],
  },
  vehicle_models: {
    columns: {
      id: "text",
      brand: "text",
      slug: "text",
      name: "jsonb",
      image: "text",
      sort_order: "integer",
      seo_updated_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "brand",
        table: "vehicle_brands",
        referenced: "slug",
      },
    ],
  },
  auth_users: {
    columns: {
      id: "uuid",
      email: "text",
      password_hash: "text",
      email_confirmed_at: "timestamp with time zone",
      created_at: "timestamp with time zone",
      updated_at: "timestamp with time zone",
      disabled: "boolean",
    },
    primary: ["id"],
    foreign: [],
  },
  auth_sessions: {
    columns: {
      id: "text",
      user_id: "uuid",
      token_hash: "text",
      created_at: "timestamp with time zone",
      expires_at: "timestamp with time zone",
    },
    primary: ["id"],
    foreign: [
      {
        column: "user_id",
        table: "auth_users",
        referenced: "id",
      },
    ],
  },
};
