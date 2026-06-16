import React, { useRef, useState } from 'react';
import { FileText, Trash2, Plus, Upload, FileUp, Sparkles, Edit3, Loader2, Scan } from 'lucide-react';
import { CatalogItem } from '../types';

// Helper to inject PDF.js dynamically from unpkg or cdnjs
const loadPdfJS = () => {
  return new Promise<any>((resolve, reject) => {
    if ((window as any).pdfjsLib) {
      resolve((window as any).pdfjsLib);
      return;
    }
    
    const existingScript = document.getElementById('pdfjs-library-script');
    if (existingScript) {
      const checkInterval = setInterval(() => {
        if ((window as any).pdfjsLib) {
          clearInterval(checkInterval);
          resolve((window as any).pdfjsLib);
        }
      }, 100);
      return;
    }

    const script = document.createElement('script');
    script.id = 'pdfjs-library-script';
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      const pdfjsLib = (window as any).pdfjsLib;
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(pdfjsLib);
    };
    script.onerror = (err) => {
      console.error("PDF.js loading error:", err);
      reject(new Error("Không thể tải thư viện giải mã PDF từ CDN của Cloudflare."));
    };
    document.head.appendChild(script);
  });
};

// Helper to inject Tesseract.js dynamically for OCR fallback on scanned PDFs
const loadTesseract = () => {
  return new Promise<any>((resolve, reject) => {
    if ((window as any).Tesseract) {
      resolve((window as any).Tesseract);
      return;
    }
    
    const existingScript = document.getElementById('tesseract-library-script');
    if (existingScript) {
      const checkInterval = setInterval(() => {
        if ((window as any).Tesseract) {
          clearInterval(checkInterval);
          resolve((window as any).Tesseract);
        }
      }, 100);
      return;
    }

    const script = document.createElement('script');
    script.id = 'tesseract-library-script';
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.onload = () => {
      resolve((window as any).Tesseract);
    };
    script.onerror = (err) => {
      console.error("Tesseract.js loading error:", err);
      reject(new Error("Không thể tải thư viện OCR Tesseract."));
    };
    document.head.appendChild(script);
  });
};

// Đã bổ sung tham số enableOcr để kiểm soát luồng xử lý
const extractTextFromPdf = async (file: File, enableOcr: boolean, onProgress?: (msg: string) => void): Promise<string> => {
  onProgress?.("Tính toán giải nén tệp PDF...");
  const pdfjsLib = await loadPdfJS();
  
  onProgress?.(`Đang đọc dữ liệu nhị phân: ${file.name}...`);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer;
      if (!arrayBuffer) {
        reject(new Error("Ứng dụng không thể đọc Buffer của tệp."));
        return;
      }
      
      try {
        onProgress?.("Đang giải mã đối tượng PDF...");
        // Nhượng quyền cho Main Thread để đảm bảo giao diện phản hồi
        await new Promise(res => setTimeout(res, 20));

        const doc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let cumulativeText = '';
        
        for (let i = 1; i <= doc.numPages; i++) {
          onProgress?.(`Đang bóc tách nội dung trang ${i}/${doc.numPages}...`);
          
          // GIẢI PHÁP CHỐNG TREO UI: Ép vòng lặp nhường quyền (yield) cho Main Thread để người dùng vẫn thao tác xóa, bấm được ở khu vực Bước 2
          await new Promise(res => setTimeout(res, 25));

          const page = await doc.getPage(i);
          const textContent = await page.getTextContent();
          
          let lastY = -1;
          let pageText = '';
          
          for (const item of textContent.items as any[]) {
            if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 6) {
              pageText += '\n';
            }
            pageText += item.str + ' ';
            lastY = item.transform[5];
          }

          if (enableOcr && pageText.trim().length < 50) {
            onProgress?.(`Trang ${i} nghi ngờ là bản Scan. Đang chạy AI bóc tách ảnh (OCR)...`);
            try {
              const Tesseract = await loadTesseract();
              
              const viewport = page.getViewport({ scale: 1.5 });
              const canvas = document.createElement('canvas');
              const context = canvas.getContext('2d');
              canvas.height = viewport.height;
              canvas.width = viewport.width;
              
              if (context) {
                // Yield chống treo UI trước khi render canvas
                await new Promise(res => setTimeout(res, 15));
                await page.render({ canvasContext: context, viewport: viewport }).promise;
                
                const { data: { text: draftText } } = await Tesseract.recognize(canvas, 'vie+eng', {
                  logger: m => {
                    if (m.status === 'recognizing text') {
                      onProgress?.(`Trang ${i}: Tesseract đang đọc chữ (${Math.round(m.progress * 100)}%)...`);
                    }
                  }
                });
                
                onProgress?.(`Trang ${i}: Đang gửi bản nháp cho AI Vision rà soát và cấu trúc bảng...`);
                const imageBase64 = canvas.toDataURL('image/jpeg', 0.7);

                try {
                  const visionRes = await fetch('/api/vision-ocr', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                      imageBase64: imageBase64, 
                      draftText: draftText 
                    })
                  });

                  const visionData = await visionRes.json();
                  
                  if (visionRes.ok && visionData.success && visionData.text) {
                     pageText = visionData.text; 
                     onProgress?.(`Trang ${i}: Vision AI đã khôi phục bảng biểu thành công!`);
                  } else {
                     console.warn("Vision AI failed, falling back to Tesseract draft.");
                     pageText = draftText + "\n[Ghi chú: Lỗi kết nối Vision AI, đang dùng bản nháp Tesseract]";
                  }
                } catch (visionError) {
                  console.warn("Vision API Error:", visionError);
                  pageText = draftText; 
                }
              }
            } catch (ocrErr) {
              console.error(`Lỗi Pipeline tại trang ${i}:`, ocrErr);
              pageText += "\n[Lỗi hệ thống: Không thể bóc tách ảnh]";
            }
          }
          
          cumulativeText += `--- TRANG ${i} ---\n${pageText.trim()}\n\n`;
        }
        
        resolve(cumulativeText);
      } catch (err: any) {
        console.error("Lỗi giải mã PDF:", err);
        reject(new Error(`Lỗi phân tích cú pháp PDF: ${err.message || err}`));
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
};

