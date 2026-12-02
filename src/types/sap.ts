export type SapModuleId =
  | 'control-tower'
  | 'master-data'
  | 'procurement'
  | 'inventory'
  | 'sales'
  | 'transportation'
  | 'mrp'
  | 'quality'
  | 'document-flow';

export type TransactionMode = 'list' | 'create' | 'change' | 'display' | 'process';

export type MaterialType = 'RAW' | 'SEMI' | 'FIN' | 'PKG';
export type UnitOfMeasure = 'EA' | 'KG' | 'MT' | 'L' | 'PAL';
export type MrpType = 'PD' | 'VB' | 'ND';
export type Incoterm = 'EXW' | 'FOB' | 'CIF' | 'DDP';

export type UserRole =
  | 'SCM Director'
  | 'MM Procurement Buyer'
  | 'Warehouse & IM Lead'
  | 'SD Logistics Planner'
  | 'TM Dispatch Coordinator'
  | 'QM Inspector';

export interface TCodeRoute {
  code: string;
  title: string;
  module: SapModuleId;
  subView: string;
  mode: TransactionMode;
  description: string;
}

export interface CompanyCode {
  id: string;
  name: string;
  country: string;
  currency: 'INR' | 'EUR';
}

export interface Plant {
  id: string;
  name: string;
  city: string;
  companyCode: string;
  shippingPoint: string;
}

export interface StorageLocation {
  id: string;
  plantId: string;
  name: string;
  type: 'Raw' | 'Finished' | 'Quality' | 'Cold/Hazmat' | 'Dispatch';
}

export interface StorageBin {
  id: string;
  warehouseNo: string;
  plantId: string;
  slocId: string;
  storageType: string;
  capacityKg: number;
  occupiedKg: number;
  materialId?: string;
  qty: number;
  uom: UnitOfMeasure;
  batch?: string;
  dockSlotStatus: 'Available' | 'Putaway Reserved' | 'Picking Active' | 'Blocked';
}

export interface TransportLane {
  id: string;
  originPlant: string;
  destination: string;
  carrierName: string;
  mode: 'FTL Road' | 'Container Rail' | 'Coastal Feeder' | 'Air Express';
  distanceKm: number;
  standardTransitHours: number;
  ratePerKmInr: number;
}

export interface MaterialMaster {
  id: string;
  description: string;
  type: MaterialType;
  uom: UnitOfMeasure;
  valuationClass: string;
  standardPrice: number; // INR per UoM
  priceControl: 'V' | 'S'; // Moving Avg or Standard
  mrpType: MrpType;
  safetyStock: number;
  reorderPoint: number;
  lotSize: number;
  plantIds: string[];
  qmRequired: boolean;
  weightPerUnitKg: number;
}

export interface VendorMaster {
  id: string;
  name: string;
  city: string;
  gstNumber: string;
  complianceStatus: 'Verified' | 'Pending Audit' | 'On Hold';
  paymentTerms: string;
  incoterms: Incoterm;
  plannedDeliveryDays: number;
  rating: number; // 1-5
}

export interface CustomerMaster {
  id: string;
  name: string;
  city: string;
  shippingPoint: string;
  creditLimitInr: number;
  route: string;
  deliveryPriority: '01 High' | '02 Standard' | '03 Scheduled';
}

export interface StockBalance {
  id: string;
  materialId: string;
  plantId: string;
  slocId: string;
  unrestricted: number;
  qualityInspection: number;
  blocked: number;
  inTransit: number;
  batch: string;
  lastUpdated: string;
}

export interface PurchaseRequisition {
  id: string;
  materialId: string;
  plantId: string;
  slocId: string;
  qty: number;
  uom: UnitOfMeasure;
  deliveryDate: string;
  requestedBy: string;
  source: 'Manual' | 'MRP Run';
  status: 'Open' | 'Released' | 'Converted to PO' | 'Rejected';
  estimatedPriceInr: number;
  linkedPoId?: string;
  createdAt: string;
}

export interface RfqRecord {
  id: string;
  materialId: string;
  plantId: string;
  qty: number;
  uom: UnitOfMeasure;
  deadlineDate: string;
  quotes: Array<{
    vendorId: string;
    unitPriceInr: number;
    leadTimeDays: number;
    incoterm: Incoterm;
    selected?: boolean;
  }>;
  status: 'Open' | 'Quoted' | 'Awarded';
  createdAt: string;
}

export interface OutlineContract {
  id: string;
  vendorId: string;
  materialId: string;
  plantId: string;
  targetQty: number;
  releasedQty: number;
  uom: UnitOfMeasure;
  contractPriceInr: number;
  validUntil: string;
  status: 'Active' | 'Expiring' | 'Closed';
}

export interface PurchaseOrderItem {
  lineNo: number;
  materialId: string;
  qty: number;
  uom: UnitOfMeasure;
  netPriceInr: number;
  receivedQty: number;
  invoicedQty: number;
  slocId: string;
}

export interface PurchaseOrder {
  id: string;
  vendorId: string;
  plantId: string;
  incoterms: Incoterm;
  deliveryDate: string;
  status: 'Pending Release' | 'Released' | 'Partially Received' | 'Fully Received' | 'Invoiced';
  linkedPrId?: string;
  linkedContractId?: string;
  items: PurchaseOrderItem[];
  createdAt: string;
}

