import type { Schedule, ShopProduct } from './types'

// Left-nav categories, grouped by what people use them for.
// The real API returns this list from GET /shop/categories.
export const CATEGORIES: { id: string; name: string; icon: string }[] = [
  { id: 'diapers-baby', name: 'Diapers & Baby Care', icon: '👶' },
  { id: 'mens-care', name: "Men's Care", icon: '🧔' },
  { id: 'womens-care', name: "Women's Care", icon: '👩' },
  { id: 'pollution', name: 'Pollution Essentials', icon: '😷' },
  { id: 'vitamins', name: 'Vitamins & Supplements', icon: '💊' },
  { id: 'fever-pain', name: 'Fever & Pain Relief', icon: '🌡️' },
  { id: 'cold-cough', name: 'Cold, Cough & Allergy', icon: '🤧' },
  { id: 'diabetes', name: 'Diabetes Care', icon: '🩸' },
  { id: 'heart-bp', name: 'Heart & BP', icon: '❤️' },
  { id: 'digestive', name: 'Stomach & Digestion', icon: '🫄' },
  { id: 'skin', name: 'Skin Care', icon: '🧴' },
  { id: 'first-aid', name: 'First Aid', icon: '🩹' },
];

// SAMPLE DATA ONLY. Brand names are made up; prices are rough Indian retail
// ranges for a demo. The real list comes from GET /shop/products.
//
// schedule: 'OTC' (no prescription), 'H' or 'H1' (prescription needed).
// Schedule X medicines are never sold online, so none appear here, and the
// mock API also filters them out as a safety net.

const img = (type: string) => `${import.meta.env.BASE_URL}medicart/${type}.svg`;

interface Extra { schedule?: Schedule; stock?: number; rating?: number; popularity?: number; sub?: number; img?: string; tags?: string[] }

function p(
  id: string, name: string, brand: string, salt: string, strength: string, form: string, pack: string,
  mrp: number, price: number, category: string, extra: Extra = {},
): ShopProduct {
  const schedule = extra.schedule ?? 'OTC';
  return {
    id,
    name,
    brand,
    salt, // composition, used for "search by salt name"
    strength, // e.g. "650 mg"
    form, // Tablet, Capsule, Syrup...
    packSize: pack,
    mrp,
    price,
    category,
    schedule,
    rxRequired: schedule === 'H' || schedule === 'H1',
    stock: extra.stock ?? 50,
    rating: extra.rating ?? 4.2,
    popularity: extra.popularity ?? 50,
    // Subscribe & save: small extra discount on monthly repeat orders.
    subscription: extra.sub ? { eligible: true, extraPct: extra.sub } : { eligible: false, extraPct: 0 },
    photo: img(extra.img ?? 'tablet'),
    tags: extra.tags ?? [],
  };
}

