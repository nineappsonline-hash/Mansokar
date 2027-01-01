import { activityConsentCookie } from "@/lib/store-activity";
import { storeSupportInput } from "@/lib/store-contact";
import { siteOrigin } from "@/lib/site-url";
import { browserAnalyticsInput } from "@/lib/analytics-input";
import { publicProductSlug, publicProductId } from "@/lib/public-product";
import { couponInput, inquiryUpdateInput } from "@/lib/admin-input";
import { shippingInput } from "@/lib/shipping-input";
import { contactInput } from "@/lib/contact-input";
import { messageInput } from "@/lib/message-input";
import { vehicleInput } from "@/lib/vehicle-input";
import { apiError } from "@/lib/api-errors";
import { readLimited } from "@/lib/body";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { enforceRate } from "@/lib/rate-limit";
import {
  authClient,
  configured,
  currentUser,
  requireAdmin,
  service,
  vehicleCatalog,
  productImages,
  allRows,
} from "@/lib/db";
import { checkoutInput, productInput } from "@/lib/validation";
import { canonicalCartItems } from "@/lib/cart";
import { isProductImagePath, isRemoteImageUrl } from "@/lib/image-links";
import { automaticProduct } from "@/lib/product-automation";
import { applicationSpecs, readApplications } from "@/lib/product-applications";
import { planImportVehicles } from "@/lib/import-vehicles";
import { prepareItemRows } from "@/lib/prepare-item-import";
import { importFeedback } from "@/lib/import-feedback";
import { validateImport } from "@/lib/importer";
import {
  assertDemoAllowed,
  availablePayments,
  isManualPayment,
  paymentReference,
} from "@/lib/payments";
import {
  nativeOnlineCheckout,
  nativeManualCheckout,
} from "@/lib/native/payment";
import { nativeEnv } from "@/lib/native/client";
import * as workerRuntime from "cloudflare:workers";
import { sendOrderNotifications, type OrderEmailEnv } from "@/lib/native/order-email";

