import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Play, RefreshCw } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { formatInrCompact, formatQty } from '../utils/formatters';
import { FioriButton, FioriObjectHeader, StatusLabel, TCodeBadge, statusTone } from './SapPrimitives';

export const ControlTowerView: React.FC = () => {
  const { db, kpis, mrpResults, navigateToTCode, runMrpAutoPr, activePlantId } = useSap();
  const [hoveredPlant, setHoveredPlant] = useState<string | null>(null);
  const [exceptionFilter, setExceptionFilter] = useState<'all' | 'shortages' | 'shipments' | 'invoices'>('all');

  // Stock Valuation Breakdown by Plant for Interactive Chart
  const plantStockSeries = useMemo(() => {
    return db.plants.map((plant) => {
      const rows = db.stockBalances.filter((s) => s.plantId === plant.id);
      let unrestrictedVal = 0;
      let qiVal = 0;
      let blockedVal = 0;
      let transitVal = 0;
      for (const row of rows) {
        const mat = db.materials.find((m) => m.id === row.materialId);
        const price = mat?.standardPrice ?? 0;
        unrestrictedVal += row.unrestricted * price;
        qiVal += row.qualityInspection * price;
        blockedVal += row.blocked * price;
        transitVal += row.inTransit * price;
      }
      const total = unrestrictedVal + qiVal + blockedVal + transitVal;
      return {
        plantId: plant.id,
        city: plant.city.split(',')[0],
        unrestrictedVal,
        qiVal,
        blockedVal,
        transitVal,
        total,
      };
    });
  }, [db.plants, db.stockBalances, db.materials]);

  const maxPlantVal = Math.max(...plantStockSeries.map((p) => p.total), 1);

  // P2P & O2C Flow Summary for Interactive Trend Chart
  const p2pSpendInr = useMemo(
    () =>
      db.purchaseOrders.reduce(
        (acc, po) => acc + po.items.reduce((s, it) => s + it.qty * it.netPriceInr, 0),
        0
      ),
    [db.purchaseOrders]
  );

  const o2cRevenueInr = useMemo(
    () =>
      db.salesOrders.reduce(
        (acc, so) => acc + so.items.reduce((s, it) => s + it.qty * it.unitPriceInr, 0),
        0
      ),
    [db.salesOrders]
  );

  // Actionable Exception Queues
  const shortages = mrpResults.filter((r) => r.shortageQty > 0);
  const delayedShipments = db.shipments.filter(
    (s) => s.milestone === 'Delayed' || s.demurrageRisk !== 'None'
  );
  const grPendingInvoice = db.purchaseOrders.filter((po) =>
    po.items.some((it) => it.receivedQty > it.invoicedQty)
  );
  const blockedInvoices = db.vendorInvoices.filter(
    (inv) => inv.status === 'Blocked - Price/Qty Variance'
  );

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode="SCM01"
        title="Executive Supply Chain Control Tower"
        subtitle={`Real-time SAP S/4HANA Logistics oversight · Active Scope: ${
          activePlantId === 'ALL' ? 'All Plants (IN10, IN20, IN30, DE10)' : activePlantId
        } · Last MRP Run: ${db.lastMrpRunAt}`}
        actions={
          <>
            <FioriButton variant="secondary" onClick={() => navigateToTCode('VBFA')}>
              Document Flow (VBFA)
            </FioriButton>
            <FioriButton variant="primary" onClick={() => runMrpAutoPr()}>
              <Play className="w-3.5 h-3.5" />
              Run MRP Planning (MD01)
            </FioriButton>
          </>
        }
      />

      <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
        {/* 6 Analytical KPI Numeric Tiles */}
        <section aria-label="Control Tower KPIs" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
          <button
            type="button"
            onClick={() => navigateToTCode('VT11')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">On-Time In-Full (OTIF)</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#1D2D3E] tabular-nums">
                {kpis.otifPct}%
              </span>
              <StatusLabel tone={kpis.otifPct >= 85 ? 'positive' : 'warning'}>
                {kpis.otifPct >= 85 ? 'On Target' : 'Below 85%'}
              </StatusLabel>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>{db.shipments.length} active shipments</span>
              <span className="font-mono text-[#0070F2]">VT11</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateToTCode('MMBE')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">Inventory Turnover / DoS</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#1D2D3E] tabular-nums">
                {kpis.inventoryTurnover}x
              </span>
              <span className="font-mono text-[12px] text-[#556B82] tabular-nums">
                {kpis.daysOfSupply} days
              </span>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>Val: {formatInrCompact(kpis.totalInventoryValueInr)}</span>
              <span className="font-mono text-[#0070F2]">MMBE</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateToTCode('ME2N')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">Open Purchase Orders</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#1D2D3E] tabular-nums">
                {kpis.openPoCount}
              </span>
              <span className="font-mono text-[12px] text-[#0070F2] tabular-nums">
                {formatInrCompact(kpis.openPoValueInr)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>Open P2P commitments</span>
              <span className="font-mono text-[#0070F2]">ME2N</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateToTCode('VL06O')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">Pending Inbound / Outbound</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#1D2D3E] tabular-nums">
                {kpis.pendingOutboundCount}
              </span>
              <span className="font-mono text-[12px] text-[#556B82] tabular-nums">
                {formatQty(kpis.pendingInboundQty)} in
              </span>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>Deliveries awaiting PGI</span>
              <span className="font-mono text-[#0070F2]">VL06O</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateToTCode('VT01N')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">Freight Cost per MT</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#1D2D3E] tabular-nums">
                ₹{kpis.freightCostPerMt.toLocaleString('en-IN')}
              </span>
              <span className="text-[11px] text-[#556B82]">/ MT</span>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>Across active lanes</span>
              <span className="font-mono text-[#0070F2]">VT01N</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateToTCode('MD04')}
            className="bg-white border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 text-left transition-colors cursor-pointer"
          >
            <div className="text-[12px] font-medium text-[#556B82]">Stockout & Exceptions</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="font-mono text-[24px] font-semibold text-[#BB0000] tabular-nums">
                {kpis.exceptionCount}
              </span>
              <StatusLabel tone={kpis.exceptionCount > 0 ? 'negative' : 'positive'}>
                {kpis.exceptionCount > 0 ? 'Action Req.' : 'Nominal'}
              </StatusLabel>
            </div>
            <div className="mt-2 text-[11px] text-[#556B82] flex items-center justify-between">
              <span>{shortages.length} MRP shortages</span>
              <span className="font-mono text-[#0070F2]">MD04</span>
            </div>
          </button>
        </section>

        {/* Analytical Charts Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive Stock Valuation by Plant & Status */}
          <div className="lg:col-span-7 bg-white border border-[#D9DFE6] rounded-md p-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF1F4]">
              <div>
                <h2 className="text-[14.5px] font-semibold text-[#1D2D3E]">
                  Inventory Valuation by Plant & Stock Type
                </h2>
                <p className="text-[12px] text-[#556B82]">
                  Unrestricted vs Quality Inspection vs Blocked vs In-Transit (INR)
                </p>
              </div>
              <TCodeBadge code="MB52" onClick={() => navigateToTCode('MB52')} />
            </div>

            <div className="mt-4 space-y-3.5">
              {plantStockSeries.map((row) => {
                const pct = Math.max(4, Math.round((row.total / maxPlantVal) * 100));
                const uPct = row.total ? (row.unrestrictedVal / row.total) * pct : 0;
                const qPct = row.total ? (row.qiVal / row.total) * pct : 0;
                const bPct = row.total ? (row.blockedVal / row.total) * pct : 0;
                const tPct = row.total ? (row.transitVal / row.total) * pct : 0;

                return (
                  <div
                    key={row.plantId}
                    onMouseEnter={() => setHoveredPlant(row.plantId)}
                    onMouseLeave={() => setHoveredPlant(null)}
                    className="group cursor-pointer"
                    onClick={() => navigateToTCode('MMBE')}
                  >
                    <div className="flex items-center justify-between text-[12.5px] mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[#1D2D3E]">{row.plantId}</span>
                        <span className="text-[#556B82]">{row.city}</span>
                      </div>
                      <span className="font-mono font-semibold text-[#1D2D3E] tabular-nums">
                        {formatInrCompact(row.total)}
                      </span>
                    </div>
                    <div className="h-5 bg-[#F1F4F8] rounded overflow-hidden flex items-center">
                      <div style={{ width: `${uPct}%` }} className="h-full bg-[#0070F2]" title={`Unrestricted: ${formatInrCompact(row.unrestrictedVal)}`} />
                      <div style={{ width: `${qPct}%` }} className="h-full bg-[#E9730C]" title={`Quality Inspection: ${formatInrCompact(row.qiVal)}`} />
                      <div style={{ width: `${bPct}%` }} className="h-full bg-[#BB0000]" title={`Blocked: ${formatInrCompact(row.blockedVal)}`} />
                      <div style={{ width: `${tPct}%` }} className="h-full bg-[#107E3E]" title={`In-Transit: ${formatInrCompact(row.transitVal)}`} />
                    </div>
                    {hoveredPlant === row.plantId && (
                      <div className="mt-1 flex items-center gap-4 text-[11px] text-[#556B82] font-mono">
                        <span>Unrestricted: {formatInrCompact(row.unrestrictedVal)}</span>
                        <span>QI: {formatInrCompact(row.qiVal)}</span>
                        <span>Blocked: {formatInrCompact(row.blockedVal)}</span>
                        <span>Transit: {formatInrCompact(row.transitVal)}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#EEF1F4] flex flex-wrap items-center gap-4 text-[11.5px] text-[#556B82]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#0070F2] rounded-xs inline-block" /> Unrestricted
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#E9730C] rounded-xs inline-block" /> Quality Inspection
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#BB0000] rounded-xs inline-block" /> Blocked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#107E3E] rounded-xs inline-block" /> In-Transit
              </span>
            </div>
          </div>

          {/* Interactive P2P vs O2C & MRP Coverage Overview */}
          <div className="lg:col-span-5 bg-white border border-[#D9DFE6] rounded-md p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEF1F4]">
                <div>
                  <h2 className="text-[14.5px] font-semibold text-[#1D2D3E]">
                    End-to-End Flow & MRP Coverage
                  </h2>
                  <p className="text-[12px] text-[#556B82]">
                    Live Procure-to-Pay vs Order-to-Cash Pipeline
                  </p>
                </div>
                <TCodeBadge code="MD07" onClick={() => navigateToTCode('MD07')} />
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                  <div className="text-[11.5px] text-[#556B82]">Active P2P PO Value</div>
                  <div className="font-mono text-[18px] font-semibold text-[#1D2D3E] mt-1 tabular-nums">
                    {formatInrCompact(p2pSpendInr)}
                  </div>
                  <div className="text-[11px] text-[#556B82] mt-1">
                    {db.purchaseOrders.length} POs · {db.vendorInvoices.length} Invoices
                  </div>
                </div>
                <div className="p-3 rounded border border-[#E3E8EE] bg-[#FAFBFD]">
                  <div className="text-[11.5px] text-[#556B82]">Active O2C Order Value</div>
                  <div className="font-mono text-[18px] font-semibold text-[#1D2D3E] mt-1 tabular-nums">
                    {formatInrCompact(o2cRevenueInr)}
                  </div>
                  <div className="text-[11px] text-[#556B82] mt-1">
                    {db.salesOrders.length} SOs · {db.billingDocuments.length} Billed
                  </div>
                </div>
              </div>

              {/* Material Coverage List */}
              <div className="mt-4 space-y-2">
                <div className="text-[12px] font-semibold text-[#1D2D3E]">Material MRP Position</div>
                {mrpResults.slice(0, 5).map((r) => {
                  const mat = db.materials.find((m) => m.id === r.materialId);
                  return (
                    <div
                      key={`${r.materialId}-${r.plantId}`}
                      onClick={() => navigateToTCode('MD04', r.materialId)}
                      className="flex items-center justify-between text-[12px] py-1.5 border-b border-[#F1F4F8] hover:bg-[#F5F8FB] px-1 rounded cursor-pointer"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-mono font-medium text-[#0070F2]">{r.materialId}</span>{' '}
                        <span className="text-[#354A5F] truncate">{mat?.description}</span>
                      </div>
                      <StatusLabel tone={statusTone(r.status)}>
                        {r.shortageQty > 0 ? `Short ${r.shortageQty}` : 'Covered'}
                      </StatusLabel>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EEF1F4] flex items-center justify-between">
              <span className="text-[11.5px] text-[#556B82]">
                Quick Launch Transactions
              </span>
              <div className="flex items-center gap-1.5">
                <TCodeBadge code="ME21N" onClick={() => navigateToTCode('ME21N')} />
                <TCodeBadge code="MIGO" onClick={() => navigateToTCode('MIGO')} />
                <TCodeBadge code="VA01" onClick={() => navigateToTCode('VA01')} />
                <TCodeBadge code="VL02N" onClick={() => navigateToTCode('VL02N')} />
              </div>
            </div>
          </div>
        </section>

        {/* Exception Queues */}
        <section className="bg-white border border-[#D9DFE6] rounded-md">
          <div className="px-5 py-3.5 border-b border-[#D9DFE6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[#1D2D3E]">
                Logistics Exception & Action Queues
              </h2>
              <p className="text-[12px] text-[#556B82]">
                Direct drill-down into stock shortages, delayed shipments, GRs pending MIRO, and blocked invoices
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[#F1F4F8] p-1 rounded">
              {[
                { id: 'all', label: `All (${shortages.length + delayedShipments.length + grPendingInvoice.length + blockedInvoices.length})` },
                { id: 'shortages', label: `Shortages (${shortages.length})` },
                { id: 'shipments', label: `Transit Delays (${delayedShipments.length})` },
                { id: 'invoices', label: `Invoice Holds (${grPendingInvoice.length + blockedInvoices.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setExceptionFilter(tab.id as typeof exceptionFilter)}
                  className={`px-2.5 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer ${
                    exceptionFilter === tab.id
                      ? 'bg-white text-[#1D2D3E] shadow-xs'
                      : 'text-[#556B82] hover:text-[#1D2D3E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFBFD] border-b border-[#D9DFE6] text-[12px] font-semibold text-[#556B82]">
                  <th className="py-2.5 px-4">Exception Category</th>
                  <th className="py-2.5 px-4">Reference / Material</th>
                  <th className="py-2.5 px-4">Plant</th>
                  <th className="py-2.5 px-4">Detail & Impact</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4 text-right">Resolution Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F4] text-[13px]">
                {(exceptionFilter === 'all' || exceptionFilter === 'shortages') &&
                  shortages.map((s) => {
                    const mat = db.materials.find((m) => m.id === s.materialId);
                    return (
                      <tr key={`ex-mrp-${s.materialId}`} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4 font-medium text-[#1D2D3E]">MRP Stock Shortage</td>
                        <td className="py-2.5 px-4">
                          <span className="font-mono font-medium text-[#0070F2]">{s.materialId}</span>{' '}
                          <span className="text-[#556B82]">{mat?.description}</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono">{s.plantId}</td>
                        <td className="py-2.5 px-4 font-mono text-[12px] tabular-nums">
                          On-hand {s.onHandUnrestricted} + PO {s.openPoQty} vs Req {s.salesOrderDemand + s.pirDemand + s.safetyStock} (Short {s.shortageQty} {mat?.uom})
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone={statusTone(s.status)}>{s.status}</StatusLabel>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <FioriButton size="sm" variant="secondary" onClick={() => runMrpAutoPr(s.materialId)}>
                              <RefreshCw className="w-3 h-3" /> Auto-PR
                            </FioriButton>
                            <FioriButton size="sm" variant="ghost" onClick={() => navigateToTCode('MD04', s.materialId)}>
                              MD04 <ArrowUpRight className="w-3 h-3" />
                            </FioriButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                {(exceptionFilter === 'all' || exceptionFilter === 'shipments') &&
                  delayedShipments.map((sh) => (
                    <tr key={`ex-tm-${sh.id}`} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-medium text-[#1D2D3E]">Transit / Demurrage Risk</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-medium text-[#0070F2]">{sh.id}</span>{' '}
                        <span className="text-[#556B82]">{sh.carrierName}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono">{sh.originPlantId}</td>
                      <td className="py-2.5 px-4 text-[12.5px]">
                        {sh.destination} · TAT {sh.turnaroundHours}h · ETA {sh.eta}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone="negative">{sh.demurrageRisk}</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <FioriButton size="sm" variant="secondary" onClick={() => navigateToTCode('VT02N', sh.id)}>
                          Manage in VT02N <ArrowUpRight className="w-3 h-3" />
                        </FioriButton>
                      </td>
                    </tr>
                  ))}

                {(exceptionFilter === 'all' || exceptionFilter === 'invoices') &&
                  grPendingInvoice.map((po) => {
                    const item = po.items[0];
                    const pendingQty = item.receivedQty - item.invoicedQty;
                    return (
                      <tr key={`ex-gr-${po.id}`} className="hover:bg-[#F5F8FB]">
                        <td className="py-2.5 px-4 font-medium text-[#1D2D3E]">GR Pending Invoice</td>
                        <td className="py-2.5 px-4">
                          <span className="font-mono font-medium text-[#0070F2]">PO {po.id}</span>{' '}
                          <span className="text-[#556B82]">{item.materialId}</span>
                        </td>
                        <td className="py-2.5 px-4 font-mono">{po.plantId}</td>
                        <td className="py-2.5 px-4 font-mono text-[12px] tabular-nums">
                          {pendingQty} {item.uom} received via MIGO awaiting MIRO 3-way match
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusLabel tone="warning">Pending MIRO</StatusLabel>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <FioriButton size="sm" variant="secondary" onClick={() => navigateToTCode('MIRO', po.id)}>
                            Post MIRO <ArrowUpRight className="w-3 h-3" />
                          </FioriButton>
                        </td>
                      </tr>
                    );
                  })}

                {(exceptionFilter === 'all' || exceptionFilter === 'invoices') &&
                  blockedInvoices.map((inv) => (
                    <tr key={`ex-inv-${inv.id}`} className="hover:bg-[#F5F8FB]">
                      <td className="py-2.5 px-4 font-medium text-[#1D2D3E]">Blocked Supplier Invoice</td>
                      <td className="py-2.5 px-4">
                        <span className="font-mono font-medium text-[#0070F2]">INV {inv.id}</span>{' '}
                        <span className="text-[#556B82]">PO {inv.poId}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono">IN10</td>
                      <td className="py-2.5 px-4 text-[12.5px]">{inv.blockReason}</td>
                      <td className="py-2.5 px-4">
                        <StatusLabel tone="negative">Blocked</StatusLabel>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <FioriButton size="sm" variant="secondary" onClick={() => navigateToTCode('MRBR', inv.id)}>
                          Release MRBR <ArrowUpRight className="w-3 h-3" />
                        </FioriButton>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
