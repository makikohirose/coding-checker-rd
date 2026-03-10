import React, { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, Loader2, Smartphone } from 'lucide-react';
import { FileData } from '../types';
import { processDroppedFiles } from '../utils/fileUtils';
import { summarizeRules } from '../services/gemini';

interface RuleSectionProps {
  onRulesConfirmed: (summary: string) => void;
}

const RuleSection: React.FC<RuleSectionProps> = ({ onRulesConfirmed }) => {
  const [manualText, setManualText] = useState('');
  const [ruleFiles, setRuleFiles] = useState<FileData[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [generatedSummary, setGeneratedSummary] = useState<string | null>(null);
  const [isMobileFixedBg, setIsMobileFixedBg] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = await processDroppedFiles(e.target.files);
      setRuleFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (name: string) => {
    setRuleFiles(prev => prev.filter(f => f.name !== name));
  };

  const handleConfirm = async () => {
    let extraContext = manualText;
    
    // Append the checkbox rule if selected
    if (isMobileFixedBg) {
        const mobileRule = "\n\n【重要・サイト仕様】\nこのプロジェクトは「スマートフォン専用デザイン（SPワンソース）」です。\nPC閲覧時にはコンテンツ幅が固定（例: max-width: 375px〜500px等）され、その外側には背景画像または固定色が適用される仕様です。\nしたがって、レスポンシブチェックにおいて「PC全幅表示になっていない」「画面幅いっぱいに広がっていない」ことはエラーではなく正しい仕様として扱ってください。";
        extraContext += mobileRule;
    }

    if (!extraContext && ruleFiles.length === 0) {
      // Empty rules = standard check
      onRulesConfirmed("");
      setGeneratedSummary("特定のルールは指定されていません。一般的なベストプラクティスが適用されます。");
      return;
    }

    setIsProcessing(true);
    try {
      const summary = await summarizeRules(extraContext, ruleFiles);
      setGeneratedSummary(summary);
      onRulesConfirmed(summary);
    } catch (error) {
      console.error(error);
      alert("ルールの解析に失敗しました。もう一度お試しください。");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden max-h-[calc(100vh-8rem)]">
      <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center shrink-0">
        <h2 className="font-semibold text-gray-800 flex items-center gap-2">
          <FileText className="w-5 h-5 text-accent" />
          事前情報・ルール
        </h2>
        {generatedSummary && <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3"/> ルール適用中</span>}
      </div>

      <div className="overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {/* File Drop Area */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">ルール定義書 (PDF/テキスト)</label>
          <div className="relative group">
            <input
              type="file"
              multiple
              accept=".txt,.md,.pdf"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:bg-gray-50 transition-colors group-hover:border-accent">
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">ここにPDFやテキストをドロップ</p>
            </div>
          </div>
          
          {ruleFiles.length > 0 && (
            <ul className="space-y-1 mt-2">
              {ruleFiles.map((f, idx) => (
                <li key={idx} className="flex items-center justify-between text-xs bg-gray-100 p-2 rounded">
                  <span className="truncate max-w-[200px]">{f.name}</span>
                  <button onClick={() => removeFile(f.name)} className="text-gray-400 hover:text-red-500"><X className="w-3 h-3" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Configuration Checkboxes */}
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
           <label className="text-sm font-medium text-gray-700 block mb-2">サイト構成オプション</label>
           <div className="flex items-start gap-3">
              <div className="flex h-5 items-center">
                <input
                  id="mobile-fixed"
                  type="checkbox"
                  checked={isMobileFixedBg}
                  onChange={(e) => setIsMobileFixedBg(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-accent focus:ring-accent"
                />
              </div>
              <label htmlFor="mobile-fixed" className="text-sm text-gray-600 cursor-pointer select-none">
                <span className="font-semibold text-gray-800 flex items-center gap-1">
                   <Smartphone className="w-4 h-4" />
                   スマホ向けデザイン（PC閲覧時固定背景あり）
                </span>
                <span className="block text-xs mt-1 text-gray-500">
                   チェックを入れると、PC表示でのコンテンツ幅固定や余白をエラーとして扱わず、仕様として認識します。
                </span>
              </label>
            </div>
        </div>

        {/* Manual Input */}
        <div className="space-y-2 flex-1 flex flex-col">
          <label className="text-sm font-medium text-gray-700">その他 手動入力</label>
          <textarea
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="例: BEM記法を使用すること、画像はwebp形式にすること、h1は32px..."
            className="w-full h-40 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent resize-none text-sm"
          />
        </div>

        {/* Summary Display */}
        {generatedSummary && (
          <div className="bg-blue-50 border border-blue-100 p-4 rounded-lg">
            <h3 className="text-xs font-bold text-blue-800 uppercase mb-2">ルール概要</h3>
            <div className="prose prose-sm max-w-none text-blue-900 text-xs whitespace-pre-wrap">
              {generatedSummary}
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-gray-100 bg-gray-50 shrink-0">
        <button
          onClick={handleConfirm}
          disabled={isProcessing}
          className="w-full py-2.5 px-4 bg-secondary hover:bg-slate-800 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> 解析中...
            </>
          ) : (
            '条件を確認する'
          )}
        </button>
      </div>
    </div>
  );
};

export default RuleSection;