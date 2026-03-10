import React, { useState, useRef } from 'react';
import { Upload, Code, Folder, CheckCircle2, AlertCircle, FileText, FileArchive, X } from 'lucide-react';
import { FileData } from '../types';
import { processDroppedFiles } from '../utils/fileUtils';

interface CodeSectionProps {
  files: FileData[];
  setFiles: React.Dispatch<React.SetStateAction<FileData[]>>;
  onCheckCode: () => void;
  isChecking: boolean;
  ruleSummary: string | null;
  compact?: boolean;
}

const CodeSection: React.FC<CodeSectionProps> = ({ files, setFiles, onCheckCode, isChecking, ruleSummary, compact = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (newFilesList: FileList | null) => {
    if (newFilesList && newFilesList.length > 0) {
      const processed = await processDroppedFiles(newFilesList);
      setFiles(prev => {
        const combined = [...prev, ...processed];
        const unique = new Map(combined.map(f => [f.name, f]));
        return Array.from(unique.values());
      });
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (name: string) => {
    setFiles(prev => prev.filter(f => f.name !== name));
  };

  const FileIcon = ({ name }: { name: string }) => {
    if (name.endsWith('.html')) return <Code className="w-4 h-4 text-orange-500"/>;
    if (name.endsWith('.css')) return <Code className="w-4 h-4 text-blue-500"/>;
    if (name.endsWith('.js')) return <Code className="w-4 h-4 text-yellow-500"/>;
    if (name.endsWith('.zip')) return <FileArchive className="w-4 h-4 text-purple-500"/>;
    return <FileText className="w-4 h-4 text-gray-400"/>;
  };

  return (
    <div 
      className={`flex flex-col bg-white transition-colors duration-200 ${isDragging ? 'bg-blue-50 ring-2 ring-accent ring-inset' : ''} ${compact ? 'border-b border-gray-200 rounded-lg' : 'rounded-xl shadow-sm border border-gray-200'} overflow-hidden relative`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Header */}
      {!compact && (
          <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
            <h2 className="font-semibold text-gray-800 flex items-center gap-2">
              <Code className="w-5 h-5 text-accent" />
              コーディングデータ
            </h2>
            <span className="text-xs text-gray-500">{files.length} ファイル</span>
          </div>
      )}

      {/* Main Drop Area - Max height to prevent infinite growth but enough space */}
      <div className={`${compact ? 'p-3 max-h-40 overflow-y-auto custom-scrollbar' : 'p-6 max-h-[60vh] overflow-y-auto custom-scrollbar'}`}>
        {files.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-gray-400 space-y-6 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
            <div className="w-full max-w-sm text-center">
                 <div className="mb-4">
                    <Upload className={`mx-auto text-gray-300 ${isDragging ? 'text-accent animate-bounce' : ''}`} size={48} />
                 </div>
                 <p className="text-lg font-medium text-gray-600">ここにファイルをドロップ</p>
                 <p className="text-sm text-gray-400 mt-1">または</p>
            </div>

            <div className="flex gap-4">
                <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                >
                    ファイルを選択 (ZIP可)
                </button>
                <button 
                    onClick={() => folderInputRef.current?.click()}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                >
                    フォルダを選択
                </button>
            </div>
          </div>
        ) : (
            <div className="space-y-4">
                 <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {files.map((file) => (
                        <div key={file.name} className="relative group p-2 bg-gray-50 border border-gray-200 rounded-lg flex items-center gap-2 overflow-hidden hover:border-accent/50 transition-colors">
                            <div className="p-1.5 bg-white rounded-md shadow-sm shrink-0">
                                <FileIcon name={file.name} />
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                                <p className="text-xs font-medium text-gray-700 truncate" title={file.name}>{file.name}</p>
                                <p className="text-[10px] text-gray-400 truncate">{(file.size / 1024).toFixed(1)} KB</p>
                            </div>
                            <button 
                                onClick={(e) => { e.stopPropagation(); removeFile(file.name); }}
                                className="p-1 text-gray-400 hover:text-red-500 rounded-full hover:bg-white hover:shadow-sm transition-all"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ))}
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex flex-col items-center justify-center p-2 border-2 border-dashed border-gray-200 rounded-lg text-gray-400 hover:border-accent hover:text-accent transition-colors bg-gray-50/50 min-h-[50px]"
                    >
                        <Upload className="w-4 h-4 mb-1" />
                        <span className="text-[10px] font-medium">追加</span>
                    </button>
                 </div>
            </div>
        )}
      </div>
      
      {/* Hidden Inputs */}
      <input 
          ref={fileInputRef}
          type="file" 
          multiple 
          className="hidden" 
          accept=".html,.css,.js,.jsx,.ts,.tsx,.json,.txt,.md,.jpg,.jpeg,.png,.svg,.webp,.zip"
          onChange={(e) => handleFiles(e.target.files)} 
      />
      <input 
          ref={folderInputRef}
          type="file" 
          {...{webkitdirectory: "", directory: ""} as any} 
          multiple 
          className="hidden" 
          onChange={(e) => handleFiles(e.target.files)} 
      />

      {/* Footer / Action Area */}
      <div className={`border-t border-gray-100 bg-gray-50 shrink-0 ${compact ? 'p-2' : 'p-4'}`}>
        <button
          onClick={onCheckCode}
          disabled={files.length === 0 || isChecking}
          className={`w-full bg-accent hover:bg-blue-600 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:shadow-none disabled:cursor-not-allowed ${compact ? 'py-2 text-sm' : 'py-3'}`}
        >
          {isChecking ? (
             <span className="flex items-center gap-2">
                 <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                 チェック中...
             </span>
          ) : (
            <>
                <CheckCircle2 className={`w-5 h-5 ${compact ? 'w-4 h-4' : ''}`} />
                {compact ? '再チェック' : 'チェックする'}
            </>
          )}
        </button>
        {!compact && (
            <div className="mt-2 text-center">
                {ruleSummary ? (
                    <p className="text-[10px] text-green-600 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> 条件確認済み
                    </p>
                ) : (
                    <p className="text-[10px] text-gray-400">
                        一般的なベストプラクティスでチェック
                    </p>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default CodeSection;