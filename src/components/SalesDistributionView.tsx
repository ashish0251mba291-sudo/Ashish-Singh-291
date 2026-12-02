import React, { useEffect, useState } from 'react';
import { CheckSquare, FileCheck2, GitBranch, Plus, Truck } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { formatInr, formatQty } from '../utils/formatters';
import { FioriButton, FioriModal, FioriObjectHeader, StatusLabel, statusTone } from './SapPrimitives';

export const SalesDistributionView: React.FC = () => {
  const {
    db,
    activeSubView,
    activeTCode,
    activeMode,
    activePlantId,
    navigateToTCode,
    navigateToModule,
    getAtpAvailable,
    createSalesOrder,
    createOutboundDelivery,
    updateDeliveryProcess,
    postGoodsIssue,
    createBillingDoc,
  } = useSap();

  const [soModal, setSoModal] = useState(false);
  const [soForm, setSoForm] = useState({
    customerId: db.customers[0]?.id ?? 'C-20001',
    plantId: 'IN10',
    materialId: 'MAT-1006',
    qty: 20,
    unitPriceInr: 16800,
    requestedDeliveryDate: '2026-12-09',
  });

  useEffect(() => {
    if (activeTCode === 'VA01' && activeMode === 'create') {
      setSoModal(true);
    }
  }, [activeTCode, activeMode]);

  const atpQtyForForm = getAtpAvailable(soForm.materialId, soForm.plantId);
  const plantFilter = (pid: string) => activePlantId === 'ALL' || pid === activePlantId;

  const ordersDueForDelivery = db.salesOrders.filter(
    (so) =>
      plantFilter(so.plantId) &&
      (so.status === 'ATP Confirmed' || so.status === 'Open') &&
      !db.outboundDeliveries.some((d) => d.salesOrderId === so.id)
  );

  const billingDueDeliveries = db.outboundDeliveries.filter(
    (d) => plantFilter(d.plantId) && d.pgiPosted && !d.linkedBillingId
  );

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode={activeTCode}
        title="Sales & Distribution (SD) — Order-to-Cash Logistics"
        subtitle="Sales Orders with live ATP Check (VA01/VA05/CO09), Outbound Delivery Pick/Pack/Compliance/PGI 601 (VL01N/VL02N/VL06O) & Customer GST Billing (VF01/VF04)"
        tabs={[
          { id: 'orders', label: 'Sales Orders', tcode: 'VA05', count: db.salesOrders.length },
          { id: 'atp', label: 'ATP Availability', tcode: 'CO09' },
          { id: 'deliveries', label: 'Outbound Deliveries', tcode: 'VL06O', count: db.outboundDeliveries.length },
          { id: 'billing', label: 'Customer Billing', tcode: 'VF04', count: db.billingDocuments.length },
        ]}
        activeTab={activeSubView}
        onTabChange={(id, code) => navigateToModule('sales', id, code, 'list')}
        actions={
          <FioriButton variant="primary" onClick={() => setSoModal(true)}>
            <Plus className="w-3.5 h-3.5" /> Create Sales Order (VA01)
          </FioriButton>
        }
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-4">
        {/* 1. SALES ORDERS (VA05) */}
        {activeSubView === 'orders' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">Sales Orders & Fulfillment Status (VA01 / VA02 / VA03 / VA05)</span>
              <span className="text-[12px] text-[#556B82] font-mono">
                {ordersDueForDelivery.length} due for VL01N
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Sales Order</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Material & Plant</th>
                    <th className="py-2.5 px-4 text-right">Order / ATP / Deliv</th>
                    <th className="py-2.5 px-4 text-right">Net Value</th>
                    <th className="py-2.5 px-4">Req. Deliv Date</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.salesOrders
                    .filter((so) => plantFilter(so.plantId))
                    .map((so) => {
                      const cust = db.customers.find((c) => c.id === so.customerId);
                      const it = so.items[0];
                      const mat = db.materials.find((m) => m.id === it.materialId);
                      const hasDelivery = db.outboundDeliveries.some((d) => d.salesOrderId === so.id);
                      return (
                        <tr key={so.id} className="hover:bg-[#F5F8FB]">
                          <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{so.id}</td>
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-[#1D2D3E]">{cust?.name}</div>
                            <div className="text-[11.5px] text-[#556B82] font-mono">
                              {so.customerId} · {so.shippingPoint}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div>{mat?.description}</div>
                            <div className="text-[11.5px] text-[#556B82] font-mono">
                              {it.materialId} · Plant {so.plantId}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {it.qty} / {it.atpConfirmedQty} / {it.deliveredQty} {it.uom}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                            {formatInr(it.qty * it.unitPriceInr)}
                          </td>
                          <td className="py-2.5 px-4 font-mono">{so.requestedDeliveryDate}</td>
                          <td className="py-2.5 px-4">
                            <StatusLabel tone={statusTone(so.status)}>{so.status}</StatusLabel>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {!hasDelivery && (
                                <FioriButton
                                  size="sm"
                                  variant="primary"
                                  onClick={() => {
                                    createOutboundDelivery(so.id);
                                    navigateToModule('sales', 'deliveries', 'VL02N');
                                  }}
                                >
                                  Create Delivery (VL01N)
                                </FioriButton>
                              )}
                              <FioriButton
                                size="sm"
                                variant="ghost"
                                onClick={() => navigateToTCode('VBFA', so.id)}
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

        {/* 2. ATP AVAILABILITY OVERVIEW (CO09) */}
        {activeSubView === 'atp' && (
          <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] text-[13.5px] font-semibold">
              CO09 — Available-to-Promise (ATP) Real-Time Stock Check
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Material</th>
                    <th className="py-2.5 px-4">Primary Plant</th>
                    <th className="py-2.5 px-4 text-right">Unrestricted On-Hand</th>
                    <th className="py-2.5 px-4 text-right">Open SO Commitments</th>
                    <th className="py-2.5 px-4 text-right">ATP Confirmable Qty</th>
                    <th className="py-2.5 px-4">ATP Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.materials.map((m) => {
                    const plant = activePlantId !== 'ALL' && m.plantIds.includes(activePlantId) ? activePlantId : m.plantIds[0];
                    const onHand = db.stockBalances
                      .filter((s) => s.materialId === m.id && s.plantId === plant)
                      .reduce((acc, s) => acc + s.unrestricted, 0);
                    const committed = db.salesOrders
                      .filter((so) => so.plantId === plant && so.status !== 'Delivered' && so.status !== 'Billed')
                      .flatMap((so) => so.items)
                      .filter((it) => it.materialId === m.id)
                      .reduce((acc, it) => acc + Math.max(0, it.qty - it.deliveredQty), 0);
                    const atp = getAtpAvailable(m.id, plant);
                    return (
                      <tr key={m.id} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4">
                          <span className="font-mono font-semibold text-[#0070F2]">{m.id}</span> · {m.description}
                        </td>
                        <td className="py-2.5 px-4 font-mono">{plant}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatQty(onHand, m.uom)}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatQty(committed, m.uom)}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatQty(atp, m.uom)}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone={atp > 0 ? 'positive' : 'negative'}>
                            {atp > 0 ? 'ATP Available' : 'Zero ATP'}
                          </StatusLabel>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. OUTBOUND DELIVERIES (VL01N / VL02N / VL06O / VL10B) */}
        {activeSubView === 'deliveries' && (
          <div className="space-y-4">
            {ordersDueForDelivery.length > 0 && (
              <div className="bg-white border border-[#D9DFE6] rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13.5px] font-semibold">
                    VL10B — Confirmed Sales Orders Due for Delivery ({ordersDueForDelivery.length})
                  </div>
                  <div className="text-[12px] text-[#556B82]">
                    Ready to trigger Outbound Delivery creation (VL01N)
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {ordersDueForDelivery.map((so) => (
                    <FioriButton key={so.id} size="sm" variant="secondary" onClick={() => createOutboundDelivery(so.id)}>
                      Create Delivery for SO {so.id}
                    </FioriButton>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] text-[13.5px] font-semibold">
                Outbound Delivery Monitor — Pick, Pack, Safety Gate & PGI 601 (VL02N / VL06O)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                      <th className="py-2.5 px-4">Delivery ID</th>
                      <th className="py-2.5 px-4">Sales Order / Customer</th>
                      <th className="py-2.5 px-4">Material & Qty</th>
                      <th className="py-2.5 px-4">Execution Checkpoints (VL02N)</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                    {db.outboundDeliveries
                      .filter((d) => plantFilter(d.plantId))
                      .map((d) => {
                        const cust = db.customers.find((c) => c.id === d.customerId);
                        const item = d.items[0];
                        return (
                          <tr key={d.id} className="hover:bg-[#F5F8FB]">
                            <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{d.id}</td>
                            <td className="py-2.5 px-4">
                              <div className="font-mono text-[12px]">SO {d.salesOrderId}</div>
                              <div className="text-[#354A5F]">{cust?.name}</div>
                            </td>
                            <td className="py-2.5 px-4 font-mono">
                              {item.materialId} · {formatQty(item.deliveryQty, item.uom)} ({d.plantId})
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex flex-wrap items-center gap-3 text-[12px]">
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    disabled={d.pgiPosted}
                                    checked={d.picked}
                                    onChange={(e) =>
                                      updateDeliveryProcess(d.id, {
                                        picked: e.target.checked,
                                        items: d.items.map((i) => ({
                                          ...i,
                                          pickedQty: e.target.checked ? i.deliveryQty : 0,
                                        })),
                                      })
                                    }
                                  />
                                  <span>Picked</span>
                                </label>
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    disabled={d.pgiPosted}
                                    checked={d.packed}
                                    onChange={(e) => updateDeliveryProcess(d.id, { packed: e.target.checked })}
                                  />
                                  <span>Packed</span>
                                </label>
                                <label className="inline-flex items-center gap-1 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    disabled={d.pgiPosted}
                                    checked={d.complianceChecked}
                                    onChange={(e) =>
                                      updateDeliveryProcess(d.id, { complianceChecked: e.target.checked })
                                    }
                                  />
                                  <span>Safety Gate</span>
                                </label>
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <StatusLabel tone={d.pgiPosted ? 'positive' : 'warning'}>
                                {d.pgiPosted ? `PGI Posted (${d.linkedMatDocId})` : 'Pending PGI'}
                              </StatusLabel>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {!d.pgiPosted && (
                                  <FioriButton
                                    size="sm"
                                    variant="primary"
                                    onClick={() => postGoodsIssue(d.id)}
                                  >
                                    <CheckSquare className="w-3.5 h-3.5" /> Post GI (601)
                                  </FioriButton>
                                )}
                                {d.pgiPosted && !d.linkedBillingId && (
                                  <FioriButton
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => {
                                      createBillingDoc(d.id);
                                      navigateToModule('sales', 'billing', 'VF03');
                                    }}
                                  >
                                    <FileCheck2 className="w-3.5 h-3.5" /> Bill (VF01)
                                  </FioriButton>
                                )}
                                {!d.linkedShipmentId && (
                                  <FioriButton
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => navigateToTCode('VT01N', d.id)}
                                  >
                                    <Truck className="w-3.5 h-3.5" /> Plan Shp
                                  </FioriButton>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. CUSTOMER BILLING (VF01 / VF04) */}
        {activeSubView === 'billing' && (
          <div className="space-y-4">
            {billingDueDeliveries.length > 0 && (
              <div className="bg-white border border-[#D9DFE6] rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13.5px] font-semibold">
                    VF04 — Billing Due List ({billingDueDeliveries.length} PGI-Posted Deliveries)
                  </div>
                  <div className="text-[12px] text-[#556B82]">
                    Generate GST Customer Invoices (VF01)
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {billingDueDeliveries.map((d) => (
                    <FioriButton key={d.id} size="sm" variant="primary" onClick={() => createBillingDoc(d.id)}>
                      Create Invoice for Delivery {d.id}
                    </FioriButton>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white border border-[#D9DFE6] rounded-md overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9DFE6] bg-[#FAFBFD] text-[13.5px] font-semibold">
                Customer Billing Documents (VF01 / VF02 / VF03)
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                    <th className="py-2.5 px-4">Billing Doc</th>
                    <th className="py-2.5 px-4">Delivery / SO</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4 text-right">Net Value</th>
                    <th className="py-2.5 px-4 text-right">18% GST</th>
                    <th className="py-2.5 px-4 text-right">Total Invoice</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Flow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                  {db.billingDocuments.map((b) => {
                    const cust = db.customers.find((c) => c.id === b.customerId);
                    return (
                      <tr key={b.id} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4 font-mono font-semibold text-[#0070F2]">{b.id}</td>
                        <td className="py-2.5 px-4 font-mono text-[12px]">
                          Dlv {b.deliveryId} · SO {b.salesOrderId}
                        </td>
                        <td className="py-2.5 px-4">{cust?.name}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatInr(b.netValueInr)}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{formatInr(b.gstAmountInr)}</td>
                        <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatInr(b.totalAmountInr)}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone="positive">{b.status}</StatusLabel>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <FioriButton size="sm" variant="ghost" onClick={() => navigateToTCode('VBFA', b.salesOrderId)}>
                            <GitBranch className="w-3.5 h-3.5" /> VBFA
                          </FioriButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Create Sales Order Modal (VA01) */}
      <FioriModal open={soModal} onClose={() => setSoModal(false)} tcode="VA01" title="Create Sales Order with ATP Check">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = db.materials.find((m) => m.id === soForm.materialId);
            const cust = db.customers.find((c) => c.id === soForm.customerId);
            const plantObj = db.plants.find((p) => p.id === soForm.plantId);
            const confirmed = Math.min(soForm.qty, atpQtyForForm);
            createSalesOrder({
              customerId: soForm.customerId,
              plantId: soForm.plantId,
              requestedDeliveryDate: soForm.requestedDeliveryDate,
              shippingPoint: cust?.shippingPoint ?? plantObj?.shippingPoint ?? 'SP10',
              items: [
                {
                  lineNo: 10,
                  materialId: soForm.materialId,
                  qty: soForm.qty,
                  uom: mat?.uom ?? 'EA',
                  unitPriceInr: soForm.unitPriceInr,
                  deliveredQty: 0,
                  atpConfirmedQty: confirmed,
                },
              ],
            });
            setSoModal(false);
          }}
          className="space-y-3 text-[13px]"
        >
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Sold-To Customer</span>
            <select
              value={soForm.customerId}
              onChange={(e) => setSoForm({ ...soForm, customerId: e.target.value })}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.customers.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] text-[#556B82]">Material</span>
            <select
              value={soForm.materialId}
              onChange={(e) => {
                const mat = db.materials.find((m) => m.id === e.target.value);
                setSoForm({
                  ...soForm,
                  materialId: e.target.value,
                  unitPriceInr: Math.round((mat?.standardPrice ?? 1000) * 1.18),
                });
              }}
              className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded"
            >
              {db.materials.map((m) => <option key={m.id} value={m.id}>{m.id} — {m.description}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Delivering Plant</span>
              <select
                value={soForm.plantId}
                onChange={(e) => setSoForm({ ...soForm, plantId: e.target.value })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              >
                {db.plants.map((p) => <option key={p.id} value={p.id}>{p.id}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Order Qty</span>
              <input
                type="number"
                min="1"
                value={soForm.qty}
                onChange={(e) => setSoForm({ ...soForm, qty: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] text-[#556B82]">Unit Price (INR)</span>
              <input
                type="number"
                value={soForm.unitPriceInr}
                onChange={(e) => setSoForm({ ...soForm, unitPriceInr: Number(e.target.value) })}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#C6CFD8] rounded font-mono"
              />
            </label>
          </div>
          <div className="p-2.5 rounded border border-[#E3E8EE] bg-[#FAFBFD] text-[12px] flex items-center justify-between font-mono">
            <span>Live CO09 ATP in {soForm.plantId}:</span>
            <span className={atpQtyForForm >= soForm.qty ? 'text-[#107E3E] font-semibold' : 'text-[#B35900] font-semibold'}>
              {atpQtyForForm} available ({atpQtyForForm >= soForm.qty ? 'Full ATP Confirm' : 'Partial / Backorder'})
            </span>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#EEF1F4]">
            <FioriButton variant="secondary" onClick={() => setSoModal(false)}>Cancel</FioriButton>
            <FioriButton type="submit" variant="primary">Create Sales Order (VA01)</FioriButton>
          </div>
        </form>
      </FioriModal>
    </div>
  );
};
