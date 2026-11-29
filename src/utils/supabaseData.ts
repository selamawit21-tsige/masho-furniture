import {
  CatalogProduct,
  CustomOrderRecord,
  normalizeOrderRecord,
  ProductReview,
  ProductStockStatus,
} from '../data/catalogData';
import { requireSupabase } from '../lib/supabase';

interface OrderRow {
  order_code: string;
  created_at: string;
  customer_name: string;
  phone: string;
  sub_city: string;
  preferred_date: string;
  category: CustomOrderRecord['category'];
  layout: CustomOrderRecord['layout'];
  material: CustomOrderRecord['material'];
  area_m2: number;
  include_vat: boolean;
  estimated_total_etb: number;
  notes: string;
  status: CustomOrderRecord['status'];
  assigned_team: string;
  deposit_paid_etb: number;
  checklist: NonNullable<CustomOrderRecord['checklist']>;
  workshop_notes: string;
  source: NonNullable<CustomOrderRecord['source']>;
}

interface ReviewRow {
  id: string;
  product_id: string;
  author: string;
  location: string;
  rating: number;
  comment: string;
  review_date: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ModeratedProductReview extends ProductReview {
  status: ReviewRow['status'];
}

function throwIfError(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code === 'PGRST205' || error.code === '42P01') {
    throw new Error(
      'Supabase is connected, but the MASHO tables are missing. Apply the SQL migration from the Supabase SQL Editor.'
    );
  }
  throw new Error(error.message);
}

function mapOrder(row: OrderRow): CustomOrderRecord {
  return normalizeOrderRecord({
    orderCode: row.order_code,
    createdAt: new Date(row.created_at).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    customerName: row.customer_name,
    phone: row.phone,
    subCity: row.sub_city,
    preferredDate: row.preferred_date,
    category: row.category,
    layout: row.layout,
    material: row.material,
    areaM2: Number(row.area_m2),
    includeVat: row.include_vat,
    estimatedTotalEtb: Number(row.estimated_total_etb),
    notes: row.notes,
    status: row.status,
    assignedTeam: row.assigned_team,
    depositPaidEtb: Number(row.deposit_paid_etb),
    checklist: row.checklist,
    workshopNotes: row.workshop_notes,
    source: row.source,
  });
}

function mapReview(row: ReviewRow): ModeratedProductReview {
  return {
    id: row.id,
    productId: row.product_id,
    author: row.author,
    location: row.location,
    rating: row.rating,
    comment: row.comment,
    date: row.review_date,
    status: row.status,
  };
}

export async function listOrders(): Promise<CustomOrderRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data as OrderRow[]).map(mapOrder);
}

export async function createOrder(order: CustomOrderRecord): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('orders').insert({
    order_code: order.orderCode,
    customer_name: order.customerName,
    phone: order.phone,
    sub_city: order.subCity,
    preferred_date: order.preferredDate,
    category: order.category,
    layout: order.layout,
    material: order.material,
    area_m2: order.areaM2,
    include_vat: order.includeVat,
    estimated_total_etb: order.estimatedTotalEtb,
    notes: order.notes,
    status: order.status ?? 'new',
    assigned_team: order.assignedTeam ?? 'Unassigned',
    deposit_paid_etb: order.depositPaidEtb ?? 0,
    checklist: order.checklist,
    workshop_notes: order.workshopNotes ?? '',
    source: order.source ?? 'order-page',
  });
  throwIfError(error);
}

export async function updateOrder(
  orderCode: string,
  patch: Partial<CustomOrderRecord>
): Promise<void> {
  const client = requireSupabase();
  const columns: Record<string, unknown> = {};
  if (patch.customerName !== undefined) columns.customer_name = patch.customerName;
  if (patch.phone !== undefined) columns.phone = patch.phone;
  if (patch.subCity !== undefined) columns.sub_city = patch.subCity;
  if (patch.preferredDate !== undefined) columns.preferred_date = patch.preferredDate;
  if (patch.category !== undefined) columns.category = patch.category;
  if (patch.layout !== undefined) columns.layout = patch.layout;
  if (patch.material !== undefined) columns.material = patch.material;
  if (patch.areaM2 !== undefined) columns.area_m2 = patch.areaM2;
  if (patch.includeVat !== undefined) columns.include_vat = patch.includeVat;
  if (patch.estimatedTotalEtb !== undefined) columns.estimated_total_etb = patch.estimatedTotalEtb;
  if (patch.notes !== undefined) columns.notes = patch.notes;
  if (patch.status !== undefined) columns.status = patch.status;
  if (patch.assignedTeam !== undefined) columns.assigned_team = patch.assignedTeam;
  if (patch.depositPaidEtb !== undefined) columns.deposit_paid_etb = patch.depositPaidEtb;
  if (patch.checklist !== undefined) columns.checklist = patch.checklist;
  if (patch.workshopNotes !== undefined) columns.workshop_notes = patch.workshopNotes;
  if (patch.source !== undefined) columns.source = patch.source;

  if (Object.keys(columns).length === 0) return;
  const { data, error } = await client
    .from('orders')
    .update(columns)
    .eq('order_code', orderCode)
    .select('order_code')
    .maybeSingle();
  throwIfError(error);
  if (!data) throw new Error(`Order ${orderCode} was not found or could not be updated.`);
}

