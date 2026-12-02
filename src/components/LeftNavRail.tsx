import React from 'react';
import {
  Activity,
  Boxes,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  GitBranch,
  ShoppingCart,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useSap } from '../context/SapContext';
import { SapModuleId } from '../types/sap';

interface NavGroup {
  groupTitle: string;
  items: Array<{
    module: SapModuleId;
    subView: string;
    label: string;
    tcode: string;
    icon: React.FC<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupTitle: 'Analytics & Oversight',
    items: [
      { module: 'control-tower', subView: 'overview', label: 'SCM Control Tower', tcode: 'SCM01', icon: Activity },
      { module: 'document-flow', subView: 'flow', label: 'Document Flow', tcode: 'VBFA', icon: GitBranch },
    ],
  },
  {
    groupTitle: 'Master Data',
    items: [
      { module: 'master-data', subView: 'materials', label: 'Material Master', tcode: 'MM60', icon: Database },
      { module: 'master-data', subView: 'vendors', label: 'Vendor / BP Master', tcode: 'MKVZ', icon: Database },
      { module: 'master-data', subView: 'customers', label: 'Customer Master', tcode: 'XD01', icon: Database },
      { module: 'master-data', subView: 'org', label: 'Org & Network', tcode: 'OX10', icon: Database },
    ],
  },
  {
    groupTitle: 'Materials Mgmt (P2P)',
    items: [
      { module: 'procurement', subView: 'pr', label: 'Purchase Requisitions', tcode: 'ME5A', icon: ShoppingCart },
      { module: 'procurement', subView: 'rfq', label: 'RFQs & Quotations', tcode: 'ME41', icon: ShoppingCart },
      { module: 'procurement', subView: 'contracts', label: 'Outline Contracts', tcode: 'ME31K', icon: ShoppingCart },
      { module: 'procurement', subView: 'po', label: 'Purchase Orders', tcode: 'ME2N', icon: ShoppingCart },
      { module: 'procurement', subView: 'migo', label: 'Goods Receipt (GR)', tcode: 'MIGO', icon: ShoppingCart },
      { module: 'procurement', subView: 'invoice', label: 'Invoice Verification', tcode: 'MIRO', icon: ShoppingCart },
    ],
  },
  {
    groupTitle: 'Inventory & Warehouse',
    items: [
      { module: 'inventory', subView: 'stock', label: 'Stock Overview', tcode: 'MMBE', icon: Boxes },
      { module: 'inventory', subView: 'movements', label: 'Goods Movements', tcode: 'MB1B', icon: Warehouse },
      { module: 'inventory', subView: 'matdocs', label: 'Material Docs', tcode: 'MB51', icon: Warehouse },
      { module: 'inventory', subView: 'physinv', label: 'Physical Inventory', tcode: 'MI01', icon: Warehouse },
      { module: 'inventory', subView: 'wm', label: 'Warehouse & Bins', tcode: 'LX02', icon: Warehouse },
    ],
  },
  {
    groupTitle: 'Sales & Dist. (O2C)',
    items: [
      { module: 'sales', subView: 'orders', label: 'Sales Orders', tcode: 'VA05', icon: FileSpreadsheet },
      { module: 'sales', subView: 'atp', label: 'ATP Availability', tcode: 'CO09', icon: FileSpreadsheet },
      { module: 'sales', subView: 'deliveries', label: 'Outbound Deliveries', tcode: 'VL06O', icon: FileSpreadsheet },
      { module: 'sales', subView: 'billing', label: 'Customer Billing', tcode: 'VF04', icon: FileSpreadsheet },
    ],
  },
  {
    groupTitle: 'Transportation & Planning',
    items: [
      { module: 'transportation', subView: 'shipments', label: 'Shipments & Transit', tcode: 'VT11', icon: Truck },
      { module: 'mrp', subView: 'pir', label: 'Demand PIRs', tcode: 'MD61', icon: Activity },
      { module: 'mrp', subView: 'mrp-run', label: 'MRP Run Engine', tcode: 'MD01', icon: Activity },
      { module: 'mrp', subView: 'md04', label: 'Stock / Req. List', tcode: 'MD04', icon: Activity },
    ],
  },
  {
    groupTitle: 'Quality & Compliance',
    items: [
      { module: 'quality', subView: 'lots', label: 'Inspection Lots', tcode: 'QA32', icon: ClipboardCheck },
      { module: 'quality', subView: 'results', label: 'Results & Gates', tcode: 'QE51N', icon: ClipboardCheck },
    ],
  },
];

export const LeftNavRail: React.FC<{
  collapsed: boolean;
}> = ({ collapsed }) => {
  const { activeModule, activeSubView, navigateToTCode } = useSap();

  return (
    <aside
      className={`bg-white border-r border-[#D9DFE6] shrink-0 overflow-y-auto transition-all duration-150 ${
        collapsed ? 'w-14' : 'w-64'
      }`}
    >
      <nav className="py-2.5" aria-label="SAP Logistics Modules">
        {NAV_GROUPS.map((group) => (
          <div key={group.groupTitle} className="mb-3">
            {!collapsed && (
              <div className="px-3.5 py-1 text-[11px] font-semibold text-[#556B82] tracking-tight">
                {group.groupTitle}
              </div>
            )}
            <div className="space-y-0.5 px-1.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.module && activeSubView === item.subView;
                return (
                  <button
                    key={`${item.module}-${item.subView}`}
                    type="button"
                    onClick={() => navigateToTCode(item.tcode)}
                    title={`${item.label} (${item.tcode})`}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-left text-[12.5px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#EBF5FF] text-[#0057C2] font-semibold'
                        : 'text-[#354A5F] hover:bg-[#F4F6F8] hover:text-[#1D2D3E]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0070F2]' : 'text-[#556B82]'}`} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!collapsed && (
                      <span
                        className={`font-mono text-[10.5px] px-1.5 py-0.5 rounded border shrink-0 ${
                          isActive
                            ? 'bg-white border-[#B8D9FC] text-[#0070F2]'
                            : 'bg-[#F6F8FA] border-[#E1E6EC] text-[#556B82]'
                        }`}
                      >
                        {item.tcode}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
};
