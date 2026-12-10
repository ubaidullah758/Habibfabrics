export interface CustomerNote {
  id: string;
  text: string;
  createdAt: string; // ISO string
}

export type CustomerTag = 'VIP' | 'Regular' | 'New' | 'Corporate';

export type MeasurementUnit = 'Inches' | 'CM';

export interface FamilyMember {
  id: string;
  name: string;
  relation: string; // e.g. 'Son', 'Brother', 'Father', 'Wife', 'Daughter', 'Mother', 'Other'
  gender?: 'Male' | 'Female' | 'Other';
  notes?: string;
}

export interface CustomerMeasurementRecord {
  id: string;
  garmentType: string; // e.g. 'Shalwar Kameez'
  profileName?: string; // e.g. 'Self' or 'Son (Hamza)'
  personRelation?: string; // 'Self' | 'Son' | 'Brother' | 'Father' | 'Wife' | 'Daughter' | 'Mother' | 'Other'
  personName?: string; // e.g. 'Hamza'
  unit: MeasurementUnit;
  values: Record<string, string>; // e.g. { kameezLength: "42.5", chest: "40", ... }
  notes?: string;
  updatedAt: string; // ISO date string
  updatedBy: string; // e.g. "Master Tailor"
}

export interface Customer {
  id: string;
  businessId?: string;
  customerNumber?: number;
  name: string;
  mobile: string; // Primary identifier
  email?: string;
  gender?: 'Male' | 'Female' | 'Other';
  address?: string;
  city?: string;
  /** Legacy database field; intentionally not shown in customer UI. */
  tag?: CustomerTag;
  orderCount: number;
  lastVisitDate: string; // ISO date string or formatted date
  createdAt: string; // ISO date string
  branchId?: string;
  branchName?: string;
  notes: CustomerNote[];
  familyMembers?: FamilyMember[]; // Saved family members for bespoke measurements & orders
  measurements?: CustomerMeasurementRecord[]; // Active saved measurements per garment type & profile
  measurementHistory?: CustomerMeasurementRecord[]; // Audit trail of measurements
}

export type OrderStatus = 'Pending' | 'Cutting' | 'In Progress' | 'Ready' | 'Completed';

export type SystemUserRole = 'admin' | 'manager' | 'cashier' | 'inventory_staff' | 'tailor';

export interface StaffMember {
  id: string;
  businessId?: string;
  name: string;
  phone: string;
  role: string; // e.g. "Admin", "Manager", "POS Cashier", "Inventory Manager", "Tailor"
  roleType?: SystemUserRole;
  directInventoryPos?: boolean; // When true, logging in opens Inventory & POS directly and restricts other tabs
  branchId?: string;
  branchName?: string;
  skills: string[];
  joiningDate: string;
  payType: 'Monthly Salary' | 'Per Suit' | 'Per Piece' | 'Custom';
  payRate: number;
  active: boolean;
  notes?: string;
  authUserId?: string;
  loginEmail?: string;
  pin?: string;
}

export type StaffWorkType = 'Full Order' | 'Cutting' | 'Stitching' | 'Finishing' | 'Pressing' | 'Embroidery' | 'Alteration' | 'Other';
export type StaffWorkStatus = 'Pending' | 'In Progress' | 'Completed' | 'Handed Over';

export interface StaffAssignment {
  id: string;
  orderId: string;
  staffId: string;
  staffName?: string;
  workType: StaffWorkType;
  status: StaffWorkStatus;
  assignedAt: string;
  completedAt?: string;
  handoverFromStaffId?: string;
  handoverNote?: string;
}

export interface StaffPayment {
  id: string;
  staffId: string;
  amount: number;
  paymentDate: string;
  paymentType: 'Salary' | 'Work Payment' | 'Advance' | 'Adjustment';
  note?: string;
}

export interface TailoringOrder {
  id: string;
  businessId?: string;
  customerId?: string;
  orderNumber?: number;
  customerName: string;
  mobile: string;
  garment: string;
  fabric: string;
  status: OrderStatus;
  date: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  badgeColor?: string;
  notes?: string;
  priority?: 'Normal' | 'Urgent' | 'Express';
  branchId?: string;
  branchName?: string;
  items?: { id: string; garment: string; qty: number; unitPrice: number; fabricDetails?: string }[];
}

export interface PaymentRecord {
  id: string;
  businessId?: string;
  paymentNumber?: number;
  orderId: string;
  orderNumber?: number;
  customerId?: string;
  customerName: string;
  mobile: string;
  date: string;
  amount: number;
  method: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
  status: 'Settled' | 'Partial Advance' | 'Advance Deposit';
  branchId?: string;
  note?: string;
}

export interface TailorReview {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  date: string;
  isVerifiedCustomer: boolean;
  isSample?: boolean;
}

export interface PublicTailor {
  id: string;
  shopName: string;
  ownerName: string;
  logoUrl?: string;
  digitalShopLogoUrl?: string;
  coverUrl?: string;
  address: string;
  city: string;
  area: string;
  lat: number;
  lng: number;
  mobile: string;
  whatsapp: string;
  openingHours: string;
  isOpenNow?: boolean;
  services: string[];
  specialties: string[];
  priceRange?: string;
  portfolio: string[];
  description: string;
  rating: number;
  reviewCount: number;
  reviews?: TailorReview[];
  distanceKm?: number;
  isVerified?: boolean;
  subscriptionPlan?: 'starter'|'professional'|'business'|null;
  canTrackOrder?: boolean;
  isFeatured?: boolean;
}

