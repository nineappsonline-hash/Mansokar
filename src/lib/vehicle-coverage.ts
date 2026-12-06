import type { Text } from "./catalog";

type TargetModel = { slug: string; name: Text; note: Text };
type TargetBrand = {
  slug: string;
  name: string;
  ar: string;
  models: TargetModel[];
};
const note = (ar: string, en: string) => ({ ar, en });
export const targetBrands: TargetBrand[] = [
  {
    slug: "opel",
    name: "Opel",
    ar: "أوبل",
    models: [
      {
        slug: "astra-g",
        name: note("أسترا G", "Astra G"),
        note: note("حدد جيل أسترا G والموتور ونوع الهيكل قبل اختيار قطع الغيار، ولا تفترض توافقها مع أسترا H أو J.", "Identify Astra G engine and body style; do not assume interchangeability with Astra H or J."),
      },
      {
        slug: "astra-h",
        name: note("أسترا H", "Astra H"),
        note: note("راجع سنة وموتور أسترا H ومكان تركيب القطعة ورقمها، خصوصًا عند المقارنة مع أسترا J.", "Check Astra H year, engine, fitting position and part number, particularly when comparing with Astra J."),
      },
      {
        slug: "astra-k",
        name: note("أسترا K", "Astra K"),
        note: note("قطع أسترا K مش بالضرورة مطابقة لأجيال أسترا الأقدم؛ راجع الموتور والسنة ورقم القطعة.", "Astra K parts are not necessarily interchangeable with earlier Astra generations; verify engine, year and part number."),
      },
      {
        slug: "corsa",
        name: note("كورسا", "Corsa"),
        note: note("كورسا فيها أجيال متعددة. حدد الجيل وسنة الصنع ومواصفات المحرك قبل مطابقة رقم القطعة.", "Corsa spans multiple generations. Identify generation, year and engine specification before matching part numbers."),
      },
      {
        slug: "astra-j",
        name: note("أسترا J", "Astra J"),
        note: note(
          "لو بتشتري قطعة لأوبل أسترا J، طابق رقم القطعة مع سنة الصنع والموتور ونوع الفتيس. ما تعتمدش على كلمة أسترا بس؛ التوافق المسجل للموديل مش معناه إن القطعة مناسبة لكل فئة أو موتور.",
          "For Opel Astra J parts, match the manufacturer part number with model year, engine and gearbox. 'Astra' alone is not precise enough; a model listing does not confirm every trim or engine.",
        ),
      },
      {
        slug: "insignia-a",
        name: note("إنسيجنيا A", "Insignia A"),
        note: note(
          "في قطع أوبل إنسيجنيا A راجع الجيل والموتور ونوع ناقل الحركة ومكان تركيب القطعة، وبعدين طابق رقم القطعة؛ مجرد تشابه اسم إنسيجنيا أو شكل القطعة مش دليل على التوافق.",
          "For Opel Insignia A, check the generation, engine, transmission and fitting position, then verify the part number. A shared Insignia name or similar appearance does not establish compatibility.",
        ),
      },
      {
        slug: "insignia",
        name: note("انسيجنيا", "Insignia"),
        note: note(
          "حدّد الجيل والموتور ومكان تركيب القطعة؛ اسم انسيجنيا وحده لا يحدد رقم القطعة.",
          "Identify the generation, engine and fitting position; the Insignia name alone does not identify a part number.",
        ),
      },
      {
        slug: "astra",
        name: note("استرا", "Astra"),
        note: note(
          "اذكر جيل أسترا ونوع الهيكل مع السنة والموتور، ولا تعتبر قطع الأجيال المختلفة متبادلة تلقائيًا.",
          "Include the Astra generation and body style alongside year and engine; do not assume parts interchange between generations.",
        ),
      },
      {
        slug: "grandland",
        name: note("جراند لاند", "Grandland"),
        note: note(
          "اكتب الاسم الكامل لجراند لاند أو جراند لاند X كما في بيانات العربية، وراجع الموتور ورقم القطعة.",
          "Use the full Grandland or Grandland X designation from the vehicle records and check engine and part number.",
        ),
      },
      {
        slug: "crossland",
        name: note("كروس لاند", "Crossland"),
        note: note(
          "وضّح اسم كروس لاند أو كروس لاند X وسنة الصنع والموتور قبل مطابقة قطع الصيانة.",
          "Specify Crossland or Crossland X, model year and engine before matching service parts.",
        ),
      },
    ],
  },
  {
    slug: "mg",
    name: "MG",
    ar: "إم جي",
    models: [
      {
        slug: "5",
        name: note("5", "5"),
        note: note(
          "MG 5 وMG 6 موديلان مختلفان؛ راجع رقم القطعة بدل افتراض توافق القطع بينهما.",
          "MG 5 and MG 6 are distinct models; check the part number rather than assuming interchangeability.",
        ),
      },
      {
        slug: "6",
        name: note("6", "6"),
        note: note(
          "حدّد نسخة MG 6 وسنة الصنع والموتور؛ التشابه مع أسماء قطع MG 5 لا يؤكد التوافق.",
          "Identify the MG 6 version, year and engine; a similar MG 5 part name does not confirm compatibility.",
        ),
      },
      {
        slug: "hs",
        name: note("HS", "HS"),
        note: note(
          "دوّن جيل MG HS وبيانات الموتور ونسخة العربية كما في مستنداتها، خاصة قبل طلب قطعة ميكانيكية أو كهربائية.",
          "Record the MG HS generation, engine and version from its documents, especially for mechanical or electrical parts.",
        ),
      },
      {
        slug: "rx5-plus",
        name: note("RX5 بلس", "RX5 Plus"),
        note: note("راجع نسخة RX5 Plus وسنة الصنع والموتور وبيانات القطعة؛ التشابه مع RX5 لا يضمن توافق كل الأجزاء.", "Check RX5 Plus version, year, engine and part number; similarity to RX5 does not confirm all parts interchange."),
      },
      {
        slug: "7",
        name: note("MG 7", "MG 7"),
        note: note("حدد سنة الصنع والموتور والفئة لقطع MG 7؛ ما تعتمدش على اسم MG عند مقارنة موديلات مختلفة.", "Specify MG 7 year, engine and trim; the MG brand alone does not confirm compatibility across models."),
      },
      {
        slug: "rx5",
        name: note("RX5", "RX5"),
        note: note(
          "ميّز جيل RX5 ونسخة الموتور، وراجع الوصلات ومكان التركيب ورقم القطعة عند المطابقة.",
          "Distinguish the RX5 generation and engine version, and compare connectors, fitting position and part number.",
        ),
      },
      {
        slug: "zs",
        name: note("ZS", "ZS"),
        note: note(
          "اكتب نسخة MG ZS والموتور بالكامل؛ الاسم التجاري أو شكل القطعة وحده لا يثبت التوافق.",
          "Provide the full MG ZS version and engine; the model name or a part's appearance alone does not prove compatibility.",
        ),
      },
    ],
  },
  {
    slug: "chevrolet",
    name: "Chevrolet",
    ar: "شيفروليه",
    models: [
      {
        slug: "optra",
        name: note("أوبترا", "Optra"),
        note: note("أوبترا وأوبترا الجديدة قد تختلف قطعهم حسب الجيل والموتور. طابق رقم القطعة والسنة قبل الشراء.", "Optra generations may differ in part fitment. Verify model year, engine and recorded part number."),
      },
      {
        slug: "new-optra",
        name: note("نيو أوبترا", "New Optra"),
        note: note("حدد جيل نيو أوبترا وسنة العربية والموتور؛ الاسم وحده لا يثبت توافق القطع مع أوبترا الأقدم.", "Check New Optra generation, year and engine; the name alone does not prove fitment with older Optra."),
      },
      {
        slug: "aveo",
        name: note("أفيو", "Aveo"),
        note: note("حدد سنة الصنع ونسخة الموتور والشكل عند اختيار قطع أفيو، وراجع رقم القطعة.", "For Aveo, check model year, engine version and body variant against the part number."),
      },
      {
        slug: "lanos",
        name: note("لانوس", "Lanos"),
        note: note("في قطع لانوس راجع الموتور وسنة الصنع ومكان تركيب القطعة، وما تعتمدش على شكل القطعة فقط.", "For Lanos parts, verify engine, model year and fitting position rather than relying on visual similarity."),
      },
      {
        slug: "spark",
        name: note("سبارك", "Spark"),
        note: note("حدد جيل سبارك وسنة الصنع والموتور وتأكد من رقم القطعة المناسب.", "Identify Spark generation, year and engine and match the correct part number."),
      },
      {
        slug: "sonic",
        name: note("سونيك", "Sonic"),
        note: note("قطع شيفروليه سونيك ممكن تختلف حسب نسخة المحرك والفتيس؛ راجع رقم القطعة قبل الطلب.", "Sonic parts can vary by engine and transmission; verify part number before ordering."),
      },
      {
        slug: "cruze",
        name: note("كروز", "Cruze"),
        note: note(
          "حدّد سنة كروز والموتور وناقل الحركة عند طلب القطع المرتبطة به؛ رقم القطعة أهم من التشابه في الشكل.",
          "Specify Cruze year, engine and transmission where relevant; part numbers matter more than visual similarity.",
        ),
      },
      {
        slug: "malibu",
        name: note("ماليبو", "Malibu"),
        note: note(
          "راجع جيل ماليبو والموتور ومكان تركيب القطعة؛ لا تفترض أن قطع كروز تناسبها لمجرد اشتراك الماركة.",
          "Check Malibu generation, engine and fitting position; sharing the Chevrolet brand does not establish Cruze compatibility.",
        ),
      },
      {
        slug: "captiva",
        name: note("كابتيفا", "Captiva"),
        note: note(
          "كابتيفا ليها أكتر من جيل ومواصفات. حدد سنة الصنع والموتور ورقم القطعة علشان تلاقي القطعة المناسبة.",
          "Captiva can refer to different configurations and generations; match year, engine and part number before ordering.",
        ),
      },
    ],
  },
  {
    slug: "renault",
    name: "Renault",
    ar: "رينو",
    models: [
      {
        slug: "logan",
        name: note("لوجان", "Logan"),
        note: note(
          "قطع رينو لوجان بتختلف حسب الجيل وسنة الصنع ونسخة المحرك. طابق رقم القطعة ومكان تركيبها، وما تفترضش إن قطع نيو لوجان مطابقة تلقائيًا.",
          "Renault Logan parts vary by generation, year and engine. Match the part number and installation position; do not assume New Logan parts interchange.",
        ),
      },
      {
        slug: "new-logan",
        name: note("نيو لوجان", "New Logan"),
        note: note(
          "قبل شراء قطع نيو لوجان، حدد سنة الصنع والموتور وقارن رقم القطعة. تشابه الاسم مع لوجان الأقدم لا يثبت توافق القطع.",
          "For New Logan, check model year, engine and part number. A shared Logan name does not establish fitment with earlier generations.",
        ),
      },
      {
        slug: "sandero",
        name: note("سانديرو", "Sandero"),
        note: note(
          "حدد جيل رينو سانديرو والمحرك ومكان تركيب القطعة، وراجع رقم القطعة؛ ما تعتبرش التوافق مع لوجان أو ستيب واي تلقائيًا.",
          "For Renault Sandero, verify the generation, engine, mounting position and part number. Do not assume compatibility with Logan or Stepway.",
        ),
      },
      {
        slug: "stepway",
        name: note("سانديرو ستيب واي", "Sandero Stepway"),
        note: note(
          "في قطع سانديرو ستيب واي، راجع جيل العربية والموتور واختلافات العفشة والهيكل قبل اختيار أي بديل.",
          "For Sandero Stepway, verify generation, engine and relevant suspension or body differences before selecting an alternative part.",
        ),
      },
      {
        slug: "duster",
        name: note("داستر", "Duster"),
        note: note(
          "داستر ليها أجيال وتجهيزات مختلفة. راجع سنة الصنع والموتور ونظام الدفع ومكان القطعة قبل تأكيد التوافق.",
          "Duster has different generations and configurations. Check year, engine, drivetrain and fitting position before confirming fitment.",
        ),
      },
      {
        slug: "megane",
        name: note("ميجان", "Megane"),
        note: note(
          "اسم ميجان لوحده مش كفاية. حدد الجيل والموتور وسنة الصنع، وبعدها طابق رقم القطعة بدل الاعتماد على التشابه في الشكل.",
          "Megane alone is not enough. Identify the generation, engine and year, then match the part number instead of relying on appearance.",
        ),
      },
      {
        slug: "megane-2",
        name: note("ميجان 2", "Megane II"),
        note: note(
          "قطع ميجان 2 مش بالضرورة تركب ميجان 3. راجع الموتور والفتيس والسنة ورقم القطعة لكل منتج.",
          "Megane II parts are not automatically interchangeable with Megane III. Check engine, gearbox, year and recorded part number.",
        ),
      },
      {
        slug: "megane-3",
        name: note("ميجان 3", "Megane III"),
        note: note(
          "في ميجان 3 حدد الموتور ونسخة الهيكل وسنة الصنع، وراجع رقم القطعة خصوصًا للأجزاء الكهربائية والميكانيكية.",
          "For Megane III, verify engine, body variant and year, especially for electrical and mechanical parts.",
        ),
      },
      {
        slug: "megane-4",
        name: note("ميجان 4", "Megane IV"),
        note: note(
          "اختلاف نسخ ميجان 4 ممكن يغيّر بعض القطع. استخدم رقم القطعة والموتور وبيانات النسخة قبل الطلب.",
          "Megane IV trim and powertrain differences can change part fitment. Match the part number, engine and configuration before ordering.",
        ),
      },
      {
        slug: "fluence",
        name: note("فلوانس", "Fluence"),
        note: note(
          "في فلوانس راجع سنة الصنع والموتور وموضع تركيب القطعة. التشابه مع ميجان مش دليل كافي على توافق المنتج.",
          "For Fluence, verify year, engine and fitting position. Similarities to Megane do not prove part interchangeability.",
        ),
      },
      {
        slug: "clio",
        name: note("كليو", "Clio"),
        note: note(
          "حدد جيل كليو وسنة الصنع والمحرك قبل اختيار القطعة؛ أسماء الموديلات المشتركة لا تكفي لتأكيد التوافق.",
          "Identify Clio generation, year and engine before choosing parts; the shared model name alone does not confirm fitment.",
        ),
      },
      {
        slug: "captur",
        name: note("كابتشر", "Captur"),
        note: note(
          "راجع جيل كابتشر والموتور والفتيس ونسخة العربية عند مطابقة قطع الصيانة أو الكهرباء.",
          "Verify Captur generation, engine, transmission and configuration for service or electrical parts.",
        ),
      },
      {
        slug: "kadjar",
        name: note("كادجار", "Kadjar"),
        note: note(
          "في رينو كادجار راجع سنة الصنع والموتور ورقم القطعة، خصوصًا لو فيه أكثر من نسخة من نفس المكون.",
          "For Kadjar, confirm year, engine and part number, particularly when multiple versions of the same component exist.",
        ),
      },
    ],
  },
  {
    slug: "peugeot",
    name: "Peugeot",
    ar: "بيجو",
    models: [
      {
        slug: "2008",
        name: note("2008", "2008"),
        note: note(
          "2008 هو اسم الموديل وليس سنة الصنع. اذكر سنة تصنيع عربيتك والجيل والموتور بشكل منفصل.",
          "2008 is the model name, not the build year. Provide the vehicle's actual year, generation and engine separately.",
        ),
      },
      {
        slug: "3008",
        name: note("3008", "3008"),
        note: note(
          "حدّد جيل 3008 وسنة الصنع والموتور؛ مشاركة الاسم أو بعض المكونات مع موديل آخر لا تكفي للمطابقة.",
          "Identify the 3008 generation, year and engine; shared naming or components with another model does not establish a match.",
        ),
      },
    ],
  },
  {
    slug: "citroen",
    name: "Citroën",
    ar: "سيتروين",
    models: [
      {
        slug: "c3",
        name: note("C3", "C3"),
        note: note(
          "وضّح هل العربية C3 أم C3 Aircross؛ لا نعتبر الاسمين موديلًا واحدًا عند تأكيد توافق القطع.",
          "Specify C3 or C3 Aircross; these names are not treated as one model when confirming fitment.",
        ),
      },
      {
        slug: "c5",
        name: note("C5", "C5"),
        note: note(
          "وضّح هل عربيتك C5 ولا C5 Aircross، وحدد الجيل والموتور علشان نتأكد إن القطعة مناسبة.",
          "Distinguish C5 from C5 Aircross and provide generation and engine; fitment requires an explicit configuration match.",
        ),
      },
    ],
  },
];

// Saved records are authoritative. Editorial targets may provide copy for an
// existing model, but must never recreate a deleted make or model in navigation.
export function coveredBrands(
  existing: { slug: string; name: string; ar: string; models: string[] }[],
) {
  return existing.map((brand) => ({
    ...brand,
    models: [...new Set(brand.models)],
  }));
}
export function targetModel(brand: string, model: string) {
  return targetBrands
    .find((b) => b.slug === brand)
    ?.models.find((m) => m.slug === model);
}


/** Reuse only curated, model-specific buying notes for actual catalogue models.
 * Missing editorial notes are skipped rather than fabricating specifications.
 */
export function brandModelBuyingNotes(
  brand: string,
  models: { slug: string; name: Text }[],
) {
  return models.flatMap((model) => {
    const note = targetModel(brand, model.slug)?.note;
    return note
      ? [{ slug: model.slug, name: model.name, note }]
      : [];
  });
}