export const runtime = "nodejs";
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params;
  // Production checkout is available only on the verified customer domain,
  // never on a public workers.dev preview before nameserver cutover.
  if (
    action === "checkout" &&
    new URL(request.url).hostname !== "mopc.store" &&
    new URL(request.url).hostname !== "www.mopc.store"
  ) {
    return NextResponse.json(
      { error: "Checkout is available only on mopc.store" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
  let responseLocale: "ar" | "en" = "en";
  try {
    const origin = request.headers.get("origin");
    if (!origin || origin !== new URL(request.url).origin)
      return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 2_000_000)
      return NextResponse.json({ error: "Request too large" }, { status: 413 });
    await enforceRate(
      request,
      action,
      ["auth", "contact", "message"].includes(action) ? 8 : 30,
    );
    if (!configured())
      return NextResponse.json(
        {
          error:
            "Database setup required. This read-only demo does not save requests or orders. / يلزم إعداد قاعدة البيانات.",
        },
        { status: 503 },
      );
    let b: any;
    if (
      action === "admin-import-preview" &&
      request.headers.get("content-type")?.startsWith("multipart/form-data")
    ) {
      await requireAdmin();
      const { limitedFormData } = await import("@/lib/body");
      const { parseSpreadsheet } = await import("@/lib/spreadsheets");
      const form = await limitedFormData(request, 1_100_000);
      const file = form.get("file");
      if (!(file instanceof File) || file.size > 1_000_000)
        throw Error("Maximum upload is 1 MB");
      b = { rows: await parseSpreadsheet(await file.arrayBuffer(), file.name) };
    } else {
      const raw = (await readLimited(request, 2_000_000)).toString("utf8");
      if (raw.length > 2_000_000)
        return NextResponse.json(
          { error: "Request too large" },
          { status: 413 },
        );
      b = JSON.parse(raw);
    }
    responseLocale = (b.ui_locale ?? b.locale) === "ar" ? "ar" : "en";
    // Authenticate privileged requests before loading the vehicle catalog or
    // executing any privileged database operation. A client-supplied action
    // name never grants access by itself.
    const adminActor = action.startsWith("admin-")
      ? await requireAdmin()
      : null;
    const db = service();
    const { vehicles } = await vehicleCatalog();
    if (action === "analytics") {
      if (
        process.env.ANALYTICS_ENABLED !== "true" ||
        request.cookies.get("analytics-consent")?.value !== "yes"
      )
        return NextResponse.json(
          { error: "Consent required" },
          { status: 403 },
        );
      const input = browserAnalyticsInput.parse(b);
      const enriched = process.env.SEO_CONTENT_TIMESTAMPS_ENABLED === "true";
      if (
        !enriched &&
        ![
          "view_item",
          "search",
          "select_item",
          "add_to_cart",
          "begin_checkout",
          "part_request",
        ].includes(input.event)
      )
        return NextResponse.json(
          { message: "Measurement upgrade pending" },
          { status: 202 },
        );
      const productReference = input.product
        ? (publicProductId(input.product) || input.product).replace(
            /[^a-zA-Z0-9_-]/g,
            "",
          )
        : "";
      let productId = null;
      if (input.product) {
        const { data } = await db
          .from("products")
          .select("id")
          .eq("status", "published")
          .or(`id.eq.${productReference},slug.eq.${productReference}`)
          .maybeSingle();
        if (!data) throw Error("Unknown product");
        productId = data.id;
      }
      const { error } = await db.from("analytics_events").insert({
        event: input.event,
        product_id: productId,
        ...(enriched ? { context: input.context ?? {} } : {}),
      });
      if (error) throw error;
      return NextResponse.json({ message: "Recorded" });
    }
    if (action === "contact") {
      const input = contactInput.parse(b);
      const { error } = await db.from("part_requests").insert({
        contact: input.phone,
        description: input.inquiry,
        consent: true,
        status: "pending",
        vehicle_config_id: null,
        vehicle_details: {
          request_type: "contact",
          topic: input.topic,
          locale: input.ui_locale,
        },
      });
      if (error) throw error;
      return NextResponse.json({
        message:
          input.ui_locale === "ar"
            ? "تم استلام طلبك. سنتواصل معك على الرقم المسجل."
            : "Your inquiry has been received. We will contact you on the number provided.",
      });
    }
    if (action === "message") {
      const input = messageInput.parse(b);
      const { error } = await db.from("contact_messages").insert({
        name: input.name,
        phone: input.phone,
        email: input.email,
        body: input.body,
      });
      if (error) throw error;
      return NextResponse.json({
        message:
          input.ui_locale === "ar"
            ? "تم استلام رسالتك. هيتواصل معاك فريق المتجر قريبًا."
            : "Your message has been received. The store team will contact you soon.",
      });
    }
    if (action === "auth") {
      const input = z
        .object({
          email: z.email(),
          password: z.string().min(8).max(128),
          mode: z.enum(["login", "signup"]),
          locale: z.enum(["ar", "en"]),
          destination: z.enum(["account", "admin"]).default("account"),
        })
        .parse(b);
      if (input.destination === "admin" && input.mode !== "login")
        return NextResponse.json(
          {
            error:
              input.locale === "ar"
                ? "إنشاء حسابات الإدارة غير متاح هنا."
                : "Administrator accounts cannot be created here.",
          },
          { status: 403 },
        );
      const auth = await authClient();
      const { error } =
        input.mode === "login"
          ? await auth.auth.signInWithPassword(input)
          : await auth.auth.signUp({
              email: input.email,
              password: input.password,
            });
      if (error)
        return NextResponse.json(
          {
            error:
              responseLocale === "ar"
                ? input.mode === "signup"
                  ? "تعذر إنشاء الحساب. راجع البيانات، ولو عندك حساب سجّل دخولك."
                  : "تعذر تسجيل الدخول. راجع البريد الإلكتروني وكلمة المرور."
                : input.mode === "signup"
                  ? "Unable to create your account. Check your details or sign in if you already have an account."
                  : "Unable to sign in. Check your email and password.",
          },
          { status: 400 },
        );
      if (input.destination === "admin") {
        try {
          await requireAdmin();
        } catch {
          await auth.auth.signOut({ scope: "local" });
          return NextResponse.json(
            {
              error:
                input.locale === "ar"
                  ? "هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة."
                  : "This account does not have administrator access.",
            },
            { status: 403 },
          );
        }
      }
      return NextResponse.json({
        message:
          input.mode === "signup"
            ? input.locale === "ar"
              ? "تم إنشاء حسابك."
              : "Your account is ready."
            : input.locale === "ar"
              ? "تم تسجيل الدخول."
              : "Signed in.",
        redirect:
          input.destination === "admin" ? "/admin" : `/${input.locale}/account`,
      });
    }
    if (action === "logout") {
      await (await authClient()).auth.signOut();
      return NextResponse.json({ redirect: "/ar/account" });
    }
    if (action === "privacy-request") {
      const user = await currentUser();
      if (!user) throw Error("Unauthorized");
      const { error } = await db.from("part_requests").insert({
        user_id: user.id,
        contact: user.email ?? user.id,
        description:
          "ACCOUNT DATA DELETION REQUEST: review according to the merchant-approved legal retention policy. No deletion has occurred automatically.",
        consent: true,
      });
      if (error) throw error;
      return NextResponse.json({
        message:
          "Deletion request saved for administrator review. / تم حفظ طلب الحذف للمراجعة.",
      });
    }
    if (
      action === "profile" ||
      action === "address" ||
      action === "address-delete"
    ) {
      const user = await currentUser();
      if (!user) throw Error("Unauthorized");
      let error;

      if (action === "profile") {
        const input = z
          .object({
            name: z.string().min(2).max(100),
            phone: z.string().regex(/^01[0125][0-9]{8}$/),
            locale: z.enum(["ar", "en"]),
          })
          .parse(b);
        ({ error } = await db
          .from("profiles")
          .upsert({ user_id: user.id, ...input }));
      } else if (action === "address") {
        const input = z
          .object({
            name: z.string().min(2).max(100),
            phone: z.string().regex(/^01[0125][0-9]{8}$/),
            area_id: z.string().max(100).optional(),
            details: z.string().min(10).max(500),
          })
          .parse(b);
        const values = {
          ...input,
          area_id: input.area_id || null,
          user_id: user.id,
        };
        if (b.id)
          ({ error } = await db
            .from("saved_addresses")
            .update(values)
            .eq("id", z.uuid().parse(b.id))
            .eq("user_id", user.id));
        else ({ error } = await db.from("saved_addresses").insert(values));
      } else {
        ({ error } = await db
          .from("saved_addresses")
          .delete()
          .eq("id", z.uuid().parse(b.id))
          .eq("user_id", user.id));
      }
      if (error) throw error;
      return NextResponse.json({ message: "Saved / تم الحفظ" });
    }
    if (action === "cart") {
      const user = await currentUser();
      if (!user) throw Error("Unauthorized");
      const items = z
        .array(
          z.object({
            id: z.string().max(100),
            qty: z.number().int().min(1).max(99),
          }),
        )
        .max(40)
        .parse(b.items);
      const migratedItems = canonicalCartItems(items);
      const { error } = await db.from("member_carts").upsert({
        user_id: user.id,
        items: migratedItems,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      return NextResponse.json({ message: "Saved" });
    }
    if (["garage", "garage-active", "garage-delete"].includes(action)) {
      const user = await currentUser();
      if (!user) throw Error("Unauthorized");
      const vehicle =
        action === "garage-delete"
          ? null
          : z.string().min(1).max(100).parse(b.vehicle);
      if (vehicle && !vehicles.some((v) => v.id === vehicle))
        throw Error("Invalid vehicle");
      const { data, error } = await db.rpc("garage_change", {
        p_user: user.id,
        p_action:
          action === "garage-delete"
            ? "delete"
            : action === "garage-active"
              ? "active"
              : "save",
        p_vehicle: vehicle,
        p_id: b.id ? z.uuid().parse(b.id) : null,
        p_nickname:
          b.nickname === undefined
            ? null
            : z.string().max(70).parse(b.nickname),
      });
      if (error) throw error;
      const response = NextResponse.json({
        message: "Garage updated / تم تحديث الجراج",
      });
      response.cookies.set("vehicle", data.vehicle ?? "", {
        path: "/",
        sameSite: "lax",
        maxAge: data.vehicle ? 2592000 : 0,
        secure: process.env.NODE_ENV === "production",
      });
      return response;
    }
    if (action === "request") {
      const input = z
        .object({
          contact: z.string().min(6).max(254),
          vehicle: z.string().max(100),
          description: z.string().min(10).max(3000),
          consent: z.literal("yes"),
          imageToken: z.uuid().optional(),
        })
        .parse(b);
      const custom = input.vehicle === "other";
      if (!custom && !vehicles.some((v) => v.id === input.vehicle))
        throw Error("Invalid vehicle");
      const details = custom
        ? z
            .object({
              make: z.enum(["opel", "peugeot", "citroen", "mg", "chevrolet"]),
              model: z.string().trim().min(1).max(100),
              year: z.coerce.number().int().min(1950).max(2100),
              engine: z.string().trim().min(1).max(100),
            })
            .parse(b)
        : {};
      const user = await currentUser();
      const { error } = await db.rpc("create_inquiry_v2", {
        p_contact: input.contact,
        p_description: input.description,
        p_vehicle: custom ? null : input.vehicle,
        p_details: details,
        p_user: user?.id ?? null,
        p_upload: input.imageToken ?? null,
      });
      if (error) throw error;
      return NextResponse.json({ message: "Inquiry saved. / تم حفظ الطلب." });
    }
    if (action === "checkout-quote") {
      if (!availablePayments().length)
        throw Error("No payment method has been enabled");
      const input = z
        .object({
          items: checkoutInput.shape.items,
          phone: checkoutInput.shape.phone,
          email: checkoutInput.shape.email,
          area: checkoutInput.shape.area,
          coupon: checkoutInput.shape.coupon,
        })
        .parse(b);
      const user = await currentUser();
      const migratedItems = canonicalCartItems(input.items);
      const { data, error } = await db.rpc("checkout_quote", {
        p_items: migratedItems,
        p_customer: { phone: input.phone, email: input.email },
        p_area: input.area,
        p_coupon: input.coupon || null,
        p_user: user?.id ?? null,
        p_demo_allowed:
          process.env.NODE_ENV !== "production" &&
          process.env.ALLOW_DEMO_CHECKOUT === "true",
      });
      if (error) throw Error(error.message);
      // Add real catalog metadata to the quote without changing trusted pricing.
      // Fitments are read from the product's actual vehicle configuration links.
      const quoted = data as {
        items?: Array<{ id: string; [key: string]: unknown }>;
      };
      if (Array.isArray(quoted?.items) && quoted.items.length) {
        const ids = quoted.items.map((item) => item.id);
        const productResult = await db
          .from("products")
          .select("id,sku,manufacturer,type,partNumber,specs")
          .in("id", ids);
        if (productResult.error) throw productResult.error;
        const productMap = new Map(
          (productResult.data ?? []).map((p) => [p.id, p]),
        );
        const imageResults = await Promise.all(
          ids.map(async (id) => ({ id, images: await productImages(id) })),
        );
        const imageMap = new Map(
          imageResults.map(({ id, images }) => [id, images[0]?.url ?? null]),
        );
        const modelIds = [
          ...new Set(
            (productResult.data ?? []).flatMap((p) =>
              readApplications(p.specs ?? {}).map((app) => app.model_id),
            ),
          ),
        ];
        const models = modelIds.length
          ? await db
              .from("vehicle_models")
              .select("id,brand,slug,name")
              .in("id", modelIds)
          : {
              data: [] as Array<{
                id: string;
                brand: string;
                slug: string;
                name: { ar: string; en: string };
              }>,
            };
        if ("error" in models && models.error) throw models.error;
        const modelMap = new Map((models.data ?? []).map((m) => [m.id, m]));
        quoted.items = quoted.items.map((item) => {
          const product = productMap.get(item.id);
          const vehicles = readApplications(product?.specs ?? {}).flatMap(
            (app) => {
              const model = modelMap.get(app.model_id);
              if (!model) return [];
              return app.years.map((year) => ({
                brand: model.brand,
                model: model.name,
                year,
              }));
            },
          );
          return {
            ...item,
            sku: product?.sku ?? null,
            manufacturer: product?.manufacturer ?? null,
            type: product?.type ?? null,
            partNumber: product?.partNumber ?? null,
            imageUrl: imageMap.get(item.id) ?? null,
            vehicles,
          };
        });
      }
      return NextResponse.json(data, {
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (action === "checkout") {
      const input = checkoutInput.parse(b);
      const migratedItems = canonicalCartItems(input.items);
      const methods = availablePayments();
      if (!methods.includes(input.method))
        throw Error("Payment method is not available");
      if (isManualPayment(input.method) && !input.imageToken)
        throw Error("Payment proof is required");
      const { data: policies } = await db
        .from("cms_pages")
        .select("slug")
        .in("slug", ["policies/terms", "policies/returns", "policies/privacy"])
        .eq("published", true);
      if ((policies?.length ?? 0) < 3)
        throw Error("Merchant policies must be approved before checkout");
      if (input.vehicle && !vehicles.some((v) => v.id === input.vehicle))
        throw Error("Invalid vehicle");
      const { data: products, error: productError } = await db
        .from("products")
        .select("demo")
        .in(
          "id",
          migratedItems.map((i) => i.id),
        );
      if (productError) throw productError;
      for (const p of products ?? []) assertDemoAllowed(p.demo);
      const user = await currentUser();
      const mailEnv = nativeEnv() as OrderEmailEnv;
      const { data, error } = await db.rpc("place_order", {
        p_recovery_cart_id: input.recovery_cart_id ?? null,
        p_order_email_enabled: mailEnv.ORDER_EMAIL_ENABLED === "true" && !!mailEnv.EMAIL,
        p_order_email_admin: mailEnv.ORDER_EMAIL_ADMIN,
        p_order_email_locale: input.locale,
        p_order_email_method: input.method,
        p_key: input.key,
        p_items: migratedItems,
        p_activity_source: process.env.MOPC_ACTIVITY_ENABLED==="true" && request.cookies.get(activityConsentCookie)?.value==="yes" ? input.activity_source : undefined,
        p_customer: {
          review_total: input.review_total,
          delivery_notes: input.notes || "",
          name: input.name,
          phone: input.phone,
          email: input.email || "",
          address: input.address,
          analytics_consent:
            process.env.ANALYTICS_ENABLED === "true" &&
            request.cookies.get("analytics-consent")?.value === "yes",
        },
        p_area: input.area,
        p_coupon: input.coupon || null,
        p_vehicle: input.vehicle || null,
        p_user: user?.id ?? null,
        p_demo_allowed:
          process.env.NODE_ENV !== "production" &&
          process.env.ALLOW_DEMO_CHECKOUT === "true",
      });
      if (error) {
        const allowed = [
          "Order total changed. Review your order again.",
          "Delivery area is not configured",
          "Invalid or expired coupon",
          "Product unavailable",
          "Demo checkout prohibited",
          "Idempotency key reused with different request",
        ];
        throw Error(
          allowed.find((m) => error.message.includes(m)) ||
            "Unable to place order. Please verify cart and delivery details.",
        );
      }
      const { data: order, error: orderError } = await db
        .from("orders")
        .select(
          "id,public_token,order_number,total,payment_status,payment_method,payment_reference",
        )
        .eq("public_token", data.token)
        .single();
      if (orderError || !order)
        throw Error("Unable to place order. Please try again.");
      const confirmation = `/${input.locale}/order/confirmation/${order.public_token}`;
      try {
      if (order.payment_status === "paid")
        return NextResponse.json({ redirect: confirmation });
      if (order.payment_reference && order.payment_method !== input.method)
        throw Error("Payment session already exists. Please contact support.");
      if (input.method === "cod") {
        if (
          order.payment_status === "pending" &&
          order.payment_method !== "cod"
        )
          throw Error(
            "Payment session already exists. Please contact support.",
          );
        const { error: updateError } = await db
          .from("orders")
          .update({ payment_method: "cod", payment_status: "unpaid" })
          .eq("id", order.id);
        if (updateError) throw updateError;
        return NextResponse.json({ redirect: confirmation });
      }
      if (isManualPayment(input.method)) {
        if (order.payment_reference)
          throw Error(
            "Payment session already exists. Please contact support.",
          );
        await nativeManualCheckout(
          nativeEnv().DB,
          order,
          input.method,
          input.imageToken!,
        );
        return NextResponse.json({ redirect: confirmation });
      }
      const reference = paymentReference(order.id);
      const siteUrl = (
        process.env.SEO_DOMAIN_MIGRATION === "true"
          ? siteOrigin()
          : (process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin)
      ).replace(/\/$/, "");
      const redirect = await nativeOnlineCheckout(
        nativeEnv().DB,
        order,
        input.method,
        reference,
        {
          amount: order.total / 100,
          customerName: input.name,
          customerPhone: input.phone,
          customerEmail: input.email,
          customerReference: reference,
          locale: input.locale,
          publicToken: order.public_token,
          siteUrl,
        },
      );
      return NextResponse.json({ redirect });
      } finally {
        if (mailEnv.ORDER_EMAIL_ENABLED === "true") {
          try {
            const task = sendOrderNotifications(mailEnv, order.id).catch(() => console.warn("MOPC order notification processing failed"));
            const runtime = workerRuntime as unknown as { waitUntil?: (promise: Promise<unknown>) => void };
            if (typeof runtime.waitUntil === "function") runtime.waitUntil(task);
            else await task;
          } catch { console.warn("MOPC order notification scheduling failed"); }
        }
      }
    }
    if (action.startsWith("admin-")) {
      if (!adminActor) throw Error("Forbidden");
      const admin = adminActor;
      let details: unknown = {};
      const commit = (payload: unknown) =>
        db.rpc("admin_commit", {
          p_actor: admin.id,
          p_action: action,
          p_payload: payload,
        });
      if (action === "admin-message") {
        const input = z
          .object({
            id: z.uuid(),
            status: z.enum(["new", "read", "replied", "closed"]),
          })
          .parse(b);
        if (process.env.ADMIN_ATOMIC_MESSAGE_ENABLED === "true") {
          // Staged RPC updates message status and writes audit in one transaction.
          // Do not fall back to the legacy non-atomic path on RPC errors.
          const { error: rpcError } = await db.rpc(
            "admin_update_message_atomic",
            { p_actor: admin.id, p_message: input.id, p_status: input.status },
          );
          if (rpcError) {
            if (rpcError.message.includes("Message not found"))
              return NextResponse.json(
                { error: "Message not found" },
                { status: 404 },
              );
            throw rpcError;
          }
          details = input;
        } else {
          const { data, error } = await db
            .from("contact_messages")
            .update({ status: input.status })
            .eq("id", input.id)
            .select("id")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw Error("Message not found");
          const { error: auditError } = await db
            .from("admin_audit_logs")
            .insert({
              user_id: admin.id,
              action,
              details: { record: input.id, status: input.status },
            });
          if (auditError) throw auditError;
          details = input;
        }
      } else if (action === "admin-hero-slides") {
        const input = z
          .object({
            slides: z
              .array(
                z.object({
                  id: z.uuid(),
                  path: z.string().regex(/^[a-f0-9-]+\.jpg$/),
                  alt: z.object({
                    ar: z.string().trim().min(1).max(500),
                    en: z.string().trim().min(1).max(500),
                  }),
                  enabled: z.boolean(),
                }),
              )
              .max(10)
              .refine(
                (rows) =>
                  new Set(rows.map((r) => r.id)).size === rows.length &&
                  new Set(rows.map((r) => r.path)).size === rows.length,
                "Choose distinct slideshow images",
              ),
            intervalSeconds: z.number().int().min(3).max(30),
            autoplay: z.boolean(),
          })
          .parse(JSON.parse(b.json));
        if (input.slides.length) {
          const { data, error } = await db.storage
            .from("catalog-images")
            .createSignedUrls(
              input.slides.map((s) => s.path),
              60,
            );
          if (error || data.some((r) => r.error || !r.signedUrl))
            throw Error(
              "One or more images are unavailable. Upload the image again or remove it.",
            );
        }
        const { error } = await db.rpc("admin_save_hero_slides", {
          p_actor: admin.id,
          p_slides: input.slides,
          p_interval: input.intervalSeconds,
          p_autoplay: input.autoplay,
        });
        if (error) throw error;
      } else if (action === "admin-site-media") {
        const input = z
          .object({
            slot: z
              .string()
              .regex(
                /^(hero|logo|brand-[a-z0-9-]+-(photo|logo)|model-[a-z0-9-]+|campaign-[a-f0-9-]+)$/,
              ),
            path: z
              .string()
              .regex(/^[a-f0-9-]+\.jpg$/)
              .nullable(),
            alt: z.object({
              ar: z.string().min(1).max(500),
              en: z.string().min(1).max(500),
            }),
          })
          .parse(typeof b.json === "string" ? JSON.parse(b.json) : b);
        if (input.path) {
          const { error } = await db.storage
            .from("catalog-images")
            .createSignedUrl(input.path, 60);
          if (error) throw Error("Upload a valid image before assigning it");
        }
        const { error } = await commit(input);
        if (error) throw error;
      } else if (action === "admin-customer-profile") {
        const input = z
          .object({
            user_id: z.uuid(),
            name: z.string().trim().min(2).max(100),
            phone: z.string().regex(/^01[0125][0-9]{8}$/),
            locale: z.enum(["ar", "en"]),
          })
          .parse(b);
        const { error } = await commit(input);
        if (error) throw error;
      } else if (action === "admin-customer-note") {
        const input = z
          .object({
            user_id: z.uuid(),
            body: z.string().trim().min(1).max(3000),
          })
          .parse(b);
        const { error } = await commit(input);
        if (error) throw error;
      } else if (action === "admin-relations") {
        const input = z
          .object({
            product: z.string().min(1).max(100),
            relations: z
              .array(
                z.object({
                  id: z.string().min(1).max(100),
                  kind: z.enum(["alternative", "together"]),
                }),
              )
              .max(100),
          })
          .refine(
            (v) =>
              v.relations.every((r) => r.id !== v.product) &&
              new Set(v.relations.map((r) => r.id)).size === v.relations.length,
            "Choose distinct related products",
          )
          .parse(typeof b.json === "string" ? JSON.parse(b.json) : b);
        const { error } = await commit(input);
        if (error) throw error;
      } else if (action === "admin-campaign") {
        const input = z
          .object({
            id: z.uuid().default(() => crypto.randomUUID()),
            title: z.object({
              ar: z.string().min(1).max(200),
              en: z.string().min(1).max(200),
            }),
            body: z.object({
              ar: z.string().max(1000),
              en: z.string().max(1000),
            }),
            href: z
              .string()
              .regex(/^\/(?:ar|en)\/[a-zA-Z0-9/?=&%_.-]*$/)
              .nullable(),
            image: z
              .string()
              .regex(/^\/images\/[a-zA-Z0-9/_.-]+$/)
              .nullable(),
            starts_at: z.iso.datetime({ offset: true }),
            ends_at: z.iso.datetime({ offset: true }),
            enabled: z.boolean(),
          })
          .refine(
            (v) => new Date(v.ends_at) > new Date(v.starts_at),
            "Campaign end must follow its start",
          )
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        revalidatePath("/", "layout");
        return NextResponse.json({
          message: "Campaign saved",
          redirect: `/admin?module=campaigns&id=${input.id}`,
        });
      } else if (action === "admin-product") {
        const parsed = typeof b.json === "string" ? JSON.parse(b.json) : b;
        if (parsed.automatic === true) {
          const ids = z
            .array(z.string().min(1).max(100))
            .max(500)
            .parse(parsed.fitments ?? []);
          const months = z
            .number()
            .int()
            .min(1)
            .max(600)
            .nullable()
            .parse(parsed.warrantyMonths);
          const existing = parsed.id
            ? await db
                .from("products")
                .select("*")
                .eq("id", z.string().parse(parsed.id))
                .single()
            : null;
          if (existing?.error) throw existing.error;
          const { vehicles, models, brands } = await vehicleCatalog();
          const applications = z
            .array(
              z.object({
                model_id: z.string().min(1).max(100),
                years: z.array(z.number().int().min(1950).max(2100)).max(151),
              }),
            )
            .max(30)
            .optional()
            .parse(parsed.applications);
          if (
            applications?.some((a) => !models.some((m) => m.id === a.model_id))
          )
            throw Error("Unknown car model");
          const applicationNames = applications?.flatMap((a) => {
            const m = models.find((m) => m.id === a.model_id)!;
            const brand = brands.find((b) => b.slug === m.brand);
            // Empty years explicitly means every model year, including years
            // not yet in the vehicle configuration catalog.
            if (!a.years.length)
              return [
                {
                  name: {
                    ar: `${brand?.ar || m.brand} ${m.name.ar} (كل السنين)`,
                    en: `${brand?.name || m.brand} ${m.name.en} (all years)`,
                  },
                },
              ];
            return [...new Set(a.years)]
              .sort((a, b) => a - b)
              .map((year) => ({
                name: {
                  ar: `${brand?.ar || m.brand} ${m.name.ar} ${year}`,
                  en: `${brand?.name || m.brand} ${m.name.en} ${year}`,
                },
              }));
          });
          const selected = ids.map((id) => vehicles.find((v) => v.id === id));
          if (selected.some((v) => !v))
            throw Error("Unknown vehicle configuration");
          const sku =
            existing?.data?.sku ||
            `MS-${crypto.randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase()}`;
          // Never misrepresent a store-generated reference as a verified OEM number.
          // Reuse an existing identifier on edits; generate once from the unique SKU.
          const partNumberInput =
            typeof parsed.partNumber === "string"
              ? parsed.partNumber.trim()
              : "";
          const partNumber =
            partNumberInput ||
            (typeof existing?.data?.partNumber === "string" &&
              existing.data.partNumber.trim()) ||
            `MOPC-${sku}`;
          parsed.partNumber = partNumber;
          const manufacturer = z
            .string()
            .trim()
            .min(1)
            .max(100)
            .parse(parsed.manufacturer);
          // Every name entered in the editor must have a manufacturer row
          // before admin_commit inserts/updates the product (FK constraint).
          // upsert is idempotent for existing manufacturers and works when
          // the admin types a new brand without pressing a separate button.
          const { error: manufacturerError } = await db
            .from("manufacturers")
            .upsert(
              { name: manufacturer },
              { onConflict: "name", ignoreDuplicates: true },
            );
          if (manufacturerError)
            throw Error(
              `تعذر إضافة الشركة المصنعة "${manufacturer}": ${manufacturerError.message}`,
            );
          const manualSeo = parsed.seo?.manual
            ? parsed.seo
            : existing?.data?.seo?.manual && parsed.seo?.manual !== false
              ? existing.data.seo
              : undefined;
          const auto = automaticProduct({
            name: z
              .object({
                ar: z.string().trim().min(1).max(200),
                en: z.string().trim().min(1).max(200),
              })
              .parse(parsed.name),
            manufacturer,
            partNumber,
            vehicles: applicationNames?.length
              ? applicationNames
              : (selected as any),
            months,
            sku,
            slug: existing?.data?.slug,
          });
          const { error: categoryError } = await db.from("categories").upsert(
            {
              slug: "spare-parts",
              name: { ar: "قطع غيار", en: "Spare parts" },
            },
            { onConflict: "slug", ignoreDuplicates: true },
          );
          if (categoryError) throw categoryError;
          Object.assign(parsed, auto, {
            manufacturer,
            id: existing?.data?.id || crypto.randomUUID(),
            category: z
              .string()
              .trim()
              .min(1)
              .max(100)
              .parse(
                parsed.category || existing?.data?.category || "spare-parts",
              ),
            family: existing?.data?.family || sku,
            specs: {
              ...(applications
                ? applicationSpecs(parsed.specs || {}, applications)
                : parsed.specs),
              ...(months === null
                ? { warranty_months: "" }
                : { warranty_months: String(months) }),
            },
          });
          const { data: selectedCategory, error: selectedCategoryError } =
            await db
              .from("categories")
              .select("slug")
              .eq("slug", parsed.category)
              .maybeSingle();
          if (selectedCategoryError) throw selectedCategoryError;
          if (!selectedCategory) throw Error("Unknown category");
          if (manualSeo) parsed.seo = manualSeo;
          parsed.specs.public_slug = publicProductSlug(
            existing?.data ?? parsed,
          );
        }
        const { fitments: ignored, ...product } = productInput.parse(parsed);
        if (!product.id) {
          const { data: existing } = await db
            .from("products")
            .select("id")
            .eq("sku", product.sku)
            .maybeSingle();
          if (existing) product.id = existing.id;
        }
        const { error } =
          parsed.automatic === true
            ? await db.rpc("admin_commit", {
                p_actor: admin.id,
                p_action: "admin-import",
                p_payload: [{ ...product, fitments: parsed.fitments ?? [] }],
              })
            : await commit(product);
        if (error) throw error;
        if (parsed.automatic === true) {
          return NextResponse.json({
            redirect: `/admin?module=products&id=${product.id}`,
          });
        }
        details = { sku: product.sku };
      } else if (action === "admin-fitments") {
        const input = z
          .object({
            product: z.string().max(100),
            vehicles: z.array(z.string().max(100)).max(500),
          })
          .parse(typeof b.json === "string" ? JSON.parse(b.json) : b);
        const { error } = await commit(input);
        if (error) throw error;
        details = input;
      } else if (
        action === "admin-import-preview" ||
        action === "admin-import"
      ) {
        let rows = typeof b.json === "string" ? JSON.parse(b.json) : b.rows;
        const modern = Array.isArray(rows) && rows.some((r) => r.spreadsheet);
        let vehicleAdditions: ReturnType<
          typeof planImportVehicles
        >["additions"] = [];
        let expandedMatches = 0;
        let skippedModels = 0;
        let skippedModelNames: string[] = [];
        let compatibilityPreview: {
          sku: string;
          name: string;
          make: string;
          model: string;
          years: number[];
        }[] = [];
        if (modern) {
          const [
            { models, brands, vehicles: vehicleConfigs },
            existing,
            savedYears,
          ] = await Promise.all([
            vehicleCatalog(),
            allRows<any>("products"),
            allRows<{ model_id: string; year: number }>("vehicle_model_years"),
          ]);
          const configYears = vehicleConfigs.flatMap((config) =>
            models
              .filter(
                (model) =>
                  model.brand === config.brand && model.slug === config.model,
              )
              .map((model) => ({ model_id: model.id, year: config.year })),
          );
          const plan = planImportVehicles(rows, models, brands, [
            ...savedYears,
            ...configYears,
          ]);
          compatibilityPreview = plan.rows.flatMap((row) =>
            (row.applications_input ?? []).map(
              (app: { make: string; model: string; years: number[] }) => ({
                sku: row.sku,
                name: row.name?.en || row.name?.ar || "",
                ...app,
              }),
            ),
          );
          vehicleAdditions = plan.additions;
          skippedModels = plan.skippedModels.length;
          skippedModelNames = plan.skippedModels;
          expandedMatches = plan.rows.reduce(
            (count, row) => count + (row.applications_input?.length || 0),
            0,
          );
          const { data: importedCategories, error: importedCategoryError } =
            await db.from("categories").select("slug,name");
          if (importedCategoryError) throw importedCategoryError;
          rows = prepareItemRows(
            plan.rows,
            plan.models,
            existing,
            importedCategories ?? [],
          );
        }
        const result = validateImport(rows);
        if (!result.valid)
          return NextResponse.json(
            {
              error: importFeedback({ errors: result.errors }),
              errors: result.errors,
            },
            { status: 422 },
          );
        // Freeze the current public URL before spreadsheet updates can rename an item.
        // Preserve explicit editorial overrides while ordinary import SEO remains automatic.
        const previousProducts = await allRows<any>("products");
        for (const row of result.rows) {
          const old = previousProducts.find((p) => p.sku === row.sku);
          if (old) {
            row.specs = { ...row.specs, public_slug: publicProductSlug(old) };
            if (old.seo?.manual && row.seo?.manual !== false) row.seo = old.seo;
          }
        }
        const [{ data: makers }, { data: categories }, { data: catalogRows }] =
          await Promise.all([
            db.from("manufacturers").select("name"),
            db.from("categories").select("slug"),
            db.from("products").select("sku,slug"),
          ]);
        const relationErrors: unknown[] = [];
        result.rows.forEach((row, index) => {
          if (!modern && !makers?.some((m) => m.name === row.manufacturer))
            relationErrors.push({
              row: index + 1,
              field: "manufacturer",
              message: "Unknown manufacturer",
            });
          if (
            !categories?.some((c) => c.slug === row.category) &&
            !(modern && row.category === "spare-parts")
          )
            relationErrors.push({
              row: index + 1,
              field: "category",
              message: "Unknown category",
            });
          if (
            catalogRows?.some((p) => p.slug === row.slug && p.sku !== row.sku)
          )
            relationErrors.push({
              row: index + 1,
              field: "slug",
              message: "Slug belongs to another SKU",
            });
          for (const v of row.fitments ?? [])
            if (!vehicles.some((config) => config.id === v))
              relationErrors.push({
                row: index + 1,
                field: "fitments",
                message: "Unknown configuration: " + v,
              });
        });
        if (relationErrors.length)
          return NextResponse.json(
            {
              error: importFeedback({
                errors: relationErrors as {
                  row: number;
                  field: string;
                  message: string;
                }[],
              }),
              errors: relationErrors,
            },
            { status: 422 },
          );
        for (const row of result.rows) {
          const uploaded = row.images
            ?.map((i) => i.path)
            .filter((path) => !isRemoteImageUrl(path));
          if (uploaded?.length) {
            const { data, error } = await db.storage
              .from("catalog-images")
              .createSignedUrls(uploaded, 60);
            if (error || data.some((i) => i.error))
              throw Error(
                "One or more photo paths are unavailable. Upload photos first.",
              );
          }
        }
        if (action === "admin-import-preview")
          return NextResponse.json({
            compatibilityPreview,
            message: `Dry run: ${result.rows.length} valid items; ${expandedMatches} car model matches; ${vehicleAdditions.length} new car models will be created; ${skippedModels} models without matching saved years skipped${skippedModelNames.length ? ` (${skippedModelNames.join(", ")}) — no compatibility added for these models` : ""}. No changes saved.`,
          });
        if (modern) {
          const { error } = await db.from("manufacturers").upsert(
            [...new Set(result.rows.map((r) => r.manufacturer))].map(
              (name) => ({ name }),
            ),
            { onConflict: "name", ignoreDuplicates: true },
          );
          if (error) throw error;
          const category = await db.from("categories").upsert(
            {
              slug: "spare-parts",
              name: { ar: "قطع غيار", en: "Spare parts" },
            },
            { onConflict: "slug", ignoreDuplicates: true },
          );
          if (category.error) throw category.error;
        }
        const { error } = await commit(
          result.rows.map((row, i) =>
            i === 0 ? { ...row, _vehicle_models: vehicleAdditions } : row,
          ),
        );
        if (error) throw error;
        details = { rows: result.rows.length };
      } else if (action === "admin-shipping") {
        const input = shippingInput.parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { area: input.id };
      } else if (action === "admin-cms") {
        const input = z
          .object({
            slug: z.string().min(1).max(150),
            title: z.object({ ar: z.string().min(1), en: z.string().min(1) }),
            body: z.object({
              ar: z.string().max(20000),
              en: z.string().max(20000),
            }),
            published: z.boolean(),
            seo: z
              .object({
                title: z
                  .object({
                    ar: z.string().max(200).default(""),
                    en: z.string().max(200).default(""),
                  })
                  .optional(),
                description: z
                  .object({
                    ar: z.string().max(500).default(""),
                    en: z.string().max(500).default(""),
                  })
                  .optional(),
              })
              .optional(),
          })
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { slug: input.slug };
      } else if (action === "admin-images") {
        const input = z
          .object({
            product: z.string().max(100),
            images: z
              .array(
                z.object({
                  path: z
                    .string()
                    .max(2000)
                    .refine(
                      isProductImagePath,
                      "Use an uploaded image path or an https image link",
                    ),
                  alt: z.object({
                    ar: z.string().min(1).max(500),
                    en: z.string().min(1).max(500),
                  }),
                }),
              )
              .max(10),
          })
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { product: input.product };
      } else if (action === "admin-free-shipping") {
        const input = z
          .object({
            free_shipping_threshold: z.number().int().min(0).nullable(),
          })
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { key: "shipping" };
      } else if (action === "admin-settings") {
        const input = z
          .object({
            storeName: z
              .object({
                ar: z.string().min(1).max(100),
                en: z.string().min(1).max(100),
              })
              .optional(),
            heroTitle: z
              .object({
                ar: z.string().min(1).max(200),
                en: z.string().min(1).max(200),
              })
              .optional(),
            heroIntro: z
              .object({ ar: z.string().max(1000), en: z.string().max(1000) })
              .optional(),
            heroImage: z
              .string()
              .regex(/^\/images\/[a-zA-Z0-9/_.-]+$/)
              .optional(),
            contact: z
              .object({ ar: z.string().max(1000), en: z.string().max(1000) })
              .optional(),
            support: storeSupportInput.optional(),
          })
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { key: "storefront" };
      } else if (action === "admin-coupon") {
        const input = couponInput.parse(JSON.parse(b.json));
        if(await nativeEnv().DB.prepare("SELECT id FROM abandoned_carts WHERE code=?").bind(input.code.toUpperCase()).first())throw Error("Reserved recovery coupon");
        const { error } = await commit(input);
        if (error) throw error;
        revalidatePath("/", "layout");
        return NextResponse.json({
          message: "Coupon saved",
          redirect: `/admin?module=promotions&id=${encodeURIComponent(input.code)}`,
        });
      } else if (action === "admin-delete-vehicle-record") {
        const input = z
          .object({
            kind: z.enum(["car", "model", "generation"]),
            id: z.string().min(1).max(100),
          })
          .parse(b);
        const table = {
          car: "vehicle_configs",
          model: "vehicle_models",
          generation: "vehicle_generations",
        }[input.kind];
        const { data: removed, error: deleteError } = await db
          .from(table)
          .delete()
          .eq("id", input.id)
          .select("id");
        if (deleteError?.code === "23503")
          return NextResponse.json(
            {
              error:
                input.kind === "model"
                  ? "This model still has saved cars or generations. Remove those first."
                  : "This record is used by products, customer cars, orders or inquiries. Remove its links first; historical order records must be retained.",
            },
            { status: 409 },
          );
        if (deleteError) throw deleteError;
        if (!removed?.length)
          return NextResponse.json(
            { error: "This record no longer exists. Refresh the page." },
            { status: 404 },
          );
        details = input;
      } else if (action === "admin-delete-product") {
        const input = z.object({ id: z.string().min(1).max(100) }).parse(b);
        if (process.env.ADMIN_ATOMIC_PRODUCT_DELETE_ENABLED === "true") {
          // Requires staged-admin-delete-product-atomic.sql and path guard migration.
          // No legacy fallback: an RPC failure must never trigger non-atomic deletion.
          const { data: removed, error: deleteError } = await db.rpc(
            "admin_delete_product_atomic",
            { p_actor: admin.id, p_product: input.id },
          );
          if (deleteError) {
            if (deleteError.code === "23503")
              return NextResponse.json(
                {
                  error:
                    "This product is linked to saved records and cannot be deleted.",
                },
                { status: 409 },
              );
            if (deleteError.message.includes("belongs to an order"))
              return NextResponse.json(
                {
                  error:
                    "This product appears in existing orders. Set it to draft instead.",
                },
                { status: 409 },
              );
            if (deleteError.message.includes("Product not found"))
              return NextResponse.json(
                { error: "This product no longer exists. Refresh the page." },
                { status: 404 },
              );
            throw deleteError;
          }
          const product = removed?.[0];
          if (!product) throw Error("Atomic deletion returned no product");
          // The transaction enqueues image cleanup. Never delete storage inline.
          details = { id: product.deleted_id, sku: product.deleted_sku };
        } else {
          const { count, error: orderError } = await db
            .from("order_items")
            .select("id", { count: "exact", head: true })
            .eq("product_id", input.id);
          if (orderError) throw orderError;
          if (count)
            return NextResponse.json(
              {
                error:
                  "This product appears in existing orders and cannot be deleted. Set it to draft instead.",
              },
              { status: 409 },
            );
          const { data: imageRows, error: imageError } = await db
            .from("product_images")
            .select("path")
            .eq("product_id", input.id);
          if (imageError) throw imageError;
          const { error: analyticsError } = await db
            .from("analytics_events")
            .update({ product_id: null })
            .eq("product_id", input.id);
          if (analyticsError) throw analyticsError;
          const { data: removed, error: deleteError } = await db
            .from("products")
            .delete()
            .eq("id", input.id)
            .select("id,sku");
          if (deleteError?.code === "23503")
            return NextResponse.json(
              {
                error:
                  "This product is linked to saved records and cannot be deleted. Remove those links first.",
              },
              { status: 409 },
            );
          if (deleteError) throw deleteError;
          if (!removed?.length)
            return NextResponse.json(
              { error: "This product no longer exists. Refresh the page." },
              { status: 404 },
            );
          const paths = (imageRows ?? [])
            .map((image) => image.path)
            .filter(isProductImagePath);
          if (paths.length)
            await db.storage.from("catalog-images").remove(paths);
          const { error: auditError } = await db
            .from("admin_audit_logs")
            .insert({
              user_id: admin.id,
              action,
              details: { record: removed[0].id, sku: removed[0].sku },
            });
          if (auditError) throw auditError;
          details = { id: removed[0].id, sku: removed[0].sku };
        }
      } else if (action === "admin-vehicle") {
        const input = vehicleInput.parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = input;
      } else if (action === "admin-generation") {
        const input = z
          .object({
            id: z.string().min(1).max(100),
            model_id: z.string().min(1).max(100),
            name: z.string().min(1).max(100),
            year_start: z.number().int().min(1950).max(2100),
            year_end: z.number().int().min(1950).max(2100).nullable(),
          })
          .refine((v) => v.year_end === null || v.year_end >= v.year_start)
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
      } else if (action === "admin-model") {
        const input = z
          .object({
            id: z.string().min(1).max(100),
            brand: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(150),
            slug: z.string().regex(/^[a-z0-9-]+$/),
            name: z.object({ ar: z.string().min(1), en: z.string().min(1) }),
            image: z
              .string()
              .regex(/^\/images\/[a-zA-Z0-9/_.-]+$/)
              .nullable(),
          })
          .parse(JSON.parse(b.json));
        const { error } = await commit(input);
        if (error) throw error;
        details = { id: input.id };
      } else if (action === "admin-category-delete") {
        const input = z
          .object({
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(100),
          })
          .parse(JSON.parse(b.json));
        if (input.slug === "spare-parts")
          throw Error("الفئة الأساسية لا يمكن حذفها");
        const [products, children, coupons] = await Promise.all([
          db
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category", input.slug),
          db
            .from("categories")
            .select("slug", { count: "exact", head: true })
            .eq("parent_slug", input.slug),
          db
            .from("coupons")
            .select("code", { count: "exact", head: true })
            .eq("scope_category", input.slug),
        ]);
        for (const result of [products, children, coupons])
          if (result.error) throw result.error;
        if (products.count)
          throw Error(
            `انقل ${products.count} منتج إلى فئة أخرى قبل حذف هذه الفئة`,
          );
        if (children.count)
          throw Error(
            `Move or delete ${children.count} child categories first`,
          );
        if (coupons.count)
          throw Error(
            `Update ${coupons.count} coupons that use this category first`,
          );
        const { data: deleted, error } = await db
          .from("categories")
          .delete()
          .eq("slug", input.slug)
          .select("slug");
        if (error) throw error;
        if (!deleted?.length) throw Error("Category not found");
        details = { slug: input.slug, deleted: true };
      } else if (action === "admin-category-image") {
        const input = z
          .object({
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(100),
            path: z
              .string()
              .regex(
                /^(?:[a-f0-9-]+\.jpg|\/images\/categories\/[a-z0-9-]+\.webp)$/,
              )
              .nullable(),
            alt: z.object({
              ar: z.string().trim().min(1).max(500),
              en: z.string().trim().min(1).max(500),
            }),
          })
          .parse(JSON.parse(b.json));
        const { data: category, error: categoryError } = await db
          .from("categories")
          .select("seo")
          .eq("slug", input.slug)
          .single();
        if (categoryError || !category) throw Error("Category not found");
        if (input.path && !input.path.startsWith("/images/categories/")) {
          const { error: imageError } = await db.storage
            .from("catalog-images")
            .createSignedUrl(input.path, 60);
          if (imageError)
            throw Error("Upload a valid image before assigning it");
        }
        const seo =
          category.seo &&
          typeof category.seo === "object" &&
          !Array.isArray(category.seo)
            ? category.seo
            : {};
        const { error } = await db
          .from("categories")
          .update({
            seo: {
              ...seo,
              image: input.path ? { path: input.path, alt: input.alt } : null,
            },
          })
          .eq("slug", input.slug);
        if (error) throw error;
        details = { slug: input.slug, image: Boolean(input.path) };
      } else if (action === "admin-taxonomy") {
        const input = z
          .object({
            kind: z.enum(["manufacturer", "category"]),
            mode: z.enum(["create", "update"]).optional(),
            parent_slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .nullable()
              .optional(),
            sort_order: z.number().int().min(0).max(100000).optional(),
            description: z
              .object({ ar: z.string().max(5000), en: z.string().max(5000) })
              .optional(),
            seo: z
              .object({
                title: z
                  .object({
                    ar: z.string().max(200).default(""),
                    en: z.string().max(200).default(""),
                  })
                  .optional(),
                description: z
                  .object({
                    ar: z.string().max(500).default(""),
                    en: z.string().max(500).default(""),
                  })
                  .optional(),
              })
              .optional(),
            name: z.string().min(1).max(100).optional(),
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .optional(),
            localized: z
              .object({ ar: z.string().min(1), en: z.string().min(1) })
              .optional(),
          })
          .parse(JSON.parse(b.json));
        if (input.kind === "category" && input.mode) {
          const { data: existing, error: lookupError } = await db
            .from("categories")
            .select("slug")
            .eq("slug", input.slug!)
            .maybeSingle();
          if (lookupError) throw lookupError;
          if (input.mode === "create" && existing)
            throw Error("رمز الفئة مستخدم بالفعل. اختار رمزًا مختلفًا.");
          if (input.mode === "update" && !existing)
            throw Error("الفئة غير موجودة");
        }
        const { mode: ignoredMode, ...taxonomy } = input;
        const { error } = await commit(taxonomy);
        if (error) throw error;
        details = { kind: input.kind };
      } else if (action === "admin-payment-reconcile") {
        const input = z
          .object({
            id: z.uuid(),
            reference: z.string().trim().min(6).max(160),
            note: z.string().trim().min(12).max(1000),
          })
          .parse(b);
        const { error } = await db.rpc("admin_reconcile_payment", {
          p_actor: admin.id,
          p_order: input.id,
          p_reference: input.reference,
          p_note: input.note,
        });
        if (error) throw error;
        details = { order_id: input.id, manual_override: true };
      } else if (action === "admin-collect-cod") {
        const id = z.uuid().parse(b.id);
        const { error } = await commit({ id });
        if (error) throw error;
        details = { order_id: id };
      } else if (action === "admin-verify-transfer") {
        const input = z
          .object({
            id: z.uuid(),
            status: z.enum(["verified", "rejected"]),
          })
          .parse(b);
        // Fail closed on mismatched amounts: the existing database RPC marks
        // an order paid for its full total, so partial transfers must not
        // be approved until partial-payment reconciliation is implemented.
        if (input.status === "verified") {
          const { data: transfer, error: transferError } = await db
            .from("manual_transfers")
            .select("id,order_id,amount,status,method")
            .eq("id", input.id)
            .single();
          if (transferError || !transfer) throw new Error("Transfer not found");
          if (transfer.status !== "pending")
            throw new Error("Transfer already reviewed");
          const { data: order, error: orderError } = await db
            .from("orders")
            .select("id,total,payment_status,payment_method")
            .eq("id", transfer.order_id)
            .single();
          if (orderError || !order) throw new Error("Order not found");
          if (order.payment_status === "paid")
            throw new Error("Order is already paid");
          if (Number(transfer.amount) !== Number(order.total)) {
            throw new Error(
              "Transfer amount differs from order total. Partial payments cannot be approved yet.",
            );
          }
          if (transfer.method !== order.payment_method) {
            throw new Error(
              "Transfer method does not match the order payment method",
            );
          }
        }
        const { error } = await db.rpc("verify_manual_transfer", {
          p_actor: admin.id,
          p_transfer: input.id,
          p_status: input.status,
        });
        if (error) throw error;
        details = input;
      } else if (action === "admin-order") {
        const input = z
          .object({
            id: z.uuid(),
            carrier: z.string().max(100).optional(),
            tracking_number: z.string().max(150).optional(),
            staff_notes: z.string().max(5000).optional(),
            status: z.enum([
              "pending_confirmation",
              "confirmed",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
              "returned",
            ]),
          })
          .parse(b);
        const { error } = await commit(input);
        if (error) throw error;
        details = input;
      } else if (action === "admin-inquiry") {
        const input = inquiryUpdateInput.parse(b);
        const { error } = await commit(input);
        if (error) throw error;
        details = input;
      } else
        return NextResponse.json(
          { error: "Unknown operation" },
          { status: 404 },
        );
      revalidatePath("/", "layout");
      return NextResponse.json({ message: "Saved / تم الحفظ" });
    }
    return NextResponse.json({ error: "Unknown operation" }, { status: 404 });
  } catch (error) {
    const objectError =
      error && typeof error === "object"
        ? (error as {
            message?: unknown;
            code?: unknown;
            details?: unknown;
            hint?: unknown;
          })
        : null;
    const message =
      error instanceof Error
        ? error.message
        : typeof objectError?.message === "string"
          ? objectError.message
          : "Request failed";
    const status =
      message === "Unauthorized"
        ? 401
        : message === "Forbidden"
          ? 403
          : message.includes("Too many")
            ? 429
            : error instanceof z.ZodError
              ? 422
              : 400;
    return NextResponse.json(
      {
        error:
          action.startsWith("admin-") &&
          objectError &&
          !(error instanceof Error)
            ? [
                message,
                typeof objectError.details === "string"
                  ? objectError.details
                  : "",
                typeof objectError.hint === "string" ? objectError.hint : "",
                typeof objectError.code === "string"
                  ? `(${objectError.code})`
                  : "",
              ]
                .filter(Boolean)
                .join(" — ")
            : apiError(error, responseLocale, action.startsWith("admin-")),
      },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  }
}

