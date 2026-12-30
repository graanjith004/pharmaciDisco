// Shapes for the MediCart customer store. See docs/API.md, "Customer store".

/** OTC needs no prescription; H and H1 do. Schedule X is never sold online. */
export type Schedule = 'OTC' | 'H' | 'H1' | 'X'

export interface ShopProduct {
  id: string
  name: string
  brand: string
  /** Composition, used for "search by salt name". */
  salt: string
  strength: string
  form: string
  packSize: string
  mrp: number
  price: number
  category: string
  schedule: Schedule
  rxRequired: boolean
  stock: number
  rating: number
  popularity: number
  subscription: { eligible: boolean; extraPct: number }
  photo: string
  tags: string[]
}

export interface ShopCategory { id: string; name: string; icon: string; count: number }

export interface ProductFacets { forms: string[]; brands: string[]; priceMax: number }

export interface ProductPage { items: ShopProduct[]; page: number; total: number; hasMore: boolean; facets: ProductFacets }

export interface Suggestion {
  id: string; name: string; strength: string; salt: string; form: string
  price: number; mrp: number; photo: string; rxRequired: boolean; inStock: boolean
}

export interface Availability {
  productId: string
  available: boolean
  availableQty: number
  /** null when no pincode was given. */
  deliverable: boolean | null
  eta: string | null
  message: string
}

export interface Prescription { prescriptionId: string; fileName: string; status: string }

export interface ShopProfile {
  userId: string
  name: string
  email: string
  dob: string
  gender: string
  address: string
  city: string
  pincode: string
  photoUrl: string | null
}

export interface OrderLine { productId: string; qty: number; subscribe: boolean }
export interface Order { orderId: string; status: 'confirmed' | 'awaiting_pharmacist'; items: OrderLine[]; pincode: string; createdAt: string }

/** Product filters. They live in the URL so the browser's Back button restores them. */
export interface ProductQuery {
  category?: string; q?: string; sort?: string; minPrice?: string; maxPrice?: string
  minDiscount?: string; inStock?: string; rx?: string; form?: string; brand?: string
}
