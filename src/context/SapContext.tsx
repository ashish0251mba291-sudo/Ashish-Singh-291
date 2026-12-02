import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_SEED_DATA, SapDatabaseState } from '../data/seedData';
import { resolveTCode, TCODE_REGISTRY } from '../data/tcodeRegistry';
import {
  BillingDocument,
  CustomerMaster,
  InspectionLot,
  MaterialDocument,
  MaterialMaster,
  MrpShortageResult,
  OutboundDelivery,
  OutlineContract,
  PhysicalInventoryDoc,
  PlannedIndependentReq,
  PurchaseOrder,
  PurchaseRequisition,
  RfqRecord,
  SalesOrder,
  SapModuleId,
  SapNotification,
  Shipment,
  ShipmentMilestone,
  StorageBin,
  TCodeRoute,
  TransactionMode,
  TransferOrder,
  UserRole,
  VendorInvoice,
  VendorMaster,
} from '../types/sap';
import { todayIso } from '../utils/formatters';

const STORAGE_KEY = 'sap_s4hana_scm_erp_v1';

interface SapContextValue {
  db: SapDatabaseState;
  activeModule: SapModuleId;
  activeSubView: string;
  activeTCode: string;
  activeMode: TransactionMode;
  selectedDocId: string | null;
  activePlantId: string; // 'ALL' or plant code
  activeSlocId: string; // 'ALL' or sloc code
  activeRole: UserRole;
  statusMessage: { type: 'success' | 'warning' | 'error' | 'info'; text: string } | null;
  tcodeDirectoryOpen: boolean;

  setActivePlantId: (id: string) => void;
  setActiveSlocId: (id: string) => void;
  setActiveRole: (role: UserRole) => void;
  setTCodeDirectoryOpen: (open: boolean) => void;
  clearStatusMessage: () => void;
  navigateToTCode: (rawCode: string, docId?: string | null) => boolean;
  navigateToModule: (module: SapModuleId, subView?: string, tcode?: string, mode?: TransactionMode, docId?: string | null) => void;
  resetDemoData: () => void;

  // Derived analytics
  mrpResults: MrpShortageResult[];
  notifications: SapNotification[];
  kpis: {
    otifPct: number;
    inventoryTurnover: number;
    daysOfSupply: number;
    openPoCount: number;
    openPoValueInr: number;
    pendingInboundQty: number;
    pendingOutboundCount: number;
    freightCostPerMt: number;
    exceptionCount: number;
    totalInventoryValueInr: number;
  };

  // Master Data Actions
  saveMaterial: (mat: MaterialMaster, isNew: boolean) => void;
  saveVendor: (vendor: VendorMaster, isNew: boolean) => void;
  saveCustomer: (cust: CustomerMaster, isNew: boolean) => void;
  createStorageBin: (bin: Omit<StorageBin, 'occupiedKg' | 'qty' | 'dockSlotStatus'>) => void;

  // MM / P2P Actions
  createPr: (pr: Omit<PurchaseRequisition, 'id' | 'status' | 'createdAt'>) => string;
  updatePr: (id: string, patch: Partial<PurchaseRequisition>) => void;
  releasePr: (id: string) => void;
  convertPrToPo: (prId: string, vendorId: string) => string | null;
  createRfq: (rfq: Omit<RfqRecord, 'id' | 'status' | 'createdAt'>) => string;
  maintainRfqQuote: (rfqId: string, vendorId: string, unitPriceInr: number, leadTimeDays: number, award?: boolean) => void;
  createContract: (contract: Omit<OutlineContract, 'id' | 'releasedQty' | 'status'>) => string;
  createPo: (po: Omit<PurchaseOrder, 'id' | 'status' | 'createdAt'>) => string;
  updatePo: (id: string, patch: Partial<PurchaseOrder>) => void;
  releasePo: (id: string) => void;
  postGoodsReceiptPo: (poId: string, receiveQty: number, slocId: string, batch: string, toQualityInspection: boolean) => string | null;
  postSupplierInvoice: (poId: string, invoiceQty: number, invoiceAmountInr: number) => string | null;
  releaseBlockedInvoice: (invoiceId: string) => void;

  // IM / WM Actions
  postInventoryMovement: (params: {
    movementType: '201' | '261' | '301' | '311' | '551';
    materialId: string;
    plantId: string;
    slocId: string;
    destPlantId?: string;
    destSlocId?: string;
    qty: number;
    batch: string;
    referenceDocId: string;
    reasonCode?: string;
  }) => string | null;
  createPhysInvDoc: (plantId: string, slocId: string) => string;
  enterPhysInvCount: (docId: string, counts: Record<string, number>) => void;
  postPhysInvDiff: (docId: string) => void;
  createTransferOrder: (to: Omit<TransferOrder, 'id' | 'status' | 'createdAt'>) => string;
  confirmTransferOrder: (toId: string) => void;

  // SD / O2C Actions
  getAtpAvailable: (materialId: string, plantId: string) => number;
  createSalesOrder: (so: Omit<SalesOrder, 'id' | 'status' | 'createdAt'>) => string;
  updateSalesOrder: (id: string, patch: Partial<SalesOrder>) => void;
  createOutboundDelivery: (salesOrderId: string) => string | null;
  updateDeliveryProcess: (deliveryId: string, patch: Partial<OutboundDelivery>) => void;
  postGoodsIssue: (deliveryId: string) => boolean;
  createBillingDoc: (deliveryId: string) => string | null;
  releaseBillingDoc: (billingId: string) => void;

  // TM Actions
  createShipment: (shipment: Omit<Shipment, 'id' | 'milestone' | 'turnaroundHours' | 'demurrageRisk'>) => string;
  updateShipmentMilestone: (shipmentId: string, milestone: ShipmentMilestone, safetyGateCleared?: boolean, ata?: string) => void;

  // MRP Actions
  savePir: (pir: Omit<PlannedIndependentReq, 'id'>, existingId?: string) => void;
  runMrpAutoPr: (materialIdFilter?: string) => number;

  // QM Actions
  createInspectionLot: (lot: Omit<InspectionLot, 'id' | 'status' | 'createdAt'>) => string;
  recordInspectionResults: (lotId: string, results: InspectionLot['characteristics']) => void;
  postUsageDecision: (lotId: string, decision: 'A1 Accept -> Unrestricted' | 'R1 Reject -> Blocked') => void;
}

const SapContext = createContext<SapContextValue | null>(null);

function loadInitialState(): SapDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SapDatabaseState;
      if (parsed && Array.isArray(parsed.materials) && Array.isArray(parsed.purchaseOrders)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return structuredClone(INITIAL_SEED_DATA);
}

