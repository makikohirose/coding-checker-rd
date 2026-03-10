import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Info, FileCode, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { CheckResult, Issue } from '../types';

interface ReportProps {
  result: CheckResult;
}

const Report: React.FC<ReportProps> = ({ result }) => {
  const [activeTab, setActiveTab] = useState<'issues' | 'fixes'>('issues');
  const [expandedFile, setExpandedFile] = useState<string | null>(null);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  const toggleExpand = (filename: string) => {
    setExpandedFile(expandedFile === filename ? null : filename);
  };

  const handleCopy = (filename: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedFile(filename);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const severityIcon = (severity: string) => {
    switch (severity) {
      case 'error': return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-orange-400" />;
      default: return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const severityClass = (severity: string) => {
    switch (severity) {
        case 'error': return 'bg-red-50 text-red-700 border-red-100';
        case 'warning': return 'bg-orange-50 text-orange-700 border-orange-100';
        default: return 'bg-blue-50 text-blue-700 border-blue-100';
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="p-4 border-b border-gray-200 bg-white sticky top-0 z-10">
        <h2 className="text-lg font-bold text-gray-800 mb-2">チェックレポート</h2>
        <div className="bg-slate-50 p-3 rounded-md text-sm text-slate-700 border border-slate-200">
          {result.summary}
        </div>
        <div className="flex mt-4 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('issues')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'issues' 
                ? 'border-accent text-accent' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            指摘事項 ({result.issues.length})
          </button>
          <button
            onClick={() => setActiveTab('fixes')}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'fixes' 
                ? 'border-accent text-accent' 
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            修正ファイル ({result.fixedFiles.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
        {activeTab === 'issues' ? (
          <div className="space-y-3">
            {result.issues.length === 0 ? (
                <div className="text-center py-10 text-gray-500 flex flex-col items-center">
                    <CheckCircle className="w-12 h-12 text-green-500 mb-2"/>
                    <p>問題は見つかりませんでした。</p>
                </div>
            ) : (
                result.issues.map((issue, idx) => (
                <div key={idx} className={`p-3 rounded-lg border flex gap-3 ${severityClass(issue.severity)}`}>
                    <div className="mt-0.5">{severityIcon(issue.severity)}</div>
                    <div>
                    <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-xs uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/50 border border-white/20">
                            {issue.severity}
                        </span>
                        <span className="font-medium text-sm underline decoration-dotted" title="File">
                            {issue.file}
                        </span>
                        {issue.line && <span className="text-xs opacity-75">Line {issue.line}</span>}
                    </div>
                    <p className="text-sm leading-relaxed">{issue.message}</p>
                    </div>
                </div>
                ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {result.fixedFiles.length === 0 ? (
                <div className="text-center py-10 text-gray-500">自動修正案はありません。</div>
            ) : (
                result.fixedFiles.map((file) => (
                    <div key={file.filename} className="border border-gray-200 rounded-lg bg-white overflow-hidden shadow-sm">
                        <div 
                            className="p-3 bg-gray-50 flex items-center justify-between cursor-pointer hover:bg-gray-100 transition-colors"
                            onClick={() => toggleExpand(file.filename)}
                        >
                            <div className="flex items-center gap-2 font-medium text-gray-700">
                                <FileCode className="w-4 h-4 text-accent" />
                                {file.filename}
                            </div>
                            <div className="flex items-center gap-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleCopy(file.filename, file.content); }}
                                    className="p-1.5 text-gray-400 hover:text-accent rounded hover:bg-white"
                                    title="コードをコピー"
                                >
                                    {copiedFile === file.filename ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                </button>
                                {expandedFile === file.filename ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                            </div>
                        </div>
                        
                        {expandedFile === file.filename && (
                            <div className="border-t border-gray-200 bg-[#1e293b]">
                                <pre className="p-4 overflow-x-auto text-xs font-mono text-gray-200 leading-relaxed custom-scrollbar">
                                    <code>{file.content}</code>
                                </pre>
                            </div>
                        )}
                    </div>
                ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Report;