import type { Text } from "./catalog";
const text = (ar: string, en: string): Text => ({ ar, en });
export const buyingGuides = [
  {
    slug: "calculate-car-service-cost-egypt",
    title: text("إزاي تحسب تكلفة صيانة عربيتك في مصر؟", "How to estimate car service costs in Egypt"),
    description: text("احسب تكلفة قطع الغيار والمصنعية والشحن بالجنيه، وقارن عرضين لنفس الموديل من غير ما تحسب الطقم مرتين أو تخلط سعر العبوة بسعر اللتر.", "Compare parts, labour and delivery in EGP for your model. Check pack sizes and quantities before comparing two service quotes."),
    sections: [
      {
        heading: text("اكتب المطلوب لكل بند", "List the items in your quote"),
        body: text("ابدأ بعرض المركز وجدول الصيانة الخاص بعربيتك. اكتب الماركة والموديل وسنة الصنع والموتور، وبعدها سجّل رقم كل قطعة والكمية المطلوبة. لو العرض مكتوب فيه «فلاتر» بس، اطلب سعر كل فلتر لوحده.", "Use your service schedule and garage quote. Record the make, model, year and engine, then list the reference and quantity for each item. Ask for individual lines if the quote groups several filters."),
      },
      {
        heading: text("قارن نفس الكمية", "Compare like quantities"),
        body: text("اتأكد إذا كان السعر للقطعة ولا للطقم. في الزيوت، اقسم سعر العبوة على عدد اللترات للمقارنة، لكن احسب قيمة العبوات الكاملة اللي هتشتريها في الإجمالي. راجع المواصفة قبل مقارنة السعر.", "Check whether the price covers one item or a set. Compare oil prices per litre for the same specification, then budget for the full containers you need to buy."),
      },
      {
        heading: text("مثال حسابي بالجنيه المصري", "A worked example in Egyptian pounds"),
        body: text("لو سعر القطعة ٣٠٠ جنيه ومحتاج قطعتين، يبقى المجموع ٦٠٠ جنيه. مع ٢٥٠ جنيه مصنعية و٥٠ جنيه شحن وخصم ٤٠ جنيه، هتدفع ٨٦٠ جنيه. الأرقام دي للتوضيح ومش عرض سعر من المتجر أو مركز صيانة.", "Two items at EGP 300 cost EGP 600. Add EGP 250 labour and EGP 50 delivery, then subtract an EGP 40 discount. The total is EGP 860. These are illustrative figures, not a price quote."),
      },
      {
        heading: text("راجع الفرق بين العرضين", "Check why two quotes differ"),
        body: text("لو عرض أرخص، راجع ماركة القطعة ورقمها ومحتويات العبوة وهل المصنعية والشحن والضريبة داخلين في الإجمالي. اسأل المركز عن موافقتك قبل أي بند إضافي، واحتفظ بالفاتورة.", "Compare each part maker, reference and pack contents. Confirm whether labour, shipping and tax are included. Agree how extra work will be approved and keep the invoice."),
      },
    ],
  },
  {
    slug: "genuine-parts-and-warranty",
    title: text(
      "قطع الغيار الأصلية والضمان: إيه اللي تراجعه؟",
      "Genuine parts and warranty: what to check",
    ),
    description: text(
      "اعرف معنى «أصلي» في كتالوج موبِك، وإزاي تراجع رقم القطعة والتوافق ومدة الضمان وشروطه قبل الشراء.",
      "Understand the genuine-part label at MOPC and check the part number, vehicle fitment and product-specific warranty terms before buying.",
    ),
    sections: [
      {
        heading: text(
          "إيه معنى «أصلي» في صفحة المنتج؟",
          "What does “genuine” mean on a product page?",
        ),
        body: text(
          "مش كل قطعة مكتوب عليها «أصلي» معناها إن مصدرها متأكد منه. لو ماركة القطعة مش واضحة أو البيانات فيها اسم عام، اطلب رقم القطعة وصورة العبوة أو مستند المورد للتأكيد. وصف «أصلي» مش بلد المنشأ. راجع رقم القطعة وماركتها وصورة العبوة الفعلية لو متاحة؛ ولو صورة المنتج مش متاحة هنوضح ده بدل ما نعرض صورة قطعة تانية.",
          "A “genuine” label by itself does not prove a part's source. If the item maker is unclear or a generic label appears in the catalog, request the part number and available packaging or supplier documentation. “Genuine” is not a country of manufacture. Check the saved part number, item brand and a real package photo where available. A labeled placeholder means no product photo is available.",
        ),
      },
      {
        heading: text(
          "هل الأصلي معناه إنه مناسب لعربيتي؟",
          "Does genuine mean the part fits my car?",
        ),
        body: text(
          "لأ. اتأكد من رقم القطعة والماركة والموديل والسنة، وبعدها راجع الموتور والجيل ومكان تركيب القطعة. السنوات المسجلة للموديل مش تأكيد لكل نسخة أو موتور. لو التوافق مش واضح، ابعتلنا رقم القطعة وبيانات العربية للمراجعة قبل الطلب.",
          "No. Match the part number, make, model and recorded years, then check engine, generation and fitting position. A saved model-year application does not confirm every trim or engine. If fitment is unclear, send the part number and vehicle details for review before ordering.",
        ),
      },
      {
        heading: text(
          "مين بيقدم الضمان ومدته كام؟",
          "Who provides the warranty, and how long is it?",
        ),
        body: text(
          "ما تفترضش إن كل القطع ليها نفس الضمان أو إن الضمان صادر من الوكيل. مدة الضمان وجهة تقديمه ونطاقه لازم تتراجع في بيانات القطعة أو مستند الضمان الخاص بيها؛ ولو مش واضحة اسألنا قبل الشراء. راجع الشروط واحتفظ بالفاتورة لأنها بتثبت تاريخ الشراء.",
          "Do not assume all items have the same warranty or that a dealer provides it. Check the product details or applicable warranty document for the provider, duration and coverage, and ask for confirmation before buying if these are unspecified. Read the terms and keep your invoice as proof of purchase date.",
        ),
      },
      {
        heading: text(
          "إيه اللي بيغطيه الضمان وإزاي أطلب مراجعة؟",
          "What is covered, and how do I request a review?",
        ),
        body: text(
          "تغطية الضمان والاستثناءات بتختلف حسب القطعة وشروط الجهة اللي بتقدمه. راجع إذا كانت عيوب الصناعة مشمولة، وشروط التركيب والاستخدام والاستهلاك، وأي استثناءات مكتوبة قبل الطلب. لو ظهرت مشكلة، تواصل معانا برقم الطلب أو الفاتورة ورقم القطعة ووصف العيب؛ ونوضحلك خطوات الفحص. تفاصيل الاسترجاع والعيوب المصنعية موجودة في سياسات المتجر.",
          "Coverage and exclusions depend on the product-specific warranty terms. Check whether manufacturing defects are covered and what conditions apply to installation, use, normal wear and incompatible fitting before ordering. For a problem, contact us with the order or invoice number, part number and fault description so we can explain the review process. See the store policies for returns and manufacturing defects.",
        ),
      },
    ],
  },
  {
    slug: "check-part-compatibility",
    title: text(
      "إزاي تتأكد إن قطعة الغيار تناسب عربيتك؟",
      "How to check whether a spare part fits your car",
    ),
    description: text(
      "خطوات مطابقة رقم القطعة وسنة الصنع والجيل والموتور قبل شراء قطع الغيار في مصر.",
      "Match part number, vehicle year, generation and engine before buying spare parts in Egypt.",
    ),
    sections: [
      {
        heading: text("هل اسم الموديل كفاية؟", "Is the model name enough?"),
        body: text(
          "لأ، اسم الموديل لوحده مش كفاية. نفس الموديل ممكن يكون ليه أكتر من جيل أو موتور. اختار الماركة والموديل وسنة الصنع والجيل والموتور، وحدد مكان القطعة: قدام ولا ورا، يمين ولا شمال. فريقنا يقدر يساعدك تطابق رقم القطعة مع مواصفات عربيتك.",
          "No. A model name can cover different generations, engines and equipment. Start with make, model, year, generation and engine, then identify fitting position: front or rear, left or right. Confirming compatibility needs an explicit match to the correct configuration or a reliable parts-source review.",
        ),
      },
      {
        heading: text(
          "جهّز البيانات قبل الطلب",
          "Prepare the details before ordering",
        ),
        body: text(
          "جهّز بيانات عربيتك زي ما هي مكتوبة في أوراقها، ورقم القطعة القديمة وصورة واضحة للملصق والوصلات لو متاحة. الصورة بتساعدنا نحدد القطعة، لكن مش كفاية لوحدها لتأكيد التوافق. لو احتجنا رقم الشاسيه، ابعته لفريقنا بشكل خاص وما تكتبوش في تعليق عام.",
          "Record the vehicle details from its documents. Prepare the old part number and a clear photo of the label and connectors where possible. A photo helps identify a part but does not prove compatibility on its own. If a VIN is needed for a review, share it privately with the store team rather than in a public comment.",
        ),
      },
      {
        heading: text("راجع صفحة المنتج", "Review the product page"),
        body: text(
          "طابق رقم القطعة وماركتها ومواصفاتها ومكان تركيبها. اختار سنة الصنع والموتور وشوف نتيجة التوافق. لو مواصفات عربيتك مش موجودة أو النتيجة مش مؤكدة، اسألنا قبل الشراء. تشابه شكل القطعة أو إن العربيتين من نفس المجموعة مش كفاية.",
          "Compare the part number, item brand, specifications and fitting position. Select vehicle year and engine in the store and read the compatibility message. If the configuration is missing or compatibility is unconfirmed, request help before buying rather than choosing the nearest model name. Similar appearance or shared corporate ownership is insufficient.",
        ),
      },
      {
        heading: text(
          "إيه اللي أراجعه عند الاستلام؟",
          "What should I check on receipt?",
        ),
        body: text(
          "قبل التركيب، اتأكد إن رقم القطعة والعدد والحالة مطابقين لطلبك. احتفظ بالفاتورة والتغليف. لو في أي اختلاف، تواصل معانا قبل تعديل القطعة أو تركيبها، وخلي فني متخصص يركبها.",
          "Check the part number, label, quantity and condition against the order before fitting. Retain the invoice and packaging and read the published return policy. If something differs, contact the store before modifying or fitting the item, and use a qualified technician for installation.",
        ),
      },
    ],
  },
  {
    slug: "item-brand-and-country-of-origin",
    title: text(
      "ماركة قطعة الغيار وبلد المنشأ: إيه الفرق؟",
      "Part brand vs country of origin: key differences",
    ),
    description: text(
      "افهم الفرق بين ماركة العربية وماركة القطعة وبلد التصنيع، وإيه البيانات اللي تراجعها قبل الشراء.",
      "Understand vehicle make, item brand and manufacturing country, and which details to check before buying.",
    ),
    sections: [
      {
        heading: text(
          "هل ماركة العربية هي ماركة القطعة؟",
          "Is the vehicle make the item brand?",
        ),
        body: text(
          "مش شرط. ماركة العربية بتوضح العربية اللي القطعة مناسبة ليها، وماركة القطعة هي الشركة اللي بتقدم المنتج نفسه. هتلاقي اسم الماركة ورقم القطعة ونوعها في صفحة المنتج. اسم العربية في العنوان مش معناه إن القطعة من توكيلها.",
          "Not necessarily. The vehicle make identifies the intended car, while the item brand identifies the product being sold. Check the part maker, number and type on the product page. A vehicle name in the product title does not establish that it is a genuine dealer-supplied part.",
        ),
      },
      {
        heading: text(
          "بلد الماركة ولا بلد التصنيع؟",
          "Brand nationality or manufacturing country?",
        ),
        body: text(
          "بلد المنشأ هو البلد اللي القطعة اتصنعت فيه حسب بياناتها، ومش شرط يكون نفس بلد الماركة أو العربية. اتأكد من الملصق على العبوة والقطعة وبيانات المورد. لو بلد المنشأ مش موضح، اسألنا بدل ما تفترضه من اسم الشركة.",
          "The item's country of origin describes where the actual product was manufactured according to documented information, rather than the brand's home country or the car's origin. Check the packaging label, item and supplier information. If origin is unspecified, ask for confirmation rather than infer it from a company name.",
        ),
      },
      {
        heading: text(
          "إزاي أقارن الأصلي والـ After Market؟",
          "How should I compare Original and After Market parts?",
        ),
        body: text(
          "قارن رقم القطعة ومواصفاتها ومصدرها والعربيات المناسبة ليها وشروط الضمان. لو محتاج تعرف الفرق بين OEM وقطع الشركات البديلة، اسألنا ونوضحلك. بلد الصنع لوحده مش كفاية للحكم على الجودة أو التوافق.",
          "Compare the product description, source, part number, specifications, compatibility and written warranty. An OEM or genuine label alone is insufficient to establish provenance or quality. Ask for clear evidence; manufacturing country alone does not guarantee quality or fitment.",
        ),
      },
      {
        heading: text("قائمة سريعة قبل الشراء", "A quick buying checklist"),
        body: text(
          "اتأكد من ماركة القطعة ورقمها وبلد المنشأ لو موضح، وحالة المنتج ومحتويات العبوة وسعره بالجنيه المصري. وبعدها شوف توافق القطعة وتكلفة التوصيل وشروط الاسترجاع والضمان.",
          "Confirm item brand, part number, documented origin where available, condition, package contents and EGP price. Then check compatibility, delivery cost and the product's return and warranty terms.",
        ),
      },
    ],
  },
  {
    slug: "compare-spare-part-prices",
    title: text(
      "إزاي تقارن أسعار قطع الغيار في مصر؟",
      "How to compare spare-part prices in Egypt",
    ),
    description: text(
      "قارن سعر القطعة بالجنيه المصري والكمية والتوافق والشحن وإجمالي تكلفة التقسيط قبل اتخاذ القرار.",
      "Compare EGP price, quantity, compatibility, shipping and total installment cost before deciding.",
    ),
    sections: [
      {
        heading: text(
          "هل العرضين لنفس القطعة؟",
          "Are both offers for the same item?",
        ),
        body: text(
          "ابدأ برقم القطعة والماركة والمواصفات ومكان التركيب. شوف السعر لقطعة واحدة ولا طقم، وإيه الموجود في العبوة وحالة المنتج. تشابه العنوان أو الصورة مش معناه إن العرضين لنفس القطعة بالضبط.",
          "Start with part number, brand, specifications and fitting position. Check whether the price covers one item or a set, package contents and condition. Similar titles or photos do not establish that two offers are equivalent.",
        ),
      },
      {
        heading: text("احسب تكلفة الطلب كاملة", "Compare the whole order cost"),
        body: text(
          "كل الأسعار في المتجر بالجنيه المصري. شوف السعر والخصم لو موجود، وضيف تكلفة التوصيل علشان تعرف الإجمالي قبل ما تأكد الطلب. قارن الضمان والاسترجاع مع السعر، مش السعر لوحده.",
          "Store prices are displayed in Egyptian pounds. Review the current price and any discount, then delivery charges for your area and the total shown before confirming. Compare warranty and returns alongside price rather than choosing solely by the smallest number.",
        ),
      },
      {
        heading: text(
          "لو هتشتري بالتقسيط",
          "If you are considering installments",
        ),
        body: text(
          "اختار من طرق الدفع المتاحة في صفحة تأكيد الطلب. لو هتقسّط، قارن المقدم وعدد الأقساط وقيمة كل قسط والمصاريف وإجمالي المبلغ. الدفع بالكارت مش معناه تلقائي إن فيه تقسيط، وقسمة السعر على عدد الشهور مش بتحسب الفوايد أو المصاريف. دليل التقسيط بيوضحلك الفرق بين الاختيارات.",
          "Check whether the payment method is actually available before relying on it. For an eligible finance offer, compare the down payment, installment count, amounts, all fees and total payable. Card payment does not automatically create installments, and dividing a price by months does not account for interest or fees. The installment guide explains these distinctions and current store availability.",
        ),
      },
      {
        heading: text("تأكد من التوافق الأول", "Confirm fitment first"),
        body: text(
          "السعر المناسب مش هيفيدك لو القطعة مش مناسبة لعربيتك. اتأكد من السنة والجيل والموتور ورقم القطعة قبل الدفع. لو البيانات ناقصة، اسألنا بدل ما تختار قطعة تانية علشان أرخص.",
          "A low price is not useful if the part does not fit. Check year, generation, engine and part number before paying. If details are missing, request a review rather than choose a replacement solely because it costs less.",
        ),
      },
    ],
  },
  {
    slug: "identify-vehicle-configuration",
    title: text(
      "إزاي تحدد جيل العربية والموتور قبل طلب قطعة غيار؟",
      "Identify your car engine and generation",
    ),
    description: text(
      "جهّز الماركة والموديل والسنة والجيل والموتور والفتيس لتسهيل مراجعة توافق قطع الغيار.",
      "Prepare make, model, year, generation, engine and transmission for a spare-part compatibility review.",
    ),
    sections: [
      {
        heading: text(
          "الموديل وسنة الصنع حاجتين مختلفتين",
          "Model name and model year are different",
        ),
        body: text(
          "اكتب الماركة والموديل زي ما هم في أوراق العربية، واكتب سنة الصنع لوحدها. بيجو 2008 و3008 مثلًا أسماء موديلات، مش سنين صنع. ولو الموديل C3 أو C5، وضّح هل هو Aircross ولا لأ.",
          "Record the make and model from the vehicle's records, then provide the year separately. Peugeot 2008 and 3008 are model names, not manufacturing years. For C3 or C5, specify whether the vehicle is an Aircross rather than relying on the abbreviated name.",
        ),
      },
      {
        heading: text(
          "الجيل ورمز الشاسيه",
          "Generation and chassis designation",
        ),
        body: text(
          "نفس الموديل ممكن يكون ليه أكتر من جيل. اكتب اسم الجيل أو كوده لو تعرفه، زي Astra J، وما تعتمدش على سنة الترخيص لوحدها. سنين الجيل بتساعد في تحديد العربية، لكن مش معناها إن كل قطعة تناسب كل السنوات والنسخ.",
          "One model name can span multiple generations. Include the generation or designation where known, such as Astra J, and do not infer it solely from registration year. A generation's year range helps organize records but does not establish that one part fits every year or version.",
        ),
      },
      {
        heading: text(
          "الموتور والوقود والتيربو والفتيس",
          "Engine, fuel, turbo and transmission",
        ),
        body: text(
          "اكتب سعة الموتور ونوع الوقود، وهل فيه تيربو ولا لأ، ونوع الفتيس وكود الموتور لو تعرفه. موتور 1400 سي سي يعني 1.4 لتر، لكن نفس السعة مش معناها إن المواتير متطابقة. لو مش متأكد من معلومة، سيبها واسألنا بدل ما تخمّن.",
          "Record engine capacity, fuel type, turbo status and transmission type, plus an engine code from a reliable source if available. A capacity of 1400 cc equals 1.4 litres, but capacity alone does not establish an engine match. Leave unknown information for review rather than selecting an approximate value.",
        ),
      },
      {
        heading: text(
          "الهيكل والفئة ومكان القطعة",
          "Body, trim and fitting position",
        ),
        body: text(
          "وضّح شكل العربية وفئتها أو تجهيزاتها لو ليها تأثير على القطعة، وحدد القطعة قدام ولا ورا ويمين ولا شمال. جهّز رقم القطعة القديمة لو متاح. ولو احتجنا رقم الشاسيه للتأكيد، ابعته لفريقنا بشكل خاص وما تنشروش في الأسئلة العامة.",
          "Include body style and trim or equipment when relevant to the part, and specify front or rear and left or right. Prepare the old part number where possible. If the store team needs a VIN for review, share it privately rather than in public questions.",
        ),
      },
    ],
  },
  {
    slug: "peugeot-2008-3008-parts-check",
    title: text("قطع غيار بيجو 2008 و3008: إزاي تتأكد من القطعة المناسبة؟", "Peugeot 2008 and 3008 spare parts: checking fitment"),
    description: text("دليل لملاك بيجو 2008 و3008 لتحديد الموديل والجيل والموتور ومراجعة رقم القطعة قبل الشراء، بدون افتراض التوافق بين العربيتين.", "Guide to checking the Peugeot 2008 and 3008 model, generation, engine and part reference without assuming the same parts fit both vehicles."),
    sections: [
      { heading: text("2008 و3008 أسماء موديلات مش سنين صنع", "2008 and 3008 are model names, not years"), body: text("بيجو 2008 وبيجو 3008 موديلين مختلفين، والأرقام دي أسماء عربيات مش سنة الصنع. اكتب الموديل وسنة تصنيع العربية الفعلية وجيلها إن كان معروفًا؛ اختيار موديل غلط ممكن يطلع قطع غير مناسبة حتى لو شكلها متشابه.", "Peugeot 2008 and 3008 are different model lines: the numbers are model names rather than manufacturing years. Record the actual vehicle year and generation. A part resembling one used on the other model is not proof of compatibility.") },
      { heading: text("بيانات العربية المطلوبة قبل الطلب", "Vehicle information to check before ordering"), body: text("اجمع سنة الصنع والجيل وسعة المحرك ونوع الوقود ورمز المحرك إن كان متاحًا، ومكان تركيب القطعة: أمامي أو خلفي، يمين أو شمال. رقم القطعة القديمة أو بيانات عبوتها غالبًا أدق من الاعتماد على الصورة وحدها.", "Collect the build year, generation, engine capacity, fuel type and engine code when available. Specify front or rear and left or right where relevant. Compare the number on the old part or its packaging rather than trusting an image alone.") },
      { heading: text("هل قطع بيجو 2008 تركب على 3008؟", "Can Peugeot 2008 parts fit a 3008?"), body: text("اشتراك العربيتين في اسم الشركة أو بعض المكونات مش كفاية لتأكيد التوافق. لازم رقم قطعة متطابق أو مستند موثوق من الشركة أو المورد يثبت التوافق مع النسختين المحددتين؛ ما ينفعش نعتمد على تشابه الشكل أو المقاس.", "Sharing the Peugeot badge or some components does not establish interchangeability. Require a matching verified part reference or reliable manufacturer or supplier fitment evidence for both exact vehicle configurations rather than relying on appearance or dimensions.") },
      { heading: text("لو مش متأكد من التوافق", "If compatibility is uncertain"), body: text("جهّز اسم الموديل وسنة التصنيع والمحرك ورقم القطعة أو صورة واضحة للملصق، وابعتهم لفريق المتجر قبل الشراء. لو التحقق محتاج رقم الشاسيه، شاركه بشكل خاص مع خدمة العملاء فقط، مش في تعليق عام أو مراجعة منشورة.", "Prepare the model, year, engine, part number and a clear label photograph, and ask the store for a compatibility review before ordering. If a VIN is necessary, share it privately with the store team, never in a public comment or product review.") },
    ],
  },
  {
    slug: "peugeot-301-308-508-part-numbers",
    title: text("قطع غيار بيجو 301 و308 و508: إزاي تطابق رقم القطعة؟", "Peugeot 301, 308 and 508: how to verify part numbers"),
    description: text("دليل عملي لاختيار قطع غيار بيجو 301 و308 و508 بحسب الجيل والموتور ومكان التركيب ورقم القطعة، مع توضيح الفرق بين الأصلي والبدائل.", "A practical guide to verifying Peugeot 301, 308 and 508 generations, engines, fitting positions and part numbers, including genuine and replacement labels."),
    sections: [
      { heading: text("ابدأ بالموديل والجيل", "Start with the model and generation"), body: text("بيجو 301 و308 و508 موديلات مختلفة. وبعض الموديلات لها أكتر من جيل ونسخ بمحركات وتجهيزات مختلفة. دوّن الاسم الكامل وسنة الصنع والمحرك والجيل، وما تعتبرش أي نتيجة بحث فيها نفس اسم الموديل تأكيدًا للتوافق.", "Peugeot 301, 308 and 508 are distinct models, and some span several generations and engine variants. Record the full model name, build year, engine and generation. A search result matching only the model badge is not a confirmed fitment.") },
      { heading: text("راجع رقم القطعة القديمة", "Check the old part reference"), body: text("ابدأ بالرقم الموجود على القطعة أو العبوة، وقارنه برقم القطعة المعروض في صفحة المنتج وبالمواصفات. رقم الشركة المصنعة غير بلد المنشأ ومختلف عن اسم ماركة العربية. البدائل تحتاج إثبات توافق موثوق مش مجرد تطابق شكل العبوة.", "Start with the reference on the old item or packaging, and compare it with the product listing and specifications. Item manufacturer, country of origin and vehicle make are different details. Alternative references require reliable documented interchangeability, not similar packaging.") },
      { heading: text("مكان التركيب والنسخة", "Fitting position and vehicle variant"), body: text("قطع الفرامل والعفشة والإضاءة والحساسات ممكن تختلف بين الأمام والخلف أو اليمين والشمال أو بحسب فئة وتجهيزات العربية. اتأكد من الموضع ومواصفات المحرك والفتيس عند الحاجة قبل ما تعتمد أي بديل للقطعة.", "Brake, suspension, lighting and sensor components can vary by front or rear mounting, side, trim or vehicle equipment. Check the specific fitting position, engine and transmission where relevant before treating a replacement part as suitable.") },
      { heading: text("لو المنتج مش مرتبط بموديلك", "If the model has no confirmed listing"), body: text("لو البحث على الموقع مش مظهرش قطعة مؤكدة لبيجو بتاعتك، جهّز رقم القطعة وبيانات العربية واستخدم طلب قطعة غير متوفرة. غياب قطعة عن كتالوج المتجر مش معناه إنها غير موجودة في السوق، ومش مبرر لشراء قطعة بدون تحقق.", "If the catalog shows no confirmed product for your Peugeot, prepare the part reference and vehicle details and use the part request form. Absence from this store's catalog does not prove the part is unavailable elsewhere and should not lead to ordering an unverified alternative.") },
    ],
  },
  {
    slug: "oem-and-manufacturer-part-numbers",
    title: text(
      "رقم OEM ورقم الشركة: دليل البحث عن قطع الغيار",
      "OEM vs manufacturer part numbers: finding parts",
    ),
    description: text(
      "افهم الفرق بين رقم قطعة العربية ورقم الشركة المنتجة للبديل، وإزاي تستخدم الأرقام مع بيانات شيفروليه وأوبل وبيجو وMG.",
      "Learn the difference between vehicle OEM references and aftermarket manufacturer numbers, and how to verify a match before ordering.",
    ),
    sections: [
      {
        heading: text("يعني إيه رقم OEM؟", "What is an OEM reference?"),
        body: text(
          "رقم OEM بيكون مرجع مستخدم في كتالوج الشركة المصنّعة للعربية لتحديد قطعة أو إصدار منها. الرقم وحده مش إثبات إن القطعة اللي بتشتريها أصلية، وممكن الشركة تغيّره أو تستبدله برقم أحدث. راجع مصدر الرقم ونوع العربية وتجهيزاتها قبل الطلب.",
          "An OEM reference is an identifier used in a vehicle manufacturer's parts catalog for a particular part or revision. The number alone is not proof that the item offered is genuine. References can be superseded, so verify the source and exact vehicle configuration.",
        ),
      },
      {
        heading: text("إيه رقم الشركة المصنعة للقطعة؟", "What is an aftermarket manufacturer number?"),
        body: text(
          "الشركة اللي بتصنع قطعة بديلة ممكن تديها رقم خاص بيها مختلف عن رقم OEM. ممكن كتالوج المورد يذكر الأرقام المتبادلة كمرجع للبحث، لكن وجود رقم متقاطع مش ضمان للتوافق مع كل موتور أو جيل أو سنة.",
          "An aftermarket manufacturer can assign its own part number, different from the vehicle OEM reference. Supplier catalogs may publish cross-references, but a shared reference is not confirmation of fitment across every engine, generation or model year.",
        ),
      },
      {
        heading: text("أبحث وأطابق إزاي؟", "How do I search and verify a match?"),
        body: text(
          "ابدأ برقم القطعة القديمة إن كان واضح، واكتبه من غير ما تفترض إن كل الشرطات أو الحروف ملهاش أهمية. راجع ماركة القطعة، الموديل والجيل والموتور وسنة الصنع ومكان التركيب. لو فيه اختلاف بين الأرقام، اطلب تأكيد من كتالوج معتمد أو من فريق المتجر قبل الدفع.",
          "Start with the number printed on the removed part, if legible. Preserve letters and separators until the manufacturer's formatting rules are known. Compare part maker, vehicle model, generation, engine, year and fitting position. Resolve conflicting references using authoritative catalog information or store review before purchase.",
        ),
      },
      {
        heading: text("ماذا لو الرقم مش موجود؟", "What if the part number is missing?"),
        body: text(
          "ابعت بيانات العربية ورقم الشاسيه بشكل خاص فقط لو مطلوب، وصور واضحة للقطعة والملصق والوصلات. ما تختارش قطعة لمجرد إن صورتها شبه القديمة، وما تعتبرش أي توافق غير موثق مؤكد.",
          "Provide the vehicle configuration and clear images of the part, labels and connectors; share a VIN privately only when needed. Similar appearance does not establish compatibility, and an unverified match should remain unconfirmed.",
        ),
      },
    ],
  },
  {
    slug: "choose-brake-pads",
    title: text(
      "إزاي تختار تيل الفرامل المناسب لعربيتك؟",
      "How to choose compatible brake pads for your car",
    ),
    description: text(
      "قبل ما تشتري تيل فرامل، راجع نوع الطقم، المحور، رقم القطعة ومواصفات العربية بدل الاعتماد على اسم الموديل بس.",
      "Check axle, part number, vehicle configuration and package contents before choosing brake pads.",
    ),
    sections: [
      {
        heading: text("تيل أمامي ولا خلفي؟", "Front or rear brake pads?"),
        body: text(
          "حدد الأول هل محتاج تيل أمامي ولا خلفي؛ الطقمين مش بالضرورة نفس المقاس أو الشكل. راجع محتويات العبوة وهل السعر لطقم كامل ولا جزء منه، وقارن رقم القطعة قبل ما تطلب.",
          "Identify whether you need front or rear pads. Sets are not necessarily interchangeable. Check package quantity, whether the price is for a complete axle set, and the manufacturer's part number.",
        ),
      },
      {
        heading: text("هل الماركة والموديل والسنة كفاية؟", "Are make, model and year enough?"),
        body: text(
          "مش دايمًا. بعض العربيات من نفس الموديل والسنة ليها أنظمة فرامل أو مقاسات مختلفة حسب الجيل أو الموتور أو الفئة. لازم التأكد من كتالوج القطعة ومواصفات العربية، وممكن تحتاج بيانات إضافية عن نظام الفرامل.",
          "Not always. Vehicles sharing a make, model and year may have different braking systems or pad dimensions depending on generation, engine or equipment. Confirm the exact vehicle and brake system with reliable manufacturer data.",
        ),
      },
      {
        heading: text("أراجع إيه قبل التركيب؟", "What should I check before fitting?"),
        body: text(
          "طابق رقم القطعة وشكلها وأبعادها حسب بيانات الشركة المصنعة، وتأكد إن العبوة سليمة ومحتوياتها مطابقة للطلب. ما تعتمدش على تشابه الشكل وحده، وخلي فني مؤهل يفحص نظام الفرامل ويركب القطع المناسبة.",
          "Match the manufacturer's part number, dimensions and approved application data, and inspect the packaging and supplied components. Appearance alone is insufficient. Have a qualified technician inspect the braking system and fit the correct parts.",
        ),
      },
      {
        heading: text("لو التوافق مش مؤكد أعمل إيه؟", "What if compatibility is uncertain?"),
        body: text(
          "ما تستخدمش التيل قبل التأكد من التوافق. ابعت بيانات العربية ورقم القطعة القديمة لفريق المتجر للمراجعة. معلومات الصفحة للمساعدة في الشراء، ومش بديل عن فحص فني للفرامل.",
          "Do not install unverified pads. Ask the store to review the vehicle configuration and previous part number. Buying guidance is not a substitute for a professional brake-system inspection.",
        ),
      },
    ],
  },
  {
    slug: "opel-grandland-crossland-parts-prices",
    title: text(
      "أسعار قطع غيار أوبل جراند لاند وكروسلاند: إزاي تقارن صح؟",
      "Opel Grandland and Crossland spare parts: compare prices and references"
    ),
    description: text(
      "دليل عملي لمقارنة أسعار قطع غيار جراند لاند وكروسلاند في مصر باستخدام أرقام القطع وبيانات السيارة، من غير افتراض إن القطعة تنفع للموديلين.",
      "Compare Opel Grandland and Crossland parts in Egypt by reference, brand and vehicle configuration without assuming parts fit both models."
    ),
    sections: [
      {
        heading: text("ابدأ بأوبل جراند لاند ولا كروسلاند؟", "Start with Grandland or Crossland?"),
        body: text(
          "جراند لاند وكروسلاند موديلين مختلفين. اختار موديل عربيتك بالضبط وسنة التصنيع والموتور، وبعدين شوف المنتجات المسجلة له في الكتالوج. ظهور قطعة للموديل مش تأكيد إنها مناسبة لكل فئة أو سنة، وتشابه الاسم أو الشركة مش دليل إنها مشتركة بين الموديلين.",
          "Grandland and Crossland are different models. Select the exact vehicle, year and engine, then browse parts recorded for it. A listing does not prove fitment for every trim or year. A shared manufacturer or similar-looking part does not mean interchangeability."
        ),
      },
      {
        heading: text("إزاي تقارن السعر بالجنيه المصري؟", "How to compare prices in EGP"),
        body: text(
          "قارن نفس رقم القطعة وماركتها ومحتويات العبوة قبل مقارنة السعر. تيل الفرامل اللي بييجي طقم مش زي قطعة مفردة، والقطعة الأمامية مش بالضرورة نفس الخلفية. السعر الظاهر في MOPC مرتبط بالمنتج الحالي؛ تكلفة التوصيل وأي خصم يظهروا حسب الطلب وقت إتمام الشراء.",
          "Compare identical part references, item makers and pack quantities before comparing prices. A brake-pad kit is not equivalent to a single component; front and rear locations may differ. MOPC displays the product's current price in EGP; check delivery charges and any discount at checkout."
        ),
      },
      {
        heading: text("ليه رقم القطعة أهم من اسم العربية؟", "Why the part number matters more than the model name"),
        body: text(
          "رقم القطعة المسجل على المنتج هو نقطة البداية للمطابقة مع القطعة القديمة أو مستندات العربية. راجع كمان نوع الموتور والفتيس وسنة الإنتاج وموضع التركيب، واطلب تأكيد التوافق لو البيانات مش كافية. ما تشتريش قطعة لمجرد إن البائع كتب عليها جراند لاند أو كروسلاند.",
          "Use the listed part reference as the starting point and compare it with the original item or vehicle documentation. Also verify engine, gearbox, production year and fitting side. Request a compatibility review if details are incomplete rather than relying on a model name alone."
        ),
      },
      {
        heading: text("إيه اللي تعمله لو القطعة مش موجودة؟", "What if the required part is not listed?"),
        body: text(
          "جهّز اسم الموديل وسنة التصنيع والموتور ورقم القطعة القديمة لو متاح، واطلب مراجعة من فريق MOPC. عدم ظهور منتج لسيارتك لا يعني إن منتج موديل تاني مناسب بديلًا.",
          "Prepare your make, model, year, engine and the old part reference where available, then request an MOPC part review. No result for your vehicle is not evidence that a part from a different model is a safe substitute."
        ),
      },
    ],
  },
  {
    slug: "chevrolet-captiva-part-number-check",
    title: text(
      "قطع غيار شيفروليه كابتيفا: ازاي تطابق رقم القطعة والجيل؟",
      "Chevrolet Captiva spare parts: checking part numbers and generations"
    ),
    description: text(
      "قبل شراء قطع كابتيفا، اتأكد من الجيل وسنة العربية والموتور ورقم القطعة ومكان التركيب، وقارن السعر بعد التأكد من التطابق.",
      "Check Captiva generation, model year, engine, part number and fitting location before comparing spare-parts prices."
    ),
    sections: [
      {
        heading: text("هل كل أجيال كابتيفا بتستخدم نفس القطع؟", "Do all Captiva generations share parts?"),
        body: text(
          "مش شرط. موديلات كابتيفا المختلفة ممكن تستخدم قطع وموتورات وتصميمات مختلفة. استخدم سنة التصنيع والجيل الفعلي وبيانات العربية، مش اسم كابتيفا وحده، قبل ما تختار قطعة.",
          "Not necessarily. Captiva generations may have different engines and components. Identify the exact generation and build year using the vehicle's documentation rather than assuming all Captiva listings are interchangeable."
        ),
      },
      {
        heading: text("إزاي تستخدم رقم القطعة في البحث؟", "How to search using a part reference"),
        body: text(
          "دوّن الرقم الموجود على القطعة القديمة أو العبوة وقارنه برقم المنتج في MOPC. الرقم ممكن يساعدك تميّز بين قطع بنفس الاسم، لكن لازم تراجع تفاصيل الموتور والفتيس ومكان التركيب. لو الرقم مش واضح اطلب مراجعة بدل التخمين.",
          "Record the number shown on the original part or packaging, then compare it with the reference on MOPC. A part number helps distinguish similarly named components, but verify engine, transmission and fitting position too. If the reference is uncertain, request a review."
        ),
      },
      {
        heading: text("إيه الفرق بين طقم فرامل وقطعة منفردة؟", "Brake kit versus a single component"),
        body: text(
          "تأكد هل المعروض طقم ولا قطعة منفردة، وراجع الأمامي والخلفي واليمين والشمال حسب نوع القطعة. قبل مقارنة الأسعار بالجنيه، طابق ماركة القطعة ورقمها وكمية العبوة؛ اسم فرامل كابتيفا لوحده مش كفاية.",
          "Check whether the listing is a full kit or a single part, and confirm front/rear and left/right positions when relevant. Compare manufacturer, reference and package quantity before comparing EGP prices. The phrase Captiva brakes alone is insufficient."
        ),
      },
      {
        heading: text("لو رقم القطعة متغير أو مش موجود؟", "What if the reference changed or is missing?"),
        body: text(
          "ممكن تلاقي أرقام بديلة في بعض الكتالوجات، لكن ما تفترضش إن الرقمين متوافقين بدون مرجع موثوق. ابعت رقم القطعة القديمة وبيانات العربية لفريق MOPC للمراجعة قبل الطلب.",
          "Some catalogs may show alternative references, but do not assume they are interchangeable without reliable documentation. Send the old number and vehicle details to MOPC for a check before ordering."
        ),
      },
    ],
  },
  {
    slug: "opel-mokka-parts-check",
    title: text("قطع غيار أوبل موكا: دليل الأسعار والتوافق قبل الشراء", "Opel Mokka spare parts: price and fitment guide"),
    description: text("دليل شراء قطع غيار أوبل موكا في مصر: الفرق بين الأجيال، اختيار الفلاتر والفرامل والعفشة، وأمثلة حقيقية بأرقام القطع وأسعارها الحالية.", "Buy Opel Mokka parts in Egypt: distinguish generations, compare filters, brakes and suspension, and browse model-linked references with current prices."),
    sections: [
      {
        heading: text("إزاي تلاقي قطع غيار أوبل موكا المناسبة؟", "How do you find the right Opel Mokka parts?"),
        body: text("ابدأ من صفحة موكا في الكتالوج واختار القسم، وبعدها راجع سنة التصنيع ونسخة العربية ورقم القطعة. اسم موكا أو موكا X مش كفاية لتأكيد التوافق؛ لو العربية من جيل مختلف أو رقم القطعة مش واضح، اطلب مراجعة قبل الطلب.", "Start from the Mokka catalog and choose the part category. Check the exact vehicle generation, model year and part number. A Mokka or Mokka X name alone is not proof of fitment; request a review for a different generation or missing reference."),
      },
      {
        heading: text("زيت وفلاتر الصيانة: إيه اللي تقارنه؟", "Maintenance oil and filters: what should you compare?"),
        body: text("راجع دليل عربيتك للتأكد من مواصفة الزيت ولزوجته والكمية المطلوبة للموتور المحدد. قارن سعر اللتر لو العبوات مختلفة في الحجم. وفي فلتر الزيت أو الهواء أو التكييف، طابق رقم القطعة ونوع الفلتر مع القطعة المطلوبة، لأن تشابه شكل الفلتر أو اسم العربية مش دليل توافق.", "Consult your vehicle manual for the oil specification, viscosity and required volume for the exact engine. Compare price per litre across pack sizes. Match the filter type and part reference for oil, air and cabin filters rather than relying on appearance or a vehicle name."),
      },
      {
        heading: text("فرامل وعفشة موكا: أمامي ولا خلفي؟", "Mokka brakes and suspension: front or rear?"),
        body: text("عند مقارنة تيل أو طنابير الفرامل، راجع المحور الأمامي أو الخلفي والمقاسات ومحتويات الطقم. وفي المقصات وأطراف الدركسيون، حدد يمين أو شمال والموضع الصحيح. خَلّي فني متخصص يحدد القطعة المطلوبة ويتأكد من أبعادها ومواصفاتها قبل التركيب.", "When comparing brake pads or discs, confirm the front or rear axle, dimensions and kit contents. For control arms and tie-rod ends, identify the correct side and component position. Have a qualified technician verify the selected component and specification before installation."),
      },
      {
        heading: text("أسعار قطع غيار أوبل موكا في مصر", "Opel Mokka spare-part prices in Egypt"),
        body: text("مفيش سعر واحد لكل قطع موكا. قارن رقم القطعة والماركة ومحتويات العبوة، وبعدها السعر بالجنيه المصري المعروض على المنتج. الأمثلة المرتبطة بالكتالوج تحت الدليل أسعار قطع منفردة وليست تكلفة تركيب أو صيانة كاملة، وقد تتغير مع تحديث المخزون.", "There is no single price for all Mokka parts. Compare the item reference, maker and pack contents, then the listed EGP price. The model-linked examples below reflect individual catalog items, not a complete maintenance or installation quote, and can change as stock is updated."),
      },
    ],
  },
  {
    slug: "opel-astra-j-parts-check",
    title: text("قطع غيار أوبل أسترا J: مقارنة الأرقام والأسعار", "Opel Astra J parts: part numbers, fitment and prices"),
    description: text("خطوات شراء قطع غيار أوبل أسترا J في مصر: تحديد الجيل والموتور ورقم القطعة ومقارنة الأسعار بدقة.", "A practical checklist for Astra J parts in Egypt: generation, engine, manufacturer reference and price comparison."),
    sections: [
      { heading: text("أسترا J ولا أسترا H؟", "Astra J or Astra H?"), body: text("قبل البحث عن قطعة غيار، أكد الجيل المكتوب في بيانات العربية وسنة الإنتاج. بعض مسميات أسترا متشابهة لكن ده مش دليل إن رقم القطعة أو مكان تركيبها واحد. ما تعتمدش على سنة الصنع فقط لو الجيل أو الموتور غير واضح.", "Confirm the car's generation and build year first. Astra generations can have similar names without sharing part numbers or fitting positions. Do not rely on the model year alone when the engine or generation is unclear.") },
      { heading: text("راجع الموتور والفتيس ومكان التركيب", "Check engine, gearbox and fitting side"), body: text("القطعة الميكانيكية أو حساس الموتور ممكن يختلف حسب سعة الموتور ونوع الفتيس. وفي الفرامل والعفشة مهم تعرف القطعة أمامي ولا خلفي، يمين ولا شمال، وتطابق رقمها مع القديم أو كتالوج موثوق.", "Mechanical parts and sensors can vary by engine or transmission. For brakes and suspension, check front or rear, left or right, and compare the reference against the removed component or trustworthy documentation.") },
      { heading: text("إزاي تقارن أسعار قطع أسترا J؟", "How to compare Astra J part prices"), body: text("قارن رقم القطعة وماركتها والعدد في العبوة قبل السعر بالجنيه والشحن. في الحساسات راجع الوظيفة ومكان التركيب وقارن رقم المصنع وشكل الوصلة؛ وفي الزيت راجع المواصفة واللزوجة والكمية المطلوبة من دليل عربيتك. نفس اسم القطعة مش معناه نفس المواصفات.", "Match the part reference, maker and pack quantity before comparing the EGP price and delivery. For sensors, compare function, fitting location, reference and connector. For oil, check specification, viscosity and required quantity in your vehicle manual. Identical names do not establish identical specifications.") },
      { heading: text("لو رقم القطعة مش متاح", "When a part reference is missing"), body: text("دوّن بيانات العربية والموتور والسنة وصوّر ملصق القطعة القديمة لو موجود. اطلب مراجعة من MOPC بدل اختيار قطعة من أسترا تانية بمجرد تشابه الصورة أو الوصف.", "Prepare the car details, engine, year and old-part label if available. Request an MOPC review rather than choosing a component from a different Astra generation based on appearance or description.") },
    ],
  },
  {
    slug: "opel-insignia-a-parts-check",
    title: text("دليل قطع غيار أوبل إنسيجنيا A: الموتور وأرقام القطع", "Opel Insignia A spare parts: engines and reference checks"),
    description: text("راجع جيل إنسيجنيا A والموتور والفتيس ورقم القطعة قبل مقارنة أسعار قطع الغيار في مصر.", "Check Insignia A generation, engine, transmission and part numbers before comparing spare-parts prices in Egypt."),
    sections: [
      { heading: text("حدد جيل إنسيجنيا بدقة", "Identify the exact Insignia generation"), body: text("اسم إنسيجنيا لوحده مش كفاية للتوافق. تأكد إن العربية إنسيجنيا A، وحدد سنة التصنيع ونوع الموتور والفتيس من بيانات السيارة. اختلاف الجيل أو مواصفات التجهيز ممكن يغير رقم القطعة المطلوبة.", "The Insignia model name alone is insufficient for fitment. Confirm the car is Insignia A, then check build year, engine and transmission against the vehicle documentation. A different generation or configuration can require a different part.") },
      { heading: text("طابق رقم المصنع مع القطعة", "Match the manufacturer reference"), body: text("لو بتدور على خرطوم تبريد أو جوان أو حساس أو قطعة فتيس، استخدم رقم القطعة المسجل وقارنه ببيانات القطعة القديمة. اتأكد من موضع التركيب والوصلات، وما تفترضش إن تشابه الاسم أو الشكل يعني تطابق.", "For coolant pipes, seals, sensors or transmission parts, match the recorded reference against the old component. Check fitting side and connections. Similar names or shapes are not proof of compatibility.") },
      { heading: text("مقارنة السعر لازم تكون لنفس المواصفات", "Compare prices only for equivalent specifications"), body: text("قبل مقارنة سعر قطعتين، راجع الماركة ورقم القطعة وهل المعروض طقم كامل أو قطعة منفردة، وهل السعر شامل الكمية المطلوبة. الأسعار المعروضة بالجنيه المصري وقد تختلف حسب المنتج وتكاليف الشحن.", "Compare item maker, reference, pack quantity and whether a listing is a full kit or single component. Listed prices are in EGP, and shipping charges can vary by order.") },
      { heading: text("إيه اللي تعملُه لو مش لاقي القطعة؟", "What if the exact part is not listed?"), body: text("ابعت رقم القطعة القديمة وسنة العربية وبيانات الموتور لفريق MOPC واطلب مراجعة التوافق. ما تستخدمش رقم بديل إلا بعد التحقق منه من مصدر مناسب.", "Send the old part reference, vehicle year and engine details to the MOPC team for a compatibility review. Do not assume an alternative reference works without appropriate verification.") },
    ],
  },
  {
    slug: "chevrolet-cruze-parts-check",
    title: text("قطع غيار شيفروليه كروز: اختيار الفرامل والعفشة والموتور", "Chevrolet Cruze parts: brake, suspension and engine checks"),
    description: text("دليل اختيار قطع غيار كروز حسب سنة العربية والموتور ورقم القطعة والجهة ومحتويات الطقم قبل مقارنة الأسعار.", "A Cruze spare-parts checklist covering model year, engine, part number, fitting side and kit contents before comparing prices."),
    sections: [
      { heading: text("حدد سنة ومواصفات كروز", "Confirm Cruze model year and configuration"), body: text("حدد سنة التصنيع والموتور وناقل الحركة قبل اختيار أي قطعة. نفس اسم شيفروليه كروز مش ضمان إن القطع متطابقة بين كل السنوات أو الفئات أو الأسواق؛ استخدم بيانات عربيتك الفعلية.", "Record the exact model year, engine and transmission. A Chevrolet Cruze label does not prove parts are interchangeable across model years, equipment or markets; use the car's actual specification.") },
      { heading: text("راجع تيل الفرامل وأجزاء العفشة", "Check brake pads and suspension components"), body: text("في الفرامل والعفشة راجع هل القطعة أمامية أو خلفية، يمين أو شمال، وهل المعروض طقم أو قطعة واحدة. قارن رقم المصنع والمقاسات مع القطعة القديمة، وخلي فني مختص يراجع أنظمة السلامة قبل التركيب.", "For brakes and suspension, check front versus rear, left versus right and whether the listing is a set or a single part. Verify reference and dimensions against the removed item, and use a qualified technician for safety-critical components.") },
      { heading: text("الموتور والفتيس ممكن يغيروا الاختيار", "Engine and gearbox can change the part choice"), body: text("في الحساسات وقواعد الموتور وأنظمة التبريد، رقم القطعة ومواصفات الموتور والفتيس أهم من اسم الموديل وحده. لو البيانات ناقصة، اطلب مراجعة قبل الشراء بدل اعتماد التوافق من شكل المنتج.", "For sensors, mounts and cooling components, the manufacturer reference and engine/gearbox specification matter more than the model name alone. If details are incomplete, request a review rather than inferring fitment from appearance.") },
      { heading: text("قارن السعر بعد التأكد من التوافق", "Compare price after confirming fitment"), body: text("قارن نفس رقم القطعة والماركة ومحتويات العبوة أولًا، وبعدها السعر الحالي بالجنيه وتكاليف التوصيل عند إتمام الطلب. احتفظ برقم القطعة والفاتورة للرجوع لها عند الاستلام.", "First compare matching references, item brands and package contents, then the current EGP price and delivery at checkout. Keep the part number and invoice to check the received item.") },
    ],
  },
  {
    slug: "opel-astra-h-parts-check",
    title: text("قطع غيار أوبل أسترا H: دليل الفلاتر والزيوت والتبريد", "Opel Astra H parts: filters, fluids and cooling guide"),
    description: text("لو بتدور على قطع غيار أسترا H في مصر، اعرف إزاي تفرق بين الزيوت والفلاتر وحساسات التبريد حسب مواصفة الموتور ورقم القطعة، وتشوف قطع الموديل المسجلة وأسعارها.", "Shopping for Astra H parts in Egypt? Identify the correct fluids, filters and cooling components by engine specification and part reference, then browse current model-linked listings."),
    sections: [
      {
        heading: text("أسترا H ولا أسترا J: أبدأ البحث منين؟", "Astra H or Astra J: where should I start?"),
        body: text("اختار أسترا H لو ده الجيل المسجل في بيانات عربيتك. لو عندك رقم القطعة القديمة، دور عليه في الكتالوج حتى لو مش عارف الاسم التجاري للقطعة. الاسم أسترا أو سنة التصنيع وحدها مش كفاية للتمييز بين الأجيال؛ حدّد الموتور ونسخة العربية برضه.", "Select Astra H if that is the generation confirmed by your vehicle documents. Search for the old part reference even if you do not know its retail name. The name Astra or a build year alone cannot distinguish every generation; verify the engine and vehicle configuration too."),
      },
      {
        heading: text("زيت الموتور وزيت الفتيس وسائل الفرامل: إيه الفرق في الشراء؟", "Engine oil, transmission fluid and brake fluid: what differs when buying?"),
        body: text("دي منتجات لوظائف مختلفة حتى لو العبوات متشابهة. في زيت الموتور طابق مواصفة واعتماد الزيت واللزوجة المطلوبة من دليل العربية؛ وفي زيت الفتيس لازم تعرف نوع ناقل الحركة ومواصفته. راجع مواصفة سائل الفرامل المطلوبة ولا تعتبر أي زيت بديلًا لمجرد تشابه اللون. احسب عدد اللترات المطلوبة قبل مقارنة أسعار العبوات.", "These fluids perform different functions even when the containers look similar. Match engine oil approval and viscosity to the manual, identify the exact transmission and its fluid specification, and confirm the required brake-fluid specification. Similar colour does not establish interchangeability. Calculate the required volume before comparing pack prices."),
      },
      {
        heading: text("فلتر موتور أو حساس حرارة: إيه البيانات اللي أراجعها؟", "Engine filter or temperature sensor: which details should I check?"),
        body: text("في الفلاتر حدد الوظيفة ورقم القطعة، وفي حساس حرارة التبريد اتأكد من الموضع ورقم المرجع وطريقة التوصيل. لو العربية بتفقد مياه أو حرارتها مش طبيعية، التشخيص عند فني مختص هو اللي يحدد هل محتاجة حساس أو قطعة تبريد تانية؛ ما تشتريش قطعة اعتمادًا على العَرَض وحده.", "Identify a filter by its function and part reference, and check the installation point, reference and connector for a coolant-temperature sensor. If a car loses coolant or runs at an abnormal temperature, a qualified technician should diagnose whether a sensor or another cooling component is needed; symptoms alone do not establish the replacement part."),
      },
      {
        heading: text("إزاي تقارن أسعار قطع أسترا H في الكتالوج؟", "How do I compare Astra H catalog prices?"),
        body: text("ابدأ بالقطع المسجلة للموديل من روابط الدليل. قارن سعر اللتر للزيوت اللي لها نفس المواصفة، أو سعر القطعة المطابقة برقمها وماركتها. لو محتاج أكثر من عبوة، احسب قيمة العبوات الكاملة، وراجع التوفر والشحن قبل الدفع. سعر الكتالوج مش تكلفة الصيانة أو التركيب.", "Start with model-linked listings below. Compare price per litre only between fluids with matching specifications, or compare individual components by exact reference and maker. Budget for full containers if more than one is required and confirm delivery and availability before paying. A catalog price is not a fitted-service quote."),
      },
    ],
  },
  {
    slug: "chevrolet-malibu-parts-check",
    title: text("قطع غيار شيفروليه ماليبو: دليل المساعدين والعفشة والتبريد", "Chevrolet Malibu parts: suspension and cooling buying guide"),
    description: text("دليل شراء قطع ماليبو في مصر: اختار المساعد والشمعدان والمقص حسب جانب ومكان التركيب، وراجع الكومبريسور والسوائل حسب مواصفات النسخة قبل مقارنة الأسعار.", "Buy Chevrolet Malibu parts in Egypt: distinguish side-specific struts, steering knuckles and control arms, then check compressor and fluid specifications before comparing prices."),
    sections: [
      {
        heading: text("إزاي أعرف مساعد ماليبو يمين ولا شمال؟", "How do I distinguish a right-hand and left-hand Malibu strut?"),
        body: text("حدد موضع التركيب من اتجاه العربية وهي ماشية لقدام، مش من اتجاه الشخص الواقف قدامها. راجع أمامي أو خلفي، ويمين أو شمال، ورقم القطعة القديمة مع الفني. ممكن تلاقي مساعد وشمعدان ومقص لنفس الموديل لكن كل واحد وظيفة مختلفة، فلا تختار حسب اسم ماليبو فقط.", "Identify the fitting side from the vehicle’s forward-facing perspective, not from somebody standing in front of it. Confirm front or rear, left or right and the old reference with a technician. A strut, steering knuckle and control arm may all appear under Malibu but perform different functions; the model name alone is not enough."),
      },
      {
        heading: text("هل سعر العفشة لقطعة واحدة ولا طقم؟", "Does a suspension price cover one part or a set?"),
        body: text("اقرأ اسم المنتج ووصف محتويات العبوة. قطعة أمامية يمين مش بالضرورة تشمل القطعة الشمال، وقطعة عفشة منفردة مش طقم كامل. اطلب تحديد الرقم والكمية المطلوبة من الفني، واحسب إجمالي القطع قبل مقارنة سعر الإصلاح. أنظمة العفشة والفرامل محتاجة فحص وتركيب متخصص.", "Read the product name and pack contents. A right-front item does not necessarily include the left counterpart, and an individual suspension component is not a complete kit. Have a technician specify references and quantities, then calculate the parts subtotal before comparing repair estimates. Suspension and brakes require qualified inspection and installation."),
      },
      {
        heading: text("كومبريسور التكييف أو زيت الفتيس: ليه المواصفة مهمة؟", "Why do compressor and transmission-fluid specifications matter?"),
        body: text("في الكومبريسور راجع رقم القطعة وترتيب الوصلات والمواصفة الخاصة بتكييف نسختك، وخلي الفني يحدد سبب ضعف التبريد قبل الشراء. في زيت الفتيس تأكد من نوع ناقل الحركة واعتماد السائل المطلوب من دليل العربية. ما تعتبرش اسم ماليبو أو سعة الموتور وحدها تأكيد للتوافق.", "For an air-conditioning compressor, check its reference, connector arrangement and the specification of your vehicle’s system. Have a technician identify the cause of poor cooling before buying. For transmission fluid, confirm the gearbox and manufacturer-required fluid approval. Neither Malibu’s model name nor engine capacity alone confirms fitment."),
      },
      {
        heading: text("فين تشوف سعر قطعة ماليبو المناسب؟", "Where can I check the price of the correct Malibu part?"),
        body: text("الروابط تحت الدليل بتعرض موديل ماليبو المسجل وأمثلة لقطع مرتبطة بيه في الكتالوج، مش قائمة مؤكدة لكل نسخة من العربية. قارن السعر بالجنيه بعد مطابقة المرجع والماركة والكمية والتوفر. لو الرقم أو جانب التركيب مش واضح، اطلب مراجعة قبل ما تدفع، وخلّي المصنعية والشحن بندين منفصلين في ميزانيتك.", "The links below lead to the recorded Malibu model and examples of linked catalog items, not a universal fitment list for every configuration. Compare EGP prices after confirming reference, maker, quantity and availability. Request a review if the number or fitting side is unclear, and budget separately for labour and delivery."),
      },
    ],
  },
];
