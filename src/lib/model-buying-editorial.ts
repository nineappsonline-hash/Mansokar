import type { Text } from "./catalog";

export type ModelBuyingQuestion = {
  question: Text;
  answer: Text;
};

type ModelEditorial = {
  intro: Text;
  reviewSteps: Text[];
  questions: ModelBuyingQuestion[];
};

const text = (ar: string, en: string): Text => ({ ar, en });

/** Editorial explanations only for catalogued target models.
 * These do NOT assert that every engine/trim is compatible.
 * Live inventory, prices and part references always come from the catalog.
 */
const editorial: Record<string, ModelEditorial> = {
  "opel/astra-j": {
    intro: text(
      "لو بتدور على قطع غيار أوبل أسترا J في مصر، ابدأ برقم القطعة الأصلي وبيانات الموتور والفتيس قبل مقارنة الأسعار. كتالوج الموديل بيعرض القطع المسجلة له، مش ضمان توافق مع كل سنة أو فئة.",
      "Shopping for Opel Astra J parts in Egypt? Start with the manufacturer's part reference, engine and gearbox before comparing prices. Model-linked listings do not guarantee a fit for every year or trim."
    ),
    reviewSteps: [
      text("راجع إن العربية أسترا J تحديدًا، مش أسترا H أو K.", "Confirm the car is Astra J, not Astra H or K."),
      text("راجع سنة الإنتاج والموتور ونوع ناقل الحركة، خصوصًا للقطع الميكانيكية.", "Verify model year, engine and transmission, especially for mechanical parts."),
      text("قارن رقم القطعة والجهة ومكان التركيب قبل الدفع.", "Match the part number, side and installation position before paying."),
    ],
    questions: [
      { question: text("هل كل قطع أسترا J تنفع لكل الموتورات؟", "Do all Astra J parts fit every engine?"),
        answer: text("لأ. ممكن نفس الموديل يكون ليه أكتر من موتور أو فتيس. التوافق لازم يتأكد من رقم القطعة ومواصفات العربية، مش اسم أسترا J وحده.", "No. Different engines and gearboxes can require different parts. Confirm the precise reference and vehicle specification rather than relying on the Astra J name.") },
      { question: text("إزاي أقارن أسعار قطع غيار أسترا J؟", "How should I compare Astra J parts prices?"),
        answer: text("قارن رقم المصنع وماركة القطعة وحالة المنتج والعدد في العبوة، وبعدها السعر المعروض بالجنيه والشحن. ما تقارنش طقم بقطعة مفردة.", "Compare manufacturer reference, brand, condition and pack quantity first, then the listed EGP price and delivery. Do not compare a full kit with a single item.") },
      { question: text("أعمل إيه لو رقم قطعة أسترا J مش ظاهر؟", "What if my Astra J part number is missing?"),
        answer: text("ابعت رقم القطعة القديمة وبيانات سنة العربية والموتور لفريق MOPC للمراجعة؛ مش هنفترض إن قطعة من جيل أسترا تاني تنفع تلقائيًا.", "Send the old part number, year and engine details to MOPC for review. A similar part from another Astra generation is not automatically compatible.") },
    ],
  },
  "opel/insignia-a": {
    intro: text("قطع غيار أوبل إنسيجنيا A لازم تتراجع حسب الجيل والموتور ونوع الفتيس. استخدم روابط فئات الكتالوج وأرقام القطع المتاحة للموديل، وراجع تفاصيل التركيب قبل الطلب.",
      "For Opel Insignia A spare parts, verify generation, engine and transmission. Use model-specific category links and recorded part references, then check fitting details before ordering."),
    reviewSteps: [
      text("أكد إن الجيل إنسيجنيا A وليس إنسيجنيا بجيل مختلف.", "Confirm Insignia A rather than a different Insignia generation."),
      text("راجع الموتور وناقل الحركة ومكان القطعة، خصوصًا يمين أو شمال.", "Check engine, gearbox and fitting position, including left versus right."),
      text("طابق رقم الجزء وماركته وحالة العبوة مع طلبك.", "Match the part number, item maker and package condition to your order."),
    ],
    questions: [
      { question: text("هل قطع إنسيجنيا A مناسبة لكل سنوات الموديل؟", "Do Insignia A parts fit every model year?"),
        answer: text("مش بالضرورة. التوافق المسجل مرتبط بالموديل، لكن بعض القطع تختلف حسب سنة الصنع والموتور أو تجهيزات العربية. طابق رقم القطعة أولًا.", "Not necessarily. A model-linked listing can vary by year, engine or equipment. Match the exact part number first.") },
      { question: text("إزاي ألاقي قطعة إنسيجنيا A بالرقم؟", "How do I find an Insignia A part by reference number?"),
        answer: text("استخدم رقم القطعة الموجود على القطعة الأصلية، وبعدها راجع ماركة القطعة والوصف والتوافق في صفحة المنتج.", "Search the part number printed on the old item, then verify the manufacturer, description and recorded fitment on the product page.") },
      { question: text("أراجع إيه قبل طلب قطع الفتيس أو الموتور؟", "What should I check before buying engine or transmission parts?"),
        answer: text("أكد كود الموتور والفتيس وسنة الصنع ومكان التركيب. لو البيانات ناقصة، اطلب مراجعة من المتجر قبل الدفع.", "Confirm engine and transmission codes, model year and fitting position. Request a review before payment if those details are missing.") },
    ],
  },
  "opel/grandland-x": {
    intro: text("في أوبل جراند لاند X، اسم الموديل لوحده مش كفاية لمطابقة قطعة الغيار. راجع الجيل وسنة الإنتاج والموتور ورقم القطعة؛ كتالوج MOPC بيعرض المنتجات المرتبطة بالموديل فقط.",
      "For Opel Grandland X parts, the model name alone is insufficient. Check generation, model year, engine and reference number. MOPC shows only catalogued model-linked products."),
    reviewSteps: [
      text("أكد إن العربية Grandland X ولا Grandland بدون X.", "Check whether your vehicle is Grandland X or Grandland without the X designation."),
      text("راجع سنة الموديل والموتور والفتيس قبل اختيار القطع.", "Check model year, engine and gearbox before choosing parts."),
      text("طابق رقم القطعة على العبوة أو القطعة القديمة مع المعروض.", "Match the reference on the item or packaging against the listing."),
    ],
    questions: [
      { question: text("هل قطع جراند لاند X تنفع لجراند لاند العادية؟", "Are Grandland X parts interchangeable with Grandland?"),
        answer: text("مش بالاسم بس. لازم تطابق رقم القطعة ونسخة العربية؛ اختلاف التسمية أو الجيل ممكن يغيّر التوافق.", "Do not assume so from the name. Verify part numbers and the exact vehicle version; trim and generation can matter.") },
      { question: text("هل توافر القطعة على صفحة جراند لاند X يثبت التوافق؟", "Does a Grandland X listing guarantee fitment?"),
        answer: text("المنتج مسجل للموديل في الكتالوج، لكن ده مش تأكيد لكل موتور أو سنة. طابق رقم القطعة ومواصفات عربيتك قبل الشراء.", "It means the item is recorded against the model, not that it fits every engine or year. Confirm the reference and vehicle configuration.") },
      { question: text("إزاي أطلب قطعة مش موجودة بالرقم؟", "How can I request a part that is not listed?"),
        answer: text("استخدم طلب مراجعة قطعة، وابعت رقمها وسنة العربية والموتور. ما تختارش قطعة قريبة في الاسم بدل ما تتأكد.", "Use the part request form and include the reference, year and engine. Do not substitute a similarly named item without verification.") },
    ],
  },
  "chevrolet/cruze": {
    intro: text("صفحة قطع غيار شيفروليه كروز بتجمع القطع المسجلة للموديل في MOPC. قبل مقارنة أسعار الصيانة أو القطع الميكانيكية، راجع سنة التصنيع والموتور ورقم القطعة ومكان التركيب.",
      "The Chevrolet Cruze page groups parts registered to this model in MOPC. Before comparing maintenance or mechanical items, verify model year, engine, reference number and fitting position."),
    reviewSteps: [
      text("حدد سنة شيفروليه كروز والموتور ونوع ناقل الحركة.", "Identify your Cruze model year, engine and transmission."),
      text("راجع مكان تركيب القطعة: قدام أو ورا، يمين أو شمال.", "Confirm front or rear and left or right fitting position."),
      text("قارن رقم القطعة وعبوتها قبل مقارنة السعر النهائي مع الشحن.", "Compare reference and package details before the EGP price and shipping."),
    ],
    questions: [
      { question: text("هل كل قطع شيفروليه كروز نفس رقم القطعة لكل سنة؟", "Do all Cruze model years use the same part numbers?"),
        answer: text("لأ. ممكن تختلف القطعة حسب السنة والموتور أو موضع التركيب. ابحث برقم القطعة القديمة وتأكد من التوافق.", "No. Parts can vary by year, engine or position. Use the old part reference and confirm fitment.") },
      { question: text("إزاي أختار قطع فرامل أو عفشة كروز؟", "How should I choose Cruze brake or suspension parts?"),
        answer: text("راجع الجهة ومكان التركيب ومحتويات الطقم، ورقم القطعة ومواصفات الموتور أو الفئة لو مؤثرة. ما تعتمدش على صورة مشابهة.", "Verify fitting side, location, package quantity, part number and relevant trim or engine. A similar-looking image is not fitment proof.") },
      { question: text("ألاقي أسعار قطع غيار كروز فين؟", "Where can I check Cruze spare parts prices?"),
        answer: text("الأسعار الحالية بالجنيه المصري موجودة على كروت المنتجات المنشورة؛ أضف تكلفة الشحن حسب محافظتك عند إتمام الطلب.", "Current EGP prices appear on published product cards; check governorate-based delivery fees during checkout.") },
    ],
  },
  "chevrolet/captiva": {
    intro: text("لو بتدوّر على قطع غيار شيفروليه كابتيفا، راجع جيل العربية وسنة الصنع والموتور الأول؛ موديلات كابتيفا المختلفة مش شرط تشترك في نفس أرقام القطع. الصفحة تعرض القطع المسجلة في كتالوج MOPC.",
      "When shopping for Chevrolet Captiva parts, identify generation, year and engine first. Captiva versions do not necessarily share part numbers; this page shows MOPC's model-linked catalog."),
    reviewSteps: [
      text("حدد جيل كابتيفا وسنة العربية من بياناتها الرسمية.", "Identify the Captiva generation and model year from its documentation."),
      text("راجع الموتور وناقل الحركة قبل شراء القطع الميكانيكية.", "Check engine and transmission before buying mechanical components."),
      text("طابق رقم القطعة وموضعها، واطلب مراجعة عند أي اختلاف.", "Match the reference and fitting location; request a review for mismatches."),
    ],
    questions: [
      { question: text("هل قطع كابتيفا بتناسب كل أجيال العربية؟", "Do Captiva parts fit all generations?"),
        answer: text("مش بالضرورة. الأجيال والموتورات ممكن تختلف، ولازم التوافق يتأكد برقم القطعة وبيانات السيارة.", "Not necessarily. Generations and engines may differ, so confirm the part reference and vehicle details.") },
      { question: text("إزاي أطلب قطعة كابتيفا برقم المصنع؟", "How can I order a Captiva part by manufacturer number?"),
        answer: text("قارن الرقم على القطعة القديمة أو العبوة مع الرقم المعروض، وراجع الموديل وسنة الصنع قبل الطلب.", "Compare the number on the old item or packaging to the listing and verify model and year before ordering.") },
      { question: text("إيه اللي أعمله لو قطعة كابتيفا مش متوفرة في النتائج؟", "What if a Captiva part is missing from the catalog?"),
        answer: text("ابعت طلب مراجعة برقم القطعة ومواصفات العربية؛ عدم وجود المنتج في النتائج مش معناه إن قطعة تانية بتناسبه.", "Submit a part request with the reference and car specifications. A missing result does not mean a different part fits.") },
    ],
  },
  "opel/crossland-x": {
    intro: text(
      "لو بتدور على قطع غيار أوبل كروسلاند X في مصر، استخدم فئات القطع المسجلة للموديل وقارن رقم كل قطعة ببيانات عربيتك. اسم الموديل لوحده مش تأكيد للتوافق بين المحركات أو السنوات.",
      "For Opel Crossland X parts in Egypt, browse catalog items recorded against this model and compare each reference with your own vehicle details. Model naming alone does not guarantee fitment across engines and years."
    ),
    reviewSteps: [
      text("حدد سنة تصنيع كروسلاند X والموتور والفتيس من بيانات عربيتك.", "Confirm your Crossland X model year, engine and transmission."),
      text("راجع رقم القطعة على القديمة أو مستندات العربية وقارنه بالمنتج.", "Compare the old part or vehicle-document reference with the listing."),
      text("بالنسبة للفرامل والعفشة راجع موضع التركيب والمواصفات قبل الدفع.", "For brakes and suspension, confirm fitting position and specification before paying."),
    ],
    questions: [
      { question: text("هل كل قطع كروسلاند X تنفع لكل السنوات؟", "Do Crossland X parts fit every model year?"),
        answer: text("مش بالضرورة. راجع سنة التصنيع والموتور ورقم القطعة؛ وجود المنتج في كتالوج الموديل مش ضمان توافق لكل نسخة.", "Not necessarily. Check model year, engine and part number; a model-linked listing is not a guarantee for every variant.") },
      { question: text("إزاي أقارن أسعار قطع كروسلاند X؟", "How can I compare Crossland X parts prices?"),
        answer: text("قارن رقم القطعة والماركة والعدد في العبوة أولًا، وبعدها السعر المعروض بالجنيه وتكلفة الشحن وقت الطلب.", "First compare the part reference, brand and pack quantity, then the listed EGP price and delivery cost at checkout.") },
      { question: text("أعمل إيه لو مش لاقي رقم القطعة؟", "What if the part number is missing?"),
        answer: text("ابعت طلب مراجعة ببيانات الموتور وسنة العربية ورقم القطعة لو متاح، بدل اختيار قطعة لمجرد تشابه شكلها.", "Request a review with engine, year and any known reference rather than choosing a part by appearance alone.") },
    ],
  },
  "mg/zs": {
    intro: text(
      "قطع غيار MG ZS المعروضة هنا مرتبطة بالموديل حسب بيانات الكتالوج. راجع سنة التصنيع والموتور ورقم القطعة، خصوصًا لو العربية من نسخة أو جيل مختلف.",
      "MOPC lists spare parts linked to the MG ZS model in its catalog. Verify model year, engine and the recorded part reference, especially across versions or generations."
    ),
    reviewSteps: [
      text("حدد هل العربية MG ZS وأي سنة ومواصفات موتور.", "Identify your MG ZS model year and engine specification."),
      text("قارن رقم القطعة والجهة ومكان التركيب بدل الاعتماد على اسم الموديل.", "Compare the part reference, side and fitting location rather than relying on model name."),
      text("راجع السعر وبيانات المنتج المعروضة واطلب تأكيد التوافق لو مش واضح.", "Review the displayed price and specifications, and request a fitment check if unclear."),
    ],
    questions: [
      { question: text("هل قطع MG ZS مناسبة لكل النسخ؟", "Do MG ZS parts fit all versions?"),
        answer: text("لأ، ممكن تختلف حسب السنة والموتور والنسخة. لازم مطابقة رقم القطعة ومواصفات العربية.", "No. Parts can differ by year, engine and variant. Match the reference and actual vehicle specification.") },
      { question: text("إزاي أعرف السعر المناسب لقطعة MG ZS؟", "How do I compare an MG ZS part price?"),
        answer: text("اتأكد إنك بتقارن نفس رقم القطعة والماركة والكمية قبل مقارنة الأسعار بالجنيه.", "Check that the reference, brand and quantity match before comparing EGP prices.") },
      { question: text("أعمل إيه لو مش موجود توافق مؤكد؟", "What if fitment is not confirmed?"),
        answer: text("ابعت رقم القطعة ومواصفات عربيتك للمراجعة قبل الشراء؛ ما نفترضش التوافق تلقائيًا.", "Send the reference and your vehicle details for a review before purchasing; fitment is never assumed.") },
    ],
  },
};

export function modelBuyingEditorial(make: string, model: string): ModelEditorial | undefined {
  return editorial[`${make}/${model}`];
}
