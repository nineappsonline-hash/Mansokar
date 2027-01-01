import { photoLabel, sameModelParts } from "@/lib/discovery";
import { modelSectionProducts } from "@/lib/db";
import { FitmentExamples } from "@/components/fitment-examples";
import { arabicVehicle, egyptCategories } from "@/lib/egypt-search";
import { orderItemVehicles } from "@/lib/order-item-details";
import { StoreContactLinks } from "@/components/store-contact-links";
import { OrderFeedback } from "@/components/order-feedback";
import { storedOrderFeedback } from "@/lib/native/order-feedback";
import { nativeEnv } from "@/lib/native/client";
import { TrackPrivateOrder } from "@/components/track-private-order";
import { OrderConfirmation } from "@/components/order-confirmation";
import compactProduct from "@/components/product-page.module.css";
import { productCardVehicles } from "@/lib/product-card-vehicles";
import compatibilityStyles from "@/components/product-compatibility.module.css";
import { siteCopy, deliveryWording } from "@/lib/site-copy";
import { ModelSearchContent } from "@/components/model-search-content";
import { modelPartLinks } from "@/lib/model-part-links";
import { modelBuyingEditorial } from "@/lib/model-buying-editorial";
import {
  canonicalPage,
  categoryLandingIndexable,
  listingPageValid,
  eligibleProduct,
  translatedProduct,
} from "@/lib/seo-policy";
import { siteOrigin, indexingApproved } from "@/lib/site-url";
import { Campaigns } from "@/components/campaigns";
import { CarModelPage } from "@/components/car-model-page";
import { ShopCartProHome } from "@/components/shopcartpro-home";
import { ShopCartProCatalogCard } from "@/components/shopcartpro-catalog-card";
import shopcartListing from "@/components/shopcartpro-catalog-card.module.css";
import { Favorites } from "@/components/favorites";
import { ProductText } from "@/components/product-text";
import { SiteMap } from "@/components/site-map";
import {
  publicProduct,
  publicProductSlug,
  carContext,
} from "@/lib/public-product";
import { CatalogCarFilters } from "@/components/catalog-car-filters";
import { CatalogCategoryCarousel } from "@/components/catalog-category-carousel";
import { readApplications, fitmentEvidence } from "@/lib/product-applications";
import { countryOfOrigin } from "@/lib/product-specifications";
import { StoreQuestions } from "@/components/store-questions";
import { searchPages } from "@/lib/seo-pages";
import { cmsTranslatedLocales, vehicleLandingLocales } from "@/lib/seo-inventory";
import { modelCategoryBrowsePaths } from "@/lib/model-category-navigation";
import { brandModelCategoryLinks } from "@/lib/brand-model-category-links";
import { cachedModelCategoryTotals } from "@/lib/model-category-totals";
import { modelCategorySearchCopy } from "@/lib/vehicle-landing-seo";
import { ContactForm } from "@/components/contact-form";
import { coveredBrands, targetModel } from "@/lib/vehicle-coverage";
import { buyingGuides } from "@/lib/buying-guides";
import { relatedGuideSlugsForModels } from "@/lib/guide-related-links";
import { BuyingGuide } from "@/components/buying-guide";
import { InstallmentsGuide } from "@/components/installments-guide";
import { productSearchCopy, productSerpTitle, productStructuredData, recordedPartReferences } from "@/lib/product-seo";
import { compactMetaDescription } from "@/lib/seo-text";
import { currentMerchantShippingDetails } from "@/lib/seo-shipping-data";
import { builtInPolicy } from "@/lib/policy-content";
import { ShippingEstimate } from "@/components/shipping-estimate";
import { ProductCard as Card } from "@/components/product-card";
import { Pagination } from "@/components/pagination";
import { PurchaseButtons } from "@/components/purchase-buttons";