export interface MaterialDocument {
  id: string;
  postingDate: string;
  movementType: '101' | '201' | '261' | '301' | '311' | '551' | '601' | '701' | '702';
  movementLabel: string;
  materialId: string;
  plantId: string;
  slocId: string;
  destPlantId?: string;
  destSlocId?: string;
  qty: number;
  uom: UnitOfMeasure;
  valueInr: number;
  batch: string;
  referenceDocId: string;
  referenceType: 'PO' | 'SO_DELIVERY' | 'COST_CENTER' | 'TRANSFER' | 'SCRAP' | 'PHYS_INV' | 'QM_UD';
  stockTarget: 'Unrestricted' | 'Quality Inspection' | 'Blocked';
  reasonCode?: string;
  postedBy: string;
}

export interface VendorInvoice {
  id: string;
  poId: string;
  vendorId: string;
  invoiceDate: string;
  invoiceQty: number;
  invoiceAmountInr: number;
  poExpectedAmountInr: number;
  grReceivedQty: number;
  varianceInr: number;
  qtyVariance: number;
  status: 'Posted' | 'Blocked - Price/Qty Variance' | 'Released';
  blockReason?: string;
  linkedGrDocId?: string;
}

export interface PhysicalInventoryDoc {
  id: string;
  plantId: string;
  slocId: string;
  countDate: string;
  status: 'Created' | 'Counted' | 'Posted';
  items: Array<{
    materialId: string;
    bookQty: number;
    countedQty: number | null;
    uom: UnitOfMeasure;
    varianceQty: number;
    varianceValueInr: number;
  }>;
}

export interface TransferOrder {
  id: string;
  warehouseNo: string;
  plantId: string;
  materialId: string;
  qty: number;
  uom: UnitOfMeasure;
  sourceBin: string;
  destBin: string;
  movementClass: 'Putaway' | 'Picking' | 'Bin-to-Bin';
  status: 'Open' | 'Confirmed';
  createdAt: string;
}

export interface SalesOrderItem {
  lineNo: number;
  materialId: string;
  qty: number;
  uom: UnitOfMeasure;
  unitPriceInr: number;
  deliveredQty: number;
  atpConfirmedQty: number;
}

export interface SalesOrder {
  id: string;
  customerId: string;
  plantId: string;
  requestedDeliveryDate: string;
  shippingPoint: string;
  status: 'Open' | 'ATP Confirmed' | 'Partially Delivered' | 'Delivered' | 'Billed';
  items: SalesOrderItem[];
  createdAt: string;
}

export interface OutboundDelivery {
  id: string;
  salesOrderId: string;
  customerId: string;
  plantId: string;
  slocId: string;
  shippingPoint: string;
  plannedGiDate: string;
  picked: boolean;
  packed: boolean;
  complianceChecked: boolean;
  pgiPosted: boolean;
  linkedShipmentId?: string;
  linkedMatDocId?: string;
  linkedBillingId?: string;
  items: Array<{
    materialId: string;
    deliveryQty: number;
    pickedQty: number;
    uom: UnitOfMeasure;
  }>;
  createdAt: string;
}

export interface BillingDocument {
  id: string;
  deliveryId: string;
  salesOrderId: string;
  customerId: string;
  billingDate: string;
  netValueInr: number;
  gstAmountInr: number;
  totalAmountInr: number;
  status: 'Posted to Accounting' | 'Pending Release';
}

export type ShipmentMilestone =
  | 'Planned'
  | 'Gate-In'
  | 'Loaded'
  | 'In Transit'
  | 'At Destination'
  | 'Unloaded'
  | 'Delivered'
  | 'Delayed';

export interface Shipment {
  id: string;
  laneId: string;
  carrierName: string;
  vehicleNumber: string;
  fleetType: '32ft MXL Container' | '20ft Truck' | '40ft Flatbed' | 'Reefer Van';
  originPlantId: string;
  destination: string;
  deliveryIds: string[];
  distanceKm: number;
  totalWeightMt: number;
  freightCostInr: number;
  milestone: ShipmentMilestone;
  eta: string;
  ata?: string;
  turnaroundHours: number;
  demurrageRisk: 'None' | 'Watch' | 'High - Detention Alert';
  safetyGateCleared: boolean;
  driverVerified: boolean;
  ewayBillNo: string;
}

export interface PlannedIndependentReq {
  id: string;
  materialId: string;
  plantId: string;
  periodMonth: string;
  plannedQty: number;
  uom: UnitOfMeasure;
  version: '00 Active' | '01 Simulation';
}

export interface InspectionLot {
  id: string;
  materialId: string;
  plantId: string;
  slocId: string;
  origin: '01 Goods Receipt' | '08 Stock Transfer' | '10 Outbound Dispatch';
  referenceDocId: string;
  qty: number;
  uom: UnitOfMeasure;
  batch: string;
  status: 'Created' | 'Results Recorded' | 'Usage Decision Made';
  usageDecision?: 'A1 Accept -> Unrestricted' | 'R1 Reject -> Blocked';
  characteristics: Array<{
    name: string;
    specification: string;
    measuredValue: string;
    result: 'Pass' | 'Fail' | 'Pending';
  }>;
  createdAt: string;
}

export interface MrpShortageResult {
  materialId: string;
  plantId: string;
  onHandUnrestricted: number;
  openPoQty: number;
  salesOrderDemand: number;
  pirDemand: number;
  safetyStock: number;
  netAvailable: number;
  shortageQty: number;
  status: 'Sufficient' | 'Below Safety Stock' | 'Critical Shortage';
}

export interface SapNotification {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  tcode: string;
  docId?: string;
}