export const SapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<SapDatabaseState>(loadInitialState);
  const [activeModule, setActiveModule] = useState<SapModuleId>('control-tower');
  const [activeSubView, setActiveSubView] = useState<string>('overview');
  const [activeTCode, setActiveTCode] = useState<string>('SCM01');
  const [activeMode, setActiveMode] = useState<TransactionMode>('display');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [activePlantId, setActivePlantId] = useState<string>('ALL');
  const [activeSlocId, setActiveSlocId] = useState<string>('ALL');
  const [activeRole, setActiveRole] = useState<UserRole>('SCM Director');
  const [statusMessage, setStatusMessage] = useState<SapContextValue['statusMessage']>(null);
  const [tcodeDirectoryOpen, setTCodeDirectoryOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota error
    }
  }, [db]);

  const notify = (type: 'success' | 'warning' | 'error' | 'info', text: string) => {
    setStatusMessage({ type, text });
  };

  const clearStatusMessage = () => setStatusMessage(null);

  const navigateToModule = (
    module: SapModuleId,
    subView = 'overview',
    tcode?: string,
    mode: TransactionMode = 'list',
    docId: string | null = null
  ) => {
    setActiveModule(module);
    setActiveSubView(subView);
    setActiveMode(mode);
    setSelectedDocId(docId);
    if (tcode) {
      setActiveTCode(tcode.toUpperCase());
    } else {
      const match = TCODE_REGISTRY.find((t) => t.module === module && t.subView === subView);
      if (match) setActiveTCode(match.code);
    }
  };

  const navigateToTCode = (rawCode: string, docId: string | null = null): boolean => {
    const route: TCodeRoute | undefined = resolveTCode(rawCode);
    if (!route) {
      notify('error', `Transaction ${rawCode.toUpperCase()} does not exist in Logistics & SCM catalog.`);
      return false;
    }
    setActiveModule(route.module);
    setActiveSubView(route.subView);
    setActiveTCode(route.code);
    setActiveMode(route.mode);
    setSelectedDocId(docId);
    notify('info', `Transaction ${route.code} — ${route.title} opened.`);
    return true;
  };

  const resetDemoData = () => {
    const fresh = structuredClone(INITIAL_SEED_DATA);
    setDb(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    notify('success', 'SAP S/4HANA demo dataset reset to factory baseline.');
  };

  // Helper to update or create stock balance row
  const adjustStockInState = (
    prev: SapDatabaseState,
    materialId: string,
    plantId: string,
    slocId: string,
    batch: string,
    deltas: { unrestricted?: number; qualityInspection?: number; blocked?: number; inTransit?: number }
  ) => {
    const nextStocks = [...prev.stockBalances];
    const idx = nextStocks.findIndex(
      (s) => s.materialId === materialId && s.plantId === plantId && s.slocId === slocId
    );
    if (idx >= 0) {
      const cur = nextStocks[idx];
      nextStocks[idx] = {
        ...cur,
        unrestricted: Math.max(0, +(cur.unrestricted + (deltas.unrestricted ?? 0)).toFixed(3)),
        qualityInspection: Math.max(0, +(cur.qualityInspection + (deltas.qualityInspection ?? 0)).toFixed(3)),
        blocked: Math.max(0, +(cur.blocked + (deltas.blocked ?? 0)).toFixed(3)),
        inTransit: Math.max(0, +(cur.inTransit + (deltas.inTransit ?? 0)).toFixed(3)),
        batch: batch || cur.batch,
        lastUpdated: todayIso(),
      };
    } else {
      nextStocks.push({
        id: `STK-${Date.now().toString().slice(-4)}`,
        materialId,
        plantId,
        slocId,
        unrestricted: Math.max(0, deltas.unrestricted ?? 0),
        qualityInspection: Math.max(0, deltas.qualityInspection ?? 0),
        blocked: Math.max(0, deltas.blocked ?? 0),
        inTransit: Math.max(0, deltas.inTransit ?? 0),
        batch: batch || 'B261201',
        lastUpdated: todayIso(),
      });
    }
    return nextStocks;
  };

  // Master Data
  const saveMaterial = (mat: MaterialMaster, isNew: boolean) => {
    setDb((prev) => {
      const exists = prev.materials.some((m) => m.id === mat.id);
      const materials =
        isNew && !exists
          ? [mat, ...prev.materials]
          : prev.materials.map((m) => (m.id === mat.id ? mat : m));
      return { ...prev, materials };
    });
    notify('success', `Material ${mat.id} (${mat.description}) ${isNew ? 'created via MM01' : 'updated via MM02'}.`);
  };

  const saveVendor = (vendor: VendorMaster, isNew: boolean) => {
    setDb((prev) => {
      const exists = prev.vendors.some((v) => v.id === vendor.id);
      const vendors =
        isNew && !exists ? [vendor, ...prev.vendors] : prev.vendors.map((v) => (v.id === vendor.id ? vendor : v));
      return { ...prev, vendors };
    });
    notify('success', `Business Partner / Vendor ${vendor.id} (${vendor.name}) saved.`);
  };

  const saveCustomer = (cust: CustomerMaster, isNew: boolean) => {
    setDb((prev) => {
      const exists = prev.customers.some((c) => c.id === cust.id);
      const customers =
        isNew && !exists ? [cust, ...prev.customers] : prev.customers.map((c) => (c.id === cust.id ? cust : c));
      return { ...prev, customers };
    });
    notify('success', `Customer ${cust.id} (${cust.name}) saved.`);
  };

  const createStorageBin = (bin: Omit<StorageBin, 'occupiedKg' | 'qty' | 'dockSlotStatus'>) => {
    setDb((prev) => ({
      ...prev,
      storageBins: [
        ...prev.storageBins,
        { ...bin, occupiedKg: 0, qty: 0, dockSlotStatus: 'Available' },
      ],
    }));
    notify('success', `Storage Bin ${bin.id} created in Warehouse ${bin.warehouseNo} (LS01N).`);
  };

  // MM / P2P Actions
  const createPr = (pr: Omit<PurchaseRequisition, 'id' | 'status' | 'createdAt'>): string => {
    const newId = `1000${Math.floor(1000 + Math.random() * 8999)}`;
    setDb((prev) => ({
      ...prev,
      purchaseRequisitions: [
        { ...pr, id: newId, status: 'Open', createdAt: todayIso() },
        ...prev.purchaseRequisitions,
      ],
    }));
    notify('success', `Purchase Requisition ${newId} created (ME51N).`);
    return newId;
  };

  const updatePr = (id: string, patch: Partial<PurchaseRequisition>) => {
    setDb((prev) => ({
      ...prev,
      purchaseRequisitions: prev.purchaseRequisitions.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    notify('success', `Purchase Requisition ${id} updated (ME52N).`);
  };

  const releasePr = (id: string) => {
    setDb((prev) => ({
      ...prev,
      purchaseRequisitions: prev.purchaseRequisitions.map((p) =>
        p.id === id ? { ...p, status: 'Released' } : p
      ),
    }));
    notify('success', `Purchase Requisition ${id} released for sourcing (ME54N).`);
  };

  const convertPrToPo = (prId: string, vendorId: string): string | null => {
    const pr = db.purchaseRequisitions.find((p) => p.id === prId);
    const vendor = db.vendors.find((v) => v.id === vendorId);
    const mat = pr ? db.materials.find((m) => m.id === pr.materialId) : undefined;
    if (!pr || !vendor || !mat) return null;

    const poId = `45000${Math.floor(10000 + Math.random() * 89999)}`;
    const newPo: PurchaseOrder = {
      id: poId,
      vendorId,
      plantId: pr.plantId,
      incoterms: vendor.incoterms,
      deliveryDate: pr.deliveryDate,
      status: 'Released',
      linkedPrId: pr.id,
      items: [
        {
          lineNo: 10,
          materialId: pr.materialId,
          qty: pr.qty,
          uom: pr.uom,
          netPriceInr: mat.standardPrice,
          receivedQty: 0,
          invoicedQty: 0,
          slocId: pr.slocId,
        },
      ],
      createdAt: todayIso(),
    };

    setDb((prev) => ({
      ...prev,
      purchaseOrders: [newPo, ...prev.purchaseOrders],
      purchaseRequisitions: prev.purchaseRequisitions.map((p) =>
        p.id === prId ? { ...p, status: 'Converted to PO', linkedPoId: poId } : p
      ),
    }));
    notify('success', `PR ${prId} converted to Purchase Order ${poId} (ME21N).`);
    return poId;
  };

  const createRfq = (rfq: Omit<RfqRecord, 'id' | 'status' | 'createdAt'>): string => {
    const id = `60000${Math.floor(100 + Math.random() * 899)}`;
    setDb((prev) => ({
      ...prev,
      rfqs: [{ ...rfq, id, status: rfq.quotes.length > 0 ? 'Quoted' : 'Open', createdAt: todayIso() }, ...prev.rfqs],
    }));
    notify('success', `RFQ ${id} created (ME41).`);
    return id;
  };

  const maintainRfqQuote = (
    rfqId: string,
    vendorId: string,
    unitPriceInr: number,
    leadTimeDays: number,
    award = false
  ) => {
    const vendor = db.vendors.find((v) => v.id === vendorId);
    setDb((prev) => ({
      ...prev,
      rfqs: prev.rfqs.map((r) => {
        if (r.id !== rfqId) return r;
        const existing = r.quotes.some((q) => q.vendorId === vendorId);
        const quotes = existing
          ? r.quotes.map((q) =>
              q.vendorId === vendorId
                ? { ...q, unitPriceInr, leadTimeDays, selected: award ? true : q.selected }
                : award
                ? { ...q, selected: false }
                : q
            )
          : [
              ...r.quotes.map((q) => (award ? { ...q, selected: false } : q)),
              {
                vendorId,
                unitPriceInr,
                leadTimeDays,
                incoterm: vendor?.incoterms ?? 'DDP',
                selected: award,
              },
            ];
        return { ...r, quotes, status: award ? 'Awarded' : 'Quoted' };
      }),
    }));
    notify('success', `Quotation updated for RFQ ${rfqId} (ME47).`);
  };

  const createContract = (contract: Omit<OutlineContract, 'id' | 'releasedQty' | 'status'>): string => {
    const id = `46000${Math.floor(100 + Math.random() * 899)}`;
    setDb((prev) => ({
      ...prev,
      contracts: [{ ...contract, id, releasedQty: 0, status: 'Active' }, ...prev.contracts],
    }));
    notify('success', `Outline Quantity Contract ${id} created (ME31K).`);
    return id;
  };

  const createPo = (po: Omit<PurchaseOrder, 'id' | 'status' | 'createdAt'>): string => {
    const id = `45000${Math.floor(10000 + Math.random() * 89999)}`;
    setDb((prev) => ({
      ...prev,
      purchaseOrders: [{ ...po, id, status: 'Pending Release', createdAt: todayIso() }, ...prev.purchaseOrders],
    }));
    notify('success', `Purchase Order ${id} created (ME21N) — pending release.`);
    return id;
  };

  const updatePo = (id: string, patch: Partial<PurchaseOrder>) => {
    setDb((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    notify('success', `Purchase Order ${id} updated (ME22N).`);
  };

  const releasePo = (id: string) => {
    setDb((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === id && p.status === 'Pending Release' ? { ...p, status: 'Released' } : p
      ),
    }));
    notify('success', `Purchase Order ${id} approved & released (ME29N).`);
  };

  const postGoodsReceiptPo = (
    poId: string,
    receiveQty: number,
    slocId: string,
    batch: string,
    toQualityInspection: boolean
  ): string | null => {
    const po = db.purchaseOrders.find((p) => p.id === poId);
    if (!po || po.items.length === 0) return null;
    const item = po.items[0];
    const openQty = item.qty - item.receivedQty;
    if (receiveQty <= 0 || receiveQty > openQty) {
      notify('error', `Invalid GR quantity. Remaining open PO quantity is ${openQty} ${item.uom}.`);
      return null;
    }

    const mat = db.materials.find((m) => m.id === item.materialId);
    const matDocId = `50000${Math.floor(10000 + Math.random() * 89999)}`;
    const valueInr = Math.round(receiveQty * item.netPriceInr);
    const targetBucket = toQualityInspection || mat?.qmRequired ? 'Quality Inspection' : 'Unrestricted';

    const newMatDoc: MaterialDocument = {
      id: matDocId,
      postingDate: todayIso(),
      movementType: '101',
      movementLabel: targetBucket === 'Quality Inspection' ? 'GR to Quality Inspection' : 'GR Goods Receipt for PO',
      materialId: item.materialId,
      plantId: po.plantId,
      slocId,
      qty: receiveQty,
      uom: item.uom,
      valueInr,
      batch: batch || `B${todayIso().replace(/-/g, '').slice(2)}`,
      referenceDocId: po.id,
      referenceType: 'PO',
      stockTarget: targetBucket,
      postedBy: activeRole,
    };

    const newReceived = item.receivedQty + receiveQty;
    const fullyReceived = newReceived >= item.qty;

    setDb((prev) => {
      const nextStocks = adjustStockInState(prev, item.materialId, po.plantId, slocId, newMatDoc.batch, {
        unrestricted: targetBucket === 'Unrestricted' ? receiveQty : 0,
        qualityInspection: targetBucket === 'Quality Inspection' ? receiveQty : 0,
        inTransit: -Math.min(receiveQty, prev.stockBalances.find((s) => s.materialId === item.materialId && s.plantId === po.plantId)?.inTransit ?? 0),
      });

      const nextLots = [...prev.inspectionLots];
      if (targetBucket === 'Quality Inspection') {
        nextLots.unshift({
          id: `010000${Math.floor(10000 + Math.random() * 89999)}`,
          materialId: item.materialId,
          plantId: po.plantId,
          slocId,
          origin: '01 Goods Receipt',
          referenceDocId: matDocId,
          qty: receiveQty,
          uom: item.uom,
          batch: newMatDoc.batch,
          status: 'Created',
          characteristics: [
            { name: 'Dimensional / Spec Check', specification: 'Per Engineering Drawing', measuredValue: '', result: 'Pending' },
            { name: 'Surface & Packaging Integrity', specification: 'Zero Damage / Corrosion', measuredValue: '', result: 'Pending' },
          ],
          createdAt: todayIso(),
        });
      }

      return {
        ...prev,
        stockBalances: nextStocks,
        materialDocuments: [newMatDoc, ...prev.materialDocuments],
        inspectionLots: nextLots,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === po.id
            ? {
                ...p,
                status: fullyReceived ? 'Fully Received' : 'Partially Received',
                items: p.items.map((it, idx) => (idx === 0 ? { ...it, receivedQty: newReceived, slocId } : it)),
              }
            : p
        ),
      };
    });

    notify(
      'success',
      `MIGO 101 posted: Material Doc ${matDocId} (${receiveQty} ${item.uom} -> ${targetBucket}).`
    );
    return matDocId;
  };

  const postSupplierInvoice = (poId: string, invoiceQty: number, invoiceAmountInr: number): string | null => {
    const po = db.purchaseOrders.find((p) => p.id === poId);
    if (!po || po.items.length === 0) return null;
    const item = po.items[0];
    const expectedAmount = Math.round(invoiceQty * item.netPriceInr);
    const varianceInr = invoiceAmountInr - expectedAmount;
    const qtyVariance = invoiceQty - item.receivedQty;
    const toleranceInr = expectedAmount * 0.02; // 2% 3-way match tolerance
    const isBlocked = Math.abs(varianceInr) > toleranceInr || invoiceQty > item.receivedQty;

    const invId = `51056${Math.floor(10000 + Math.random() * 89999)}`;
    const linkedGr = db.materialDocuments.find((d) => d.referenceDocId === po.id && d.movementType === '101');

    const newInv: VendorInvoice = {
      id: invId,
      poId: po.id,
      vendorId: po.vendorId,
      invoiceDate: todayIso(),
      invoiceQty,
      invoiceAmountInr,
      poExpectedAmountInr: expectedAmount,
      grReceivedQty: item.receivedQty,
      varianceInr,
      qtyVariance,
      status: isBlocked ? 'Blocked - Price/Qty Variance' : 'Posted',
      blockReason: isBlocked
        ? invoiceQty > item.receivedQty
          ? `3-Way Match Qty Variance: Invoiced ${invoiceQty} > GR Received ${item.receivedQty}`
          : `3-Way Match Price Variance: ₹${Math.abs(varianceInr).toLocaleString('en-IN')} exceeds 2% tolerance`
        : undefined,
      linkedGrDocId: linkedGr?.id,
    };

    setDb((prev) => ({
      ...prev,
      vendorInvoices: [newInv, ...prev.vendorInvoices],
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === po.id
          ? {
              ...p,
              status: !isBlocked && item.receivedQty >= item.qty ? 'Invoiced' : p.status,
              items: p.items.map((it, idx) =>
                idx === 0 ? { ...it, invoicedQty: it.invoicedQty + invoiceQty } : it
              ),
            }
          : p
      ),
    }));

    notify(
      isBlocked ? 'warning' : 'success',
      isBlocked
        ? `MIRO Invoice ${invId} posted but BLOCKED for 3-Way Match variance. Release via MRBR.`
        : `MIRO Invoice ${invId} verified (3-Way Match OK) and posted.`
    );
    return invId;
  };

  const releaseBlockedInvoice = (invoiceId: string) => {
    setDb((prev) => ({
      ...prev,
      vendorInvoices: prev.vendorInvoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'Released' } : inv
      ),
    }));
    notify('success', `Blocked Invoice ${invoiceId} released for payment (MRBR).`);
  };

  // IM / WM Actions
  const postInventoryMovement: SapContextValue['postInventoryMovement'] = ({
    movementType,
    materialId,
    plantId,
    slocId,
    destPlantId,
    destSlocId,
    qty,
    batch,
    referenceDocId,
    reasonCode,
  }) => {
    const stock = db.stockBalances.find(
      (s) => s.materialId === materialId && s.plantId === plantId && s.slocId === slocId
    );
    const mat = db.materials.find((m) => m.id === materialId);
    if (!mat) return null;
    if (!stock || stock.unrestricted < qty) {
      notify(
        'error',
        `Insufficient Unrestricted stock in ${plantId}/${slocId}. Available: ${stock?.unrestricted ?? 0} ${mat.uom}.`
      );
      return null;
    }

    const labels: Record<typeof movementType, string> = {
      '201': 'GI Goods Issue to Cost Center',
      '261': 'GI Goods Issue to Production Order',
      '301': 'Transfer Posting Plant-to-Plant',
      '311': 'Transfer Posting Storage Loc to Loc',
      '551': 'Goods Issue for Scrapping',
    };
    const matDocId = `49000${Math.floor(10000 + Math.random() * 89999)}`;
    const valueInr = Math.round(qty * mat.standardPrice);

    const newDoc: MaterialDocument = {
      id: matDocId,
      postingDate: todayIso(),
      movementType,
      movementLabel: labels[movementType],
      materialId,
      plantId,
      slocId,
      destPlantId,
      destSlocId,
      qty,
      uom: mat.uom,
      valueInr,
      batch: batch || stock.batch,
      referenceDocId: referenceDocId || matDocId,
      referenceType: movementType === '301' || movementType === '311' ? 'TRANSFER' : movementType === '551' ? 'SCRAP' : 'COST_CENTER',
      stockTarget: 'Unrestricted',
      reasonCode,
      postedBy: activeRole,
    };

    setDb((prev) => {
      let nextStocks = adjustStockInState(prev, materialId, plantId, slocId, newDoc.batch, {
        unrestricted: -qty,
      });
      if (movementType === '301' && destPlantId) {
        nextStocks = adjustStockInState(
          { ...prev, stockBalances: nextStocks },
          materialId,
          destPlantId,
          destSlocId || '0001',
          newDoc.batch,
          { unrestricted: qty }
        );
      } else if (movementType === '311' && destSlocId) {
        nextStocks = adjustStockInState(
          { ...prev, stockBalances: nextStocks },
          materialId,
          plantId,
          destSlocId,
          newDoc.batch,
          { unrestricted: qty }
        );
      }
      return {
        ...prev,
        stockBalances: nextStocks,
        materialDocuments: [newDoc, ...prev.materialDocuments],
      };
    });

    notify('success', `Movement ${movementType} posted: Material Doc ${matDocId} (${qty} ${mat.uom}).`);
    return matDocId;
  };

  const createPhysInvDoc = (plantId: string, slocId: string): string => {
    const id = `1000${Math.floor(1000 + Math.random() * 8999)}`;
    const matchingStocks = db.stockBalances.filter((s) => s.plantId === plantId && s.slocId === slocId);
    const items = matchingStocks.map((s) => {
      const mat = db.materials.find((m) => m.id === s.materialId);
      return {
        materialId: s.materialId,
        bookQty: s.unrestricted,
        countedQty: null,
        uom: mat?.uom ?? 'EA',
        varianceQty: 0,
        varianceValueInr: 0,
      };
    });

    setDb((prev) => ({
      ...prev,
      physicalInventoryDocs: [
        { id, plantId, slocId, countDate: todayIso(), status: 'Created', items },
        ...prev.physicalInventoryDocs,
      ],
    }));
    notify('success', `Physical Inventory Document ${id} created for ${plantId}/${slocId} (MI01).`);
    return id;
  };

  const enterPhysInvCount = (docId: string, counts: Record<string, number>) => {
    setDb((prev) => ({
      ...prev,
      physicalInventoryDocs: prev.physicalInventoryDocs.map((doc) => {
        if (doc.id !== docId) return doc;
        return {
          ...doc,
          status: 'Counted',
          items: doc.items.map((item) => {
            const counted = counts[item.materialId] ?? item.bookQty;
            const varianceQty = +(counted - item.bookQty).toFixed(3);
            const mat = prev.materials.find((m) => m.id === item.materialId);
            return {
              ...item,
              countedQty: counted,
              varianceQty,
              varianceValueInr: Math.round(varianceQty * (mat?.standardPrice ?? 0)),
            };
          }),
        };
      }),
    }));
    notify('success', `Cycle count recorded on Document ${docId} (MI04).`);
  };

  const postPhysInvDiff = (docId: string) => {
    const doc = db.physicalInventoryDocs.find((d) => d.id === docId);
    if (!doc || doc.status === 'Posted') return;

    setDb((prev) => {
      let nextStocks = [...prev.stockBalances];
      const newMatDocs: MaterialDocument[] = [];
      for (const item of doc.items) {
        if (item.varianceQty !== 0) {
          nextStocks = adjustStockInState(
            { ...prev, stockBalances: nextStocks },
            item.materialId,
            doc.plantId,
            doc.slocId,
            'INV-ADJ',
            { unrestricted: item.varianceQty }
          );
          const mvt = item.varianceQty > 0 ? '701' : '702';
          newMatDocs.push({
            id: `49000${Math.floor(10000 + Math.random() * 89999)}`,
            postingDate: todayIso(),
            movementType: mvt,
            movementLabel: mvt === '701' ? 'GR Physical Inventory Gain' : 'GI Physical Inventory Loss',
            materialId: item.materialId,
            plantId: doc.plantId,
            slocId: doc.slocId,
            qty: Math.abs(item.varianceQty),
            uom: item.uom,
            valueInr: Math.abs(item.varianceValueInr),
            batch: 'INV-ADJ',
            referenceDocId: doc.id,
            referenceType: 'PHYS_INV',
            stockTarget: 'Unrestricted',
            postedBy: activeRole,
          });
        }
      }
      return {
        ...prev,
        stockBalances: nextStocks,
        materialDocuments: [...newMatDocs, ...prev.materialDocuments],
        physicalInventoryDocs: prev.physicalInventoryDocs.map((d) =>
          d.id === docId ? { ...d, status: 'Posted' } : d
        ),
      };
    });
    notify('success', `Inventory differences posted for Document ${docId} (MI07). Stock reconciled.`);
  };

  const createTransferOrder = (to: Omit<TransferOrder, 'id' | 'status' | 'createdAt'>): string => {
    const id = `TO-${Math.floor(10000 + Math.random() * 89999)}`;
    setDb((prev) => ({
      ...prev,
      transferOrders: [{ ...to, id, status: 'Open', createdAt: todayIso() }, ...prev.transferOrders],
    }));
    notify('success', `Warehouse Transfer Order ${id} created (LT01).`);
    return id;
  };

  const confirmTransferOrder = (toId: string) => {
    const to = db.transferOrders.find((t) => t.id === toId);
    if (!to || to.status === 'Confirmed') return;
    const mat = db.materials.find((m) => m.id === to.materialId);
    const weightDelta = to.qty * (mat?.weightPerUnitKg ?? 1);

    setDb((prev) => ({
      ...prev,
      transferOrders: prev.transferOrders.map((t) => (t.id === toId ? { ...t, status: 'Confirmed' } : t)),
      storageBins: prev.storageBins.map((bin) => {
        if (bin.id === to.sourceBin) {
          return {
            ...bin,
            qty: Math.max(0, bin.qty - to.qty),
            occupiedKg: Math.max(0, bin.occupiedKg - weightDelta),
            dockSlotStatus: 'Available',
          };
        }
        if (bin.id === to.destBin) {
          return {
            ...bin,
            materialId: to.materialId,
            uom: to.uom,
            qty: bin.qty + to.qty,
            occupiedKg: Math.min(bin.capacityKg, bin.occupiedKg + weightDelta),
            dockSlotStatus: 'Putaway Reserved',
          };
        }
        return bin;
      }),
    }));
    notify('success', `Transfer Order ${toId} confirmed: ${to.sourceBin} -> ${to.destBin} (LT10).`);
  };

  // SD / O2C Actions
  const getAtpAvailable = (materialId: string, plantId: string): number => {
    const onHand = db.stockBalances
      .filter((s) => s.materialId === materialId && s.plantId === plantId)
      .reduce((acc, s) => acc + s.unrestricted, 0);
    const committed = db.salesOrders
      .filter((so) => so.plantId === plantId && so.status !== 'Delivered' && so.status !== 'Billed')
      .flatMap((so) => so.items)
      .filter((it) => it.materialId === materialId)
      .reduce((acc, it) => acc + Math.max(0, it.qty - it.deliveredQty), 0);
    return Math.max(0, +(onHand - committed).toFixed(2));
  };

  const createSalesOrder = (so: Omit<SalesOrder, 'id' | 'status' | 'createdAt'>): string => {
    const id = `100${Math.floor(5000 + Math.random() * 4999)}`;
    const allAtpConfirmed = so.items.every((it) => it.atpConfirmedQty >= it.qty);
    setDb((prev) => ({
      ...prev,
      salesOrders: [
        { ...so, id, status: allAtpConfirmed ? 'ATP Confirmed' : 'Open', createdAt: todayIso() },
        ...prev.salesOrders,
      ],
    }));
    notify('success', `Sales Order ${id} created (VA01) with ATP check.`);
    return id;
  };

  const updateSalesOrder = (id: string, patch: Partial<SalesOrder>) => {
    setDb((prev) => ({
      ...prev,
      salesOrders: prev.salesOrders.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    notify('success', `Sales Order ${id} updated (VA02).`);
  };

  const createOutboundDelivery = (salesOrderId: string): string | null => {
    const so = db.salesOrders.find((s) => s.id === salesOrderId);
    if (!so || so.items.length === 0) return null;
    const dlvId = `80000${Math.floor(5200 + Math.random() * 4799)}`;
    const newDelivery: OutboundDelivery = {
      id: dlvId,
      salesOrderId: so.id,
      customerId: so.customerId,
      plantId: so.plantId,
      slocId: '0002',
      shippingPoint: so.shippingPoint,
      plannedGiDate: so.requestedDeliveryDate,
      picked: false,
      packed: false,
      complianceChecked: false,
      pgiPosted: false,
      items: so.items.map((it) => ({
        materialId: it.materialId,
        deliveryQty: it.qty - it.deliveredQty,
        pickedQty: 0,
        uom: it.uom,
      })),
      createdAt: todayIso(),
    };

    setDb((prev) => ({
      ...prev,
      outboundDeliveries: [newDelivery, ...prev.outboundDeliveries],
      salesOrders: prev.salesOrders.map((s) =>
        s.id === so.id ? { ...s, status: 'Partially Delivered' } : s
      ),
    }));
    notify('success', `Outbound Delivery ${dlvId} created for Sales Order ${so.id} (VL01N).`);
    return dlvId;
  };

  const updateDeliveryProcess = (deliveryId: string, patch: Partial<OutboundDelivery>) => {
    setDb((prev) => ({
      ...prev,
      outboundDeliveries: prev.outboundDeliveries.map((d) => (d.id === deliveryId ? { ...d, ...patch } : d)),
    }));
  };

  const postGoodsIssue = (deliveryId: string): boolean => {
    const dlv = db.outboundDeliveries.find((d) => d.id === deliveryId);
    if (!dlv || dlv.pgiPosted) return false;
    if (!dlv.picked || !dlv.packed || !dlv.complianceChecked) {
      notify('error', 'Pick, Pack, and Vehicle/Safety Compliance Gate must be completed before PGI (VL02N).');
      return false;
    }

    const firstItem = dlv.items[0];
    const stock = db.stockBalances.find(
      (s) => s.materialId === firstItem.materialId && s.plantId === dlv.plantId
    );
    if (!stock || stock.unrestricted < firstItem.deliveryQty) {
      notify(
        'error',
        `Insufficient Unrestricted stock in ${dlv.plantId} for PGI. Available: ${stock?.unrestricted ?? 0} ${firstItem.uom}.`
      );
      return false;
    }

    const mat = db.materials.find((m) => m.id === firstItem.materialId);
    const matDocId = `50000${Math.floor(10000 + Math.random() * 89999)}`;
    const newMatDoc: MaterialDocument = {
      id: matDocId,
      postingDate: todayIso(),
      movementType: '601',
      movementLabel: 'GI Goods Issue for Outbound Delivery',
      materialId: firstItem.materialId,
      plantId: dlv.plantId,
      slocId: stock.slocId,
      qty: firstItem.deliveryQty,
      uom: firstItem.uom,
      valueInr: Math.round(firstItem.deliveryQty * (mat?.standardPrice ?? 0)),
      batch: stock.batch,
      referenceDocId: dlv.id,
      referenceType: 'SO_DELIVERY',
      stockTarget: 'Unrestricted',
      postedBy: activeRole,
    };

    setDb((prev) => {
      const nextStocks = adjustStockInState(prev, firstItem.materialId, dlv.plantId, stock.slocId, stock.batch, {
        unrestricted: -firstItem.deliveryQty,
      });
      return {
        ...prev,
        stockBalances: nextStocks,
        materialDocuments: [newMatDoc, ...prev.materialDocuments],
        outboundDeliveries: prev.outboundDeliveries.map((d) =>
          d.id === dlv.id ? { ...d, pgiPosted: true, linkedMatDocId: matDocId } : d
        ),
        salesOrders: prev.salesOrders.map((so) =>
          so.id === dlv.salesOrderId
            ? {
                ...so,
                status: 'Delivered',
                items: so.items.map((it) =>
                  it.materialId === firstItem.materialId
                    ? { ...it, deliveredQty: it.deliveredQty + firstItem.deliveryQty }
                    : it
                ),
              }
            : so
        ),
      };
    });

    notify('success', `Post Goods Issue (601) completed: Material Doc ${matDocId} generated (VL02N).`);
    return true;
  };

  const createBillingDoc = (deliveryId: string): string | null => {
    const dlv = db.outboundDeliveries.find((d) => d.id === deliveryId);
    const so = dlv ? db.salesOrders.find((s) => s.id === dlv.salesOrderId) : undefined;
    if (!dlv || !so || !dlv.pgiPosted) {
      notify('error', 'PGI (Movement 601) must be posted before billing creation (VF01).');
      return null;
    }

    const netValueInr = dlv.items.reduce((acc, item) => {
      const soItem = so.items.find((i) => i.materialId === item.materialId);
      return acc + item.deliveryQty * (soItem?.unitPriceInr ?? 0);
    }, 0);
    const gstAmountInr = Math.round(netValueInr * 0.18);
    const billId = `9000${Math.floor(1300 + Math.random() * 8699)}`;

    const newBill: BillingDocument = {
      id: billId,
      deliveryId: dlv.id,
      salesOrderId: so.id,
      customerId: dlv.customerId,
      billingDate: todayIso(),
      netValueInr,
      gstAmountInr,
      totalAmountInr: netValueInr + gstAmountInr,
      status: 'Posted to Accounting',
    };

    setDb((prev) => ({
      ...prev,
      billingDocuments: [newBill, ...prev.billingDocuments],
      outboundDeliveries: prev.outboundDeliveries.map((d) =>
        d.id === dlv.id ? { ...d, linkedBillingId: billId } : d
      ),
      salesOrders: prev.salesOrders.map((s) => (s.id === so.id ? { ...s, status: 'Billed' } : s)),
    }));
    notify('success', `Billing Document ${billId} posted with 18% GST (VF01).`);
    return billId;
  };

  const releaseBillingDoc = (billingId: string) => {
    setDb((prev) => ({
      ...prev,
      billingDocuments: prev.billingDocuments.map((b) =>
        b.id === billingId ? { ...b, status: 'Posted to Accounting' } : b
      ),
    }));
    notify('success', `Billing Document ${billingId} released to FI accounting (VF02).`);
  };

  // TM Actions
  const createShipment = (
    shipment: Omit<Shipment, 'id' | 'milestone' | 'turnaroundHours' | 'demurrageRisk'>
  ): string => {
    const id = `SHP-${Math.floor(70020 + Math.random() * 29970)}`;
    const newShipment: Shipment = {
      ...shipment,
      id,
      milestone: 'Planned',
      turnaroundHours: 2.0,
      demurrageRisk: 'None',
    };

    setDb((prev) => ({
      ...prev,
      shipments: [newShipment, ...prev.shipments],
      outboundDeliveries: prev.outboundDeliveries.map((d) =>
        shipment.deliveryIds.includes(d.id) ? { ...d, linkedShipmentId: id } : d
      ),
    }));
    notify('success', `Shipment ${id} planned with ${shipment.carrierName} (VT01N).`);
    return id;
  };

  const updateShipmentMilestone = (
    shipmentId: string,
    milestone: ShipmentMilestone,
    safetyGateCleared?: boolean,
    ata?: string
  ) => {
    const shp = db.shipments.find((s) => s.id === shipmentId);
    if (!shp) return;
    const gateOk = safetyGateCleared ?? shp.safetyGateCleared;
    if ((milestone === 'In Transit' || milestone === 'Loaded') && !gateOk) {
      notify('error', 'Mandatory Vehicle & Safety Gate Compliance Checklist must pass before dispatch (VT02N).');
      return;
    }

    setDb((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) => {
        if (s.id !== shipmentId) return s;
        const nextDemurrage: Shipment['demurrageRisk'] =
          milestone === 'Delayed' ? 'High - Detention Alert' : milestone === 'Delivered' ? 'None' : s.demurrageRisk;
        const nextTat = milestone === 'Delayed' ? s.turnaroundHours + 4 : s.turnaroundHours;
        return {
          ...s,
          milestone,
          safetyGateCleared: gateOk,
          ata: ata ?? (milestone === 'Delivered' ? new Date().toISOString().slice(0, 16).replace('T', ' ') : s.ata),
          demurrageRisk: nextDemurrage,
          turnaroundHours: nextTat,
        };
      }),
    }));
    notify('success', `Shipment ${shipmentId} milestone updated to "${milestone}" (VT02N).`);
  };

  // MRP Engine
  const mrpResults: MrpShortageResult[] = useMemo(() => {
    const results: MrpShortageResult[] = [];
    for (const mat of db.materials) {
      if (mat.mrpType === 'ND') continue;
      const primaryPlant = activePlantId !== 'ALL' && mat.plantIds.includes(activePlantId) ? activePlantId : mat.plantIds[0];
      const onHandUnrestricted = db.stockBalances
        .filter((s) => s.materialId === mat.id && s.plantId === primaryPlant)
        .reduce((acc, s) => acc + s.unrestricted, 0);
      const openPoQty = db.purchaseOrders
        .filter((po) => po.plantId === primaryPlant && po.status !== 'Invoiced')
        .flatMap((po) => po.items)
        .filter((it) => it.materialId === mat.id)
        .reduce((acc, it) => acc + Math.max(0, it.qty - it.receivedQty), 0);
      const salesOrderDemand = db.salesOrders
        .filter((so) => so.plantId === primaryPlant && so.status !== 'Delivered' && so.status !== 'Billed')
        .flatMap((so) => so.items)
        .filter((it) => it.materialId === mat.id)
        .reduce((acc, it) => acc + Math.max(0, it.qty - it.deliveredQty), 0);
      const pirDemand = db.pirs
        .filter((p) => p.materialId === mat.id && p.plantId === primaryPlant)
        .reduce((acc, p) => acc + p.plannedQty, 0);

      const totalDemand = salesOrderDemand + pirDemand + mat.safetyStock;
      const netAvailable = +(onHandUnrestricted + openPoQty - salesOrderDemand - pirDemand).toFixed(2);
      const shortageQty = Math.max(0, +(totalDemand - (onHandUnrestricted + openPoQty)).toFixed(2));
      const status: MrpShortageResult['status'] =
        netAvailable < 0
          ? 'Critical Shortage'
          : netAvailable < mat.safetyStock
          ? 'Below Safety Stock'
          : 'Sufficient';

      results.push({
        materialId: mat.id,
        plantId: primaryPlant,
        onHandUnrestricted,
        openPoQty,
        salesOrderDemand,
        pirDemand,
        safetyStock: mat.safetyStock,
        netAvailable,
        shortageQty,
        status,
      });
    }
    return results;
  }, [db.materials, db.stockBalances, db.purchaseOrders, db.salesOrders, db.pirs, activePlantId]);

  const savePir = (pir: Omit<PlannedIndependentReq, 'id'>, existingId?: string) => {
    setDb((prev) => {
      if (existingId) {
        return {
          ...prev,
          pirs: prev.pirs.map((p) => (p.id === existingId ? { ...pir, id: existingId } : p)),
        };
      }
      const id = `PIR-${Math.floor(100 + Math.random() * 899)}`;
      return {
        ...prev,
        pirs: [{ ...pir, id }, ...prev.pirs],
      };
    });
    notify('success', `Demand Forecast PIR saved for ${pir.materialId} (${pir.periodMonth}).`);
  };

  const runMrpAutoPr = (materialIdFilter?: string): number => {
    const targets = mrpResults.filter(
      (r) => r.shortageQty > 0 && (!materialIdFilter || r.materialId === materialIdFilter)
    );
    let createdCount = 0;
    const newPrs: PurchaseRequisition[] = [];

    for (const row of targets) {
      const existingOpenPr = db.purchaseRequisitions.some(
        (pr) =>
          pr.materialId === row.materialId &&
          pr.plantId === row.plantId &&
          (pr.status === 'Open' || pr.status === 'Released')
      );
      if (existingOpenPr) continue;
      const mat = db.materials.find((m) => m.id === row.materialId);
      if (!mat) continue;
      const orderQty = Math.max(row.shortageQty, mat.lotSize);
      newPrs.push({
        id: `1000${Math.floor(1000 + Math.random() * 8999)}`,
        materialId: mat.id,
        plantId: row.plantId,
        slocId: '0001',
        qty: orderQty,
        uom: mat.uom,
        deliveryDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        requestedBy: 'MRP_AUTO',
        source: 'MRP Run',
        status: 'Open',
        estimatedPriceInr: Math.round(orderQty * mat.standardPrice),
        createdAt: todayIso(),
      });
      createdCount++;
    }

    setDb((prev) => ({
      ...prev,
      purchaseRequisitions: [...newPrs, ...prev.purchaseRequisitions],
      lastMrpRunAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    }));

    notify(
      createdCount > 0 ? 'success' : 'info',
      createdCount > 0
        ? `MRP Run completed: Generated ${createdCount} Purchase Requisition(s) for net shortages (MD01/MD02).`
        : 'MRP Run completed: Existing Open/Released PRs already cover current shortages.'
    );
    return createdCount;
  };

  // QM Actions
  const createInspectionLot = (lot: Omit<InspectionLot, 'id' | 'status' | 'createdAt'>): string => {
    const id = `010000${Math.floor(10000 + Math.random() * 89999)}`;
    setDb((prev) => ({
      ...prev,
      inspectionLots: [{ ...lot, id, status: 'Created', createdAt: todayIso() }, ...prev.inspectionLots],
    }));
    notify('success', `Inspection Lot ${id} created (QA01).`);
    return id;
  };

  const recordInspectionResults = (lotId: string, characteristics: InspectionLot['characteristics']) => {
    setDb((prev) => ({
      ...prev,
      inspectionLots: prev.inspectionLots.map((l) =>
        l.id === lotId ? { ...l, characteristics, status: 'Results Recorded' } : l
      ),
    }));
    notify('success', `Inspection results recorded for Lot ${lotId} (QE51N).`);
  };

  const postUsageDecision = (
    lotId: string,
    decision: 'A1 Accept -> Unrestricted' | 'R1 Reject -> Blocked'
  ) => {
    const lot = db.inspectionLots.find((l) => l.id === lotId);
    if (!lot || lot.status === 'Usage Decision Made') return;
    const isAccept = decision.startsWith('A1');
    const mat = db.materials.find((m) => m.id === lot.materialId);

    setDb((prev) => {
      const nextStocks = adjustStockInState(prev, lot.materialId, lot.plantId, lot.slocId, lot.batch, {
        qualityInspection: -lot.qty,
        unrestricted: isAccept ? lot.qty : 0,
        blocked: isAccept ? 0 : lot.qty,
      });

      const matDoc: MaterialDocument = {
        id: `32000${Math.floor(10000 + Math.random() * 89999)}`,
        postingDate: todayIso(),
        movementType: '311',
        movementLabel: isAccept ? 'QM Usage Decision: QI to Unrestricted' : 'QM Usage Decision: QI to Blocked',
        materialId: lot.materialId,
        plantId: lot.plantId,
        slocId: lot.slocId,
        qty: lot.qty,
        uom: lot.uom,
        valueInr: Math.round(lot.qty * (mat?.standardPrice ?? 0)),
        batch: lot.batch,
        referenceDocId: lot.id,
        referenceType: 'QM_UD',
        stockTarget: isAccept ? 'Unrestricted' : 'Blocked',
        postedBy: activeRole,
      };

      return {
        ...prev,
        stockBalances: nextStocks,
        materialDocuments: [matDoc, ...prev.materialDocuments],
        inspectionLots: prev.inspectionLots.map((l) =>
          l.id === lotId ? { ...l, status: 'Usage Decision Made', usageDecision: decision } : l
        ),
      };
    });
    notify('success', `Usage Decision "${decision}" posted for Lot ${lotId} (QA32). Stock moved.`);
  };

  // Notifications & KPIs
  const notifications: SapNotification[] = useMemo(() => {
    const list: SapNotification[] = [];
    for (const r of mrpResults) {
      if (r.status === 'Critical Shortage') {
        list.push({
          id: `notif-mrp-${r.materialId}`,
          severity: 'critical',
          title: `Stockout Risk: ${r.materialId} (${r.plantId})`,
          detail: `Net shortage of ${r.shortageQty} units below safety stock`,
          tcode: 'MD04',
          docId: r.materialId,
        });
      }
    }
    for (const shp of db.shipments) {
      if (shp.milestone === 'Delayed' || shp.demurrageRisk !== 'None') {
        list.push({
          id: `notif-tm-${shp.id}`,
          severity: 'critical',
          title: `Shipment Delay / Detention: ${shp.id}`,
          detail: `${shp.carrierName} -> ${shp.destination} (${shp.demurrageRisk})`,
          tcode: 'VT02N',
          docId: shp.id,
        });
      }
    }
    for (const inv of db.vendorInvoices) {
      if (inv.status === 'Blocked - Price/Qty Variance') {
        list.push({
          id: `notif-inv-${inv.id}`,
          severity: 'warning',
          title: `Blocked Invoice ${inv.id} (PO ${inv.poId})`,
          detail: inv.blockReason || '3-way match variance exceeds threshold',
          tcode: 'MRBR',
          docId: inv.id,
        });
      }
    }
    for (const lot of db.inspectionLots) {
      if (lot.status !== 'Usage Decision Made') {
        list.push({
          id: `notif-qm-${lot.id}`,
          severity: 'info',
          title: `QA Lot ${lot.id} awaiting Usage Decision`,
          detail: `${lot.materialId} (${lot.qty} ${lot.uom}) held in Quality Inspection`,
          tcode: 'QA32',
          docId: lot.id,
        });
      }
    }
    return list;
  }, [mrpResults, db.shipments, db.vendorInvoices, db.inspectionLots]);

  const kpis = useMemo(() => {
    const totalShipments = db.shipments.length || 1;
    const onTimeShipments = db.shipments.filter((s) => s.milestone !== 'Delayed').length;
    const otifPct = +((onTimeShipments / totalShipments) * 100).toFixed(1);

    const totalInventoryValueInr = db.stockBalances.reduce((acc, s) => {
      const mat = db.materials.find((m) => m.id === s.materialId);
      const totalQty = s.unrestricted + s.qualityInspection + s.blocked + s.inTransit;
      return acc + totalQty * (mat?.standardPrice ?? 0);
    }, 0);

    const openPos = db.purchaseOrders.filter(
      (p) => p.status !== 'Fully Received' && p.status !== 'Invoiced'
    );
    const openPoValueInr = openPos.reduce(
      (acc, po) => acc + po.items.reduce((s, it) => s + (it.qty - it.receivedQty) * it.netPriceInr, 0),
      0
    );
    const pendingInboundQty = openPos.reduce(
      (acc, po) => acc + po.items.reduce((s, it) => s + Math.max(0, it.qty - it.receivedQty), 0),
      0
    );
    const pendingOutboundCount = db.outboundDeliveries.filter((d) => !d.pgiPosted).length;

    const totalFreightInr = db.shipments.reduce((acc, s) => acc + s.freightCostInr, 0);
    const totalWeightMt = db.shipments.reduce((acc, s) => acc + s.totalWeightMt, 0) || 1;
    const freightCostPerMt = Math.round(totalFreightInr / totalWeightMt);

    const monthlyDemandVal = db.pirs.reduce((acc, p) => {
      const mat = db.materials.find((m) => m.id === p.materialId);
      return acc + p.plannedQty * (mat?.standardPrice ?? 0);
    }, 0);
    const annualizedCogs = Math.max(monthlyDemandVal * 12, 12000000);
    const inventoryTurnover = +(annualizedCogs / Math.max(totalInventoryValueInr, 1)).toFixed(1);
    const daysOfSupply = Math.round(365 / Math.max(inventoryTurnover, 0.5));

    return {
      otifPct,
      inventoryTurnover,
      daysOfSupply,
      openPoCount: openPos.length,
      openPoValueInr,
      pendingInboundQty,
      pendingOutboundCount,
      freightCostPerMt,
      exceptionCount: notifications.length,
      totalInventoryValueInr,
    };
  }, [db, notifications.length]);

  return (
    <SapContext.Provider
      value={{
        db,
        activeModule,
        activeSubView,
        activeTCode,
        activeMode,
        selectedDocId,
        activePlantId,
        activeSlocId,
        activeRole,
        statusMessage,
        tcodeDirectoryOpen,
        setActivePlantId,
        setActiveSlocId,
        setActiveRole,
        setTCodeDirectoryOpen,
        clearStatusMessage,
        navigateToTCode,
        navigateToModule,
        resetDemoData,
        mrpResults,
        notifications,
        kpis,
        saveMaterial,
        saveVendor,
        saveCustomer,
        createStorageBin,
        createPr,
        updatePr,
        releasePr,
        convertPrToPo,
        createRfq,
        maintainRfqQuote,
        createContract,
        createPo,
        updatePo,
        releasePo,
        postGoodsReceiptPo,
        postSupplierInvoice,
        releaseBlockedInvoice,
        postInventoryMovement,
        createPhysInvDoc,
        enterPhysInvCount,
        postPhysInvDiff,
        createTransferOrder,
        confirmTransferOrder,
        getAtpAvailable,
        createSalesOrder,
        updateSalesOrder,
        createOutboundDelivery,
        updateDeliveryProcess,
        postGoodsIssue,
        createBillingDoc,
        releaseBillingDoc,
        createShipment,
        updateShipmentMilestone,
        savePir,
        runMrpAutoPr,
        createInspectionLot,
        recordInspectionResults,
        postUsageDecision,
      }}
    >
      {children}
    </SapContext.Provider>
  );
};

export function useSap(): SapContextValue {
  const ctx = useContext(SapContext);
  if (!ctx) throw new Error('useSap must be used inside SapProvider');
  return ctx;
}