import Image from "next/image";
import { modelPhoto, partArt } from "@/lib/visuals";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Search,
  ShieldCheck,
  Route,
  SlidersHorizontal,
  ChevronDown,
  CarFront,
  Truck,
  RotateCcw,
} from "lucide-react";
import {
  normalize,
  demoFits,
  money,
  fitmentLabel,
  type Locale,
  type Product,
  type Vehicle,
} from "@/lib/catalog";
import {
  deliveryAreas,
  allRows,
  siteMedia,
  publicModelYears,
  catalog,
  catalogBySlug,
  fitment,
  fitmentFlags,
  memberActiveVehicle,
  relatedProductGroups,
  policyPages,
  publishedCmsPage,
  currentUser,
  configured,
  service,
  vehicleCatalog,
  storefrontSettings,
  productImages,
  firstProductImages,
  categoryCatalog,
  categoryImageUrls,
  searchCatalog,
  productContextSearch,
} from "@/lib/db";
import { t, statusLabel } from "@/lib/i18n";
import { availablePayments } from "@/lib/payments";
import { Shell } from "@/components/shell";
import { Cart, Compare } from "@/components/controls";
import {
  ProductActions,
  ProductQuantityProvider,
  Gallery,
  CopyPart,
  MobileBuyBar,
} from "@/components/product-detail-controls";
import { OriginalBadge } from "@/components/original-badge";
import { AuthForm, RequestForm, ApiForm } from "@/components/forms";
import { Checkout } from "@/components/checkout-form";
import { PaymentStatus } from "@/components/payment-status";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ locale: string; path?: string[] }>;
  searchParams: Promise<Record<string, string | undefined>>;
};
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { locale, path = [] } = await params;
  if (locale !== "ar" && locale !== "en") notFound();
  const slug = path.join("/");
  const filters = await searchParams;
  const accountPage =
    /^(cart|checkout|account|garage|favorites|compare|track-order|order)(\/|$)/.test(
      slug,
    );
  const privatePage =
    accountPage ||
    Object.keys(filters).some((k) =>
      [
        "q",
        "vehicle",
        "category",
        "manufacturer",
        "type",
        "min",
        "max",
        "sort",
        "make",
        "model",
        "year",
      ].includes(k),
    );
  const rawProductMeta =
    path[0] === "products" && path.length === 2
      ? ((await catalogBySlug(path[1]))[0] ?? null)
      : null;
  if (path[0] === "products" && path.length === 2 && !rawProductMeta)
    notFound();
  // Both public reads depend only on the SKU, not each other or fitment.
  const [metadataVehicles, productMedia] = rawProductMeta
    ? await Promise.all([
        vehicleCatalog(),
        rawProductMeta.demo ? Promise.resolve([]) : productImages(rawProductMeta.id).catch(() => []),
      ])
    : [undefined, []];
  let productMeta = rawProductMeta
    ? publicProduct(rawProductMeta, undefined, false, metadataVehicles)
    : null;
  let yearKeywords: string[] = [];
  if (rawProductMeta && filters.make && filters.model) {
    const { models, brands } = metadataVehicles!;
    const context = carContext(
      { make: filters.make, model: filters.model, year: filters.year },
      models,
      brands,
    );
    if (context) {
      const matching = configured()
        ? await productContextSearch(
            rawProductMeta.partNumber, context.make, context.model, context.year,
          )
        : null;
      productMeta = publicProduct(
        rawProductMeta,
        context,
        matching?.products.some((p) => p.id === rawProductMeta.id),
        metadataVehicles,
      );
      const application = readApplications(rawProductMeta.specs).find(
        (a) => a.model_id === context.modelId,
      );
      if (
        application &&
        (!context.year || !application.years.length || application.years.includes(context.year))
      ) {
        yearKeywords = context.year
          ? [context.name[locale === "ar" ? "ar" : "en"]]
          : application.years.map(
              (year) =>
                `${context.name[locale === "ar" ? "ar" : "en"]} ${year}`,
            );
      }
    }
  }
  const productCopy = productMeta
    ? productSearchCopy(productMeta, locale === "ar" ? "ar" : "en")
    : null;
  let catalogHasInventory = true;
  let validListingPage = true;
  let modelHasInventory = true;
  let duplicateModelCategoryLanding = false;
  let categoryHasInventory = true;
  let categoryPageLocales: Locale[] | undefined;
  let modelPageLocales: Locale[] | undefined;
  let cmsPageLocales: Locale[] | undefined;
  let pageMeta: {
    title?: Record<string, string>;
    description?: Record<string, string>;
  } | null = null;
  if (configured() && !productMeta) {
    if (slug === "catalog" && !privatePage) {
      const catalogResult = await searchCatalog({ size: 1 });
      catalogHasInventory = catalogResult.total > 0;
      validListingPage = listingPageValid(filters.page, catalogResult.total);
    } else if (path[0] === "categories" && path[1]) {
      const { data } = await service()
        .from("categories")
        .select("name,description,seo")
        .eq("slug", path[1])
        .maybeSingle();
      if (data) {
        const categoryResult = await searchCatalog({ category: path[1], size: 1 });
        categoryHasInventory = categoryResult.total > 0;
        validListingPage = listingPageValid(filters.page, categoryResult.total);
        categoryPageLocales = (["ar", "en"] as const).filter((lang) =>
          categoryLandingIndexable(categoryResult.total, data.name, lang),
        );
        pageMeta = {
          title: {
            ar: data.seo?.title?.ar || data.name.ar,
            en: data.seo?.title?.en || data.name.en,
          },
          description: data.seo?.description ?? data.description,
        };
        const section = egyptCategories[path[1]];
        if (section && !data.seo?.manual) {
          const [ar, description, en] = section;
          pageMeta = {
            title: { ar: ar + " في مصر", en: en + " in Egypt" },
            description: { ar: description, en: `Compare prices for ${en.toLowerCase()} in Egypt. Match the part number to your vehicle model, year and engine before ordering.` },
          };
        }
      } else {
        categoryHasInventory = false;
      }
    } else if (!privatePage) {
      const data = await publishedCmsPage(slug);
      if (data) {
        cmsPageLocales = cmsTranslatedLocales(data.title);
        pageMeta = {
          title: {
            ar: deliveryWording(data.seo?.title?.ar || data.title.ar || "", "ar"),
            en: deliveryWording(data.seo?.title?.en || data.title.en || "", "en"),
          },
          description: data.seo?.description ? {ar: deliveryWording(data.seo.description.ar || "", "ar"), en: deliveryWording(data.seo.description.en || "", "en")} : undefined,
        };
      }
    }
  }
  if (path[0] === "brands" && path[1] && !pageMeta) {
    const { brands: storedBrands, models } = await vehicleCatalog();
    const brands = coveredBrands(storedBrands);
    const brand = brands.find((b) => b.slug === path[1]);
    const model = models.find((m) => m.brand === path[1] && m.slug === path[2]);
    const categoryForModel = path[3]
      ? (await categoryCatalog()).find((category) => category.slug === path[3])
      : undefined;
    if (path[2] && model && brand) {
      modelPageLocales = vehicleLandingLocales(
        { ar: brand.ar, en: brand.name },
        model.name,
      ).filter((lang) =>
        !categoryForModel ||
        translatedProduct({ name: categoryForModel.name }, lang),
      );
    }
    if (!brand || (path[2] && !model) || path.length > 4 ||
        (path.length === 4 && !categoryForModel)) notFound();
    if (brand && (!path[2] || model)) {
      if (!path[2] && configured())
        modelHasInventory =
          (await searchCatalog({ make: brand.slug, size: 1 })).total > 0;
      if (path[2] && configured()) {
        // Model-category metadata needs both totals, but neither depends on
        // the other. Run the bounded queries concurrently instead of serially.
        const selectedSearch = searchCatalog({
          make: brand.slug,
          model: path[2],
          category: categoryForModel?.slug,
          size: 1,
        });
        const [selected, allModel] = await Promise.all([
          selectedSearch,
          categoryForModel
            ? searchCatalog({ make: brand.slug, model: path[2], size: 1 })
            : selectedSearch,
        ]);
        modelHasInventory = selected.total > 0;
        validListingPage = listingPageValid(filters.page, selected.total);
        if (categoryForModel && modelHasInventory) {
          // If selecting a category does not narrow the inventory, the
          // parent model landing is the preferred search page.
          duplicateModelCategoryLanding = allModel.total === selected.total;
        }
      }
      const target = targetModel(brand.slug, path[2]);
      const nameAr =
        brand.ar +
        (path[2] ? " " + (target?.name.ar ?? model?.name.ar ?? path[2]) : "");
      const nameEn =
        brand.name +
        (path[2] ? " " + (target?.name.en ?? model?.name.en ?? path[2]) : "");
      const arCategoryCopy = categoryForModel
        ? modelCategorySearchCopy({
            locale: "ar",
            make: brand.ar,
            model: target?.name.ar ?? model?.name.ar ?? path[2] ?? "",
            category: categoryForModel.name.ar,
          })
        : null;
      const enCategoryCopy = categoryForModel
        ? modelCategorySearchCopy({
            locale: "en",
            make: brand.name,
            model: model?.name.en ?? target?.name.en ?? path[2] ?? "",
            category: categoryForModel.name.en,
          })
        : null;
      const focusedEditorial = path[2] && !categoryForModel
        ? modelBuyingEditorial(brand.slug, path[2])
        : undefined;
      pageMeta = {
        title: {
          ar: arCategoryCopy?.title ??
            (brand.slug === "mg" && path[2] === "zs" ? "قطع غيار MG ZS وأسعارها في مصر" : undefined) ??
            (focusedEditorial
              ? `قطع غيار ${nameAr} وأسعارها في مصر`
              : "قطع غيار " + nameAr + " في مصر"),
          en: enCategoryCopy?.title ??
            (focusedEditorial
              ? `${nameEn} spare parts & prices in Egypt`
              : nameEn + " spare parts in Egypt"),
        },
        description: {
          ar: arCategoryCopy?.description ??
            focusedEditorial?.intro.ar.split(/[.؛]/)[0].concat(".") ??
            (brand.slug === "mg"
              ? `قارن أسعار قطع غيار ${nameAr} في مصر. دور برقم القطعة أو موديل MG${model ? " " + model.name.en : ""} وراجع سنة الصنع ونوع الموتور قبل الطلب.`
              : `قارن أسعار قطع غيار ${nameAr} في مصر بالجنيه. دور برقم القطعة وراجع سنة الصنع ونوع الموتور وماركة القطعة قبل الطلب.`),
          en: enCategoryCopy?.description ??
            focusedEditorial?.intro.en.split(". ")[0].replace(/\.?$/, ".") ??
            "Browse " + nameEn + " spare parts in Egypt. Compare EGP prices and part numbers. Check model year and engine before ordering.",
        },
      };    }
  }
  const guide =
    path[0] === "guides" && path.length === 2
      ? buyingGuides.find((g) => g.slug === path[1])
      : undefined;
  if (!pageMeta && guide)
    pageMeta = { title: guide.title, description: guide.description };
  if (!pageMeta && slug === "site-map")
    pageMeta = {
      title: {
        ar: "خريطة الموقع: العربيات والمنتجات وأدلة الشراء",
        en: "Site map: vehicles, products and buying guides",
      },
      description: {
        ar: "تصفح روابط صفحات الماركات والموديلات وقطع الغيار والأدلة المنشورة بالعربية والإنجليزية.",
        en: "Browse direct links to vehicle brands, models, spare parts and published buying guides in Arabic and English.",
      },
    };
  const policyMeta = builtInPolicy(path[1]);
  if (!pageMeta && path[0] === "policies" && path.length === 2 && policyMeta)
    pageMeta = {
      title: policyMeta.title,
      description: policyMeta.description,
    };
  if (!pageMeta && slug === "faq")
    pageMeta = {
      title: {
        ar: "أسئلة عن شراء قطع الغيار والشحن والضمان",
        en: "Spare-parts buying, shipping and warranty questions",
      },
      description: {
        ar: "إجابات عن توافق قطع الغيار والأسعار بالجنيه والشحن العادي والسريع والضمان وطلب التواصل.",
        en: "Answers about parts compatibility, EGP prices, normal and express delivery, warranty and callback requests.",
      },
    };
  if (!pageMeta && slug === "contact")
    pageMeta = {
      title: {
        ar: "تواصل معنا للشحن والاسترجاع والضمان",
        en: "Contact us about shipping, returns and warranty",
      },
      description: {
        ar: "سيب رقم موبايلك واستفسارك عن الشحن أو الاسترجاع أو ضمان قطع الغيار، وسيتواصل معك فريق المتجر.",
        en: "Leave your mobile number and inquiry about delivery, returns or spare-part warranty for the store team to contact you.",
      },
    };
  if (!pageMeta && slug === "guides")
    pageMeta = {
      title: {
        ar: "أدلة شراء قطع غيار العربيات في مصر",
        en: "Car spare-parts buying guides in Egypt",
      },
      description: {
        ar: "اعرف إزاي تطابق رقم القطعة وتراجع التوافق وماركة القطعة وبلد المنشأ وتقارن الأسعار قبل الشراء.",
        en: "Learn how to check part numbers, compatibility, item brand and country of origin, and compare prices before buying.",
      },
    };
  // An editorial guide has a verified title longer than the SERP budget.
  // Adjust its search headline only; retain the authored H1 and guide text.
  if (slug === "guides/peugeot-2008-3008-parts-check" && pageMeta) {
    pageMeta = {
      ...pageMeta,
      title: {
        ar: "قطع غيار بيجو 2008 و3008: دليل اختيار القطعة",
        en: "Peugeot 2008 and 3008 parts: fitment guide",
      },
    };
  }
  // Independent HTML sitemap pages have different link sets and canonicals.
  // Give each paginated page its own search metadata rather than duplicating page 1.
  const sitemapPage = slug === "site-map" ? Number(filters.page) : 1;
  if (slug === "site-map" && Number.isSafeInteger(sitemapPage) && sitemapPage > 1 && sitemapPage <= 10000 && pageMeta) {
    pageMeta = {
      ...pageMeta,
      title: {
        ar: `${pageMeta.title?.ar} – صفحة ${sitemapPage}`,
        en: `${pageMeta.title?.en} – Page ${sitemapPage}`,
      },
      description: {
        ar: `روابط خريطة موقع موبِك – الصفحة ${sitemapPage}. تصفح قطع الغيار وصفحات الماركات والموديلات وأدلة الشراء باللغة العربية.`,
        en: `MOPC site map page ${sitemapPage}: browse links to spare parts, vehicle makes and models, and buying guides in English.`,
      },
    };
  }
  if (!pageMeta && slug === "catalog")
    pageMeta = {
      title: { ar: "كتالوج قطع غيار السيارات وأسعارها في مصر", en: "Car spare parts catalog and prices in Egypt" },
      description: {
        ar: "تصفح قطع غيار السيارات في مصر حسب الماركة والموديل والقسم. قارن الأسعار بالجنيه وراجع توافق القطعة مع عربيتك قبل الشراء.",
        en: "Browse the MOPC car spare parts catalog in Egypt by make, model and category. Compare prices in EGP and check fitment before ordering.",
      },
    };
  if (!pageMeta && slug === "about")
    pageMeta = {
      title: { ar: "عن متجر موبِك لقطع غيار السيارات", en: "About MOPC car spare parts" },
      description: {
        ar: "تعرف على متجر موبِك لقطع غيار السيارات في مصر، وإزاي تبحث برقم القطعة أو موديل العربية وتراجع التوافق قبل الطلب.",
        en: "Learn about MOPC car spare parts in Egypt and how to search by part number or vehicle model and check compatibility before ordering.",
      },
    };
  if (!pageMeta && slug === "offers")
    pageMeta = {
      title: { ar: "عروض قطع غيار السيارات في مصر", en: "Car spare parts offers in Egypt" },
      description: {
        ar: "شوف العروض الحالية على قطع غيار السيارات في موبِك، وقارن السعر وماركة القطعة وتوافقها مع عربيتك قبل الطلب.",
        en: "Browse current spare parts offers at MOPC Egypt. Compare prices, manufacturers and verified vehicle fitment before ordering.",
      },
    };
  if (!pageMeta && slug === "request-part")
    pageMeta = {
      title: { ar: "اطلب مساعدة في تحديد قطعة غيار عربيتك", en: "Request help finding a car spare part" },
      description: {
        ar: "مش لاقي قطعة الغيار المناسبة؟ ابعت بيانات عربيتك ورقم القطعة إن وجد لفريق موبِك لمراجعة التوافق قبل الطلب.",
        en: "Can't find a spare part? Send your vehicle details and any recorded part number to MOPC for a compatibility review before ordering.",
      },
    };
  const l: Locale = locale === "ar" ? "ar" : "en";
  const labels = t(l);
  const routeTitles: Record<string, string> = {
    installments:
      l === "ar"
        ? "تقسيط قطع غيار السيارات في مصر: الطرق والشروط"
        : "Car parts installments in Egypt: options and terms",
    catalog: labels.catalog,
    offers: labels.offers,
    cart: labels.cart,
    checkout: labels.checkout,
    account: labels.account,
    garage: labels.garage,
    compare: labels.compare,
    "request-part": labels.request,
    guides: labels.guides,
    faq: l === "ar" ? "أسئلة شائعة" : "Frequently asked questions",
    about: l === "ar" ? "عن المتجر" : "About",
    contact: l === "ar" ? "تواصل معنا" : "Contact",
    "track-order": l === "ar" ? "تتبع الطلب" : "Track your order",
    favorites: l === "ar" ? "المفضلة" : "Favorites",
  };
  const listingPage = Number(filters.page);
  const cleanPagination = validListingPage && !privatePage && listingPage > 1 &&
    (slug === "catalog" || (path[0] === "categories" && path.length === 2) ||
      (path[0] === "brands" && path.length >= 3));
  if (cleanPagination && pageMeta?.title) {
    pageMeta = {
      ...pageMeta,
      title: {
        ar: `${pageMeta.title.ar} – صفحة ${listingPage}`,
        en: `${pageMeta.title.en} – Page ${listingPage}`,
      },
    };
  }
  const canonicalFilters = validListingPage ? filters : { ...filters, page: undefined };
  const settings = await storefrontSettings();
  const identity = siteCopy[l];
  const siteName = settings.storeName?.[l] || identity.name;
  const homeTitle = `${identity.heading} | ${siteName}`;
  const productHeadline = productCopy && rawProductMeta
    ? productSerpTitle(productCopy.title, siteName, Boolean(rawProductMeta.seo?.manual))
    : null;
  // Fallback only when the CMS/category record has no meaningful description.
  const fallbackDescription =
    slug === "policies/privacy"
      ? l === "ar"
        ? "اعرف كيفية استخدام بياناتك وطلباتك ومعلومات التواصل في متجر موبِك، وحقوقك في مراجعة بيانات الحساب وطلب حذفها."
        : "Learn how MOPC handles your account, order and contact information, including your rights to access or request deletion of your data."
      : slug === "policies/terms"
        ? l === "ar"
          ? "اقرأ شروط استخدام متجر موبِك، وإتمام الطلبات والدفع والشحن والاستبدال والاسترجاع قبل شراء قطع الغيار."
          : "Read the terms for using MOPC, placing orders, payments, delivery, returns and exchanges before buying car parts."
        : path[0] === "categories" && path[1]
          ? l === "ar"
            ? `تسوق ${pageMeta?.title?.ar || "قطع غيار السيارات"} في مصر من موبِك. راجع رقم القطعة وماركتها وتوافقها مع موديل عربيتك قبل الطلب.`
            : `Browse ${pageMeta?.title?.en || "car spare parts"} at MOPC Egypt. Check part numbers, brands and vehicle compatibility before ordering.`
          : ({
              about: {
                ar: "تعرف على متجر موبِك لقطع غيار السيارات في مصر، وإزاي تبحث برقم القطعة وموديل العربية وتراجع التوافق قبل الشراء.",
                en: "Learn about MOPC car spare parts in Egypt, searching by part number or model and checking compatibility before ordering.",
              },
              offers: {
                ar: "تصفح عروض قطع غيار السيارات الحالية في موبِك، وقارن الأسعار وماركات القطع وتوافقها مع موديل عربيتك قبل الطلب.",
                en: "Browse current spare-parts offers at MOPC Egypt, comparing prices, manufacturers and verified vehicle fitment.",
              },
              "request-part": {
                ar: "مش لاقي قطعة الغيار المناسبة؟ ابعت بيانات عربيتك ورقم القطعة لو موجود لموبِك لمراجعة التوافق قبل الطلب.",
                en: "Can't find a spare part? Send your vehicle details and known part reference to MOPC for a fitment review.",
              },
            } as Record<string, { ar: string; en: string }>)[slug]?.[l];
  // Shorten search snippets only: keep the full product/CMS copy visible.
  const metaDescription =
    productCopy?.description?.trim() ||
    (slug === "installments"
      ? l === "ar"
        ? "دليل تقسيط قطع الغيار في مصر بالكريدت كارد وشركات التمويل، وشروط الأهلية والتكلفة وتوافر الدفع في المتجر."
        : "A guide to credit cards, spare-parts installments in Egypt, eligibility, total costs and store payment availability."
      : undefined) ||
    pageMeta?.description?.[l]?.trim() ||
    fallbackDescription ||
    (!slug ? identity.description : undefined);
  return {
    keywords: productMeta
      ? [
          productMeta.name[l],
          productMeta.manufacturer,
          ...(/^MOPC-MS-/i.test(productMeta.partNumber) ? [] : [productMeta.partNumber]),
          ...(l === "ar" ? [`سعر ${productMeta.name.ar} في مصر`] : []),
          ...yearKeywords,
        ]
      : privatePage ? undefined : [pageMeta?.title?.[l] || routeTitles[slug] || identity.heading],
    description: compactMetaDescription(metaDescription),
    title:
      productHeadline
        ? { absolute: productHeadline }
        : pageMeta?.title?.[locale] ??
      (slug
        ? (routeTitles[slug] ?? slug.split("/").at(-1)?.replaceAll("-", " "))
        : { absolute: homeTitle }),
    ...(productMeta && productCopy
      ? {
          openGraph: {
            type: "website",
            title: productHeadline ?? productCopy.title,
            description: productCopy.description,
            url: `/${l}/products/${productMeta.slug}`,
            locale: l === "ar" ? "ar_EG" : "en_EG",
            images: productMedia.map((m) => ({ url: m.url, alt: photoLabel(productMeta, l, m.alt?.[l]) })),
          },
          twitter: {
            card: productMedia.length ? "summary_large_image" : "summary",
            title: productHeadline ?? productCopy.title,
            description: productCopy.description,
            images: productMedia.map((m) => m.url),
          },
        }
      : !slug
        ? {
            openGraph: {
              type: "website",
              siteName,
              title: homeTitle,
              description: identity.description,
              url: `/${l}`,
              locale: l === "ar" ? "ar_EG" : "en_EG",
              images: [{ url: "/images/mopc/logo.png", alt: "MOPC · موبِك" }],
            },
            twitter: {
              card: "summary",
              title: homeTitle,
              description: identity.description,
              images: ["/images/mopc/logo.png"],
            },
          }
        : {
            openGraph: {
              type: "website",
              siteName,
              title: pageMeta?.title?.[l] ?? routeTitles[slug] ?? siteName,
              description: metaDescription ?? identity.description,
              url: canonicalPage(duplicateModelCategoryLanding ? `/${l}/brands/${path[1]}/${path[2]}` : `/${l}/${slug}`, canonicalFilters),
              locale: l === "ar" ? "ar_EG" : "en_EG",
              images: [{ url: "/images/mopc/logo.png", alt: "MOPC · موبِك" }],
            },
            twitter: {
              card: "summary",
              title: pageMeta?.title?.[l] ?? routeTitles[slug] ?? siteName,
              description: metaDescription ?? identity.description,
              images: ["/images/mopc/logo.png"],
            },
          }),
    alternates: {
      canonical: canonicalPage(
        productMeta
          ? `/${l}/products/${productMeta.slug}`
          : duplicateModelCategoryLanding
            ? `/${l}/brands/${path[1]}/${path[2]}`
            : slug
              ? `/${l}/${slug}`
              : `/${l}`,
        canonicalFilters,
      ),
      languages: Object.fromEntries(
        (["ar", "en"] as const)
          .filter(
            (lang) =>
              (!rawProductMeta || translatedProduct(rawProductMeta, lang)) &&
              (!modelPageLocales || modelPageLocales.includes(lang)) &&
              (!categoryPageLocales || categoryPageLocales.includes(lang)) &&
              (!cmsPageLocales || cmsPageLocales.includes(lang)),
          )
          .map((lang) => [
            `${lang}-EG`,
            canonicalPage(
              productMeta
                ? `/${lang}/products/${productMeta.slug}`
                : duplicateModelCategoryLanding
                  ? `/${lang}/brands/${path[1]}/${path[2]}`
                  : slug
                    ? `/${lang}/${slug}`
                    : `/${lang}`,
              canonicalFilters,
            ),
          ]),
      ),
    },
    robots: {
      index:
        indexingApproved() &&
        !privatePage &&
        catalogHasInventory &&
        validListingPage &&
        configured() &&
        !productMeta?.demo &&
        modelHasInventory &&
        categoryHasInventory &&
        (!categoryPageLocales || categoryPageLocales.includes(l)) &&
        (!cmsPageLocales || cmsPageLocales.includes(l)) &&
        (!modelPageLocales || modelPageLocales.includes(l)) &&
        (!rawProductMeta || eligibleProduct(rawProductMeta, l)) &&
        (!["about", "contact", "faq", "guides", "policies"].includes(path[0]) ||
          Boolean(pageMeta)),
      follow: !accountPage,
      googleBot: {
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}
export default async function Page({ params, searchParams }: Props) {
  const { locale: raw, path = [] } = await params;
  if (raw !== "ar" && raw !== "en") notFound();
  const locale = raw as Locale,
    w = t(locale),
    rawQuery = await searchParams,
    q = { ...rawQuery },
    route = path.join("/");
  // Start the published SKU lookup before waiting for public vehicle/category
  // catalogs and the visitor's selected car. React cache shares this lookup
  // with metadata and root 404 validation for this request.
  const productLookupPromise = path[0] === "products" && path.length === 2
    ? catalogBySlug(path[1])
    : Promise.resolve([] as Product[]);
  // Public CMS lookups for guides and policies can run beside catalog work.
  // Keep metadata and page reads deduplicated without stale cross-request copies.
  const publicCmsPromise =
    ["about", "contact", "faq", "guides", "policies"].includes(path[0])
      ? publishedCmsPage(route)
      : Promise.resolve(null);
  // Start vehicle selection independently of public catalog queries.
  // The member lookup remains request-bound and is never shared-cached.
  const selectedIdPromise = (async () =>
    q.vehicle ??
    (["make", "model", "year"].some((key) => Object.hasOwn(q, key))
      ? undefined
      : ((await cookies()).get("vehicle")?.value ??
        (await memberActiveVehicle()))))();
  // Public product detail work can start as soon as the SKU lookup resolves,
  // independently of vehicle/category catalog and layout requests. Preserve
  // request-bound selected-car fitments and never share private data in cache.
  const productDetailsPromise = path[0] === "products"
    ? productLookupPromise.then((found) => {
        const raw = found[0];
        if (!raw) return null;
        return Promise.all([
          productImages(raw.id).catch(() => []),
          deliveryAreas(),
          policyPages(
            raw.policy_refs?.length
              ? raw.policy_refs
              : ["policies/shipping", "policies/returns", "policies/warranty"],
          ),
          selectedIdPromise.then((selectedId) => relatedProductGroups(raw.id, selectedId)),
          raw.orderable
            ? currentMerchantShippingDetails().catch(() => [])
            : Promise.resolve([]),
        ] as const);
      })
    : null;
  const familyPromise = path[0] === "products"
    ? productLookupPromise.then((found) =>
        found[0] ? catalog({ family: found[0].family, limit: 12 }) : [])
    : Promise.resolve([] as Product[]);
  // Start site identity fetches immediately. Shell consumes the same promise
  // later instead of waiting until the content has finished loading.
  const shellDataPromise = Promise.all([
    storefrontSettings(),
    siteMedia(["logo"]),
  ]);
  // Informational routes do not render category cards or breadcrumbs;
  // avoid loading that catalog before their article content.
  const informationalPage = ["guides", "policies", "faq", "contact", "about", "installments", "site-map"].includes(path[0]);
  const [vehicleData, categories] = await Promise.all([
    vehicleCatalog(),
    informationalPage ? Promise.resolve([] as Awaited<ReturnType<typeof categoryCatalog>>) : categoryCatalog(),
  ]);
  const {
    brands: storedBrands,
    vehicles,
    models: vehicleModels,
  } = vehicleData;
  const brands = coveredBrands(storedBrands);
  const modelListing = path[0] === "brands" && (path.length === 3 || path.length === 4);
  const listingBrand = modelListing
    ? brands.find((b) => b.slug === path[1])
    : undefined;
  const listingModel = modelListing
    ? vehicleModels.find((m) => m.brand === path[1] && m.slug === path[2])
    : undefined;
  if (modelListing) {
    if (!listingBrand || !listingModel) notFound();
    q.make = listingBrand.slug;
    q.model = listingModel.slug;
    if (path.length === 4) {
      if (!path[3] || !categories.some((item) => item.slug === path[3])) notFound();
      q.category = path[3];
    }
  }
  // The approved homepage uses bundled hero art and make logos; only uploaded
  // brand logos are used as fallbacks. Don't fetch discarded slideshow/media.
  const home = !route;
  const brandLanding = path[0] === "brands" && path.length === 2;
  const mediaSlots = home
    ? brands.filter(b => !["chevrolet", "opel", "peugeot", "mg", "citroen"].includes(b.slug))
      .map(b => `brand-${b.slug}-logo`)
    : brandLanding
      ? [
          `brand-${path[1]}-logo`,
          ...(brands.find((b) => b.slug === path[1])?.models.map(
            (model) => `model-${path[1]}-${model}`,
          ) ?? []),
        ]
      : [];
  // Start public inventory/year reads alongside media and the selected-car
  // lookup. The price and vehicle-specific offers retain live semantics.
  const homeDataPromise = !route ? publicModelYears() : null;
  const homeProductsPromise = !route ? catalog({ limit: 10 }) : Promise.resolve([] as Product[]);
  const brandingPromise = siteMedia(mediaSlots);
  const categoryImagesPromise = home || path[0] === "categories" || modelListing || route === "catalog"
    ? categoryImageUrls(categories) : Promise.resolve({} as Awaited<ReturnType<typeof categoryImageUrls>>);
  const selectedId = await selectedIdPromise;
  const vehicle = vehicles.find((v) => v.id === selectedId);
  const isCatalog =
    modelListing ||
    route === "catalog" ||
    route === "offers" ||
    path[0] === "categories";
  // Model landing SEO links need a wider verified pool than the 12 cards
  // rendered on page one. Keep the UI's pagination unchanged; query only on
  // unfiltered first-page model landings, and fall back to visible cards.
  const modelSeoCandidatesPromise =
    configured() && modelListing && listingBrand && listingModel &&
    path.length === 3 && Number(q.page || 1) === 1 &&
    !q.q && !q.year && !q.manufacturer && !q.type &&
    !q.min && !q.max && !q.vehicle && !q.sort
      ? searchCatalog({
          make: listingBrand.slug,
          model: listingModel.slug,
          size: 96,
          page: 1,
        }).then((result) =>
          result.products.filter((product) =>
            readApplications(product.specs).some((application) =>
              application.model_id === listingModel.id,
            ),
          ),
        ).catch(() => [] as Product[])
      : Promise.resolve([] as Product[]);
  const serverResults =
    configured() && isCatalog
      ? await searchCatalog({
          query: q.q,
          make: q.make,
          model: q.model,
          year: q.year ? Number(q.year) || 0 : undefined,
          vehicle: vehicle?.id,
          category: path[0] === "categories" ? path[1] : q.category,
          manufacturer: q.manufacturer,
          type: q.type,
          offers: route === "offers",
          sort: q.sort,
          page: Number(q.page),
        })
      : null;
  // Homepage offers and regular inventory are independent; fetch both
  // alongside the product lookup instead of serializing database requests.
  const [primary, homeOffers, homeProducts] = await Promise.all([
    productLookupPromise,
    !route
      ? configured()
        ? searchCatalog({ offers: true, vehicle: vehicle?.id, size: 4 })
            .then((result) => result.products)
        : catalog().then((items) => items.filter((p) => p.sale !== null))
      : Promise.resolve([] as Product[]),
    homeProductsPromise,
  ]);
  // Detail and related-family queries were started as soon as the SKU
  // lookup began, before waiting on the vehicle/category/site-shell data.
  // Resolve the already-running family lookup only when constructing cards.
  const [family, branding, categoryImages] = await Promise.all([familyPromise, brandingPromise, categoryImagesPromise]);
  const products =
    serverResults?.products ??
    (primary.length
      ? [...new Map([...primary, ...family].map((p) => [p.id, p])).values()]
      : !route
        ? [...new Map([...homeProducts, ...homeOffers].map((p) => [p.id, p])).values()]
        : isCatalog
          ? await catalog()
          : []);
  // Include offer-only products so their car-fitment indicators resolve correctly.
  const productIds = [...new Set([...products, ...homeOffers].map((p) => p.id))];
  // A catalog page renders multiple cards. Fetch their covers in one bounded
  // query instead of issuing one image request for every card.
  const [flags, catalogCovers] = await Promise.all([
    fitmentFlags(productIds, vehicle?.id),
    isCatalog
      ? firstProductImages(productIds).catch(() => null)
      : Promise.resolve(null),
  ]);
  const browsingContext = carContext(
    {
      make: q.make ?? vehicle?.brand,
      model: q.model ?? vehicle?.model,
      year: q.year ?? vehicle?.year,
    },
    vehicleModels,
    brands,
  );
  const cards = (
    items: Product[],
    covers: Awaited<ReturnType<typeof firstProductImages>> | null = catalogCovers,
  ) => (
    <div className={`${shopcartListing.grid} shopcartpro-listing-grid`}>
      {items.map((p) => (
        <div key={p.id}>
          <ShopCartProCatalogCard
            product={p}
            carCatalog={{ brands, models: vehicleModels }}
            cover={covers?.[p.id]}
            locale={locale}
            headingLevel={isCatalog ? 2 : 3}
            vehicle={vehicle}
            confirmed={flags[p.id]}
            context={browsingContext}
            contextMatched={Boolean(serverResults && q.make && q.model)}
          />
        </div>
      ))}
    </div>
  );
  let content: React.ReactNode;
  if (!route) {
    const registeredYears = await homeDataPromise!;
    // Group year records once; avoid rescanning every vehicle and year for
    // each model when building the homepage's car selector.
    const yearsByModelId = new Map<string, Set<number>>();
    const yearsByModelSlug = new Map<string, Set<number>>();
    for (const row of registeredYears) {
      const years = yearsByModelId.get(row.model_id) ?? new Set<number>();
      years.add(row.year);
      yearsByModelId.set(row.model_id, years);
    }
    for (const currentVehicle of vehicles) {
      const key = `${currentVehicle.brand}/${currentVehicle.model}`;
      const years = yearsByModelSlug.get(key) ?? new Set<number>();
      years.add(currentVehicle.year);
      yearsByModelSlug.set(key, years);
    }
    content = (
      <ShopCartProHome
        locale={locale}
        vehicle={vehicle}
        fitments={flags}
        products={products}
        offers={homeOffers}
        categories={categories.map(category=>({
          slug: category.slug,
          name: category.name,
          image: categoryImages[category.slug]?.url,
        }))}
        brands={brands.map(b=>({
          ...b,
          logo: branding[`brand-${b.slug}-logo`]?.url,
        }))}
        models={vehicleModels.map(m=>({
          ...m,
          years: [...new Set([
            ...(yearsByModelId.get(m.id) ?? []),
            ...(yearsByModelSlug.get(`${m.brand}/${m.slug}`) ?? []),
          ])],
        }))}
      />
    );
  } else if (path[0] === "brands" && path.length <= 2) {
    const brand = brands.find((b) => b.slug === path[1]);
    if (!brand) notFound();
    if (path.length === 2) {
      const models = brand.models;
      const inventoryCounts = configured()
        ? await Promise.all(models.map(async (slug) => {
            try {
              const counts = await cachedModelCategoryTotals(
                brand.slug, slug, categories.map((c) => c.slug),
              );
              return [slug, counts] as const;
            } catch {
              // Missing inventory stats must never be shown as zero.
              return [slug, undefined] as const;
            }
          }))
        : [];
      const modelInventory = new Map(inventoryCounts);
      const publishedModelLinks = brandModelCategoryLinks({
        locale,
        make: brand.slug,
        makeName: { ar: brand.ar, en: brand.name },
        models: models.map((slug) => ({
          slug,
          name: vehicleModels.find(
            (m) => m.brand === brand.slug && m.slug === slug,
          )?.name ?? targetModel(brand.slug, slug)?.name ?? { ar: slug, en: slug },
        })),
        categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
        inventory: new Map(inventoryCounts.filter(
          (entry): entry is readonly [string, NonNullable<(typeof entry)[1]>] =>
            entry[1] !== undefined,
        )),
      });
      const modelYears = configured()
        ? await allRows<{ model_id: string; year: number }>(
            "vehicle_model_years",
            "model_id,year,vehicle_models!inner(brand)",
            { "vehicle_models.brand": brand.slug },
          )
        : [];
      content = (
        <CarModelPage
          locale={locale}
          brand={brand}
          query={q.q}
          sort={q.sort}
          logo={branding[`brand-${brand.slug}-logo`]?.url}
          catalogLinks={publishedModelLinks}
          models={models.map((slug) => {
            const model = vehicleModels.find(
              (m) => m.brand === brand.slug && m.slug === slug,
            );
            return {
              slug,
              publishedProductCount: modelInventory.get(slug)?.modelTotal,
              name: model?.name ??
                targetModel(brand.slug, slug)?.name ?? { ar: slug, en: slug },
              photo:
                branding[`model-${brand.slug}-${slug}`]?.url ??
                model?.image ??
                modelPhoto(`${brand.slug}-${slug}`),
              years: [
                ...new Set([
                  ...modelYears
                    .filter((y) => y.model_id === model?.id)
                    .map((y) => y.year),
                  ...vehicles
                    .filter((v) => v.brand === brand.slug && v.model === slug)
                    .map((v) => v.year),
                ]),
              ],
            };
          })}
        />
      );
    }
  } else if (isCatalog) {
    if (path[0] === "categories" && !categories.some((c) => c.slug === path[1]))
      notFound();
    const category = path[0] === "categories" ? path[1] : q.category;
    const currentCategory =
      path[0] === "categories" || (modelListing && path.length === 4)
        ? categories.find((c) => c.slug === category)
        : undefined;
    let filtered = products.filter(
      (p) =>
        (!category || Boolean(serverResults) || p.category === category) &&
        (Boolean(serverResults) ||
          (!q.make && !q.model && !q.year) ||
          readApplications(p.specs).some((a) => {
            const m = vehicleModels.find((m) => m.id === a.model_id);
            return (
              m &&
              (!q.make || m.brand === q.make) &&
              (!q.model || m.slug === q.model) &&
              (!q.year || !a.years.length || a.years.includes(Number(q.year)))
            );
          }) ||
          vehicles.some(
            (v) =>
              (!q.make || v.brand === q.make) &&
              (!q.model || v.model === q.model) &&
              (!q.year || v.year === Number(q.year)) &&
              demoFits(p.id, v.id),
          )) &&
        (!q.manufacturer || p.manufacturer === q.manufacturer) &&
        (!q.type || p.type === q.type) &&
        (Boolean(serverResults) || !q.q ||
          normalize(
            `${p.name.en} ${p.name.ar} ${p.partNumber} ${p.sku}`,
          ).includes(normalize(q.q))) &&
        (route !== "offers" || p.sale !== null) &&
        (!vehicle || flags[p.id]),
    );
    if (q.sort === "newest" && !serverResults) filtered.reverse();
    if (q.sort === "price-asc")
      filtered.sort((a, b) => (a.sale ?? a.price) - (b.sale ?? b.price));
    if (q.sort === "price-desc")
      filtered.sort((a, b) => (b.sale ?? b.price) - (a.sale ?? a.price));
    if (q.q)
      filtered.sort(
        (a, b) =>
          Number(normalize(b.partNumber) === normalize(q.q!)) -
          Number(normalize(a.partNumber) === normalize(q.q!)),
      );
    // Avoid building the entire public sitemap (all catalog, image and CMS
    // records) just to render a single model's category navigation.
    const modelInventory = configured() && modelListing && listingBrand && listingModel
      ? await cachedModelCategoryTotals(listingBrand.slug, listingModel.slug, categories.map((item) => item.slug))
      : null;
    const indexableModelCategoryPaths = modelInventory && listingBrand && listingModel
      ? (() => {
          const counts = modelInventory;
          return modelCategoryBrowsePaths({
            locale, make: listingBrand.slug, model: listingModel.slug,
            makeName: { ar: listingBrand.ar, en: listingBrand.name },
            modelName: listingModel.name, modelTotal: counts.modelTotal,
            categories: categories.map((item) => ({
              slug: item.slug, name: item.name, total: counts.categoryTotals[item.slug] ?? 0,
            })),
          });
        })() : null;
    const page = Math.max(1, Math.min(10000, Number(q.page) || 1));
    const publicModelCollection =
      modelListing && listingBrand && listingModel && !vehicle &&
      !q.q && !q.year && !q.sort && !q.manufacturer && !q.type &&
      !q.min && !q.max && !q.vehicle
        ? (() => {
            // q also contains server-side make/model/category filters. Only the actual
            // public page number should determine the structured-data URL.
            const url = new URL(canonicalPage(`/${locale}/${route}`, { page: q.page }), siteOrigin()).href;
            const visible = (serverResults
              ? filtered
              : filtered.slice((page - 1) * 12, page * 12)).slice(0, 12);
            const name = `${currentCategory?.name[locale] ?? (locale === "ar" ? "قطع غيار" : "Spare parts")} ${locale === "ar" ? listingBrand.ar : listingBrand.name} ${listingModel.name[locale]}`;
            return {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              "@id": `${url}#collection`,
              url,
              name,
              mainEntity: {
                "@type": "ItemList",
                numberOfItems: visible.length,
                itemListElement: visible.map((item, index) => ({
                  "@type": "ListItem",
                  position: (page - 1) * 12 + index + 1,
                  name: item.name[locale],
                  url: new URL(`/${locale}/products/${publicProductSlug(item)}`, siteOrigin()).href,
                })),
              },
            };
          })()
        : null;
    const listingModelYears = await publicModelYears().catch(() => []);
    const listingModelsWithYears = vehicleModels.map(m => ({
      ...m,
      years: [...new Set([
        ...listingModelYears.filter(y => y.model_id === m.id).map(y => y.year),
        ...vehicles.filter(v => v.brand === m.brand && v.model === m.slug).map(v => v.year),
      ])],
    }));
    const listingTitle = listingBrand && listingModel
      ? locale === "ar"
        ? `${currentCategory?.name.ar ?? "قطع غيار"} ${listingBrand.ar} ${targetModel(listingBrand.slug, listingModel.slug)?.name.ar ?? listingModel.name.ar}`
        : `${listingBrand.name} ${targetModel(listingBrand.slug, listingModel.slug)?.name.en ?? listingModel.name.en} ${currentCategory?.name.en ?? "parts"}`
      : currentCategory?.name[locale] ?? (route === "offers" ? w.offers : (locale === "ar" ? "كتالوج قطع غيار السيارات" : "Car spare parts catalog"));
    content = (
      <div className="shell section mopc-catalog-listing">
        {publicModelCollection && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(publicModelCollection).replace(/</g, "\\u003c"),
            }}
          />
        )}
        <Breadcrumb
          locale={locale}
          items={
            listingBrand && listingModel
              ? [
                  {
                    label: listingBrand[locale === "ar" ? "ar" : "name"],
                    href: `/${locale}/brands/${listingBrand.slug}`,
                  },
                  {
                    label: listingModel.name[locale],
                    href: `/${locale}/brands/${listingBrand.slug}/${listingModel.slug}`,
                  },
                  ...(currentCategory ? [{
                    label: currentCategory.name[locale],
                    href: `/${locale}/${route}`,
                  }] : []),
                ]
              : currentCategory
                ? [
                    ...(currentCategory.parent_slug
                      ? [
                          {
                            label:
                              categories.find(
                                (c) => c.slug === currentCategory.parent_slug,
                              )?.name[locale] ?? currentCategory.parent_slug,
                            href: `/${locale}/categories/${currentCategory.parent_slug}`,
                          },
                        ]
                      : []),
                    {
                      label: currentCategory.name[locale],
                      href: `/${locale}/categories/${currentCategory.slug}`,
                    },
                  ]
                : [
                    {
                      label: route === "offers" ? w.offers : w.catalog,
                      href: `/${locale}/${route}`,
                    },
                  ]
          }
        />
        {currentCategory ? (
          <header className={`category-masthead${categoryImages[currentCategory.slug] ? " has-category-art" : ""}`}>
            <h1>{listingTitle}</h1>
            {currentCategory.description?.[locale] && <p>{currentCategory.description[locale]}</p>}
            {categoryImages[currentCategory.slug] && (
              <div className="category-masthead-art">
                <img
                  src={categoryImages[currentCategory.slug].url}
                  alt={categoryImages[currentCategory.slug].alt[locale] || currentCategory.name[locale]}
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
            )}
          </header>
        ) : (
          <h1>{listingTitle}</h1>
        )}
        {publicModelCollection && page === 1 && modelInventory && (
          <p className="muted small">
            {(() => {
              const summary = currentCategory
                ? modelInventory.categoryPrices[currentCategory.slug]
                : modelInventory.modelPrices;
              if (!summary?.count) return locale === "ar"
                ? "راجع رقم القطعة والتوافق مع سنة وموتور عربيتك قبل الشراء."
                : "Check the part number, year and engine before ordering.";
              const price = summary.min === summary.max
                ? money(summary.min, locale)
                : `${money(summary.min, locale)} – ${money(summary.max, locale)}`;
              return locale === "ar"
                ? `${summary.count} قطعة مسجلة متاحة للطلب · الأسعار الحالية ${price} · راجع التوافق قبل الشراء.`
                : `${summary.count} listed in-stock parts · Current prices ${price} · Check fitment before ordering.`;
            })()}
            {" "}<Link href={`/${locale}/guides/check-part-compatibility`}>{locale === "ar" ? "دليل التوافق" : "Fitment guide"}</Link>
          </p>
        )}
        {route === "catalog" && <p className="muted small">{locale === "ar"
          ? "تصفح قطع غيار العربيات حسب القسم والماركة والموديل وقارن الأسعار بالجنيه المصري."
          : "Browse car parts by category, make and model and compare prices in Egyptian pounds."}</p>}
        {currentCategory && (currentCategory.parent_slug || categories.some(c => c.parent_slug === currentCategory.slug)) && (
          <>
            <nav
              className="admin-nav"
              aria-label={locale === "ar" ? "الفئات الفرعية" : "Subcategories"}
            >
              {currentCategory.parent_slug && (
                <Link
                  href={`/${locale}/categories/${currentCategory.parent_slug}`}
                >
                  {
                    categories.find(
                      (c) => c.slug === currentCategory.parent_slug,
                    )?.name[locale]
                  }{" "}
                  ↑
                </Link>
              )}
              {categories
                .filter((c) => c.parent_slug === currentCategory.slug)
                .map((c) => (
                  <Link key={c.slug} href={`/${locale}/categories/${c.slug}`}>
                    {c.name[locale]} ↗
                  </Link>
                ))}
            </nav>
          </>
        )}
        {(modelListing || route === "catalog") && (modelListing ? Boolean(indexableModelCategoryPaths?.size) : categories.length > 0) && (
          <CatalogCategoryCarousel locale={locale}>
            {categories
              .filter((item) => !["parts", "spare-parts"].includes(item.slug))
              .filter((item) => !modelListing || indexableModelCategoryPaths?.has(
                `/brands/${listingBrand!.slug}/${listingModel!.slug}/${item.slug}`,
              ))
              .map((item) => {
              const image = categoryImages[item.slug];
              const title = item.name.ar.toLowerCase();
              const categoryFallback =
                /فرامل|brake/.test(title + item.slug) ? "/images/brakes.svg" :
                /حساس|sensor|بوجيه|اشعال|ignition/.test(title + item.slug) ? "/images/ignition.svg" :
                /جوان|تبريد|cooling|gasket/.test(title + item.slug) ? "/images/cooling.svg" :
                "/images/part.svg";
              const params = new URLSearchParams();
              if (modelListing) {
                if (q.year) params.set("year", q.year);
              } else {
                if (q.make) params.set("make", q.make);
                if (q.model) params.set("model", q.model);
                if (q.year) params.set("year", q.year);
              }
              if (!modelListing) params.set("category", item.slug);
              return (
                <Link
                  key={item.slug}
                  className={`catalog-category-photo-card reference-catalog-category-tile${category === item.slug ? " active" : ""}`}
                  href={modelListing
                    ? `/${locale}/brands/${listingBrand!.slug}/${listingModel!.slug}/${item.slug}${q.year ? `?year=${encodeURIComponent(q.year)}` : ""}`
                    : `/${locale}/${route}?${params}`}
                >
                  <span className="reference-catalog-category-image"><img src={image?.url || categoryFallback} alt="" loading="lazy" decoding="async" /></span>
                  <div className="category-card-title">{item.name[locale]}</div>
                </Link>
              );
            })}
          </CatalogCategoryCarousel>
        )}
        <details className="catalog-filter-drawer">
          <summary className="catalog-filter-trigger">
            <SlidersHorizontal size={19} aria-hidden="true" />
            <span>{browsingContext ? browsingContext.name[locale] : vehicle ? vehicle.name[locale] : (locale === "ar" ? "تصفية المنتجات" : "Filter products")}</span>
            {(browsingContext || vehicle) && <small>{locale === "ar" ? "تعديل / تصفية" : "Edit / filter"}</small>}
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <form className="catalog-filters panel premium-catalog-filters">
            <div className="premium-filter-header">
              <div>
                <span>{locale === "ar" ? "تسوق بثقة" : "FIND THE RIGHT PART"}</span>
                <h2>{locale === "ar" ? "تصفية المنتجات" : "Refine products"}</h2>
              </div>
              <SlidersHorizontal size={22} aria-hidden="true" />
            </div>
            <div className="premium-filter-vehicle">
              <h3><CarFront size={18} aria-hidden="true" />{locale === "ar" ? "اختار عربيتك" : "Your vehicle"}</h3>
            <CatalogCarFilters
              key={`${q.make ?? vehicle?.brand ?? ""}/${q.model ?? vehicle?.model ?? ""}/${q.year ?? vehicle?.year ?? ""}`}
              locale={locale}
              brands={brands}
              models={listingModelsWithYears}
              initial={{
                make: q.make ?? vehicle?.brand,
                model: q.model ?? vehicle?.model,
                year: q.year ?? (vehicle ? String(vehicle.year) : undefined),
              }}
            />
            </div>
            <label className="search-label">
              <Search size={18} />
              <input
                name="q"
                aria-label={w.search}
                defaultValue={q.q}
                placeholder={w.search}
                maxLength={100}
              />
            </label>
            <details className="premium-filter-more"{...(q.category || q.manufacturer || q.type || q.sort ? { open: true } : {})}>
              <summary>
                <SlidersHorizontal size={17} aria-hidden="true" />
                {locale === "ar" ? "فلاتر إضافية" : "More filters"}
                <ChevronDown size={17} aria-hidden="true" />
              </summary>
              <div className="premium-filter-more-fields">
            {path[0] !== "categories" && (
              <label>
                {locale === "ar" ? "فئة القطعة" : "Part category"}
                <select name="category" defaultValue={q.category || ""}>
                  <option value="">
                    {locale === "ar" ? "كل الفئات" : "All categories"}
                  </option>
                  {categories.filter((category) => category.slug !== "spare-parts").map((category) => (
                    <option key={category.slug} value={category.slug}>
                      {category.name[locale]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {w.manufacturer}
              <select name="manufacturer" defaultValue={q.manufacturer}>
                <option value="">{w.all}</option>
                {[...new Set(products.map((p) => p.manufacturer))].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              {locale === "ar" ? "النوع" : "Type"}
              <select name="type" defaultValue={q.type}>
                <option value="">{w.all}</option>
                <option value="oem">{locale === "ar" ? "أصلي" : "Original"}</option>
                <option value="aftermarket">{locale === "ar" ? "بديل" : "Aftermarket"}</option>
              </select>
            </label>
            <label>
              {locale === "ar" ? "الترتيب" : "Sort"}
              <select name="sort" defaultValue={q.sort}>
                <option value="">
                  {locale === "ar" ? "الصلة" : "Relevance"}
                </option>
                <option value="newest">
                  {locale === "ar" ? "الأحدث" : "Newest"}
                </option>
                <option value="price-asc">
                  {locale === "ar" ? "السعر من الأقل" : "Price: low to high"}
                </option>
                <option value="price-desc">
                  {locale === "ar" ? "السعر من الأعلى" : "Price: high to low"}
                </option>
              </select>
            </label>
              </div>
            </details>
            <button className="button">
              <SlidersHorizontal size={18} />
              {locale === "ar" ? "تطبيق" : "Apply"}
            </button>
            <Link
              href={
                modelListing
                  ? `/${locale}/brands/${path[1]}/${path[2]}`
                  : `/${locale}/${route}`
              }
              className="text-link"
            >
              {locale === "ar" ? "مسح الفلاتر" : "Reset filters"}
            </Link>
          </form>
        </details>
        <div className="results-heading">
          <p>
            {serverResults?.total ?? filtered.length}{" "}
            {locale === "ar" ? "نتيجة" : "results"} ·{" "}
            {vehicle
              ? vehicle.name[locale]
              : [
                  brands.find((b) => b.slug === q.make)?.[
                    locale === "ar" ? "ar" : "name"
                  ],
                  vehicleModels.find(
                    (m) => m.brand === q.make && m.slug === q.model,
                  )?.name[locale],
                  q.year,
                ]
                  .filter(Boolean)
                  .join(" · ") || w.none}
          </p>
          <Link href={`/${locale}/compare`}>{w.compare} ↗</Link>
        </div>
        {filtered.length ? (
          cards(
            serverResults
              ? filtered
              : filtered.slice((page - 1) * 12, page * 12),
          )
        ) : (
          <div className="panel">
            <h2>{w.empty}</h2>
            <p>
              {locale === "ar"
                ? "مفيش بيانات توافق مؤكدة لهذه العربية ضمن النتائج الحالية."
                : "No confirmed fitment data for this vehicle in the current results."}
            </p>
            <Link href={`/${locale}/request-part`}>{w.request}</Link>
          </div>
        )}
        {page === 1 && !vehicle && !q.q && !q.year && !q.sort && !q.min && !q.max &&
          !q.manufacturer && !q.type && !q.vehicle &&
          ((route === "categories/brakes" && !q.make && !q.model) || route === "brands/opel/astra-j/brakes" ||
           route === "brands/opel/mokka") && (
            <FitmentExamples locale={locale} current={route}
              model={route === "brands/opel/mokka" ? "mokka" : "astra-j"} />
          )}
        {modelListing && listingModel && listingBrand && (
          <ModelSearchContent
            locale={locale}
            make={listingBrand.slug}
            model={listingModel.slug}
            name={`${locale === "ar" ? listingBrand.ar : listingBrand.name} ${targetModel(listingBrand.slug, listingModel.slug)?.name[locale] ?? listingModel.name[locale]}`}
            total={serverResults?.total ?? filtered.length}
            partLinks={page === 1 && !q.q && !q.year && !q.manufacturer && !q.type && !q.min && !q.max && !q.vehicle && !q.sort
              ? modelPartLinks((await modelSeoCandidatesPromise).length
                  ? await modelSeoCandidatesPromise
                  : filtered, locale, 6)
              : []}
            categoryName={modelListing && path.length === 4 ? currentCategory?.name[locale] : undefined}
            modelHref={modelListing ? `/${locale}/brands/${listingBrand.slug}/${listingModel.slug}` : undefined}
            buyingNote={targetModel(listingBrand.slug, listingModel.slug)?.note[locale]}
            editorial={path.length === 3 && page === 1 &&
              !q.q && !q.year && !q.manufacturer && !q.type &&
              !q.min && !q.max && !q.vehicle && !q.sort
              ? modelBuyingEditorial(listingBrand.slug, listingModel.slug)
              : undefined}
            years={vehicles
              .filter(
                (v) =>
                  v.brand === listingBrand.slug &&
                  v.model === listingModel.slug,
              )
              .map((v) => v.year)}
          />
        )}
        <Pagination
          page={page}
          total={serverResults?.total ?? filtered.length}
          hrefFor={(target) =>
            `?${new URLSearchParams({
              ...Object.fromEntries(
                Object.entries(rawQuery).filter(
                  (entry): entry is [string, string] =>
                    typeof entry[1] === "string",
                ),
              ),
              page: String(target),
            })}`
          }
          locale={locale}
        />
      </div>
    );
  } else if (path[0] === "products" && path.length === 2) {
    const raw = primary[0];
    if (!raw) notFound();
    const canonicalSlug = publicProductSlug(raw);
    if (path[1] !== canonicalSlug) {
      const query = new URLSearchParams(
        Object.entries(q).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      );
      permanentRedirect(
        `/${locale}/products/${canonicalSlug}${query.size ? "?" + query.toString() : ""}`,
      );
    }
    const matching =
      browsingContext && q.make && q.model && configured()
        ? await productContextSearch(
            raw.partNumber, browsingContext.make, browsingContext.model, browsingContext.year,
          )
        : null;
    const p = publicProduct(
      raw,
      browsingContext,
      Boolean(flags[raw.id] || matching?.products.some((p) => p.id === raw.id)),
      { brands, models: vehicleModels },
    );
    const confirmed = flags[p.id];
    const showApplications = !vehicle && !browsingContext;
    // Keep verified model links available even when a visitor has selected
    // a car: selection only changes the fitment panel, not crawlable links.
    const compatibleCars = productCardVehicles(raw, { brands, models: vehicleModels }, locale).map(
          (car) => {
            const model = vehicleModels.find((m) => m.id === car.id);
            const brand = brands.find((b) => b.slug === model?.brand);
            const make = brand?.slug;
            const logo =
              make &&
              ["opel", "chevrolet", "peugeot", "citroen", "mg"].includes(make)
                ? make === "chevrolet"
                  ? "/images/brands/chevrolet.png"
                  : make === "citroen"
                    ? "/images/brands/citroen-2022.svg"
                    : `/images/brands/${make}.svg`
                : undefined;
            return {
              ...car,
              make: locale === "ar" ? brand?.ar : brand?.name,
              model: model?.name[locale],
              href: model && brand ? `/${locale}/brands/${brand.slug}/${model.slug}` : undefined,
              logo,
            };
          },
        );
    const chosenModel = vehicleModels.find(m => m.id === (browsingContext?.modelId ?? compatibleCars[0]?.id));
    const sectionPromise = configured() && chosenModel && !vehicle
      ? modelSectionProducts(chosenModel.brand, chosenModel.slug, raw.category).catch(() => [])
      : Promise.resolve([]);
    const activeVehicle =
      vehicle ??
      (browsingContext
        ? vehicles.find(
            (v) =>
              v.brand === browsingContext.make &&
              v.model === browsingContext.model &&
              v.year === browsingContext.year,
          )
        : undefined);
    const activeBrand = brands.find(
      (b) =>
        b.slug ===
        (activeVehicle?.brand ?? (browsingContext ? browsingContext.make : "")),
    );
    const activeModel = activeVehicle
      ? vehicleModels.find(
          (m) =>
            m.brand === activeVehicle.brand && m.slug === activeVehicle.model,
        )
      : browsingContext
        ? vehicleModels.find((m) => m.id === browsingContext.modelId)
        : undefined;
    const activeYear = activeVehicle?.year ?? browsingContext?.year;
    const fitmentState = fitmentEvidence(raw.specs, activeModel?.id, activeYear, Boolean(confirmed && vehicle));
    const origin = countryOfOrigin(raw.specs?.country_of_origin);
    const partHelp = new URLSearchParams({
      part: [publicProduct(raw).name[locale], p.manufacturer, /^MOPC-MS-/i.test(p.partNumber) ? "" : p.partNumber].filter(Boolean).join(" · "),
      ...(activeVehicle ? { vehicle: activeVehicle.id } : {}),
      ...(browsingContext ? { car: browsingContext.name[locale] } : {}),
    });
    const fitmentHelpHref = `/${locale}/request-part?${partHelp.toString()}`;
    const allRecordedYears = activeModel && readApplications(raw.specs).some(a=>a.model_id===activeModel.id && a.years.length===0);
    const fitmentCopy = {
      "unselected": locale === "ar" ? "تأكد من التوافق" : "Check fitment",
      "recorded-year": locale === "ar" ? "الموديل والسنة مسجّلين" : "Model and year recorded",
      "model-only": allRecordedYears ? (locale === "ar" ? "الموديل مسجّل لكل السنوات" : "Model recorded for all years") : (locale === "ar" ? "الموديل مسجّل" : "Model recorded"),
      "unconfirmed": locale === "ar" ? "التوافق مش مؤكد" : "Fitment not confirmed",
    }[fitmentState];
    const activeVehicleBadge = activeBrand
      ? {
          brand: activeBrand.slug,
          make: locale === "ar" ? activeBrand.ar : activeBrand.name,
          model:
            activeModel?.name[locale] ??
            browsingContext?.model ??
            activeVehicle?.model ??
            "",
          years: activeYear ? String(activeYear) : undefined,
        }
      : undefined;

    function vehicleForItem(
      vehicle: Vehicle | undefined,
      locale: Locale,
    ): string {
      const v =
        vehicle ??
        (browsingContext
          ? vehicles.find(
              (v) =>
                v.brand === browsingContext.make &&
                v.model === browsingContext.model &&
                v.year === browsingContext.year,
            )
          : undefined);
      if (v) {
        return locale === "ar" ? `${v.name.ar}` : `${v.name.en}`;
      }
      if (browsingContext) {
        return locale === "ar"
          ? browsingContext.name.ar
          : browsingContext.name.en;
      }
      return locale === "ar" ? "لسه ما اخترتش عربيتك" : "No vehicle selected";
    }

    // Independent product sections can fetch concurrently. A missing image
    // must not block a product page, while policy/shipping data errors stay visible.
    const [media, areas, policies, relationGroups, verifiedShipping] =
      (await productDetailsPromise)!;
    const { together, alternative: curatedAlternatives } = relationGroups;
    const alternatives = (
      curatedAlternatives.length ? curatedAlternatives : products
    ).filter(
      (x) =>
        x.id !== p.id &&
        x.family === p.family &&
        x.manufacturer !== p.manufacturer,
    );
    // Fetch both related sections in one batch instead of one query per card.
    // If this optional query fails, cards retain their existing image fallback.
    const [relatedCovers, sectionProducts] = await Promise.all([
      firstProductImages(
        [...new Set([...together, ...alternatives].map((item) => item.id))],
      ).catch(() => null),
      sectionPromise,
    ]);
    const peers = chosenModel ? sameModelParts(raw, sectionProducts, chosenModel.id, locale) : [];
    const savings =
      p.sale !== null && p.sale < p.price
        ? Math.round(((p.price - p.sale) / p.price) * 100)
        : 0;
    content = (
      <ProductQuantityProvider key={p.id}>
      <div className={`shell section product-detail ${compactProduct.page}`}>
        <MobileBuyBar product={{ id: p.id, orderable: p.orderable, price: p.price, sale: p.sale }} locale={locale} vehicle={vehicle} context={browsingContext} />
        {!p.demo && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(
                productStructuredData(
                  p,
                  locale,
                  siteOrigin(),
                  media.map((m) => m.url),
                  verifiedShipping,
                ),
              ).replace(/</g, "\\u003c"),
            }}
          />
        )}
        <Breadcrumb
          locale={locale}
          items={[
            ...(vehicle
              ? [
                  {
                    label: vehicle.brand.toUpperCase(),
                    href: `/${locale}/brands/${vehicle.brand}`,
                  },
                  {
                    label: vehicle.model.toUpperCase(),
                    href: `/${locale}/brands/${vehicle.brand}/${vehicle.model}`,
                  },
                ]
              : []),
            {
              label:
                categories.find((c) => c.slug === p.category)?.name[locale] ??
                p.category,
              href: `/${locale}/categories/${p.category}`,
            },
            { label: p.name[locale], href: `/${locale}/products/${p.slug}` },
          ]}
        />
        <div className="product-layout">
          <div className="purchase-heading">
            <h1>{publicProduct(raw).name[locale]}</h1>
            <div className="badges">
              <div className={compactProduct.brandPart}>
                <span className={compactProduct.brandLabel} dir="auto">
                  {p.manufacturer}
                </span>
                {origin && <span className={compactProduct.origin} dir="auto">{origin}</span>}
                {p.partNumber && !/^MOPC-MS-/i.test(p.partNumber) && (
                  <div className={compactProduct.partNumber}>
                    <span>{locale === "ar" ? "رقم القطعة" : "Part no."}</span>
                    <CopyPart value={p.partNumber} locale={locale} />
                  </div>
                )}
              </div>
              {p.type === "oem" && <OriginalBadge locale={locale} />}
              {p.type !== "oem" && (
                <span className="badge after-market">
                  {locale === "ar" ? "بديل" : "After Market"}
                </span>
              )}
              {p.demo && (
                <span className="badge demo-badge">{w.demoProduct}</span>
              )}
            </div>
          </div>
          <div
            className={`product-page-animate product-media-column ${compatibilityStyles.media}`}
          >
            <div className="product-gallery">
              <Gallery
                locale={locale}
                media={media.map(m => ({...m, alt: {
                  ar: photoLabel(p, "ar", m.alt?.ar, locale === "ar" && compatibleCars.length === 1 ? arabicVehicle(compatibleCars[0].name) : undefined),
                  en: photoLabel(p, "en", m.alt?.en, locale === "en" && compatibleCars.length === 1 ? compatibleCars[0].name : undefined),
                }}))}
                category={p.category}
                demo={p.demo}
                productLabel={`${p.name[locale]} · ${p.manufacturer} · ${p.partNumber}`}
              />
              {media.length === 0 && (
                <p className="image-caption">
                  {p.demo
                    ? locale === "ar"
                      ? "رسم توضيحي عام. لا يمثل صورة هذا المنتج."
                      : "Generic demo illustration. Does not depict this SKU."
                    : locale === "ar"
                      ? "صورة المنتج غير متاحة بعد."
                      : "Product photo is not available yet."}
                </p>
              )}
            </div>
          </div>
          <aside className="purchase-panel product-page-animate slide">
            <div className={compactProduct.priceRow}>
              <div className="detail-price">
                <bdi className="price" dir="ltr">{money(p.sale ?? p.price, locale)}</bdi>
                {p.sale !== null && (
                  <div className="price-meta">
                    <del dir="ltr">{money(p.price, locale)}</del>
                    {savings > 0 && (
                      <span className="price-saving">
                        {locale === "ar" ? "وفّر" : "Save"} <bdi dir="ltr">{savings}%</bdi>
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className={compactProduct.availability} data-orderable={p.orderable}>
                <span aria-hidden="true" />{p.orderable ? (locale === "ar" ? "متاح للطلب" : "Available to order") : (locale === "ar" ? "غير متاح للطلب" : "Unavailable to order")}
              </div>
            </div>
            <div className={compactProduct.fitmentBrief} data-compatibility-result={fitmentState}>
              <div className={compactProduct.fitmentTitle}>
                <CarFront size={20} strokeWidth={1.7} aria-hidden="true"/>
                <strong>{fitmentCopy}</strong>
              </div>
              {activeVehicleBadge ? (
                <p>{[activeVehicleBadge.make, activeVehicleBadge.model, activeVehicleBadge.years].filter(Boolean).join(" · ")}</p>
              ) : <p>{showApplications && compatibleCars.length
                ? (locale === "ar" ? `${compatibleCars.length} موديلات مسجّلة` : `${compatibleCars.length} recorded models`)
                : (locale === "ar" ? "راجع مواصفات العربية قبل الطلب." : "Check vehicle details before ordering.")}</p>}
              <div className={compactProduct.fitmentLinks}>
                <Link href={fitmentHelpHref}>{locale === "ar" ? "اسألنا" : "Ask us"} <ArrowUpRight size={15}/></Link>
                {compatibleCars.length > 0 && <a href="#recorded-vehicles">{locale === "ar" ? "عرض الموديلات" : "View models"}</a>}
              </div>
            </div>
            <div className="purchase-actions">
              <ProductActions
                product={{ id: p.id, orderable: p.orderable, family: p.family }}
                locale={locale}
                vehicle={vehicle}
                context={browsingContext}
              />
            </div>
            <div className={compactProduct.purchaseTrust}>
              <Link href={`/${locale}/policies/shipping`}><Truck size={19} strokeWidth={1.7}/><span>{locale === "ar" ? "توصيل لأي مكان في مصر" : "Delivery anywhere in Egypt"}</span></Link>
              <Link href={`/${locale}/policies/returns`}><RotateCcw size={18} strokeWidth={1.7}/><span>{locale === "ar" ? "سياسة الإرجاع" : "Returns policy"}</span></Link>
              <Link href={`/${locale}/installments`}><ShieldCheck size={19} strokeWidth={1.7}/><span>{locale === "ar" ? "خيارات الدفع والتقسيط" : "Payments & installments"}</span></Link>
            </div>
            {p.demo && <p className="muted">{locale === "ar" ? "منتج تجريبي للاختبار." : "Demonstration product for testing."}</p>}
          </aside>
        </div>
        <details id="recorded-vehicles" className={`${compactProduct.disclosure} ${compactProduct.applicationDetails}`}>
          <summary>{locale === "ar" ? "العربيات المسجّلة للقطعة" : "Recorded vehicle applications"} <bdi>{compatibleCars.length}</bdi></summary>
          <div className={compatibilityStyles.applications}>
            {compatibleCars.length > 0 ? (
              <>
                <p className={compactProduct.applicationNote}>{locale === "ar" ? "راجع سنة الصنع والموتور ورقم القطعة قبل الشراء." : "Check the model year, engine and part reference before buying."}</p>
                <ul className={compactProduct.applicationGrid} aria-label={locale === "ar" ? "العربيات المسجّلة" : "Recorded vehicles"}>
                  {compatibleCars.map((car) => {
                    const identity = (
                      <>
                        <span className={compactProduct.applicationMark}>
                          {car.logo ? <img src={car.logo} alt="" width={28} height={28} loading="lazy"/> : <CarFront size={21} strokeWidth={1.6} aria-hidden="true"/>}
                        </span>
                        <span className={compactProduct.applicationIdentity}>
                          {car.make && <small dir="auto">{car.make}</small>}
                          <strong dir="auto">{car.model || car.name}</strong>
                        </span>
                      </>
                    );
                    return (
                      <li className={compactProduct.applicationRow} key={car.id}>
                        {car.href ? <Link className={compactProduct.applicationVehicle} href={car.href} aria-label={`${car.name} — ${locale === "ar" ? "عرض قطع الغيار" : "Browse spare parts"}`}>{identity}</Link>
                          : <div className={compactProduct.applicationVehicle}>{identity}</div>}
                        <span className={compactProduct.applicationYearStatic}>
                          {car.years ? <bdi dir="ltr">{car.years}</bdi> : (locale === "ar" ? "كل السنوات" : "All years")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <p>{locale === "ar" ? "لسه مفيش موديلات مسجّلة. ابعتلنا بيانات عربيتك ورقم القطعة." : "No models are recorded yet. Share your vehicle details and part reference."} <Link href={fitmentHelpHref}>{locale === "ar" ? "اطلب مساعدة" : "Ask for help"}</Link></p>}
          </div>
        </details>
        <details className={compactProduct.disclosure}>
          <summary>
            {locale === "ar" ? "تفاصيل المنتج" : "Product details"}
          </summary>
          <section className="product-story">
            <div className="product-story-heading">
              <p className="lead">
                <ProductText text={p.description[locale]} locale={locale} />
              </p>
              {recordedPartReferences(p).length > 0 && (
                <div className="product-reference-numbers">
                  <h3>{locale === "ar" ? "أرقام قطع مرجعية مسجلة" : "Additional recorded part numbers"}</h3>
                  <p>{locale === "ar"
                    ? "أرقام مرجعية مرتبطة بالمنتج في الكتالوج؛ مش بالضرورة أرقام OEM مؤكدة. راجع التوافق قبل الشراء."
                    : "References recorded in the catalog; these are not necessarily verified OEM identifiers. Confirm fitment before ordering."}</p>
                  <ul>
                    {recordedPartReferences(p).map((number) => (
                      <li key={number}><bdi dir="ltr">{number}</bdi></li>
                    ))}
                  </ul>
                </div>
              )}
              {p.editorial?.why && (
                <p className="product-story-why">{p.editorial.why[locale]}</p>
              )}
            </div>
            <div className="product-faq">
              {policies.map((page) => (
                <details className="accordion" key={page.slug}>
                  <summary>{deliveryWording(page.title[locale], locale)}</summary>
                  <p>{deliveryWording(page.body[locale], locale)}</p>
                </details>
              ))}
              {p.editorial?.installation && (
                <details className="accordion">
                  <summary>
                    {locale === "ar"
                      ? "ملاحظات الشركة المصنعة"
                      : "Manufacturer installation notes"}
                  </summary>
                  <p>{p.editorial.installation[locale]}</p>
                </details>
              )}
              {p.warranty && (
                <p className="product-warranty-note">{p.warranty[locale]}</p>
              )}
              <ShippingEstimate locale={locale} areas={areas} />
            </div>
          </section>
        </details>
        <details className={compactProduct.disclosure + " " + compactProduct.relatedDisclosure}>
          <summary>{locale === "ar" ? "قطع غيار وأدلة مرتبطة" : "Related parts and guides"}</summary>
          <nav className={compactProduct.relatedLinks}
          aria-label={locale === "ar" ? "روابط تصفح قطع الغيار المرتبطة" : "Related parts browsing links"}
        >
          <Link href={`/${locale}/categories/${p.category}`}>
            {locale === "ar" ? "كل منتجات قسم " : "All products in "}
            {categories.find((item) => item.slug === p.category)?.name[locale] ?? p.category}
          </Link>
          {[...new Map(
            compatibleCars
              .filter((car) => Boolean(car.href))
              .map((car) => [car.href!, car]),
          ).values()].slice(0, 6).map((car) => (
            <Link key={car.href} href={car.href!}>
              {locale === "ar" ? "قطع غيار " : "Parts for "}{car.make} {car.model || car.name}
            </Link>
          ))}
          {["filters", "oils-fluids"].includes(p.category) && (
            <Link href={`/${locale}/guides/calculate-car-service-cost-egypt`}>
              {locale === "ar" ? "احسب تكلفة صيانة عربيتك" : "Estimate your service cost"}
            </Link>
          )}
          {relatedGuideSlugsForModels(
            vehicleModels,
            compatibleCars.filter((car) => Boolean(car.href)).map((car) => car.id),
            buyingGuides,
          ).length > 0 && (
            <div className="stack">
              <h3>{locale === "ar" ? "أدلة الاختيار" : "Buying guides"}</h3>
              {relatedGuideSlugsForModels(
                vehicleModels,
                compatibleCars.filter((car) => Boolean(car.href)).map((car) => car.id),
                buyingGuides,
              ).map((slug) => {
                const guide = buyingGuides.find((item) => item.slug === slug)!;
                return <Link key={slug} href={`/${locale}/guides/${slug}`}>{guide.title[locale]}</Link>;
              })}
            </div>
          )}
          {chosenModel && peers.length > 0 && (
            <div className={compactProduct.peerLinks}>
              <h3>{locale === "ar" ? "من نفس القسم لموديل " : "More in this category for "}{targetModel(chosenModel.brand, chosenModel.slug)?.name[locale] ?? chosenModel.name[locale]}</h3>
              {peers.map(other => (
                <Link key={other.id} href={`/${locale}/products/${publicProductSlug(other)}`}>
                  {publicProduct(other).name[locale]} · <bdi>{other.manufacturer} {/^MOPC-MS-/.test(other.partNumber) ? "" : other.partNumber}</bdi>
                </Link>
              ))}
            </div>
          )}
          <p>{locale === "ar" ? "راجع رقم القطعة وسنة الصنع والموتور قبل الشراء." : "Verify the part number, model year and engine before ordering."}</p>
          </nav>
        </details>
        {together.length > 0 && (
          <section className="section product-page-animate slide">
            <h2>
              {locale === "ar"
                ? "قطع مكملة لعربيتك"
                : "Often purchased together for your car"}
            </h2>
            {
              <div className="product-grid">
                {together.map((item) => (
                  <Card
                    key={item.id}
                    product={item}
                    carCatalog={{ brands, models: vehicleModels }}
                    cover={relatedCovers?.[item.id]}
                    mediaResolved={relatedCovers !== null}
                    locale={locale}
                    vehicle={vehicle}
                    confirmed={true}
                  />
                ))}
              </div>
            }
          </section>
        )}
        {alternatives.length > 0 && (
          <section
            className="section product-page-animate slide"
            style={{ animationDelay: "0.4s" }}
          >
            <div className="section-heading">
              <div>
                <h2>
                  {locale === "ar"
                    ? "بدائل من شركات أخرى"
                    : "Other manufacturers for this part"}
                </h2>
              </div>
              <Link href={`/${locale}/compare`}>{w.compare} ↗</Link>
            </div>
            {cards(alternatives, relatedCovers)}
          </section>
        )}
      </div>
      </ProductQuantityProvider>
    );
  } else if (route === "site-map")
    content = (
      <SiteMap
        pages={await searchPages()}
        locale={locale}
        page={Number(q.page) || 1}
      />
    );
  else if (route === "installments")
    content = <InstallmentsGuide locale={locale} />;
  else if (route === "cart")
    content = (
      <div className="shell section">
        <Cart products={products} locale={locale} />
      </div>
    );
  else if (route === "favorites") content = <Favorites locale={locale} />;
  else if (route === "compare")
    content = (
      <div className="shell section">
        <h1>{w.compare}</h1>
        <Compare
          products={products}
          locale={locale}
          fit={Object.fromEntries(
            products.map((p) => [
              p.id,
              fitmentLabel(vehicle, flags[p.id], locale),
            ]),
          )}
        />
      </div>
    );
  else if (route === "checkout") {
    let areas = [];
    if (configured()) {
      const { data } = await service()
        .from("shipping_areas")
        .select("*")
        .eq("enabled", true)
        .lte("starts_at", new Date().toISOString())
        .or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`);
      areas = data ?? [];
    }
    const user = await currentUser();
    const addresses = user
      ? ((
          await service()
            .from("saved_addresses")
            .select("id,name,phone,details,area_id")
            .eq("user_id", user.id)
        ).data ?? [])
      : [];
    content = (
      <div className="shell section checkout-shell">
        {/* Route-only stylesheet: do not ship checkout forms/panels to every storefront page. */}
        <link rel="stylesheet" href="/styles/checkout-only.css" precedence="default" />
        <Checkout
          locale={locale}
          addresses={addresses}
          areas={areas}
          methods={availablePayments()}
          vehicle={vehicle?.id}
        />
      </div>
    );
  } else if (route === "garage") {
    notFound();
  } else if (route === "account") {
    const user = await currentUser();
    let profile: { name?: string; phone?: string } | null = null;
    let addresses: {
      id: string;
      name: string;
      phone: string;
      details: string;
    }[] = [];
    let memberOrders: {
      public_token: string;
      status: string;
      total: number;
    }[] = [];
    if (user && configured()) {
      if (route === "account") {
        const [{ data: p }, { data: a }] = await Promise.all([
          service()
            .from("profiles")
            .select("name,phone")
            .eq("user_id", user.id)
            .maybeSingle(),
          service()
            .from("saved_addresses")
            .select("id,name,phone,details")
            .eq("user_id", user.id),
        ]);
        profile = p;
        addresses = a ?? [];
        const { data: orders } = await service()
          .from("orders")
          .select("public_token,status,total")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50);
        memberOrders = orders ?? [];
      }
    }
    content = (
      <div className="shell section">
        <h1>{w.account}</h1>
        {!user ? (
          <AuthForm locale={locale} configured={configured()} />
        ) : (
          <div className="stack">
            <p>{user.email}</p>
            <div className="admin-nav">
              <a className="button secondary" href="/api/account-export">
                {locale === "ar" ? "تنزيل بياناتي" : "Export my data"}
              </a>
              <ApiForm
                action="privacy-request"
                label={
                  locale === "ar" ? "طلب حذف البيانات" : "Request data deletion"
                }
              />
            </div>
            {route === "account" && (
              <section className="stack">
                <div className="two-col">
                  <div className="panel">
                    <h2>{locale === "ar" ? "بياناتي" : "My profile"}</h2>
                    <ApiForm
                      action="profile"
                      label={locale === "ar" ? "حفظ" : "Save"}
                      extra={{ locale }}
                    >
                      <label>
                        {locale === "ar" ? "الاسم" : "Name"}
                        <input
                          name="name"
                          required
                          minLength={2}
                          maxLength={100}
                          defaultValue={profile?.name}
                        />
                      </label>
                      <label>
                        {locale === "ar" ? "الموبايل" : "Phone"}
                        <input
                          name="phone"
                          required
                          pattern="01[0125][0-9]{8}"
                          defaultValue={profile?.phone}
                        />
                      </label>
                    </ApiForm>
                  </div>
                  <div className="panel">
                    <h2>
                      {locale === "ar" ? "عنوان جديد" : "Save an address"}
                    </h2>
                    <ApiForm
                      action="address"
                      label={locale === "ar" ? "حفظ العنوان" : "Save address"}
                    >
                      <label>
                        {locale === "ar" ? "الاسم" : "Name"}
                        <input
                          name="name"
                          required
                          minLength={2}
                          maxLength={100}
                        />
                      </label>
                      <label>
                        {locale === "ar" ? "الموبايل" : "Phone"}
                        <input
                          name="phone"
                          required
                          pattern="01[0125][0-9]{8}"
                        />
                      </label>
                      <label>
                        {locale === "ar" ? "العنوان" : "Address"}
                        <textarea
                          name="details"
                          required
                          minLength={10}
                          maxLength={500}
                        />
                      </label>
                    </ApiForm>
                  </div>
                </div>
                {addresses.map((a) => (
                  <article className="panel" key={a.id}>
                    <h3>{a.name}</h3>
                    <p>{a.details}</p>
                    <details>
                      <summary>
                        {locale === "ar" ? "تعديل العنوان" : "Edit address"}
                      </summary>
                      <ApiForm
                        action="address"
                        extra={{ id: a.id }}
                        label={locale === "ar" ? "حفظ" : "Save"}
                      >
                        <label>
                          {locale === "ar" ? "الاسم" : "Name"}
                          <input
                            name="name"
                            required
                            minLength={2}
                            maxLength={100}
                            defaultValue={a.name}
                          />
                        </label>
                        <label>
                          {locale === "ar" ? "الموبايل" : "Phone"}
                          <input
                            name="phone"
                            required
                            pattern="01[0125][0-9]{8}"
                            defaultValue={a.phone}
                          />
                        </label>
                        <label>
                          {locale === "ar" ? "العنوان" : "Address"}
                          <textarea
                            name="details"
                            required
                            minLength={10}
                            maxLength={500}
                            defaultValue={a.details}
                          />
                        </label>
                      </ApiForm>
                    </details>
                    <ApiForm
                      action="address-delete"
                      extra={{ id: a.id }}
                      label={locale === "ar" ? "حذف العنوان" : "Delete address"}
                    />
                  </article>
                ))}
                <h2>{locale === "ar" ? "طلباتي" : "My orders"}</h2>
                {memberOrders.length ? (
                  memberOrders.map((o) => (
                    <Link
                      key={o.public_token}
                      className="panel"
                      href={`/${locale}/order/confirmation/${o.public_token}`}
                    >
                      {statusLabel(o.status, locale)} · {money(o.total, locale)}
                    </Link>
                  ))
                ) : (
                  <p>{w.empty}</p>
                )}
              </section>
            )}
            <ApiForm
              action="logout"
              label={locale === "ar" ? "خروج" : "Sign out"}
            />
          </div>
        )}
      </div>
    );
  } else if (route === "request-part")
    content = (
      <div className="shell section">
        <h1>{w.request}</h1>
        <RequestForm locale={locale} vehicles={vehicles}
          initialVehicle={typeof q.vehicle === "string" && vehicles.some(v => v.id === q.vehicle) ? q.vehicle : undefined}
          initialDescription={typeof q.part === "string" ? [locale === "ar" ? "استفسار عن توافق القطعة:" : "Fitment inquiry:", q.part.slice(0, 200), typeof q.car === "string" ? q.car.slice(0, 100) : ""].filter(Boolean).join(" ") : undefined} />
      </div>
    );
  else if (
    path[0] === "order" &&
    path[1] === "confirmation" &&
    path.length === 3
  ) {
    if (!/^[a-f0-9]{64}$/.test(path[2])) notFound();
    if (!configured()) notFound();
    const { data } = await service()
      .from("orders")
      .select(
        "id,order_number,status,payment_status,payment_method,total,subtotal,discount,shipping_amount,demo,carrier,tracking_number",
      )
      .eq("public_token", path[2])
      .maybeSingle();
    if (!data) notFound();
    const { data: orderItems, error: itemsError } = await service()
      .from("order_items")
      .select("product_id,snapshot,quantity")
      .eq("order_id", data.id);
    if (itemsError) throw itemsError;
    const itemIds = [...new Set((orderItems ?? []).map((item) => item.product_id).filter((id): id is string => typeof id === "string" && id.length > 0))];
    const [covers, itemProducts, legacyFitments] = await Promise.all([
      firstProductImages(itemIds),
      itemIds.length ? service().from("products").select("id,specs").in("id", itemIds) : Promise.resolve({ data: [], error: null }),
      itemIds.length ? service().from("product_fitments").select("product_id,vehicle_configs(model_id,year)").in("product_id", itemIds) : Promise.resolve({ data: [], error: null }),
    ]);
    if (itemProducts.error) throw itemProducts.error;
    if (legacyFitments.error) throw legacyFitments.error;
    const legacySpecs = new Map<string, Record<string, string>>();
    for (const fitment of legacyFitments.data ?? []) {
      const config = fitment.vehicle_configs as unknown as { model_id: string; year: number } | null;
      if (!config) continue;
      const specs = legacySpecs.get(fitment.product_id) ?? {};
      const key = `car_years:${config.model_id}`;
      specs[key] = specs[key] ? `${specs[key]},${config.year}` : String(config.year);
      legacySpecs.set(fitment.product_id, specs);
    }
    const currentSpecs = new Map((itemProducts.data ?? []).map((product) => [product.id, product.specs]));
    const detailedItems = (orderItems ?? []).map((item) => {
      const specs = { ...legacySpecs.get(item.product_id), ...currentSpecs.get(item.product_id) };
      return {
        ...item,
        photo: covers[item.product_id]?.url,
        vehicles: orderItemVehicles(item.snapshot, specs, { brands: storedBrands, models: vehicleModels }, locale),
      };
    });
    const feedback = data.status === "delivered" && !data.demo
      ? await storedOrderFeedback(nativeEnv().DB, data.id)
      : undefined;
    content = (
      <OrderConfirmation locale={locale} order={data} items={detailedItems}>
        <PaymentStatus
          token={path[2]}
          locale={locale}
          initialStatus={data.status}
          initialPaymentStatus={data.payment_status}
          method={data.payment_method}
        />
        {feedback !== undefined && <OrderFeedback locale={locale} token={path[2]} submitted={feedback !== null} />}
      </OrderConfirmation>
    );
  } else if (route === "track-order")
    content = (
      <div className="shell section narrow">
        <h1>{locale === "ar" ? "تتبع الطلب" : "Track your order"}</h1>
        <p className="lead">{locale === "ar" ? "تابع طلبك من غير حساب أو إيميل باستخدام الرابط الخاص بيك." : "Track your order without an account or email using your private link."}</p>
        <TrackPrivateOrder locale={locale} />
        <section className="panel stack">
          <h2>{locale === "ar" ? "مش معاك الرابط؟" : "Don't have your link?"}</h2>
          <p>{locale === "ar" ? "لو عملت الطلب بحسابك، افتح طلباتك. لو اشتريت كزائر وفقدت الرابط، ابعتلنا استفسار للمساعدة في التحقق من طلبك." : "If you ordered with an account, open your orders. If you checked out as a guest and lost the link, contact us for help verifying your order."}</p>
          <nav className="admin-nav">
            <Link href={`/${locale}/account`}>{locale === "ar" ? "حسابي" : "My account"}</Link>
            <Link href={`/${locale}/contact`}>{locale === "ar" ? "تواصل معنا" : "Contact us"}</Link>
          </nav>
        </section>
      </div>
    );
  else if (route === "credits") {
    const credits = (await import("@/lib/asset-credits.json")).default;
    content = (
      <div className="shell section narrow">
        <h1>{locale === "ar" ? "مصادر الصور" : "Image credits"}</h1>
        <p>
          {locale === "ar"
            ? "مشوف العربيات وصور الموديلات وخلفيات الماركات والبانرات رسوم توضيحية مولدة بالذكاء الاصطناعي. ليست صوراً لإثبات الموديل أو السنة أو توافق القطع."
            : "The car scenes, model-card artwork, brand-card backgrounds and promotional banners are AI-generated illustrations. They are not evidence of model year or part compatibility."}
        </p>
        <p>
          {locale === "ar"
            ? "الصور توضيحية للموديل ولا تثبت التوافق مع السنة أو الموتور. تم قص الصور وتعتيمها في التصميم."
            : "Photographs illustrate model names; they do not establish year or engine fitment. Images are cropped and darkened in the design."}
        </p>
        <p>
          {locale === "ar" ? "صورة المنظر السابقة: " : "Legacy landscape: "}
          <a href="https://unsplash.com/license">Unsplash license</a> ·{" "}
          <a href="https://images.unsplash.com/photo-1500534623283-312aade485b7">
            Original image
          </a>
        </p>
        {credits.map((c) => (
          <article key={c.title} className="accordion">
            <h3>{c.title}</h3>
            <p>{c.artist}</p>
            <a href={c.descriptionUrl}>
              {c.license} · {locale === "ar" ? "المصدر" : "Source"}
            </a>
          </article>
        ))}
      </div>
    );
  } else if (
    ["about", "contact", "faq", "guides"].includes(route) ||
    path[0] === "guides" ||
    path[0] === "policies"
  ) {
    const allowed = ["privacy", "terms", "shipping", "returns", "warranty"];
    if (
      path[0] === "policies" &&
      (!allowed.includes(path[1]) || path.length !== 2)
    )
      notFound();
    const cms = await publicCmsPromise;
    const builtInGuide =
      path[0] === "guides" && path.length === 2
        ? buyingGuides.find((g) => g.slug === path[1])
        : undefined;
    const rawPolicyPage = cms ?? (path[0] === "policies" ? builtInPolicy(path[1]) : undefined);
    const policyPage = rawPolicyPage && path[0] === "policies" ? {
      ...rawPolicyPage,
      title: {ar: deliveryWording(rawPolicyPage.title.ar || "", "ar"), en: deliveryWording(rawPolicyPage.title.en || "", "en")},
      body: {ar: deliveryWording(rawPolicyPage.body.ar || "", "ar"), en: deliveryWording(rawPolicyPage.body.en || "", "en")},
    } : rawPolicyPage;
    if (path[0] === "guides" && path.length > 1 && !cms && !builtInGuide)
      notFound();
    const guidePages =
      route === "guides" && path.length === 1 && configured()
        ? ((
            await service()
              .from("cms_pages")
              .select("slug,title")
              .like("slug", "guides/%")
              .eq("published", true)
              .order("slug")
          ).data ?? [])
        : [];
    content =
      builtInGuide && !cms ? (
        <BuyingGuide guide={builtInGuide} locale={locale} />
      ) : (
        <div className="shell section narrow">
          <Breadcrumb
            locale={locale}
            items={[
              ...(path[0] === "guides" && path.length > 1
                ? [{ label: w.guides, href: `/${locale}/guides` }]
                : []),
              {
                label:
                  policyPage?.title[locale] ?? ({ about: locale === "ar" ? "من نحن" : "About MOPC", contact: locale === "ar" ? "تواصل معنا" : "Contact", faq: locale === "ar" ? "أسئلة شائعة" : "FAQ", guides: w.guides }[route]) ?? route.replaceAll("/", " / "),
                href: `/${locale}/${route}`,
              },
            ]}
          />
          <span className="eyebrow">
            {locale === "ar" ? "موبِك / معلومات" : "MOPC / INFORMATION"}
          </span>
          <h1>
            {policyPage?.title[locale] ??
              {
                about: locale === "ar" ? "من نحن" : "About MOPC",
                contact: locale === "ar" ? "تواصل معنا" : "Contact",
                faq:
                  locale === "ar"
                    ? "أسئلة شائعة"
                    : "Frequently asked questions",
                guides: w.guides,
              }[route] ??
              (locale === "ar" ? "السياسات" : "Policies")}
          </h1>
          {route === "guides" && (
            <div className="stack">
              {buyingGuides
                .filter(
                  (g) =>
                    !guidePages.some(
                      (page) => page.slug === `guides/${g.slug}`,
                    ),
                )
                .map((g) => (
                  <Link
                    className="panel"
                    key={g.slug}
                    href={`/${locale}/guides/${g.slug}`}
                  >
                    <h2>{g.title[locale]}</h2>
                    <p>{g.description[locale]}</p>
                  </Link>
                ))}
            </div>
          )}
          {guidePages.length > 0 && (
            <div className="stack">
              {guidePages.map((guide) => (
                <Link
                  className="panel"
                  key={guide.slug}
                  href={`/${locale}/${guide.slug}`}
                >
                  {guide.title[locale]} ↗
                </Link>
              ))}
            </div>
          )}
          {route === "contact" && (
            <div className="stack">
              <p className="lead">{locale === "ar"
                ? "عندك سؤال عن قطعة غيار أو طلب؟ ابعتلنا رقم القطعة وبيانات العربية، أو رقم الطلب لو اشتريت بالفعل. فريق موبِك يراجع استفسارك ويتواصل معاك."
                : "Need help with a part or order? Send the part reference and vehicle details, or your existing order number. MOPC will review your inquiry and contact you."}</p>
              <StoreContactLinks locale={locale} support={(await shellDataPromise)[0].support} />
              <ContactForm locale={locale} enabled={configured()} />
              <nav className="admin-nav" aria-label={locale === "ar" ? "معلومات الطلبات" : "Order information"}>
                <Link href={`/${locale}/policies/shipping`}>{locale === "ar" ? "الشحن والتوصيل" : "Shipping"}</Link>
                <Link href={`/${locale}/policies/returns`}>{locale === "ar" ? "الاسترجاع والاستبدال" : "Returns and exchanges"}</Link>
              </nav>
            </div>
          )}
          {path[0] === "policies" && policyPage ? (
            <section className="policy-page">
              <link rel="stylesheet" href="/styles/policy-only.css" precedence="default" />
              <div className="policy-header">
                <span className="policy-eyebrow">
                  {locale === "ar" ? "سياسة المتجر" : "Store Policy"}
                </span>
              </div>
              <div className="policy-body">
                {policyPage.body[locale]
                  .split(/\n\s*\n/)
                  .map((paragraph: string, index: number) => {
                    const trimmed = paragraph.trim();
                    if (trimmed.startsWith("#")) {
                      return (
                        <h2 key={index} className="policy-section-title">
                          {trimmed.replace(/^#\s*/, "")}
                        </h2>
                      );
                    }
                    if (trimmed.startsWith(">")) {
                      return (
                        <div key={index} className="policy-callout">
                          <p>{trimmed.replace(/^>\s*/, "")}</p>
                        </div>
                      );
                    }
                    return (
                      <p key={index} className="policy-text">
                        {trimmed}
                      </p>
                    );
                  })}
              </div>
            </section>
          ) : route === "guides" || route === "contact" ? null : route ===
            "about" ? (
            <div className="stack">
              <p className="lead">{locale === "ar"
                ? "موبِك (MOPC) متجر إلكتروني مصري لقطع غيار السيارات الأصلية والبديلة. بنسهّل عليك اختيار القطعة المناسبة ومقارنة الماركات والأسعار بالجنيه المصري والطلب أونلاين."
                : "MOPC is an Egyptian online store for genuine and aftermarket car spare parts. Compare brands, part references and prices in Egyptian pounds, and order online."}</p>
              <section className="stack">
                <h2>{locale === "ar" ? "اختار القطعة بثقة" : "Choose the right part with confidence"}</h2>
                <p>{locale === "ar"
                  ? "ابدأ بماركة عربيتك والموديل أو رقم القطعة. راجع الشركة المصنعة والمواصفات والسنين المسجلة، واتأكد من الموتور لو التوافق محتاج مراجعة. لو الصورة أو بيانات التوافق مش متاحة، تواصل معانا قبل الطلب."
                  : "Start with your vehicle make and model or part number. Check the maker, specifications and recorded years, and confirm the engine where needed. If a photo or fitment details are missing, contact us before ordering."}</p>
                <nav className="admin-nav" aria-label={locale === "ar" ? "تصفح قطع الغيار" : "Browse car parts"}>
                  {brands.filter(b => ["opel", "chevrolet", "mg"].includes(b.slug)).map(b =>
                    <Link key={b.slug} href={`/${locale}/brands/${b.slug}`}>{locale === "ar" ? `قطع غيار ${b.ar}` : `${b.name} parts`}</Link>)}
                  <Link href={`/${locale}/catalog`}>{locale === "ar" ? "كل المنتجات" : "All products"}</Link>
                </nav>
              </section>
              <section className="stack">
                <h2>{locale === "ar" ? "تواصل مع موبِك" : "Get help from MOPC"}</h2>
                <p>{locale === "ar"
                  ? "لو محتاج مساعدة في اختيار القطعة أو عندك استفسار عن طلب سابق، استخدم نموذج التواصل. تقدر تراجع سياسات التوصيل والاسترجاع قبل الشراء."
                  : "For help choosing a part or with an existing order, use our contact form. Read our shipping and returns policies before buying."}</p>
                <nav className="admin-nav">
                  <Link href={`/${locale}/contact`}>{locale === "ar" ? "تواصل معنا" : "Contact us"}</Link>
                  <Link href={`/${locale}/guides/check-part-compatibility`}>{locale === "ar" ? "دليل توافق القطع" : "Fitment guide"}</Link>
                  <Link href={`/${locale}/policies/shipping`}>{locale === "ar" ? "سياسة الشحن" : "Shipping policy"}</Link>
                  <Link href={`/${locale}/policies/returns`}>{locale === "ar" ? "سياسة الاسترجاع" : "Return policy"}</Link>
                </nav>
              </section>
            </div>
          ) : route === "faq" ? (
            <StoreQuestions locale={locale} />
          ) : (
            <p className="notice">
              {locale === "ar"
                ? "هذا المحتوى ينتظر اعتماد التاجر قبل الإطلاق. معلومات الاتصال والسياسات والدليل غير معتمدة بعد."
                : "This content awaits merchant approval before launch. Contact information, policies and guides have not been approved yet."}
            </p>
          )}
        </div>
      );
  } else notFound();
  return (
    <Shell locale={locale} vehicle={vehicle} home={!route} privatePage={path[0] === "order" || route === "track-order"} navBrands={brands} shellData={shellDataPromise}>
      {content}
    </Shell>
  );
}
function Breadcrumb({
  locale,
  items,
}: {
  locale: Locale;
  items: { label: string; href: string }[];
}) {
  const crumbs = [
    { label: locale === "ar" ? "الرئيسية" : "Home", href: `/${locale}` },
    ...items,
  ];
  const base = siteOrigin();
  return (
    <>
      <nav
        className="breadcrumbs"
        aria-label={locale === "ar" ? "مسار التصفح" : "Breadcrumb"}
      >
        {crumbs.map((item, i) => (
          <span key={item.href}>
            {i > 0 ? " / " : ""}
            {i === crumbs.length - 1 ? (
              <span aria-current="page">{item.label}</span>
            ) : (
              <Link href={item.href}>{item.label}</Link>
            )}
          </span>
        ))}
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.label,
              item: new URL(c.href, base).href,
            })),
          }).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