export const PRODUCTS: ShopProduct[] = [
  // Fever & pain
  p('p001', 'Feverol 650 Tablet', 'Feverol', 'Paracetamol', '650 mg', 'Tablet', 'Strip of 15 tablets', 34, 30, 'fever-pain', { sub: 5, popularity: 98, tags: ['fever', 'headache'] }),
  p('p002', 'Feverol 500 Tablet', 'Feverol', 'Paracetamol', '500 mg', 'Tablet', 'Strip of 15 tablets', 22, 20, 'fever-pain', { popularity: 80, tags: ['fever'] }),
  p('p003', 'Ibuflam 400 Tablet', 'Ibuflam', 'Ibuprofen', '400 mg', 'Tablet', 'Strip of 10 tablets', 28, 24, 'fever-pain', { stock: 3, tags: ['pain', 'body ache'] }),
  p('p004', 'Paincalm Gel', 'Paincalm', 'Diclofenac', '1% w/w', 'Gel', 'Tube of 30 g', 120, 99, 'fever-pain', { img: 'tube', tags: ['back pain', 'joint pain'] }),
  p('p005', 'Migrafree 50 Tablet', 'Migrafree', 'Sumatriptan', '50 mg', 'Tablet', 'Strip of 4 tablets', 180, 162, 'fever-pain', { schedule: 'H', tags: ['migraine'] }),

  // Cold, cough & allergy
  p('p006', 'Cetrizol 10 Tablet', 'Cetrizol', 'Cetirizine', '10 mg', 'Tablet', 'Strip of 10 tablets', 25, 21, 'cold-cough', { popularity: 85, tags: ['allergy', 'sneezing'] }),
  p('p007', 'Monlev Tablet', 'Monlev', 'Montelukast + Levocetirizine', '10 mg / 5 mg', 'Tablet', 'Strip of 10 tablets', 210, 176, 'cold-cough', { schedule: 'H', sub: 10, tags: ['allergy', 'asthma'] }),
  p('p008', 'Coughease Syrup', 'Coughease', 'Dextromethorphan', '10 mg/5 ml', 'Syrup', 'Bottle of 100 ml', 115, 98, 'cold-cough', { img: 'syrup', tags: ['dry cough'] }),
  p('p009', 'Azitro 500 Tablet', 'Azitro', 'Azithromycin', '500 mg', 'Tablet', 'Strip of 3 tablets', 120, 104, 'cold-cough', { schedule: 'H1', tags: ['antibiotic'] }),
  p('p010', 'Steamy Inhalant Capsule', 'Steamy', 'Menthol + Eucalyptus oil', '—', 'Capsule', 'Strip of 10 capsules', 60, 54, 'cold-cough', { img: 'capsule', tags: ['blocked nose', 'steam'] }),

  // Pollution essentials
  p('p011', 'Shieldair N95 Mask', 'Shieldair', 'N95 filter, 5 layer', 'N95', 'Mask', 'Pack of 5 masks', 399, 249, 'pollution', { img: 'mask', popularity: 90, sub: 10, tags: ['smog', 'dust', 'aqi'] }),
  p('p012', 'Nasoclear Saline Nasal Spray', 'Nasoclear', 'Sodium Chloride', '0.65% w/v', 'Spray', 'Bottle of 20 ml', 110, 94, 'pollution', { img: 'spray', tags: ['nasal', 'dust'] }),
  p('p013', 'Lungcare Tulsi Mulethi Capsule', 'Lungcare', 'Tulsi + Mulethi extract', '500 mg', 'Capsule', 'Bottle of 60 capsules', 349, 279, 'pollution', { img: 'bottle', sub: 10, tags: ['herbal', 'lungs'] }),
  p('p014', 'Vapomist Steam Inhaler', 'Vapomist', 'Steam vaporizer', '—', 'Device', '1 unit', 699, 499, 'pollution', { img: 'device', stock: 0, tags: ['steam'] }),
  p('p015', 'Clearsight Lubricant Eye Drops', 'Clearsight', 'Carboxymethylcellulose', '0.5% w/v', 'Drops', 'Bottle of 10 ml', 160, 136, 'pollution', { img: 'drops', tags: ['dry eyes', 'eye irritation'] }),
  p('p016', 'Budesair 200 Inhaler', 'Budesair', 'Budesonide', '200 mcg', 'Inhaler', '200 metered doses', 420, 378, 'pollution', { img: 'spray', schedule: 'H', sub: 10, tags: ['asthma'] }),

  // Vitamins & supplements
  p('p017', 'Cholecal D3 60K Capsule', 'Cholecal', 'Cholecalciferol (Vitamin D3)', '60000 IU', 'Capsule', 'Strip of 4 capsules', 120, 98, 'vitamins', { img: 'capsule', sub: 10, popularity: 88, tags: ['vitamin d', 'bones'] }),
  p('p018', 'Becozyme Forte Tablet', 'Becozyme', 'Vitamin B-complex', '—', 'Tablet', 'Strip of 30 tablets', 45, 40, 'vitamins', { sub: 5, tags: ['b12', 'energy'] }),
  p('p019', 'Vitac 500 Chewable Tablet', 'Vitac', 'Ascorbic Acid (Vitamin C)', '500 mg', 'Tablet', 'Strip of 15 tablets', 30, 27, 'vitamins', { tags: ['immunity'] }),
  p('p020', 'Omegaplus Fish Oil Capsule', 'Omegaplus', 'Omega-3 fatty acids', '1000 mg', 'Capsule', 'Bottle of 60 capsules', 649, 489, 'vitamins', { img: 'bottle', sub: 15, tags: ['heart', 'omega 3'] }),
  p('p021', 'Zinvit 50 Tablet', 'Zinvit', 'Zinc', '50 mg', 'Tablet', 'Strip of 15 tablets', 95, 81, 'vitamins', { tags: ['immunity'] }),
  p('p022', 'Calcimax 500 Tablet', 'Calcimax', 'Calcium Carbonate + Vitamin D3', '500 mg', 'Tablet', 'Bottle of 30 tablets', 280, 238, 'vitamins', { img: 'bottle', sub: 10, tags: ['bones', 'calcium'] }),

  // Diapers & baby care
  p('p023', 'Snugbaby Diaper Pants Medium', 'Snugbaby', 'Diaper pants, 7–12 kg', 'M', 'Diaper', 'Pack of 56', 1199, 799, 'diapers-baby', { img: 'diaper', sub: 5, popularity: 95, tags: ['diaper', 'pants'] }),
  p('p024', 'Snugbaby Diaper Pants Large', 'Snugbaby', 'Diaper pants, 9–14 kg', 'L', 'Diaper', 'Pack of 42', 1199, 819, 'diapers-baby', { img: 'diaper', sub: 5, stock: 4, tags: ['diaper', 'pants'] }),
  p('p025', 'Snugbaby Newborn Tape Diapers', 'Snugbaby', 'Tape diapers, up to 5 kg', 'NB', 'Diaper', 'Pack of 24', 499, 379, 'diapers-baby', { img: 'diaper', tags: ['newborn', 'diaper'] }),
  p('p026', 'Softtouch Baby Wipes', 'Softtouch', 'Water wipes, fragrance free', '—', 'Wipes', 'Pack of 3 x 72', 399, 279, 'diapers-baby', { img: 'pack', sub: 5, tags: ['wipes'] }),
  p('p027', 'Rashguard Diaper Rash Cream', 'Rashguard', 'Zinc Oxide', '10% w/w', 'Cream', 'Tube of 50 g', 199, 169, 'diapers-baby', { img: 'tube', tags: ['rash'] }),
  p('p028', 'Feverol Paediatric Drops', 'Feverol', 'Paracetamol', '125 mg/ml', 'Drops', 'Bottle of 15 ml', 45, 41, 'diapers-baby', { img: 'drops', tags: ['baby fever'] }),

  // Men's care
  p('p029', 'Dailyvit Men Multivitamin', 'Dailyvit', 'Multivitamin + Minerals', '—', 'Tablet', 'Bottle of 30 tablets', 499, 399, 'mens-care', { img: 'bottle', sub: 10, tags: ['multivitamin'] }),
  p('p030', 'Ashwa 500 Capsule', 'Ashwa', 'Ashwagandha root extract', '500 mg', 'Capsule', 'Bottle of 60 capsules', 399, 299, 'mens-care', { img: 'bottle', sub: 10, tags: ['stress', 'stamina'] }),
  p('p031', 'Dandrex Anti-dandruff Shampoo', 'Dandrex', 'Ketoconazole', '2% w/v', 'Shampoo', 'Bottle of 100 ml', 260, 221, 'mens-care', { img: 'syrup', tags: ['dandruff', 'hair'] }),
  p('p032', 'Wheyfit Protein Powder', 'Wheyfit', 'Whey protein', '24 g per scoop', 'Powder', 'Jar of 1 kg', 2499, 1899, 'mens-care', { img: 'pack', sub: 10, stock: 2, tags: ['protein', 'gym'] }),

  // Women's care
  p('p033', 'Ferrofol Tablet', 'Ferrofol', 'Ferrous Ascorbate + Folic Acid', '100 mg / 1.5 mg', 'Tablet', 'Strip of 30 tablets', 90, 77, 'womens-care', { sub: 10, tags: ['iron', 'pregnancy'] }),
  p('p034', 'Comfortiva XL Sanitary Pads', 'Comfortiva', 'Ultra thin pads', 'XL', 'Pads', 'Pack of 30', 399, 319, 'womens-care', { img: 'pack', sub: 10, popularity: 87, tags: ['periods'] }),
  p('p035', 'Cranberra Capsule', 'Cranberra', 'Cranberry extract', '400 mg', 'Capsule', 'Bottle of 30 capsules', 499, 399, 'womens-care', { img: 'bottle', tags: ['urinary care'] }),

  // Diabetes
  p('p036', 'Sugarcheck Glucometer Kit', 'Sugarcheck', 'Meter + 10 strips', '—', 'Device', '1 kit', 1299, 849, 'diabetes', { img: 'device', tags: ['glucometer', 'sugar test'] }),
  p('p037', 'Sugarcheck Test Strips', 'Sugarcheck', 'Glucose test strips', '—', 'Strips', 'Pack of 50', 1100, 899, 'diabetes', { img: 'pack', sub: 10, tags: ['strips'] }),
  p('p038', 'Metsafe 500 SR Tablet', 'Metsafe', 'Metformin', '500 mg', 'Tablet', 'Strip of 15 tablets', 45, 39, 'diabetes', { schedule: 'H', sub: 10, popularity: 92, tags: ['sugar'] }),
  p('p039', 'Glimsafe 1 Tablet', 'Glimsafe', 'Glimepiride', '1 mg', 'Tablet', 'Strip of 30 tablets', 120, 102, 'diabetes', { schedule: 'H', sub: 10, tags: ['sugar'] }),

  // Heart & BP
  p('p040', 'Amlosafe 5 Tablet', 'Amlosafe', 'Amlodipine', '5 mg', 'Tablet', 'Strip of 30 tablets', 85, 72, 'heart-bp', { schedule: 'H', sub: 10, popularity: 89, tags: ['bp'] }),
  p('p041', 'Telmisafe 40 Tablet', 'Telmisafe', 'Telmisartan', '40 mg', 'Tablet', 'Strip of 30 tablets', 160, 136, 'heart-bp', { schedule: 'H', sub: 10, tags: ['bp'] }),
  p('p042', 'Atorsafe 10 Tablet', 'Atorsafe', 'Atorvastatin', '10 mg', 'Tablet', 'Strip of 15 tablets', 120, 99, 'heart-bp', { schedule: 'H', sub: 10, tags: ['cholesterol'] }),
  p('p043', 'Pulsecheck BP Monitor', 'Pulsecheck', 'Digital arm BP monitor', '—', 'Device', '1 unit', 2499, 1599, 'heart-bp', { img: 'device', tags: ['bp machine'] }),

  // Stomach & digestion
  p('p044', 'Pantosafe 40 Tablet', 'Pantosafe', 'Pantoprazole', '40 mg', 'Tablet', 'Strip of 15 tablets', 150, 127, 'digestive', { schedule: 'H', tags: ['acidity'] }),
  p('p045', 'Hydrolyte ORS Lemon', 'Hydrolyte', 'Oral rehydration salts', '21 g', 'Sachet', 'Pack of 10 sachets', 220, 199, 'digestive', { img: 'sachet', tags: ['dehydration', 'loose motion'] }),
  p('p046', 'Gelmint Antacid Gel', 'Gelmint', 'Magnesium Hydroxide + Aluminium Hydroxide', '—', 'Syrup', 'Bottle of 170 ml', 135, 121, 'digestive', { img: 'syrup', tags: ['acidity', 'gas'] }),
  p('p047', 'Probifine Probiotic Sachet', 'Probifine', 'Lactobacillus', '5 billion CFU', 'Sachet', 'Pack of 10 sachets', 180, 158, 'digestive', { img: 'sachet', tags: ['gut'] }),

  // Skin
  p('p048', 'Sunveil SPF 50 Sunscreen', 'Sunveil', 'Broad spectrum sunscreen', 'SPF 50', 'Cream', 'Tube of 50 g', 599, 449, 'skin', { img: 'tube', tags: ['sun', 'tan'] }),
  p('p049', 'Fungiclear Cream', 'Fungiclear', 'Clotrimazole', '1% w/w', 'Cream', 'Tube of 15 g', 85, 76, 'skin', { img: 'tube', tags: ['fungal', 'itching'] }),
  p('p050', 'Calacool Calamine Lotion', 'Calacool', 'Calamine', '8% w/v', 'Lotion', 'Bottle of 100 ml', 110, 95, 'skin', { img: 'syrup', tags: ['itching', 'rash'] }),

  // First aid
  p('p051', 'Germfree Antiseptic Liquid', 'Germfree', 'Chloroxylenol', '4.8% w/v', 'Liquid', 'Bottle of 500 ml', 210, 189, 'first-aid', { img: 'bottle', tags: ['antiseptic'] }),
  p('p052', 'Quickstrip Bandages', 'Quickstrip', 'Adhesive bandages', '—', 'Bandage', 'Pack of 100', 199, 159, 'first-aid', { img: 'bandage', tags: ['cuts'] }),
  p('p053', 'Thermocheck Digital Thermometer', 'Thermocheck', 'Digital thermometer', '—', 'Device', '1 unit', 299, 199, 'first-aid', { img: 'device', popularity: 82, tags: ['fever check'] }),
  p('p054', 'Healwell Povidone Ointment', 'Healwell', 'Povidone Iodine', '5% w/w', 'Ointment', 'Tube of 15 g', 65, 58, 'first-aid', { img: 'tube', tags: ['wounds'] }),
];
