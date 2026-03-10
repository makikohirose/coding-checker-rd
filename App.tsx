import React, { useState } from 'react';
import { LayoutDashboard, FileCheck } from 'lucide-react';
import RuleSection from './components/RuleSection';
import CodeSection from './components/CodeSection';
import Report from './components/Report';
import { FileData, CheckResult } from './types';
import { checkCode } from './services/gemini';

function App() {
  const [ruleSummary, setRuleSummary] = useState<string | null>(null);
  const [codeFiles, setCodeFiles] = useState<FileData[]>([]);
  const [checkResult, setCheckResult] = useState<CheckResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const handleCheckCode = async () => {
    if (codeFiles.length === 0) return;
    setIsChecking(true);
    setCheckResult(null); 

    try {
      const summary = ruleSummary || ""; 
      const result = await checkCode(summary, codeFiles);
      setCheckResult(result);
    } catch (error) {
      console.error(error);
      alert("チェック中にエラーが発生しました。APIキーを確認して再度お試しください。");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header - Sticky */}
      <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between shrink-0 shadow-sm z-30 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="bg-accent/10 p-2 rounded-lg">
            <FileCheck className="w-6 h-6 text-accent" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">コーディングチェッカーRD</h1>
            <p className="text-xs text-slate-500 font-medium">納品前品質管理システム</p>
          </div>
        </div>
        <div className="text-xs text-gray-400 flex items-center gap-1">
          <LayoutDashboard className="w-3 h-3" /> ダッシュボード
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1920px] mx-auto items-start">
          
          {/* Left Column: Rules - Sticky on Desktop */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 z-20">
             <RuleSection onRulesConfirmed={setRuleSummary} />
          </div>

          {/* Right Column: Code Upload & Report - Flows naturally */}
          <div className="lg:col-span-7 flex flex-col gap-6">
             {/* Upload Section */}
             <div className="w-full">
                 <CodeSection 
                    files={codeFiles} 
                    setFiles={setCodeFiles} 
                    onCheckCode={handleCheckCode}
                    isChecking={isChecking}
                    ruleSummary={ruleSummary}
                    compact={!!checkResult}
                />
             </div>

             {/* Report Section - Only shows when result exists */}
             {checkResult && (
                 <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                     {/* Report needs a fixed height container if we want internal scrolling for the report list, 
                         OR we let it be auto height. Let's give it a max-height to keep it manageable but allow window scroll. */}
                     <div className="h-[600px] lg:h-[800px] flex flex-col">
                        <Report result={checkResult} />
                     </div>
                 </div>
             )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;