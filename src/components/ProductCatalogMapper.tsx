import React from 'react';
import { CatalogItem } from '../types';
import { Layers, FileSpreadsheet, CheckSquare, Square, RefreshCw, AlertCircle, BookmarkCheck, Trash2, CheckCircle2 } from 'lucide-react';

export interface ProductBlock {
  id: string;
  category: string;
  model: string;
  rowCount: number;
  rowIds: string[];
}

interface ProductCatalogMapperProps {
  blocks: ProductBlock[];
  catalogs: CatalogItem[];
  mapping: Record<string, string[]>;
  onMappingChange: (newMapping: Record<string, string[]>) => void;
  onAutoMatch: () => void;
  onAutoMatchAI: () => void;
  isAutoMatchingAI: boolean;
  onDeleteBlock?: (rowIds: string[]) => void;
  isBlockChecked?: (block: ProductBlock) => boolean;
  onRecheckBlock?: (rowIds: string[]) => void;
  allowRecheck: boolean;
  onAllowRecheckChange: (val: boolean) => void;
}

export const ProductCatalogMapper: React.FC<ProductCatalogMapperProps> = React.memo(({
  blocks,
  catalogs,
  mapping,
  onMappingChange,
  onAutoMatch,
  onAutoMatchAI,
  isAutoMatchingAI,
  onDeleteBlock,
  isBlockChecked,
  onRecheckBlock,
  allowRecheck,
  onAllowRecheckChange,
}) => {
  const handleToggleCatalogForProduct = (productKey: string, catalogId: string) => {
    const currentMapped = mapping[productKey] || [];
    let newMapped: string[];
    
    if (currentMapped.includes(catalogId)) {
      newMapped = currentMapped.filter(id => id !== catalogId);
    } else {
      newMapped = [...currentMapped, catalogId];
    }
    
    onMappingChange({
      ...mapping,
      [productKey]: newMapped,
    });
  };

  const getProductKey = (block: ProductBlock) => {
    return `${block.category || 'Sản phẩm không rõ nhóm'}||${block.model || 'Mã mặc định'}`;
  };

  return (
    <div className="bg-white rounded-md border border-slate-200 p-4 shadow-sm font-sans mb-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
        <div>
          <h2 className="text-sm font-bold text-slate-950 flex items-center gap-2">
            <span className="p-1 bg-amber-50 text-amber-600 rounded">
              <Layers className="w-4 h-4" />
            </span>
            <span>Bước 2: Phân nhóm Hạng mục & Gán Catalogue đích đối soát ({blocks.length})</span>
          </h2>
          <p className="text-[11px] text-slate-500 leading-relaxed max-w-3xl mt-0.5">
            Thay vì nén gộp chung toàn bộ tài liệu (gây lãng phí VRAM & AI dễ ảo giác nhầm lẫn thông số), hệ thống tự động bóc tách các hạng mục độc lập có trong file thầu. Bạn hãy chỉ định Catalogue thầu tương ứng cho từng sản phẩm dưới đây.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 select-none cursor-pointer bg-slate-50 px-2 py-1.5 rounded border border-slate-200 hover:bg-slate-100 transition-colors">
            <input
              type="checkbox"
              checked={allowRecheck}
              onChange={(e) => onAllowRecheckChange(e.target.checked)}
              className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
            />
            <span className="font-semibold text-slate-700">Cho phép đối chiếu lại các mục đã duyệt</span>
          </label>

          <button
            onClick={onAutoMatch}
            disabled={blocks.length === 0 || catalogs.length === 0 || isAutoMatchingAI}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Tự động so khớp nhanh Catalogue có tên chứa từ khóa hoặc Model thiết bị"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Ghép nhanh (Tên/Mã)</span>
          </button>

          <button
            onClick={onAutoMatchAI}
            disabled={blocks.length === 0 || catalogs.length === 0 || isAutoMatchingAI}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 border border-blue-700 px-3 py-1.5 rounded shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            title="Sử dụng Gemini AI phân tích ngữ nghĩa, hãng sản xuất để gán catalogue phù hợp nhất"
          >
            {isAutoMatchingAI ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>AI đang phân đoạn và kết nối...</span>
              </>
            ) : (
              <>
                <span>✨ AI So khớp thông minh</span>
              </>
            )}
          </button>
        </div>
      </div>

      {blocks.length === 0 ? (
        <div className="bg-slate-50 rounded border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
          <FileSpreadsheet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-600">Lưới thông số trống</p>
          <p className="text-[10px] text-slate-400 mt-1 max-w-md mx-auto">
            Vui lòng nạp file Tuyên bố đáp ứng (Excel) ở Bước 3. Hệ thống sẽ tự động bóc tách danh mục hàng hóa của bạn ra đây để gán tương ứng!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
          {blocks.map((block) => {
            const key = getProductKey(block);
            const rawMappedIds = mapping[key] || [];
            const mappedCatalogIds = rawMappedIds.filter(catId => catalogs.some(c => c.id === catId));
            const isUnmapped = mappedCatalogIds.length === 0;
            const hasBeenChecked = isBlockChecked ? isBlockChecked(block) : false;

            return (
              <div
                key={block.id}
                className={`p-3 rounded border transition-all flex flex-col ${
                  isUnmapped
                    ? 'border-amber-200 bg-amber-50/10'
                    : hasBeenChecked
                    ? 'border-blue-200 bg-blue-50/5 shadow-xs'
                    : 'border-slate-200 bg-slate-50/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <span className="inline-block bg-slate-100 text-slate-700 font-mono text-[9px] font-bold px-1.5 py-0.2 rounded mb-1">
                      {block.rowCount} dòng thông số thầu
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 truncate">
                      {block.category || 'Sản phẩm chưa rõ nhóm'}
                    </h4>
                    <p className="text-[10px] font-mono text-slate-500 truncate" title={block.model}>
                      Model chào: <strong className="text-slate-700">{block.model || 'N/A'}</strong>
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5">
                    {hasBeenChecked && (
                      <div className="flex items-center gap-1">
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded shadow-2xs">
                          <CheckCircle2 className="w-2.5 h-2.5 text-blue-500" />
                          <span>Đã đối chiếu</span>
                        </span>
                        {onRecheckBlock && (
                          <button
                            onClick={() => onRecheckBlock(block.rowIds)}
                            className="inline-flex items-center gap-1 text-[9.5px] font-bold text-blue-750 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-250 hover:border-blue-750 px-2 py-0.5 rounded transition-all cursor-pointer shadow-3xs"
                            title="Xóa kết quả cũ và chạy AI đối chiếu lại riêng cho hạng mục này"
                          >
                            <RefreshCw className="w-2.5 h-2.5 animate-spin-slow" />
                            <span>Đối chiếu lại</span>
                          </button>
                        )}
                      </div>
                    )}

                    {isUnmapped ? (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                        <AlertCircle className="w-2.5 h-2.5" />
                        <span>Chưa gán</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                        <BookmarkCheck className="w-2.5 h-2.5" />
                        <span>Đã gán ({mappedCatalogIds.length})</span>
                      </span>
                    )}

                    {onDeleteBlock && (
                      <button
                        onClick={() => {
                          onDeleteBlock(block.rowIds);
                        }}
                        className="p-1 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded transition-colors cursor-pointer"
                        title="Xóa mã hàng hóa/hạng mục thầu này khỏi bảng"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {catalogs.length === 0 ? (
                  <div className="mt-auto text-[10px] text-slate-400 italic bg-amber-50/30 p-1.5 rounded border border-amber-100/50">
                    Chưa có tài liệu catalogue nào! Hãy nạp tài liệu thầu ở khu vực "Tài liệu Catalogue" bên cạnh.
                  </div>
                ) : (
                  <div className="mt-2 space-y-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Chọn Catalogue đối soát tương ứng:
                    </span>
                    <div className="grid grid-cols-1 gap-1 max-h-[80px] overflow-y-auto custom-scrollbar p-0.5">
                      {catalogs.map(cat => {
                        const isChecked = mappedCatalogIds.includes(cat.id);
                        return (
                          <button
                            key={cat.id}
                            id={`map-btn-${block.id}-${cat.id}`}
                            onClick={() => handleToggleCatalogForProduct(key, cat.id)}
                            className={`flex items-center gap-1.5 text-left text-[10.5px] p-1 rounded transition-colors w-full ${
                              isChecked
                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                : 'hover:bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isChecked ? (
                              <CheckSquare className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-slate-350 shrink-0" />
                            )}
                            <span className="truncate">{cat.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});