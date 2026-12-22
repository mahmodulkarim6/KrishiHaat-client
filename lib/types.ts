export type Role = "user" | "operator" | "admin";
export type BatchStatus = "open" | "dispatched" | "delivered" | "cancelled";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "dispatched"
  | "delivered"
  | "failed"
  | "cancelled";
export type PaymentStatus = "unpaid" | "paid" | "refund_pending";
export type PaymentRecordStatus = "VALID" | "FAILED" | "CANCELLED";

export interface AppUser {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  image?: string | null;
  role: Role;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified?: boolean;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface Crop {
  _id: string;
  name: string;
  category: string;
  image: string;
  season: string;
  description: string;
  isActive: boolean;
  createdAt: string;
}

export interface BatchReview {
  _id: string;
  buyerName: string;
  rating: number;
  review: string;
  createdAt: string;
}

export interface Batch {
  _id: string;
  cropId: string;
  cropName: string;
  category: string;
  title: string;
  description: string;
  image: string;
  district: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  soldKg?: number;
  pricePerKg: number;
  minOrderKg: number;
  deliveryCharge: number;
  status: BatchStatus;
  operatorName: string;
  operatorEmail: string;
  farmName: string;
  createdAt: string;
  rating?: number | null;
  reviewCount?: number;
  farmRating?: number | null;
  farmReviewCount?: number;
  reviews?: BatchReview[];
  ordersCount?: number;
  paidOrders?: number;
  canDelete?: boolean;
}

export interface BatchListResponse {
  batches: Batch[];
  total: number;
  page: number;
  totalPages: number;
  limit: number;
}

export interface Order {
  _id: string;
  batchId: string;
  batchTitle: string;
  cropName: string;
  image: string;
  harvestDate: string;
  operatorEmail: string;
  farmName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  tranId: string;
  rating?: number | null;
  review?: string;
  reviewedAt?: string | null;
  createdAt: string;
}

export interface UserOrdersResponse {
  orders: Order[];
  stats: {
    totalOrders: number;
    activeOrders: number;
    totalKgPurchased: number;
    totalSpent: number;
  };
}

export interface PaymentRecord {
  _id: string;
  orderId: string;
  batchId: string;
  tranId: string;
  valId: string;
  amount: number;
  currency: string;
  status: PaymentRecordStatus;
  cardType: string;
  buyerEmail: string;
  operatorEmail: string;
  cropName: string;
  createdAt: string;
}

export interface OperatorStats {
  totalBatches: number;
  openBatches: number;
  totalKgOffered: number;
  totalKgSold: number;
  paidOrders: number;
  totalRevenue: number;
  validTransactions: number;
}

export interface OperatorMonthlyRevenuePoint {
  key: string;
  label: string;
  revenue: number;
  transactions: number;
  isCurrent: boolean;
}

export interface OperatorCropRevenuePoint {
  crop: string;
  revenue: number;
  transactions: number;
}

export interface OperatorDashboardResponse {
  stats: OperatorStats;
  recentBatches: Batch[];
  openBatches?: Batch[];
  topBatches?: Batch[];
  charts?: {
    monthlyRevenue: OperatorMonthlyRevenuePoint[];
    revenueByCrop: OperatorCropRevenuePoint[];
  };
}

export interface AdminStats {
  totalUsers: number;
  totalOperators: number;
  verifiedOperators: number;
  pendingOperators: number;
  totalBatches: number;
  openBatches: number;
  deliveredBatches: number;
  totalRevenue: number;
  validTransactions: number;
  revenueByCategory: {
    category: string;
    revenue: number;
    orders: number;
    kg: number;
  }[];
}

export interface BatchOrdersResponse {
  batch: Batch;
  orders: Order[];
  summary: {
    totalOrders: number;
    paidOrders: number;
    totalKgSold: number;
    kgLeft: number;
    revenue: number;
  };
}

export interface AdminPaymentsResponse {
  payments: PaymentRecord[];
  totalValidRevenue: number;
  validCount: number;
}
