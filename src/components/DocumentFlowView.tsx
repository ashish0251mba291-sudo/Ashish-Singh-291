import React, { useMemo, useState } from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';
import { useSap } from '../context/SapContext';
import { FioriButton, FioriObjectHeader, StatusLabel, TCodeBadge, statusTone } from './SapPrimitives';

interface FlowNode {
  stage: string;
  tcode: string;
  docId: string;
  summary: string;
  status: string;
  jumpTcode: string;
}

export const DocumentFlowView: React.FC = () => {
  const { db, selectedDocId, navigateToTCode } = useSap();
  const [chainType, setChainType] = useState<'p2p' | 'o2c'>(() => {
    if (
      selectedDocId &&
      (db.salesOrders.some((s) => s.id === selectedDocId) ||
        db.outboundDeliveries.some((d) => d.id === selectedDocId) ||
        db.billingDocuments.some((b) => b.id === selectedDocId))
    ) {
      return 'o2c';
    }
    return 'p2p';
  });

  const [selectedAnchor, setSelectedAnchor] = useState<string>(() => {
    if (selectedDocId) return selectedDocId;
    return db.purchaseOrders[0]?.id ?? db.salesOrders[0]?.id ?? '';
  });

  // Build P2P tree nodes from PR -> PO -> MIGO -> QM -> MIRO
  const p2pChain: FlowNode[] = useMemo(() => {
    const po =
      db.purchaseOrders.find((p) => p.id === selectedAnchor || p.linkedPrId === selectedAnchor) ??
      db.purchaseOrders[0];
    if (!po) return [];
    const nodes: FlowNode[] = [];

    if (po.linkedPrId) {
      const pr = db.purchaseRequisitions.find((r) => r.id === po.linkedPrId);
      if (pr) {
        nodes.push({
          stage: 'Purchase Requisition',
          tcode: 'ME51N',
          docId: pr.id,
          summary: `${pr.materialId} · ${pr.qty} ${pr.uom} (${pr.source})`,
          status: pr.status,
          jumpTcode: 'ME5A',
        });
      }
    }
    if (po.linkedContractId) {
      nodes.push({
        stage: 'Outline Contract',
        tcode: 'ME31K',
        docId: po.linkedContractId,
        summary: `Long-term supplier price agreement`,
        status: 'Active',
        jumpTcode: 'ME31K',
      });
    }

    const item = po.items[0];
    nodes.push({
      stage: 'Purchase Order',
      tcode: 'ME21N',
      docId: po.id,
      summary: `${item.materialId} · Ord ${item.qty} / Recv ${item.receivedQty} ${item.uom}`,
      status: po.status,
      jumpTcode: 'ME23N',
    });

    const grDocs = db.materialDocuments.filter((d) => d.referenceDocId === po.id && d.movementType === '101');
    for (const gr of grDocs) {
      nodes.push({
        stage: 'Goods Receipt (101)',
        tcode: 'MIGO',
        docId: gr.id,
        summary: `${gr.qty} ${gr.uom} -> ${gr.stockTarget} (${gr.plantId}/${gr.slocId})`,
        status: 'Posted',
        jumpTcode: 'MB51',
      });

      const lot = db.inspectionLots.find((l) => l.referenceDocId === gr.id);
      if (lot) {
        nodes.push({
          stage: 'QM Inspection Lot',
          tcode: 'QA32',
          docId: lot.id,
          summary: `${lot.qty} ${lot.uom} · ${lot.usageDecision ?? 'Awaiting Usage Decision'}`,
          status: lot.status,
          jumpTcode: 'QA32',
        });
      }
    }

    const invs = db.vendorInvoices.filter((i) => i.poId === po.id);
    for (const inv of invs) {
      nodes.push({
        stage: 'Logistics Invoice (3-Way)',
        tcode: 'MIRO',
        docId: inv.id,
        summary: `₹${inv.invoiceAmountInr.toLocaleString('en-IN')} (Var: ₹${inv.varianceInr.toLocaleString('en-IN')})`,
        status: inv.status,
        jumpTcode: inv.status.includes('Blocked') ? 'MRBR' : 'MIR4',
      });
    }

    return nodes;
  }, [db, selectedAnchor]);

  // Build O2C tree nodes from VA01 -> VL01N -> MIGO 601 -> VT01N -> VF01
  const o2cChain: FlowNode[] = useMemo(() => {
    const so =
      db.salesOrders.find((s) => s.id === selectedAnchor) ??
      db.salesOrders.find((s) =>
        db.outboundDeliveries.some((d) => d.id === selectedAnchor && d.salesOrderId === s.id)
      ) ??
      db.salesOrders[0];
    if (!so) return [];
    const nodes: FlowNode[] = [];
    const item = so.items[0];
    const cust = db.customers.find((c) => c.id === so.customerId);

    nodes.push({
      stage: 'Sales Order & ATP',
      tcode: 'VA01',
      docId: so.id,
      summary: `${cust?.name ?? so.customerId} · ${item.materialId} (${item.qty} ${item.uom})`,
      status: so.status,
      jumpTcode: 'VA05',
    });

    const dlvs = db.outboundDeliveries.filter((d) => d.salesOrderId === so.id);
    for (const dlv of dlvs) {
      nodes.push({
        stage: 'Outbound Delivery',
        tcode: 'VL01N',
        docId: dlv.id,
        summary: `Pick: ${dlv.picked ? 'Yes' : 'No'} · Pack: ${dlv.packed ? 'Yes' : 'No'} · Safety: ${dlv.complianceChecked ? 'Yes' : 'No'}`,
        status: dlv.pgiPosted ? 'PGI Posted' : 'Pending PGI',
        jumpTcode: 'VL02N',
      });

      if (dlv.linkedMatDocId) {
        nodes.push({
          stage: 'Post Goods Issue (601)',
          tcode: 'VL02N',
          docId: dlv.linkedMatDocId,
          summary: `Stock decremented in ${dlv.plantId}/${dlv.slocId}`,
          status: 'Posted',
          jumpTcode: 'MB51',
        });
      }

      if (dlv.linkedShipmentId) {
        const shp = db.shipments.find((s) => s.id === dlv.linkedShipmentId);
        if (shp) {
          nodes.push({
            stage: 'Shipment & Transit',
            tcode: 'VT01N',
            docId: shp.id,
            summary: `${shp.carrierName} (${shp.vehicleNumber}) · ${shp.distanceKm} km`,
            status: shp.milestone,
            jumpTcode: 'VT11',
          });
        }
      }

      if (dlv.linkedBillingId) {
        const bill = db.billingDocuments.find((b) => b.id === dlv.linkedBillingId);
        if (bill) {
          nodes.push({
            stage: 'Customer GST Invoice',
            tcode: 'VF01',
            docId: bill.id,
            summary: `Total ₹${bill.totalAmountInr.toLocaleString('en-IN')} (incl. 18% GST)`,
            status: bill.status,
            jumpTcode: 'VF04',
          });
        }
      }
    }

    return nodes;
  }, [db, selectedAnchor]);

  const activeNodes = chainType === 'p2p' ? p2pChain : o2cChain;

  return (
    <div className="min-h-full">
      <FioriObjectHeader
        tcode="VBFA"
        title="Visual Document Flow Explorer"
        subtitle="Trace complete upstream and downstream SAP document genealogy across Procure-to-Pay (ME51N → ME21N → MIGO → MIRO) and Order-to-Cash (VA01 → VL01N → VT01N → VF01)"
      />

      <div className="p-6 max-w-[1600px] mx-auto space-y-5">
        {/* Chain Selector */}
        <div className="bg-white border border-[#D9DFE6] rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 bg-[#F1F4F8] p-1 rounded">
            <button
              type="button"
              onClick={() => {
                setChainType('p2p');
                setSelectedAnchor(db.purchaseOrders[0]?.id ?? '');
              }}
              className={`px-3 py-1.5 text-[12.5px] font-medium rounded cursor-pointer ${
                chainType === 'p2p' ? 'bg-white text-[#1D2D3E] shadow-xs' : 'text-[#556B82]'
              }`}
            >
              Procure-to-Pay Chain (P2P)
            </button>
            <button
              type="button"
              onClick={() => {
                setChainType('o2c');
                setSelectedAnchor(db.salesOrders[0]?.id ?? '');
              }}
              className={`px-3 py-1.5 text-[12.5px] font-medium rounded cursor-pointer ${
                chainType === 'o2c' ? 'bg-white text-[#1D2D3E] shadow-xs' : 'text-[#556B82]'
              }`}
            >
              Order-to-Cash Chain (O2C)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[12.5px] text-[#556B82]">Inspect Document Chain:</span>
            {chainType === 'p2p' ? (
              <select
                value={selectedAnchor}
                onChange={(e) => setSelectedAnchor(e.target.value)}
                className="px-3 py-1.5 border border-[#C6CFD8] rounded font-mono text-[13px]"
              >
                {db.purchaseOrders.map((po) => (
                  <option key={po.id} value={po.id}>
                    PO {po.id} ({po.items[0]?.materialId} — {po.status})
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedAnchor}
                onChange={(e) => setSelectedAnchor(e.target.value)}
                className="px-3 py-1.5 border border-[#C6CFD8] rounded font-mono text-[13px]"
              >
                {db.salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    SO {so.id} ({so.items[0]?.materialId} — {so.status})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Visual Flow Graph */}
        <div className="bg-white border border-[#D9DFE6] rounded-md p-6">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1D2D3E] pb-4 border-b border-[#EEF1F4]">
            <GitBranch className="w-4 h-4 text-[#0070F2]" />
            <span>End-to-End Linked Document Genealogy</span>
          </div>

          <div className="mt-6 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 overflow-x-auto pb-2">
            {activeNodes.map((node, idx) => (
              <React.Fragment key={`${node.tcode}-${node.docId}-${idx}`}>
                <div className="min-w-[230px] flex-1 border border-[#D9DFE6] hover:border-[#0070F2] rounded-md p-4 bg-[#FAFBFD] flex flex-col justify-between gap-3 transition-colors">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[#556B82]">{node.stage}</span>
                      <TCodeBadge code={node.tcode} onClick={() => navigateToTCode(node.jumpTcode, node.docId)} />
                    </div>
                    <div className="mt-2 font-mono text-[16px] font-semibold text-[#0070F2]">
                      {node.docId}
                    </div>
                    <div className="mt-1 text-[12px] text-[#354A5F]">{node.summary}</div>
                  </div>
                  <div className="pt-2 border-t border-[#E3E8EE] flex items-center justify-between">
                    <StatusLabel tone={statusTone(node.status)}>{node.status}</StatusLabel>
                    <FioriButton
                      size="sm"
                      variant="ghost"
                      onClick={() => navigateToTCode(node.jumpTcode, node.docId)}
                    >
                      Open {node.jumpTcode}
                    </FioriButton>
                  </div>
                </div>
                {idx < activeNodes.length - 1 && (
                  <div className="flex items-center justify-center shrink-0 text-[#8EA4BA]">
                    <ArrowRight className="w-5 h-5 rotate-90 lg:rotate-0" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