export interface WorkshopProfile {
  businessId?: string;
  shopName: string;
  ownerName: string;
  logoUrl?: string;
  digitalShopLogoUrl?: string;
  coverUrl?: string;
  mobile: string;
  phone?: string;
  email: string;
  city: string;
  address: string;
  area?: string;
  lat?: number;
  lng?: number;
  whatsapp?: string;
  openingHours?: string;
  services?: string[];
  specialties?: string[];
  priceRange?: string;
  portfolio?: string[];
  description?: string;
  isPublicOnMarketplace?: boolean;
  rating?: number;
  reviewCount?: number;
  tagline: string;
  defaultUnit: MeasurementUnit;
  isDemoAccount: boolean;
  pin?: string;
  staffId?: string;
  currentStaffId?: string;
  staffName?: string;
  staffRole?: string;
  roleType?: string;
  subscription_plan?: 'starter' | 'professional' | 'business' | string;
  subscriptionPlan?: 'starter' | 'professional' | 'business' | string;
  plan_id?: string;
}

export interface Branch {
  id?: string;
  businessId?: string;
  name?: string;
  location?: string;
  phone?: string;
  isMain?: boolean;
  createdAt?: string;
}

export type InventoryCategory = 'Fabric' | 'Accessories' | 'ReadyMade' | 'Other' | string;
export type InventoryUnit = 'Meters' | 'Yards' | 'Pieces' | 'Rolls' | 'Boxes' | 'Packets' | string;

export interface InventoryItem {
  id: string;
  businessId?: string;
  branchId?: string;
  branchName?: string;
  name: string; // e.g. "Pasha White Wash & Wear Thaan"
  code?: string; // SKU or Rack code e.g. "FAB-001"
  category: InventoryCategory;
  unit: InventoryUnit;
  quantity: number; // Current stock count (e.g. 45.5 meters, 12 pieces)
  minStockAlert: number; // Threshold for low stock warning
  costPrice: number; // Purchase / cost price in PKR
  sellingPrice: number; // Retail / selling price in PKR
  color?: string;
  brand?: string; // e.g. "Pasha", "Grace", "J.", "Al-Karam"
  supplierName?: string;
  supplierPhone?: string;
  rackLocation?: string; // e.g. "Rack A-2", "Thaan Shelf 1"
  imageUrl?: string; // Base64 data URL or external image URL
  iconName?: string; // Preset icon identifier (e.g. 'suit', 'kurta', 'fabric_roll', 'latha', 'thread', 'button', etc.)
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type InventoryLogType = 'Stock In' | 'Stock Out' | 'POS Sale' | 'Order Consumption' | 'Adjustment' | 'Wastage';

export interface InventoryLog {
  id: string;
  businessId?: string;
  branchId?: string;
  branchName?: string;
  itemId: string;
  itemName: string;
  type: InventoryLogType;
  quantityChange: number; // e.g. +50 or -4.5
  previousQuantity?: number;
  newQuantity?: number;
  unitPrice?: number;
  totalPrice?: number;
  orderId?: string;
  orderNumber?: number;
  customerName?: string;
  customerMobile?: string;
  reason?: string;
  date: string;
  createdBy?: string;
}

export interface POSCartItem {
  item: InventoryItem;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type ExpenseCategory = 
  | 'Shop Rent' 
  | 'Electricity Bill' 
  | 'Utilities (Gas/Water)' 
  | 'Staff Salary & Wages' 
  | 'Tailoring Supplies & Material' 
  | 'Machine Repair & Maintenance' 
  | 'Tea & Refreshments' 
  | 'Marketing & Ads' 
  | 'Delivery & Transport' 
  | 'Miscellaneous';

export interface ExpenseRecord {
  id: string;
  businessId?: string;
  branchId?: string;
  branchName?: string;
  title: string;
  category: ExpenseCategory | string;
  amount: number;
  date: string; // ISO date string or formatted date
  paymentMethod: 'Cash' | 'JazzCash' | 'EasyPaisa' | 'Bank Transfer' | string;
  paidTo?: string;
  staffId?: string;
  staffName?: string;
  notes?: string;
  receiptUrl?: string;
  createdAt?: string;
}

export interface POSSaleRecord {
  id: string;
  businessId?: string;
  branchId?: string;
  branchName?: string;
  saleNumber?: number;
  items: POSCartItem[];
  customerName?: string;
  customerMobile?: string;
  totalAmount: number;
  discount: number;
  paidAmount: number;
  paymentMethod: string;
  cashierName?: string;
  cashierId?: string;
  date: string;
  notes?: string;
}

export type ActiveTab = 
  | 'dashboard' 
  | 'customers' 
  | 'orders' 
  | 'inventory'
  | 'track-order' 
  | 'measurements' 
  | 'payments' 
  | 'reports' 
  | 'workers'
  | 'find-tailors'
  | 'settings'
  | 'admin';


