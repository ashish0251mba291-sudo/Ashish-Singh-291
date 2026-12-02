import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, GitBranch, Plus } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { Incoterm } from '../types/sap';
import { formatInr, formatQty } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

export const ProcurementView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activeMode,
    selectedDocId,
    activePlantId,
    navigateToTCode,
    navigateToModule,
    createPr,
    releasePr,
    convertPrToPo,
    createRfq,
    maintainRfqQuote,
    createContract,
    createPo,
    releasePo,
    postGoodsReceiptPo,
    postSupplierInvoice,
    releaseBlockedInvoice,
  } = useSap();

  // PR Create modal
  const [prModal, setPrModal] = useState(false);
  const [prForm, setPrForm] = useState({
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    plantId: 'IN10',
    slocId: '0001',
    qty: 20,
    deliveryDate: '2026-12-15',
    requestedBy: 'Procurement Buyer',
  });

  // PR -> PO Conversion modal
  const [convertPrId, setConvertPrId] = useState<string | null>(null);
  const [convertVendorId, setConvertVendorId] = useState(db.vendors[0]?.id ?? 'V-10001');

  // PO Create modal
  const [poModal, setPoModal] = useState(false);
  const [poForm, setPoForm] = useState({
    vendorId: db.vendors[0]?.id ?? 'V-10001',
    plantId: 'IN10',
    slocId: '0001',
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    qty: 25,
    netPriceInr: 68500,
    incoterms: 'DDP' as Incoterm,
    deliveryDate: '2026-12-12',
  });

  // RFQ modal
  const [rfqModal, setRfqModal] = useState(false);
  const [rfqForm, setRfqForm] = useState({
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    plantId: 'IN10',
    qty: 50,
    deadlineDate: '2026-12-10',
    vendorId: db.vendors[0]?.id ?? 'V-10001',
    unitPriceInr: 67500,
    leadTimeDays: 6,
  });

  // Contract modal
  const [contractModal, setContractModal] = useState(false);
  const [contractForm, setContractForm] = useState({
    vendorId: db.vendors[0]?.id ?? 'V-10001',
    materialId: db.materials[0]?.id ?? 'MAT-1001',
    plantId: 'IN10',
    targetQty: 400,
    contractPriceInr: 67000,
    validUntil: '2027-06-30',
  });

  // MIGO GR form
  const openReceivingPos = db.purchaseOrders.filter((p) => p.items.some((i) => i.qty > i.receivedQty));
  const [migoPoId, setMigoPoId] = useState(openReceivingPos[0]?.id ?? db.purchaseOrders[0]?.id ?? '');
  const [migoQty, setMigoQty] = useState(10);
  const [migoSloc, setMigoSloc] = useState('0001');
  const [migoBatch, setMigoBatch] = useState('B261202');
  const [migoToQi, setMigoToQi] = useState(false);

  // MIRO Invoice form
  const invoiceablePos = db.purchaseOrders.filter((p) => p.items.some((i) => i.receivedQty > i.invoicedQty));
  const [miroPoId, setMiroPoId] = useState(invoiceablePos[0]?.id ?? db.purchaseOrders[0]?.id ?? '');
  const [miroQty, setMiroQty] = useState(25);
  const [miroAmount, setMiroAmount] = useState(1695000);

  // Sync T-Code create triggers
  useEffect(() => {
    if (activeTCode === 'ME51N' && activeMode === 'create') setPrModal(true);
    if (activeTCode === 'ME21N' && activeMode === 'create') setPoModal(true);
    if (activeTCode === 'ME41' && activeMode === 'create') setRfqModal(true);
    if (activeTCode === 'ME31K' && activeMode === 'create') setContractModal(true);
    if (activeTCode === 'MIGO' && selectedDocId) setMigoPoId(selectedDocId);
    if (activeTCode === 'MIRO' && selectedDocId) setMiroPoId(selectedDocId);
  }, [activeTCode, activeMode, selectedDocId]);

  useEffect(() => {
    const po = db.purchaseOrders.find((p) => p.id === migoPoId);
    if (po && po.items[0]) {
      const rem = po.items[0].qty - po.items[0].receivedQty;
      setMigoQty(rem > 0 ? rem : 1);
      setMigoSloc(po.items[0].slocId);
      const mat = db.materials.find((m) => m.id === po.items[0].materialId);
      setMigoToQi(Boolean(mat?.qmRequired));
    }
  }, [migoPoId, db.purchaseOrders, db.materials]);

  useEffect(() => {
    const po = db.purchaseOrders.find((p) => p.id === miroPoId);
    if (po && po.items[0]) {
      const uninvoiced = Math.max(0, po.items[0].receivedQty - po.items[0].invoicedQty);
      const qty = uninvoiced > 0 ? uninvoiced : po.items[0].receivedQty;
      setMiroQty(qty);
      setMiroAmount(qty * po.items[0].netPriceInr);
    }
  }, [miroPoId, db.purchaseOrders]);

  const plantFilter = (pid: string) => activePlantId === 'ALL' || pid === activePlantId;

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Materials Management (MM) & Procure-to-Pay"
        subtitle="End-to-end sourcing from Purchase Requisitions (ME51N), RFQs/Contracts (ME41/ME31K), Purchase Orders (ME21N), Goods Receipt (MIGO 101) & 3-Way Match (MIRO/MRBR)"
        tabs={[
          { id: 'pr', label: 'Purchase Req.', tcode: 'ME5A', count: db.purchaseRequisitions.length },
          { id: 'rfq', label: 'RFQs & Quotes', tcode: 'ME47', count: db.rfqs.length },
          { id: 'contracts', label: 'Contracts', tcode: 'ME31K', count: db.contracts.length },
          { id: 'po', label: 'Purchase Orders', tcode: 'ME2N', count: db.purchaseOrders.length },
          { id: 'migo', label: 'Goods Receipt', tcode: 'MIGO' },
          { id: 'invoice', label: 'Invoice Verif.', tcode: 'MIRO', count: db.vendorInvoices.length },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('procurement', id, code, 'list')}
        actions={
          <div className="flex items-center gap-2">
            <FioriButton variant="secondary" onClick={() => setPrModal(true)}>
              <Plus className="w-3.5 h-3.5" /> PR (ME51N)
            </FioriButton>
            <FioriButton variant="primary" onClick={() => setPoModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Create PO (ME21N)
            </FioriButton>
          </div>
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        {/* 1. PURCHASE REQUISITIONS */}
        {activeSubView === 'pr' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Purchase Requisitions (ME51N / ME54N / ME5A)</span>
              <FioriButton size="sm" variant="primary" onClick={() => setPrModal(true)}>
                <Plus className="w-3.5 h-3.5" /> New PR
              </FioriButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">PR Number</th>
                    <th className="py-2.5 px-4">Material</th>
                    <th className="py-2.5 px-4">Plant / SLoc</th>
                    <th className="py-2.5 px-4 text-right">Quantity</th>
                    <th className="py-2.5 px-4 text-right">Est. Value</th>
                    <th className="py-2.5 px-4">Delivery Date</th>
                    <th className="py-2.5 px-4">Source</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.purchaseRequisitions
                    .filter((pr) => plantFilter(pr.plantId))
                    .map((pr) => {
                      const mat = db.materials.find((m) => m.id === pr.materialId);
                      return (
                        <tr key={pr.id} className="hover:bg-[#F5F8FB]">
                          <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{pr.id}</td>
                          <td className="py-2.5 px-4">
                            <span className="font-mono">{pr.materialId}</span> · {mat?.description}
                          </td>
                          <td className="py-2.5 px-4 font-mono">
                            {pr.plantId}/{pr.slocId}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatQty(pr.qty, pr.uom)}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatInr(pr.estimatedPriceInr)}
                          </td>
                          <td className="py-2.5 px-4 font-mono">{pr.deliveryDate}</td>
                          <td className="py-2.5 px-4 text-[12px] text-[#556B82]">{pr.source}</td>
                          <td className="py-2.5 px-4">
                            <StatusLabel tone={statusTone(pr.status)}>{pr.status}</StatusLabel>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {pr.status === 'Open' && (
                                <FioriButton size="sm" variant="secondary" onClick={() => releasePr(pr.id)}>
                                  Release (ME54N)
                                </FioriButton>
                              )}
                              {(pr.status === 'Open' || pr.status === 'Released') && (
                                <FioriButton
                                  size="sm"
                                  variant="primary"
                                  onClick={() => setConvertPrId(pr.id)}
                                >
                                  Convert to PO
                                </FioriButton>
                              )}
                              <FioriButton
                                size="sm"
                                variant="ghost"
                                onClick={() => navigateToTCode('VBFA', pr.id)}
                              >
                                <GitBranch className="w-3.5 h-3.5" /> Flow
                              </FioriButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. RFQs & QUOTATIONS */}
        {activeSubView === 'rfq' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Requests for Quotation & Bid Comparison (ME41 / ME47)</span>
              <FioriButton size="sm" variant="primary" onClick={() => setRfqModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Create RFQ (ME41)
              </FioriButton>
            </div>
            <div className="divide-y divide-[#EEF1F4]">
              {db.rfqs.map((r) => {
                const mat = db.materials.find((m) => m.id === r.materialId);
                return (
                  <div key={r.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-semibold text-[#0070F2]">RFQ {r.id}</span>
                        <span className="text-[13px] font-medium">
                          {r.materialId} · {mat?.description} ({formatQty(r.qty, r.uom)} for {r.plantId})
                        </span>
                      </div>
                      <StatusLabel tone={statusTone(r.status)}>{r.status}</StatusLabel>
                    </div>
                    <table className="w-full text-left border border-[#E3E8EE] rounded text-[12.5px]">
                      <thead>
                        <tr className="bg-[#FAFBFD] border-b border-[#E3E8EE] text-[#556B82]">
                          <th className="py-1.5 px-3">Vendor</th>
                          <th className="py-1.5 px-3">Incoterms</th>
                          <th className="py-1.5 px-3 text-right">Quoted Price / {r.uom}</th>
                          <th className="py-1.5 px-3 text-right">Lead Time</th>
                          <th className="py-1.5 px-3 text-right">Decision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF1F4]">
                        {r.quotes.map((q) => {
                          const ven = db.vendors.find((v) => v.id === q.vendorId);
                          return (
                            <tr key={q.vendorId}>
                              <td className="py-2 px-3 font-medium">
                                <span className="font-mono text-[#0070F2]">{q.vendorId}</span> {ven?.name}
                              </td>
                              <td className="py-2 px-3 font-mono">{q.incoterm}</td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {formatInr(q.unitPriceInr)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">{q.leadTimeDays} d</td>
                              <td className="py-2 px-3 text-right">
                                {q.selected && r.status === 'Awarded' ? (
                                  <StatusLabel tone="positive">Awarded</StatusLabel>
                                ) : (
                                  <FioriButton
                                    size="sm"
                                    variant="secondary"
                                    onClick={() =>
                                      maintainRfqQuote(r.id, q.vendorId, q.unitPriceInr, q.leadTimeDays, true)
                                    }
                                  >
                                    Award Quote (ME47)
                                  </FioriButton>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. OUTLINE CONTRACTS */}
        {activeSubView === 'contracts' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Outline Quantity Contracts (ME31K)</span>
              <FioriButton size="sm" variant="primary" onClick={() => setContractModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Create Contract (ME31K)
              </FioriButton>
            </div>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">Contract No.</th>
                  <th className="py-2.5 px-4">Vendor</th>
                  <th className="py-2.5 px-4">Material</th>
                  <th className="py-2.5 px-4">Plant</th>
                  <th className="py-2.5 px-4 text-right">Target / Released</th>
                  <th className="py-2.5 px-4 text-right">Contract Price</th>
                  <th className="py-2.5 px-4">Valid Until</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                {db.contracts.map((c) => {
                  const ven = db.vendors.find((v) => v.id === c.vendorId);
                  const mat = db.materials.find((m) => m.id === c.materialId);
                  return (
                    <tr key={c.id} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{c.id}</td>
                      <td className="py-2.5 px-4">{ven?.name}</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono">{c.materialId}</span> · {mat?.description}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{c.plantId}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {c.releasedQty} / {c.targetQty} {c.uom}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatInr(c.contractPriceInr)}
                      </td>
                      <td className="py-2.5 px-4 font-mono">{c.validUntil}</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone={statusTone(c.status)}>{c.status}</StatusLabel>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. PURCHASE ORDERS */}
        {activeSubView === 'po' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Purchase Orders Monitor (ME21N / ME28 / ME29N / ME2N)</span>
              <FioriButton size="sm" variant="primary" onClick={() => setPoModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Create PO (ME21N)
              </FioriButton>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">PO Number</th>
                    <th className="py-2.5 px-4">Vendor</th>
                    <th className="py-2.5 px-4">Material & Plant</th>
                    <th className="py-2.5 px-4 text-right">Ordered / Recv / Inv</th>
                    <th className="py-2.5 px-4 text-right">Net Value</th>
                    <th className="py-2.5 px-4">Deliv. Date</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Next Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.purchaseOrders
                    .filter((po) => plantFilter(po.plantId))
                    .map((po) => {
                      const ven = db.vendors.find((v) => v.id === po.vendorId);
                      const item = po.items[0];
                      const mat = db.materials.find((m) => m.id === item.materialId);
                      return (
                        <tr key={po.id} className="hover:bg-[#F5F8FB]">
                          <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{po.id}</td>
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-[#1D2D3E]">{ven?.name}</div>
                            <div className="text-[11.5px] text-[#556B82] font-mono">
                              {po.vendorId} · {po.incoterms}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="text-[#1D2D3E]">{mat?.description}</div>
                            <div className="text-[11.5px] text-[#556B82] font-mono">
                              {item.materialId} · {po.plantId}/{item.slocId}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {item.qty} / {item.receivedQty} / {item.invoicedQty} {item.uom}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatInr(item.qty * item.netPriceInr)}
                          </td>
                          <td className="py-2.5 px-4 font-mono">{po.deliveryDate}</td>
                          <td className="py-2.5 px-4">
                            <StatusLabel tone={statusTone(po.status)}>{po.status}</StatusLabel>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {po.status === 'Pending Release' && (
                                <FioriButton size="sm" variant="primary" onClick={() => releasePo(po.id)}>
                                  Release (ME29N)
                                </FioriButton>
                              )}
                              {po.status !== 'Pending Release' && item.receivedQty < item.qty && (
                                <FioriButton
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => navigateToTCode('MIGO', po.id)}
                                >
                                  Post GR (MIGO)
                                </FioriButton>
                              )}
                              {item.receivedQty > item.invoicedQty && (
                                <FioriButton
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => navigateToTCode('MIRO', po.id)}
                                >
                                  Invoice (MIRO)
                                </FioriButton>
                              )}
                              <FioriButton
                                size="sm"
                                variant="ghost"
                                onClick={() => navigateToTCode('VBFA', po.id)}
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                              </FioriButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. MIGO GOODS RECEIPT AGAINST PO */}
        {activeSubView === 'migo' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-white border border-[#D9DFE6] rounded-md p-5">
              <h2 className="text-[15px] font-semibold pb-2.5 border-b border-[#EEF1F4]">
                MIGO — Goods Receipt Against Purchase Order (Mvt 101)
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  postGoodsReceiptPo(migoPoId, migoQty, migoSloc, migoBatch, migoToQi);
                }}
                className="space-y-3 mt-3 text-[13px]"
              >
                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Select Open Purchase Order</span>
                  <select
                    value={migoPoId}
                    onChange={(e) => setMigoPoId(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  >
                    {db.purchaseOrders.map((po) => {
                      const it = po.items[0];
                      return (
                        <option key={po.id} value={po.id}>
                          {po.id} · {it.materialId} (Open: {Math.max(0, it.qty - it.receivedQty)} {it.uom})
                        </option>
                      );
                    })}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[12px] text-[#556B82]">Receive Quantity</span>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={migoQty}
                      onChange={(e) => setMigoQty(Number(e.target.value))}
                      className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] text-[#556B82]">Storage Location</span>
                    <input
                      value={migoSloc}
                      onChange={(e) => setMigoSloc(e.target.value)}
                      className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[12px] text-[#556B82]">Batch / Lot Number</span>
                  <input
                    value={migoBatch}
                    onChange={(e) => setMigoBatch(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                  />
                </label>

                <label className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    checked={migoToQi}
                    onChange={(e) => setMigoToQi(e.target.checked)}
                  />
                  <span>Post to Quality Inspection Stock (Creates QA32 Inspection Lot)</span>
                </label>

                <div className="pt-2">
                  <FioriButton type="submit" variant="primary" className="w-full">
                    <CheckCircle2 className="w-4 h-4" /> Post Goods Receipt (101)
                  </FioriButton>
                </div>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#D9DFE6] rounded-md p-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF1F4]">
                <h2 className="text-[15px] font-semibold">Recent Material Documents (GR 101)</h2>
                <FioriButton size="sm" variant="ghost" onClick={() => navigateToTCode('MB51')}>
                  Full Log (MB51) <ArrowRight className="w-3.5 h-3.5" />
                </FioriButton>
              </div>
              <table className="w-full text-left border-collapse mt-2 text-[12.5px]">
                <thead>
                  <tr className="border-b border-[#D9DFE6] text-[#556B82]">
                    <th className="py-2">Mat. Doc</th>
                    <th className="py-2">PO Ref</th>
                    <th className="py-2">Material</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2">Target Stock</th>
                    <th className="py-2 text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4]">
                  {db.materialDocuments
                    .filter((d) => d.movementType === '101')
                    .slice(0, 8)
                    .map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 font-mono font-semibold text-[#0070F2]">{d.id}</td>
                        <td className="py-2 font-mono">{d.referenceDocId}</td>
                        <td className="py-2 font-mono">{d.materialId}</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {d.qty} {d.uom}
                        </td>
                        <td className="py-2">
                          <StatusLabel tone={d.stockTarget === 'Quality Inspection' ? 'warning' : 'positive'}>
                            {d.stockTarget}
                          </StatusLabel>
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums">{formatInr(d.valueInr)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. MIRO / MIR4 / MRBR INVOICE VERIFICATION */}
        {activeSubView === 'invoice' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-white border border-[#D9DFE6] rounded-md p-5">
              <h2 className="text-[15px] font-semibold pb-2.5 border-b border-[#EEF1F4]">
                MIRO — Enter Incoming Invoice (3-Way Match)
              </h2>
              {(() => {
                const po = db.purchaseOrders.find((p) => p.id === miroPoId);
                const item = po?.items[0];
                const expected = item ? miroQty * item.netPriceInr : 0;
                const priceVar = miroAmount - expected;
                const qtyVar = item ? miroQty - item.receivedQty : 0;
                return (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      postSupplierInvoice(miroPoId, miroQty, miroAmount);
                    }}
                    className="space-y-3 mt-3 text-[13px]"
                  >
                    <label className="block">
                      <span className="text-[12px] text-[#556B82]">Reference Purchase Order</span>
                      <select
                        value={miroPoId}
                        onChange={(e) => setMiroPoId(e.target.value)}
                        className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                      >
                        {db.purchaseOrders.map((p) => (
                          <option key={p.id} value={p.id}>
                            PO {p.id} · {p.items[0]?.materialId} (GR: {p.items[0]?.receivedQty} {p.items[0]?.uom})
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className="text-[12px] text-[#556B82]">Invoice Quantity</span>
                        <input
                          type="number"
                          value={miroQty}
                          onChange={(e) => setMiroQty(Number(e.target.value))}
                          className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[12px] text-[#556B82]">Vendor Invoice Amount (INR)</span>
                        <input
                          type="number"
                          value={miroAmount}
                          onChange={(e) => setMiroAmount(Number(e.target.value))}
                          className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
                        />
                      </label>
                    </div>

                    <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD] text-[12px] space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span className="text-[#556B82]">PO Expected Amount:</span>
                        <span>{formatInr(expected)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#556B82]">GR Received Qty:</span>
                        <span>{item?.receivedQty ?? 0} {item?.uom}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#556B82]">3-Way Match Variance:</span>
                        <span className={Math.abs(priceVar) > expected * 0.02 || qtyVar > 0 ? 'text-[#BB0000] font-semibold' : 'text-[#107E3E] font-semibold'}>
                          {formatInr(priceVar)} / Qty {qtyVar}
                        </span>
                      </div>
                    </div>

                    <FioriButton type="submit" variant="primary" className="w-full">
                      Post Incoming Invoice (MIRO)
                    </FioriButton>
                  </form>
                );
              })()}
            </div>

            <div className="lg:col-span-7 bg-white border border-[#D9DFE6] rounded-md p-5">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#EEF1F4]">
                <h2 className="text-[15px] font-semibold">Supplier Invoices & Blocked Release Queue (MIR4 / MRBR)</h2>
              </div>
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-left border-collapse text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[#D9DFE6] text-[#556B82]">
                      <th className="py-2">Invoice ID</th>
                      <th className="py-2">PO Ref</th>
                      <th className="py-2 text-right">Invoiced</th>
                      <th className="py-2 text-right">Variance</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">MRBR Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F4]">
                    {db.vendorInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-semibold text-[#0070F2]">{inv.id}</td>
                        <td className="py-2.5 font-mono">{inv.poId}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">
                          {formatInr(inv.invoiceAmountInr)}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums">
                          {formatInr(inv.varianceInr)}
                        </td>
                        <td className="py-2.5">
                          <StatusLabel tone={statusTone(inv.status)}>{inv.status}</StatusLabel>
                        </td>
                        <td className="py-2.5 text-right">
                          {inv.status === 'Blocked - Price/Qty Variance' ? (
                            <FioriButton
                              size="sm"
                              variant="secondary"
                              onClick={() => releaseBlockedInvoice(inv.id)}
                            >
                              Release (MRBR)
                            </FioriButton>
                          ) : (
                            <span className="text-[#556B82]">Cleared</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create PR Modal */}
      <FioriModal open={prModal} onClose={() => setPrModal(false)} tcode="ME51N" title="Create Purchase Requisition">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === prForm.materialId);
            createPr({
              materialId: prForm.materialId,
              plantId: prForm.plantId,
              slocId: prForm.slocId,
              qty: prForm.qty,
              uom: mat?.uom ?? 'EA',
              deliveryDate: prForm.deliveryDate,
              requestedBy: prForm.requestedBy,
              source: 'Manual',
              estimatedPriceInr: Math.round(prForm.qty * (mat?.standardPrice ?? 1000)),
            });
            setPrModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={prForm.materialId}
              onChange={(e) => setPrForm({ ...prForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} — {m.description} ({m.uom})
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Plant</span>
              <select
                value={prForm.plantId}
                onChange={(e) => setPrForm({ ...prForm, plantId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.plants.map((p) => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Quantity</span>
              <input
                type="number"
                min="1"
                value={prForm.qty}
                onChange={(e) => setPrForm({ ...prForm, qty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Delivery Date</span>
              <input
                type="date"
                value={prForm.deliveryDate}
                onChange={(e) => setPrForm({ ...prForm, deliveryDate: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setPrModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Save PR (ME51N)</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* Convert PR to PO Modal */}
      <FioriModal
        open={Boolean(convertPrId)}
        onClose={() => setConvertPrId(null)}
        tcode="ME21N"
        title={`Convert PR ${convertPrId ?? ''} to Purchase Order`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (convertPrId) {
              convertPrToPo(convertPrId, convertVendorId);
              setConvertPrId(null);
            }
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Select Supplying Vendor</span>
            <select
              value={convertVendorId}
              onChange={(e) => setConvertVendorId(e.target.value)}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} — {v.name} ({v.incoterms})
                </option>
              ))}
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setConvertPrId(null)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Generate Purchase Order</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* Create PO Modal */}
      <FioriModal open={poModal} onClose={() => setPoModal(false)} tcode="ME21N" title="Create Purchase Order">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === poForm.materialId);
            createPo({
              vendorId: poForm.vendorId,
              plantId: poForm.plantId,
              incoterms: poForm.incoterms,
              deliveryDate: poForm.deliveryDate,
              items: [
                {
                  lineNo: 10,
                  materialId: poForm.materialId,
                  qty: poForm.qty,
                  uom: mat?.uom ?? 'EA',
                  netPriceInr: poForm.netPriceInr,
                  receivedQty: 0,
                  invoicedQty: 0,
                  slocId: poForm.slocId,
                },
              ],
            });
            setPoModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Vendor</span>
            <select
              value={poForm.vendorId}
              onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.vendors.map((v) => (
                <option key={v.id} value={v.id}>{v.id} — {v.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={poForm.materialId}
              onChange={(e) => {
                const mat = db.materials.find((m) => m.id === e.target.value);
                setPoForm({
                  ...poForm,
                  materialId: e.target.value,
                  netPriceInr: mat?.standardPrice ?? 1000,
                });
              }}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => (
                <option key={m.id} value={m.id}>{m.id} — {m.description}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Plant</span>
              <select
                value={poForm.plantId}
                onChange={(e) => setPoForm({ ...poForm, plantId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.plants.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Quantity</span>
              <input
                type="number"
                min="1"
                value={poForm.qty}
                onChange={(e) => setPoForm({ ...poForm, qty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Unit Price (INR)</span>
              <input
                type="number"
                value={poForm.netPriceInr}
                onChange={(e) => setPoForm({ ...poForm, netPriceInr: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Incoterms</span>
              <select
                value={poForm.incoterms}
                onChange={(e) => setPoForm({ ...poForm, incoterms: e.target.value as Incoterm })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                <option value="DDP">DDP</option>
                <option value="CIF">CIF</option>
                <option value="FOB">FOB</option>
                <option value="EXW">EXW</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Delivery Date</span>
              <input
                type="date"
                value={poForm.deliveryDate}
                onChange={(e) => setPoForm({ ...poForm, deliveryDate: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setPoModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Create Purchase Order</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* Create RFQ Modal */}
      <FioriModal open={rfqModal} onClose={() => setRfqModal(false)} tcode="ME41" title="Create Request for Quotation">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === rfqForm.materialId);
            const ven = db.vendors.find((v) => v.id === rfqForm.vendorId);
            createRfq({
              materialId: rfqForm.materialId,
              plantId: rfqForm.plantId,
              qty: rfqForm.qty,
              uom: mat?.uom ?? 'EA',
              deadlineDate: rfqForm.deadlineDate,
              quotes: [
                {
                  vendorId: rfqForm.vendorId,
                  unitPriceInr: rfqForm.unitPriceInr,
                  leadTimeDays: rfqForm.leadTimeDays,
                  incoterm: ven?.incoterms ?? 'DDP',
                },
              ],
            });
            setRfqModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={rfqForm.materialId}
              onChange={(e) => setRfqForm({ ...rfqForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Invited Vendor</span>
              <select
                value={rfqForm.vendorId}
                onChange={(e) => setRfqForm({ ...rfqForm, vendorId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
              >
                {db.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Target Quote Price (INR)</span>
              <input
                type="number"
                value={rfqForm.unitPriceInr}
                onChange={(e) => setRfqForm({ ...rfqForm, unitPriceInr: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setRfqModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Issue RFQ (ME41)</FioriButton>
          </div>
        </form>
      </FioriModal>

      {/* Create Outline Contract Modal */}
      <FioriModal open={contractModal} onClose={() => setContractModal(false)} tcode="ME31K" title="Create Quantity Contract">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === contractForm.materialId);
            createContract({
              vendorId: contractForm.vendorId,
              materialId: contractForm.materialId,
              plantId: contractForm.plantId,
              targetQty: contractForm.targetQty,
              uom: mat?.uom ?? 'EA',
              contractPriceInr: contractForm.contractPriceInr,
              validUntil: contractForm.validUntil,
            });
            setContractModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Vendor</span>
            <select
              value={contractForm.vendorId}
              onChange={(e) => setContractForm({ ...contractForm, vendorId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={contractForm.materialId}
              onChange={(e) => setContractForm({ ...contractForm, materialId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Target Qty</span>
              <input
                type="number"
                value={contractForm.targetQty}
                onChange={(e) => setContractForm({ ...contractForm, targetQty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Contract Price</span>
              <input
                type="number"
                value={contractForm.contractPriceInr}
                onChange={(e) => setContractForm({ ...contractForm, contractPriceInr: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Valid Until</span>
              <input
                type="date"
                value={contractForm.validUntil}
                onChange={(e) => setContractForm({ ...contractForm, validUntil: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setContractModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Save Contract (ME31K)</FioriButton>
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
