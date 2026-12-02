import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ControlTowerView } from './components/ControlTowerView';
import { DocumentFlowView } from './components/DocumentFlowView';
import { InventoryWarehouseView } from './components/InventoryWarehouseView';
import { LeftNavRail } from './components/LeftNavRail';
import { MasterDataView } from './components/MasterDataView';
import { MrpPlanningView } from './components/MrpPlanningView';
import { ProcurementView } from './components/ProcurementView';
import { QualityManagementView } from './components/QualityManagementView';
import { SalesDistributionView } from './components/SalesDistributionView';
import { ShellBar } from './components/ShellBar';
import { TCodeDirectoryDrawer } from './components/TCodeDirectoryDrawer';
import { TransportationView } from './components/TransportationView';
import { SapProvider, useSap } from './context/SapContext';

const WorkspaceShell: React.FC = () => {
  const { activeModule, statusMessage, clearStatusMessage } = useSap();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!statusMessage) return;
    const t = setTimeout(() => clearStatusMessage(), 5000);
    return () => clearTimeout(t);
  }, [statusMessage, clearStatusMessage]);

  const renderModule = () => {
    switch (activeModule) {
      case 'control-tower':
        return <ControlTowerView />;
      case 'master-data':
        return <MasterDataView />;
      case 'procurement':
        return <ProcurementView />;
      case 'inventory':
        return <InventoryWarehouseView />;
      case 'sales':
        return <SalesDistributionView />;
      case 'transportation':
        return <TransportationView />;
      case 'mrp':
        return <MrpPlanningView />;
      case 'quality':
        return <QualityManagementView />;
      case 'document-flow':
        return <DocumentFlowView />;
      default:
        return <ControlTowerView />;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F5F6F7] text-[#1D2D3E]">
      <ShellBar onToggleSidebar={() => setSidebarCollapsed((c) => !c)} />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftNavRail collapsed={sidebarCollapsed} />
        <main className="flex-1 overflow-y-auto min-w-0 relative">{renderModule()}</main>
      </div>

      {/* SAP S/4HANA Message Strip Toast */}
      {statusMessage && (
        <div
          role="status"
          className={`fixed bottom-4 right-4 z-50 max-w-md border rounded-md shadow-lg px-3.5 py-2.5 flex items-center gap-2.5 text-[12.5px] ${
            statusMessage.type === 'success'
              ? 'bg-[#F1FDF6] border-[#BCE3CB] text-[#107E3E]'
              : statusMessage.type === 'error'
              ? 'bg-[#FFF0F0] border-[#F5BDBD] text-[#BB0000]'
              : statusMessage.type === 'warning'
              ? 'bg-[#FFF8ED] border-[#F6D5A9] text-[#B35900]'
              : 'bg-[#EBF5FF] border-[#B8D9FC] text-[#0057C2]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : statusMessage.type === 'error' || statusMessage.type === 'warning' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Info className="w-4 h-4 shrink-0" />
          )}
          <span className="font-medium flex-1">{statusMessage.text}</span>
          <button
            type="button"
            onClick={clearStatusMessage}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <TCodeDirectoryDrawer />
    </div>
  );
};

export default function App() {
  return (
    <SapProvider>
      <WorkspaceShell />
    </SapProvider>
  );
}