interface CatalogEditorProps {
  catalogs: CatalogItem[];
  activeCatalogId: string;
  onSelectCatalog: (id: string) => void;
  onAddCatalog: (name: string, content?: string) => void;
  onRemoveCatalog: (id: string) => void;
  onUpdateCatalogContent: (id: string, text: string) => void;
  onUpdateCatalogName: (id: string, name: string) => void;
}

export const CatalogEditor: React.FC<CatalogEditorProps> = ({
  catalogs,
  activeCatalogId,
  onSelectCatalog,
  onAddCatalog,
  onRemoveCatalog,
  onUpdateCatalogContent,
  onUpdateCatalogName,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isEditingNameId, setIsEditingNameId] = useState<string | null>(null);
  const [editingNameValue, setEditingNameValue] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parsingMessage, setParsingMessage] = useState('');
  
  // Trạng thái công tắc cấu hình OCR
  const [enableOcr, setEnableOcr] = useState(false);

  const activeCatalog = catalogs.find((c) => c.id === activeCatalogId) || catalogs[0];

  const processFiles = async (files: FileList) => {
    setIsParsing(true);
    for (const file of Array.from(files)) {
      try {
        const nameWithNoExt = file.name.replace(/\.[^/.]+$/, "");
        if (file.name.toLowerCase().endsWith('.pdf')) {
          setParsingMessage(`Đang bóc tách PDF: ${file.name}...`);
          // Truyền trạng thái công tắc vào bộ giải mã
          const text = await extractTextFromPdf(file, enableOcr, (msg) => setParsingMessage(msg));
          onAddCatalog(nameWithNoExt, text);
        } else {
          setParsingMessage(`Đang đọc tệp văn bản: ${file.name}...`);
          await new Promise<void>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => {
              const text = event.target?.result as string;
              if (text) {
                onAddCatalog(nameWithNoExt, text);
              }
              resolve();
            };
            reader.onerror = (err) => reject(err);
            reader.readAsText(file);
          });
        }
      } catch (err: any) {
        console.error("Lỗi bóc tách tệp tin:", err);
        alert(`Không thể đọc tài liệu "${file.name}":\n${err.message || err}`);
      }
    }
    setIsParsing(false);
    setParsingMessage('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    processFiles(files);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(true);
  };

  const onDragLeave = () => {
    setIsDragActive(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
  };

  const handleStartEditName = (c: CatalogItem) => {
    setIsEditingNameId(c.id);
    setEditingNameValue(c.name);
  };

  const handleSaveName = (id: string) => {
    if (editingNameValue.trim()) {
      onUpdateCatalogName(id, editingNameValue.trim());
    }
    setIsEditingNameId(null);
  };

  return (
    <div className="bg-white rounded-md border border-slate-200 p-3 shadow-xs flex flex-col h-full font-sans">
      <div className="mb-2">
        <h2 className="text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">📖 Bước 3: Tài liệu Catalogue ({catalogs.length})</span>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded shrink-0">
            Dữ liệu đối soát đối chiếu
          </span>
        </h2>
        <p className="text-[11px] text-slate-500 mt-0.5">
          Tải lên nhiều catalogue sản phẩm đã chào (PDF/Word xuất ra dạng văn bản). AI tự động dò thông số chéo trên toàn bộ tài liệu đã cung cấp.
        </p>
      </div>

      {/* Catalog items tabs/list */}
      <div className="flex flex-col gap-1 mb-2 bg-slate-50 border border-slate-200 rounded p-1.5">
        <div className="text-[10px] uppercase font-bold text-slate-500 mb-1 flex items-center justify-between">
          <span>DANH SÁCH CATALOGUE CÁC SẢN PHẨM KHÁC NHAU</span>
          <span className="text-slate-400 font-mono">Dùng cho đối chiếu chéo</span>
        </div>
        
        <div className="flex flex-col gap-1 max-h-[140px] overflow-y-auto custom-scrollbar">
          {catalogs.map((c) => {
            const isActive = c.id === activeCatalogId;
            return (
              <div
                key={c.id}
                className={`flex items-center justify-between p-1.5 rounded border text-xs transition-all ${
                  isActive
                    ? 'border-blue-500 bg-blue-50/70 shadow-2xs font-semibold'
                    : 'border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                }`}
              >
                <div 
                  onClick={() => onSelectCatalog(c.id)}
                  className="flex-1 min-w-0 cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  
                  {isEditingNameId === c.id ? (
                    <input
                      type="text"
                      value={editingNameValue}
                      onChange={(e) => setEditingNameValue(e.target.value)}
                      onBlur={() => handleSaveName(c.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveName(c.id)}
                      autoFocus
                      className="text-xs py-0 px-1 border border-blue-400 rounded bg-white font-normal text-slate-800 w-full focus:outline-hidden"
                    />
                  ) : (
                    <span className={`truncate ${isActive ? 'text-blue-900' : 'text-slate-700'}`}>
                      {c.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-1">
                  <span className="text-[9px] text-slate-400 font-mono px-1">
                    {Math.round(c.content.length / 102.4) / 10} KB
                  </span>
                  
                  {isEditingNameId !== c.id && (
                    <button
                      onClick={() => handleStartEditName(c)}
                      className="p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded"
                      title="Sửa tên tài liệu"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveCatalog(c.id);
                    }}
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"
                    title="Xóa tài liệu này"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Catalog Operations */}
        <div className="flex flex-col gap-1.5 mt-1">
          <div className="flex gap-1.5">
            <button
              onClick={() => {
                const name = `Catalogue sản phẩm ${catalogs.length + 1}`;
                onAddCatalog(name, "");
              }}
              className="flex-1 inline-flex items-center justify-center gap-1 bg-white hover:bg-slate-100 border border-slate-250 text-slate-700 text-[10px] font-bold py-1 px-1.5 rounded transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>Thêm tài liệu Catalogue</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              multiple
              accept=".txt,.csv,.json,.md,.html,.pdf"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-[10px] font-bold py-1 px-2 rounded transition-colors"
              title="Tải lên nhiều tệp PDF, Word hoặc văn bản từ PC"
            >
              <Upload className="w-3 h-3" />
              <span>Nạp tài liệu (PDF, TXT, MD)</span>
            </button>
          </div>
          
          {/* CÔNG TẮC BẬT TẮT OCR THÔNG MINH */}
          <label className="flex items-center justify-center gap-1.5 text-[10px] text-slate-600 mt-0.5 cursor-pointer bg-slate-100 hover:bg-slate-200 py-1.5 px-2 rounded border border-slate-250 transition-colors w-full select-none">
            <input 
              type="checkbox" 
              checked={enableOcr} 
              onChange={(e) => setEnableOcr(e.target.checked)} 
              className="rounded text-blue-600 focus:ring-blue-500 w-3 h-3 cursor-pointer" 
            />
            <Scan className="w-3 h-3 text-slate-500" />
            <span className="font-semibold text-slate-700">
              Kích hoạt AI quét ảnh bản Scan (Rất chậm, chỉ dùng khi File PDF là ảnh chụp)
            </span>
          </label>
        </div>
      </div>

      {/* Editor viewport for current active catalog */}
      {activeCatalog ? (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`relative flex-1 flex flex-col rounded border ${
            isDragActive 
              ? 'border-blue-500 bg-blue-50/50' 
              : 'border-slate-200 bg-slate-50/25'
          } transition-all`}
        >
          {/* Active indicator bar */}
          <div className="flex items-center justify-between px-2 py-1 bg-slate-100 border-b border-slate-200 text-[10px] text-slate-500 font-bold">
            <span className="flex items-center gap-1.5 truncate">
              <FileText className="w-3 h-3 text-blue-500" />
              <span>NỘI DUNG VĂN BẢN TRỰC TIẾP:</span>
              <span className="text-blue-700 bg-blue-50 border border-blue-100 rounded px-1">{activeCatalog.name}</span>
            </span>
            <span>{activeCatalog.content.length} ký tự</span>
          </div>

          {/* Text Area to edit content of active catalog */}
          <textarea
            value={activeCatalog.content}
            onChange={(e) => onUpdateCatalogContent(activeCatalog.id, e.target.value)}
            placeholder={`Nhập hoặc dán thông số kĩ thuật, nội dung văn bản của catalogue "${activeCatalog.name}" tại đây...`}
            className="w-full flex-1 p-2.5 text-[11px] font-mono text-slate-700 bg-transparent resize-none focus:outline-hidden leading-relaxed min-h-[220px]"
          />

          {isDragActive && (
            <div className="absolute inset-0 bg-blue-50/90 flex flex-col items-center justify-center pointer-events-none rounded">
              <FileUp className="w-7 h-7 text-blue-500 animate-bounce mb-1" />
              <span className="text-xs font-semibold text-blue-700">Thả file Catalogue vào đây</span>
              <span className="text-[10px] text-blue-500 mt-0.5">Tự động đọc nội dung để so sánh</span>
            </div>
          )}

          {isParsing && (
            <div className="absolute inset-0 bg-white/95 flex flex-col items-center justify-center rounded z-10">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
              <span className="text-xs font-bold text-slate-850">Đang phân tích bóc tách tài liệu...</span>
              <span className="text-[10px] text-blue-600 font-medium px-4 text-center mt-1 animate-pulse">
                {parsingMessage || "Vui lòng đợi giây lát"}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`relative flex-1 flex flex-col items-center justify-center rounded border border-dashed text-center p-6 min-h-[260px] ${
            isDragActive 
              ? 'border-blue-500 bg-blue-50/50' 
              : 'border-slate-300 bg-slate-50/20 hover:bg-slate-50/40'
          } transition-all`}
        >
          <FileText className="w-10 h-10 text-slate-300 mb-2" />
          <span className="text-xs font-bold text-slate-700">Không có tài liệu Catalogue nào</span>
          <span className="text-[10px] text-slate-500 max-w-xs mt-1 leading-normal">
            Kéo thả tệp PDF, TXT ở đây hoặc nhấp chọn tải lên để bắt đầu nạp nội dung đối soát tự động.
          </span>
          <button
            onClick={() => {
              const name = `Catalogue sản phẩm 1`;
              onAddCatalog(name, "");
            }}
            className="mt-3.5 inline-flex items-center gap-1 bg-blue-600 hover:bg-blue-750 text-white text-[10px] font-bold px-2.5 py-1.5 rounded transition-colors shadow-2xs"
          >
            <Plus className="w-3 h-3 text-white" />
            <span>Thêm tài liệu trắng mẫu</span>
          </button>

          {isDragActive && (
            <div className="absolute inset-0 bg-blue-50/90 flex flex-col items-center justify-center pointer-events-none rounded">
              <FileUp className="w-7 h-7 text-blue-500 animate-bounce mb-1" />
              <span className="text-xs font-semibold text-blue-700">Thả file Catalogue vào đây</span>
            </div>
          )}

          {isParsing && (
            <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center rounded">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-2" />
              <span className="text-xs font-bold text-slate-850">Đang bóc tách dữ liệu...</span>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 text-[10px] leading-snug bg-blue-50/50 border border-blue-100 rounded p-1.5 text-blue-900 flex items-start gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
        <div>
          <strong>Mẹo dò chéo thông minh:</strong> AI sẽ tự động đọc cả <strong>{catalogs.length} Catalogue</strong>, đối soát chéo từng tiêu chí yêu cầu và bóc tách từng thông tin khớp nhất cho bạn.
        </div>
      </div>
    </div>
  );
};