export async function listCustomProducts(): Promise<CatalogProduct[]> {
  const client = requireSupabase();
  const [productsResult, statusesResult] = await Promise.all([
    client.from('catalog_products').select('id, product'),
    client.from('catalog_product_statuses').select('id, status'),
  ]);
  throwIfError(productsResult.error);
  throwIfError(statusesResult.error);

  const productRows = productsResult.data ?? [];
  const statusRows = statusesResult.data ?? [];
  const statuses = new Map(
    statusRows.map((row) => [row.id, row.status as ProductStockStatus])
  );
  return productRows
    .map((row) => ({
      ...(row.product as CatalogProduct),
      status: statuses.get(row.id) ?? (row.product as CatalogProduct).status ?? 'active',
    }))
    .filter((product) => product.status !== 'archived');
}

export async function listProductStatuses(): Promise<Record<string, ProductStockStatus>> {
  const client = requireSupabase();
  const { data, error } = await client.from('catalog_product_statuses').select('id, status');
  throwIfError(error);
  return Object.fromEntries(
    (data ?? []).map((row) => [row.id, row.status as ProductStockStatus])
  );
}

async function uploadProductImage(dataUrl: string, path: string): Promise<string> {
  const client = requireSupabase();
  const response = await fetch(dataUrl);
  if (!response.ok) throw new Error('Could not read the selected product image.');
  const blob = await response.blob();
  const { error } = await client.storage.from('masho-catalog').upload(path, blob, {
    upsert: true,
    contentType: blob.type || 'image/jpeg',
  });
  throwIfError(error);
  return client.storage.from('masho-catalog').getPublicUrl(path).data.publicUrl;
}

export async function saveCatalogProduct(product: CatalogProduct): Promise<CatalogProduct> {
  const client = requireSupabase();
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const storedProduct = { ...product };
  if (storedProduct.exteriorImage.startsWith('data:')) {
    storedProduct.exteriorImage = await uploadProductImage(
      storedProduct.exteriorImage,
      `${safeId}/exterior.jpg`
    );
  }
  if (storedProduct.interiorImage.startsWith('data:')) {
    storedProduct.interiorImage = await uploadProductImage(
      storedProduct.interiorImage,
      `${safeId}/interior.jpg`
    );
  }
  const { error } = await client.from('catalog_products').upsert({
    id: storedProduct.id,
    product: storedProduct,
    updated_at: new Date().toISOString(),
  });
  throwIfError(error);
  return storedProduct;
}

export async function updateProductStatus(
  productId: string,
  status: ProductStockStatus
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('catalog_product_statuses').upsert({
    id: productId,
    status,
    updated_at: new Date().toISOString(),
  });
  throwIfError(error);
}

export async function listApprovedReviews(): Promise<ProductReview[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('product_reviews')
    .select('id, product_id, author, location, rating, comment, review_date, status')
    .eq('status', 'approved')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data as ReviewRow[]).map(mapReview);
}

export async function listAllReviews(): Promise<ModeratedProductReview[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('product_reviews')
    .select('id, product_id, author, location, rating, comment, review_date, status')
    .order('created_at', { ascending: false });
  throwIfError(error);
  return (data as ReviewRow[]).map(mapReview);
}

export async function submitReview(
  review: Omit<ProductReview, 'id' | 'date'>
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('product_reviews').insert({
    id: crypto.randomUUID(),
    product_id: review.productId,
    author: review.author,
    location: review.location,
    rating: review.rating,
    comment: review.comment,
    status: 'pending',
  });
  throwIfError(error);
}

export async function moderateReview(
  reviewId: string,
  status: 'approved' | 'rejected'
): Promise<void> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('product_reviews')
    .update({ status })
    .eq('id', reviewId)
    .select('id')
    .maybeSingle();
  throwIfError(error);
  if (!data) throw new Error('The review was not found or could not be updated.');
}
