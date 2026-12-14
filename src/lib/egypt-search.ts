import type { Product } from "./catalog";

// Search terms reflect the section, never an assertion of stock for a model.
export const egyptCategories: Record<string, [string,string,string]> = {
  brakes: ["تيل فرامل وطنابير سيارات", "بتدور على سعر تيل فرامل أمامي أو خلفي؟ قارن أسعار التيل والطنابير في مصر وراجع قطر الطنبورة ورقم القطعة حسب موديل عربيتك.", "Brake Pads and Discs"],
  filters: ["فلاتر زيت وهواء وتكييف وبنزين", "اختار فلتر زيت أو فلتر هواء أو تكييف أو بنزين لعربيتك. قارن الأسعار بالجنيه وراجع نوع الموتور ومقاس الفلتر ورقمه.", "Oil, Air, Cabin and Fuel Filters"],
  suspension: ["قطع غيار عفشة ومساعدين ومقصات", "قارن أسعار المساعدين والمقصات وقطع العفشة. حدد أمامي أو خلفي ويمين أو شمال، وطابق رقم القطعة مع موديل عربيتك وسنة الصنع.", "Suspension Parts and Shock Absorbers"],
  "belts-bearings": ["سيور وبلي وشدادات سيارات", "بتدور على سير كاتينة أو سير دينامو؟ قارن أسعار السيور والبلي والشدادات وراجع كود السير وعدد المجاري ونوع الموتور.", "Engine Belts, Bearings and Tensioners"],
  ignition: ["بوجيهات وموبينات سيارات", "قارن سعر طقم البوجيهات والموبينة حسب موديل العربية وسعة الموتور. راجع كود البوجيه وعدد القطع في الطقم قبل الشراء.", "Spark Plugs and Ignition Coils"],
  "oils-fluids": ["زيت موتور وزيت فتيس وسوائل تبريد", "قارن أسعار زيوت السيارات حسب اللزوجة وحجم العبوة. راجع مواصفة زيت الموتور أو زيت الفتيس في كتالوج عربيتك قبل الطلب.", "Engine Oil, Transmission Fluid and Coolant"],
  cooling: ["ردياتير وطلمبة مياه وقطع تبريد وتكييف", "شوف أسعار قطع تبريد وتكييف السيارات في مصر. قارن بين أنواع الردياتير وطلمبات المياه ومراوح التبريد حسب موديل العربية والموتور.", "Radiators, Water Pumps and AC Parts"],
  "fuel-system": ["طلمبات بنزين وقطع دورة الوقود", "بتدور على طلمبة بنزين كاملة ولا قلب الطلمبة؟ راجع تفاصيل القطعة ورقمها وقارن السعر حسب موديل عربيتك وسعة الموتور.", "Fuel Pumps and Fuel System Parts"],
  sensors: ["حساسات سيارات للكرنك والشكمان وABS", "قارن أسعار حساس كرنك وحساس شكمان وحساس ABS. راجع مكان تركيب الحساس وشكل الفيشة ورقم القطعة قبل الطلب.", "Crankshaft, Oxygen and ABS Sensors"],
  "gaskets-seals": ["جوانات موتور وأويل سيل", "شوف أسعار جوان وش سلندر وجوان غطاء تاكيهات وأويل سيل كرنك. طابق كود الموتور ومكان تركيب القطعة مع بيانات عربيتك.", "Engine Gaskets and Oil Seals"],
  "mechanical-parts": ["قطع غيار موتور وأجزاء ميكانيكية", "دور على قطع غيار الموتور برقم القطعة أو موديل عربيتك. قارن أسعار الأجزاء الميكانيكية وراجع سعة الموتور وسنة الصنع.", "Engine and Mechanical Parts"],
  wipers: ["ريش مساحات زجاج السيارات", "اختار ريش مساحات أمامية أو خلفية لعربيتك. راجع طول كل ريشة ونوع التثبيت وقارن سعر الريشة الواحدة بسعر الطقم.", "Windscreen Wiper Blades"],
};

export function egyptPartName(p: Pick<Product,"category"|"name"|"partNumber">) {
  const name = p.name.ar.trim().replace(/\s+/g, " ")
    .replace(/امام[يى]/g,"أمامي").replace(/خلفى/g,"خلفي");
  if (p.category === "mechanical-parts" && /^(0280142486|0280142488|37430|ADG074241)$/.test(p.partNumber) && /^E VAP( 1\.[46])?$/i.test(name))
    return "صمام بخار البنزين " + name.replace(/^E VAP/i, "EVAP");
  if (p.category === "brakes" || /^(طقم )?(تيل|طنابير) (أمامي|خلفي)/.test(name))
    return name.replace(/^(طقم )?(تيل|طنابير)(?= (?:أمام|خلف)|$)/, "$1$2 فرامل");
  return name.replace(/^طلمبه /,"طلمبة ").replace(/كاتينه(?= |$)/g,"كاتينة");
}

export function arabicVehicle(label: string) {
  return label.replace(/\bMokka\b/i,"موكا").replace(/\bInsignia\b/i,"إنسيجنيا")
    .replace(/استرا j$/i,"أسترا J").replace(/استرا H$/i,"أسترا H");
}

/** The 4L label and the English record both identify this specific bottle as 5W-30.
 * Stop applying the display correction if the merchant updates the record. */
export function localizedCatalogItem(p: Product): Product {
  if (p.id === "5f30da70-7d2a-4af2-b60d-a414d29ba9df" &&
      p.name.ar === "زيت موتور 4 لتر 5W40" && p.name.en === "Engin oil 4 Litre 5W30")
    return { ...p, name: { ar: "زيت موتور 4 لتر 5W30", en: "Engine oil 4 Litre 5W30" } };
  if (p.name.ar && /^E VAP/i.test(p.name.ar))
    return { ...p, name: { ...p.name, ar: egyptPartName(p) } };
  return p;
}
