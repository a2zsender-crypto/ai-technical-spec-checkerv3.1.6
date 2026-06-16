import React, { useState, useRef } from 'react';
import { SpecRow } from '../types';
import { 
  Sparkles, 
  Trash2, 
  Plus, 
  Download, 
  CheckCircle, 
  XCircle, 
  HelpCircle, 
  RotateCcw, 
  Award,
  Upload,
  FileText,
  FileUp,
  X,
  Loader2
} from 'lucide-react';

// Helper to load SheetJS dynamically
const loadXLSX = () => {
  return new Promise<any>((resolve, reject) => {
    if ((window as any).XLSX) {
      resolve((window as any).XLSX);
      return;
    }

    const existingScript = document.getElementById('xlsx-library-script');
    if (existingScript) {
      const checkInterval = setInterval(() => {
        if ((window as any).XLSX) {
          clearInterval(checkInterval);
          resolve((window as any).XLSX);
        }
      }, 100);
      return;
    }

    const script = document.createElement('script');
    script.id = 'xlsx-library-script';
    script.src = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.min.js';
    script.onload = () => {
      resolve((window as any).XLSX);
    };
    script.onerror = (err) => {
      console.error("XLSX loading error:", err);
      reject(new Error("Không thể tải thư viện giải mã Excel từ CDN."));
    };
    document.head.appendChild(script);
  });
};

interface ComplianceTableProps {
  rows: SpecRow[];
  onRowsChange: (newRows: SpecRow[]) => void;
  onRunAiCheck: () => void;
  isChecking: boolean;
  onReset: () => void;
  onClearAll?: () => void;
}

export const ComplianceTable: React.FC<ComplianceTableProps> = React.memo(({
  rows,
  onRowsChange,
  onRunAiCheck,
  isChecking,
  onReset,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importRawText, setImportRawText] = useState('');
  const [isParsingDeclaration, setIsParsingDeclaration] = useState(false);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Stats computation
  const total = rows.length;
  const compliantCount = rows.filter(r => r.complianceLevel === 'Đáp ứng').length;
  const nonCompliantCount = rows.filter(r => r.complianceLevel === 'Không đáp ứng').length;
  const superiorCount = rows.filter(r => r.complianceLevel === 'Vượt trội').length;
  const pendingCount = rows.filter(r => !r.complianceLevel || r.complianceLevel === 'Chưa đánh giá').length;

  const handleCellChange = (id: string, field: keyof SpecRow, value: string) => {
    const updatedRows = rows.map((row) => {
      if (row.id === id) {
        return { ...row, [field]: value };
      }
      return row;
    });
    onRowsChange(updatedRows);
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (rows.length === 0) return;
    const allSelected = rows.every(r => selectedRowIds.has(r.id));
    if (allSelected) {
      setSelectedRowIds(new Set());
    } else {
      setSelectedRowIds(new Set(rows.map(r => r.id)));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedRowIds.size === 0) return;
    const remainingRows = rows.filter(r => !selectedRowIds.has(r.id));
    onRowsChange(remainingRows);
    setSelectedRowIds(new Set());
  };

  const handleAddRow = () => {
    const lastRow = rows[rows.length - 1];
    const newStt = lastRow ? String(Number(lastRow.stt) + 1 || (rows.length + 1)) : '1';
    
    const newRow: SpecRow = {
      id: `custom-row-${Date.now()}`,
      stt: newStt,
      category: lastRow ? lastRow.category : '',
      model: lastRow ? lastRow.model : '',
      specName: 'Thông số mới',
      requiredSpec: 'Nhập thông số yêu cầu kỹ thuật',
      builderSpec: 'Nhập đáp ứng tự khai của nhà thầu',
      extractedCatalog: '',
      complianceLevel: '',
      notes: '',
    };
    onRowsChange([...rows, newRow]);
  };

  const handleDeleteRow = (id: string) => {
    const updatedRows = rows.filter(row => row.id !== id);
    onRowsChange(updatedRows);
    
    setSelectedRowIds(prev => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleClearReportOnly = () => {
    const cleared = rows.map(r => ({
      ...r,
      extractedCatalog: '',
      complianceLevel: '' as const,
      notes: ''
    }));
    onRowsChange(cleared);
  };

  const parseCSV = (text: string): SpecRow[] => {
    const lines: string[] = [];
    let row = [""];
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];
      if (char === '"') {
        if (inQuotes && nextChar === '"') {
          row[row.length - 1] += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        row.push('');
      } else if ((char === '\r' || char === '\n') && !inQuotes) {
        if (char === '\r' && nextChar === '\n') {
          i++;
        }
        lines.push(JSON.stringify(row));
        row = [''];
      } else {
        row[row.length - 1] += char;
      }
    }
    if (row.length > 1 || row[0] !== '') {
      lines.push(JSON.stringify(row));
    }

    const result: SpecRow[] = [];
    lines.forEach((l, idx) => {
      try {
        const parsedRow = JSON.parse(l) as string[];
        if (parsedRow.length >= 4) {
          if (idx === 0 && (parsedRow[0].toLowerCase().includes('stt') || parsedRow[3].toLowerCase().includes('yêu cầu') || parsedRow[3].toLowerCase().includes('hạng mục'))) {
            return;
          }
          
          result.push({
            id: `csv-${idx}-${Date.now()}`,
            stt: parsedRow[0]?.trim() || String(result.length + 1),
            category: parsedRow[1]?.trim() || '',
            model: parsedRow[2]?.trim() || '',
            specName: parsedRow[3]?.trim().split('\n')[0] || 'Thông số',
            requiredSpec: parsedRow[3]?.trim() || '',
            builderSpec: parsedRow[4]?.trim() || '',
            extractedCatalog: '',
            complianceLevel: '' as any,
            notes: ''
          });
        }
      } catch(e) {}
    });
    return result;
  };

  const parseXLSXFile = async (file: File): Promise<SpecRow[]> => {
    const XLSX = await loadXLSX();
    return new Promise<SpecRow[]>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
            reject(new Error("Không tìm thấy các sheet trong tài liệu Excel."));
            return;
          }
          
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
          
          if (!jsonData || jsonData.length === 0) {
            reject(new Error("Sheet hiện tại rỗng hoặc không có thuộc tính hợp lệ."));
            return;
          }

          let headerRowIndex = -1;
          let bestHeaderScore = -1;
          
          let colIndices = {
            stt: 0,
            category: 1,
            model: 2,
            specName: 3,
            requiredSpec: 4,
            builderSpec: 5,
            extractedCatalog: 6,
            complianceLevel: 7,
            notes: 8
          };

          for (let r = 0; r < Math.min(jsonData.length, 12); r++) {
            const row = jsonData[r];
            if (!row) continue;

            const scores: { [key: string]: { [c: number]: number } } = {
              stt: {},
              category: {},
              model: {},
              requiredSpec: {},
              builderSpec: {},
              specName: {}
            };

            for (let c = 0; c < row.length; c++) {
              const cellVal = row[c]?.toString()?.toLowerCase()?.trim() || '';
              if (!cellVal) continue;

              scores.stt[c] = 0;
              scores.category[c] = 0;
              scores.model[c] = 0;
              scores.requiredSpec[c] = 0;
              scores.builderSpec[c] = 0;
              scores.specName[c] = 0;

              if (cellVal === 'stt' || cellVal === 'no.' || cellVal === 'id' || cellVal === 'stt yêu cầu') {
                scores.stt[c] = 150;
              } else if (cellVal.startsWith('stt') || cellVal.includes('thứ tự')) {
                scores.stt[c] = 100;
              }

              if (cellVal === 'hạng mục' || cellVal === 'tên hàng hoá' || cellVal === 'tên hàng' || cellVal === 'tên sản phẩm' || cellVal === 'tên thiết bị' || cellVal === 'danh mục sản phẩm') {
                scores.category[c] = 150;
              } else if ((cellVal.includes('hạng mục') || cellVal.includes('tên hàng') || cellVal.includes('danh mục')) && !cellVal.includes('mã') && !cellVal.includes('thông số') && !cellVal.includes('yêu cầu')) {
                scores.category[c] = 100;
              }

              if (cellVal === 'mã sản phẩm' || cellVal === 'model' || cellVal === 'mã hiệu' || cellVal === 'ký hiệu' || cellVal === 'kí hiệu' || cellVal === 'part number' || cellVal === 'partno') {
                scores.model[c] = 150;
              } else if (cellVal.includes('model') || cellVal.includes('mã sản phẩm') || cellVal.includes('ký mã hiệu') || cellVal.includes('mã hiệu') || cellVal.includes('kí hiệu') || cellVal.includes('part')) {
                scores.model[c] = 100;
              }

              if (cellVal === 'yêu cầu theo e-hsmt' || cellVal === 'yêu cầu kỹ thuật yêu cầu theo e-hsmt' || cellVal === 'yêu cầu kỹ thuật' || cellVal === 'yêu cầu hsmt') {
                scores.requiredSpec[c] = 150;
              } else if (cellVal.includes('yêu cầu theo e-hsmt') || (cellVal.includes('yêu cầu') && (cellVal.includes('e-hsmt') || cellVal.includes('hsmt')))) {
                scores.requiredSpec[c] = 140;
              } else if (cellVal.includes('yêu cầu kỹ thuật') || cellVal.includes('yêu cầu tối thiểu') || cellVal.includes('yêu cầu của hsmt') || cellVal.includes('thông số kỹ thuật yêu cầu')) {
                scores.requiredSpec[c] = 120;
              } else if (cellVal.includes('yêu cầu') && !cellVal.includes('nhà thầu') && !cellVal.includes('tự khai') && !cellVal.includes('chào thầu')) {
                scores.requiredSpec[c] = 100;
              } else if (cellVal.includes('e-hsmt') || cellVal.includes('hsmt')) {
                scores.requiredSpec[c] = 80;
              }

              if (cellVal === 'tự khai nhà thầu' || cellVal === 'phần chào thầu' || cellVal === 'nhà thầu chào' || cellVal === 'thông số kỹ thuật của nhà thầu' || cellVal === 'thông số nhà thầu chào') {
                scores.builderSpec[c] = 150;
              } else if (cellVal.includes('đáp ứng thông số kỹ thuật của nhà thầu') || cellVal.includes('nhà thầu tự khai') || (cellVal.includes('thông số') && cellVal.includes('nhà thầu'))) {
                scores.builderSpec[c] = 140;
              } else if (cellVal.includes('chào thầu') || cellVal.includes('nhà thầu') || cellVal.includes('tự khai')) {
                scores.builderSpec[c] = 100;
              } else if (cellVal.includes('đáp ứng') && !cellVal.includes('yêu cầu') && !cellVal.includes('đánh giá') && !cellVal.includes('đánh giá (ai)')) {
                scores.builderSpec[c] = 80;
              }

              if (cellVal === 'tên thông số' || cellVal === 'tiêu chí kỹ thuật' || cellVal === 'tên tiêu chí' || cellVal === 'tiêu chí') {
                scores.specName[c] = 150;
              } else if (cellVal.includes('thông số') || cellVal.includes('tiêu chí') || cellVal.includes('tham số')) {
                if (!cellVal.includes('yêu cầu') && !cellVal.includes('nhà thầu') && !cellVal.includes('tự khai') && !cellVal.includes('chào') && !cellVal.includes('trích xuất') && !cellVal.includes('catalogue')) {
                  scores.specName[c] = 90;
                }
              }
            }

            const targetPriority = ['stt', 'category', 'model', 'requiredSpec', 'builderSpec', 'specName'];
            const tempMapping: { [key: string]: number } = {
              stt: -1, category: -1, model: -1, requiredSpec: -1, builderSpec: -1, specName: -1
            };

            const assignedCols = new Set<number>();

            for (const target of targetPriority) {
              let bestCol = -1;
              let maxScore = 0;
              for (let c = 0; c < row.length; c++) {
                if (assignedCols.has(c)) continue;
                const score = scores[target][c] || 0;
                if (score > maxScore) {
                  maxScore = score;
                  bestCol = c;
                }
              }
              if (maxScore >= 50) {
                tempMapping[target] = bestCol;
                assignedCols.add(bestCol);
              }
            }

            let headerScore = 0;
            for (const t of targetPriority) {
              if (tempMapping[t] !== -1) {
                if (t === 'requiredSpec' || t === 'builderSpec') {
                  headerScore += 4;
                } else {
                  headerScore += 2;
                }
              }
            }

            if (headerScore > bestHeaderScore && headerScore >= 8) {
              bestHeaderScore = headerScore;
              headerRowIndex = r;

              if (tempMapping.requiredSpec !== -1 && tempMapping.builderSpec !== -1) {
                if (tempMapping.builderSpec - tempMapping.requiredSpec === 2) {
                  tempMapping.specName = tempMapping.requiredSpec;
                  tempMapping.requiredSpec = tempMapping.requiredSpec + 1;
                }
              }

              if (tempMapping.specName === -1 && tempMapping.requiredSpec !== -1) {
                tempMapping.specName = tempMapping.requiredSpec;
              }

              colIndices = {
                stt: tempMapping.stt !== -1 ? tempMapping.stt : 0,
                category: tempMapping.category !== -1 ? tempMapping.category : 1,
                model: tempMapping.model !== -1 ? tempMapping.model : 2,
                specName: tempMapping.specName !== -1 ? tempMapping.specName : 3,
                requiredSpec: tempMapping.requiredSpec !== -1 ? tempMapping.requiredSpec : 4,
                builderSpec: tempMapping.builderSpec !== -1 ? tempMapping.builderSpec : 5,
                extractedCatalog: -1,
                complianceLevel: -1,
                notes: -1
              };
            }
          }

          const startParseRow = headerRowIndex !== -1 ? headerRowIndex + 1 : 0;

          const result: SpecRow[] = [];
          for (let idx = startParseRow; idx < jsonData.length; idx++) {
            const parsedRow = jsonData[idx];
            if (!parsedRow) continue;
            
            const hasData = parsedRow.some(cell => cell !== undefined && cell !== null && cell.toString().trim() !== '');
            if (!hasData) continue;

            const colStt = parsedRow[colIndices.stt]?.toString() || '';
            const colCat = parsedRow[colIndices.category]?.toString() || '';
            const colModel = parsedRow[colIndices.model]?.toString() || '';
            const colSpecName = parsedRow[colIndices.specName]?.toString() || '';
            const colReqSpec = parsedRow[colIndices.requiredSpec]?.toString() || '';
            const colBuildSpec = parsedRow[colIndices.builderSpec]?.toString() || '';
            
            const colExtCatalog = '';
            const colComp = '';
            const colNotes = '';

            if (headerRowIndex === -1 && idx === 0 && (colStt.toLowerCase().includes('stt') || colReqSpec.toLowerCase().includes('yêu cầu') || colCat.toLowerCase().includes('hạng mục'))) {
              continue;
            }

            let finalSpecName = colSpecName.trim();
            let finalRequiredSpec = colReqSpec.trim();
            
            if (colIndices.specName === colIndices.requiredSpec) {
              const parts = colReqSpec.split('\n');
              finalSpecName = parts[0] || 'Thông số';
              finalRequiredSpec = colReqSpec.trim();
            } else {
              if (!finalSpecName && finalRequiredSpec) {
                finalSpecName = finalRequiredSpec.split('\n')[0] || 'Thông số';
              }
            }

            result.push({
              id: `excel-${idx}-${Date.now()}`,
              stt: colStt.trim() || String(result.length + 1),
              category: colCat.trim() || '',
              model: colModel.trim() || '',
              specName: finalSpecName,
              requiredSpec: finalRequiredSpec,
              builderSpec: colBuildSpec.trim() || '',
              extractedCatalog: colExtCatalog.trim() || '',
              complianceLevel: (colComp.trim() as any) || '',
              notes: colNotes.trim() || ''
            });
          }
          resolve(result);
        } catch (err: any) {
          console.error("Lỗi parse XLSX:", err);
          reject(err);
        }
      };
      reader.onerror = (err) => reject(err);
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFileLoading(true);
    const fileName = file.name.toLowerCase();

    try {
      if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
        const parsed = await parseXLSXFile(file);
        if (parsed.length > 0) {
          onRowsChange(parsed);
        } else {
          alert("Không tìm thấy dữ liệu hợp lệ trong file Excel. Vui lòng đảm bảo các cột theo đúng thứ tự: STT, Hạng mục, Mã, Yêu cầu kỹ thuật, Đáp ứng tự khai nhà thầu.");
        }
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const text = event.target?.result as string;
          if (text) {
            try {
              const parsed = parseCSV(text);
              if (parsed.length > 0) {
                onRowsChange(parsed);
              } else {
                alert("Không tìm thấy dữ liệu hợp lệ trong file CSV. Vui lòng sử dụng file CSV định dạng chuẩn xuất ra từ Excel.");
              }
            } catch (err) {
              alert("Lỗi khi đọc file CSV.");
            }
          }
        };
        reader.readAsText(file);
      }
    } catch (err: any) {
      alert(`Lỗi khi tải hoặc bóc tách tệp: ${err.message || err}`);
    } finally {
      setIsFileLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAiParseDeclaration = async () => {
    if (!importRawText.trim()) {
      alert("Vui lòng nhập hoặc dán văn bản thô E-HSMT & Tuyên bố của nhà thầu.");
      return;
    }

    setIsParsingDeclaration(true);
    try {
      const response = await fetch('/api/parse-declaration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText: importRawText })
      });

      if (!response.ok) {
        throw new Error("API bóc tách trả về lỗi.");
      }

      const data = await response.json();
      if (data.success && Array.isArray(data.results)) {
        const newRows: SpecRow[] = data.results.map((r: any, idx: number) => ({
          id: `ai-extracted-${idx}-${Date.now()}`,
          stt: r.stt || String(idx + 1),
          category: r.category || '',
          model: r.model || '',
          specName: r.specName || 'Thông số',
          requiredSpec: r.requiredSpec || '',
          builderSpec: r.builderSpec || '',
          extractedCatalog: '',
          complianceLevel: '',
          notes: ''
        }));

        onRowsChange(newRows);
        setShowImportModal(false);
        setImportRawText('');
      } else {
        alert(data.error || "Không thể bóc tách dữ liệu. Vui lòng thử lại.");
      }
    } catch (err: any) {
      alert(`Đã xảy ra lỗi khi bóc tách bằng AI: ${err.message || err}`);
    } finally {
      setIsParsingDeclaration(false);
    }
  };

  const renderComplianceBadge = (level: string, id: string) => {
    switch (level) {
      case 'Đáp ứng':
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-55 text-emerald-700 bg-emerald-50 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono tracking-wider">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            <span>PASSED</span>
          </span>
        );
      case 'Không đáp ứng':
        return (
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono tracking-wider">
            <XCircle className="w-3 h-3 text-rose-600" />
            <span>FAIL</span>
          </span>
        );
      case 'Vượt trội':
        return (
          <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono tracking-wider">
            <Award className="w-3 h-3 text-blue-600" />
            <span>SUPERIOR</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-slate-50 text-slate-500 border border-slate-200 text-[10px] font-bold px-2 py-0.5 rounded uppercase font-mono tracking-wider">
            <HelpCircle className="w-3 h-3 text-slate-400" />
            <span>PENDING</span>
          </span>
        );
    }
  };

  const handleExportXLSX = async () => {
    try {
      const XLSX = await loadXLSX();
      
      const headers = [
        'STT', 
        'Hạng mục sản phẩm', 
        'Mã sản phẩm', 
        'Tên thông số',
        'Yêu cầu kỹ thuật theo E-HSMT', 
        'Đáp ứng tự khai của Nhà thầu', 
        'Thông số trích xuất thực tế từ Catalogue', 
        'Mức độ đáp ứng (AI)', 
        'Nhận xét phân tích đối chiếu'
      ];

      const data = rows.map(row => [
        row.stt || '',
        row.category || '',
        row.model || '',
        row.specName || '',
        row.requiredSpec || '',
        row.builderSpec || '',
        row.extractedCatalog || '',
        row.complianceLevel || '',
        row.notes || ''
      ]);

      const worksheet = XLSX.utils.aoa_to_sheet([headers, ...data]);

      const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1:I1');
      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cellRef = XLSX.utils.encode_cell({ c: C, r: R });
          if (!worksheet[cellRef]) continue;

          if (!worksheet[cellRef].s) worksheet[cellRef].s = {};
          if (!worksheet[cellRef].s.alignment) worksheet[cellRef].s.alignment = {};
          if (!worksheet[cellRef].s.font) worksheet[cellRef].s.font = {};

          // Thay vì căn giữa, đổi sang căn lề trên (top) để văn bản nhiều dòng dễ đọc hơn
          worksheet[cellRef].s.alignment.vertical = "top";

          // BẬT WRAP TEXT CHO TẤT CẢ CÁC CỘT CHỨA TEXT DÀI (Index 3, 4, 5, 6, 8) để hiển thị đầy đủ dữ liệu
          if ([3, 4, 5, 6, 8].includes(C)) {
            worksheet[cellRef].s.alignment.wrapText = true;
          }

          if (C === 7 && R > 0) {
            const val = worksheet[cellRef].v;
            if (val === 'Không đáp ứng') {
              worksheet[cellRef].s.font.color = { rgb: "FF0000" }; 
            } else if (val === 'Chưa đánh giá') {
              worksheet[cellRef].s.font.color = { rgb: "FFA500" }; 
            }
          }

          if (R === 0) {
            worksheet[cellRef].s.font.bold = true;
            worksheet[cellRef].s.alignment.horizontal = "center";
            worksheet[cellRef].s.alignment.vertical = "center";
            worksheet[cellRef].s.fill = { fgColor: { rgb: "E2E8F0" } }; 
          }
        }
      }

      worksheet['!views'] = [{ state: 'frozen', xSplit: 0, ySplit: 1, topLeftCell: 'A2', activeCell: 'A2' }];
      worksheet['!freeze'] = { xSplit: 0, ySplit: 1, topLeftCell: 'A2', activeCell: 'A2', state: 'frozen' };

      // Căn chỉnh lại độ rộng các cột hiển thị trọn vẹn dữ liệu
      worksheet['!cols'] = [
        { wch: 6 },   // 0. STT
        { wch: 24 },  // 1. Hạng mục sản phẩm
        { wch: 18 },  // 2. Mã sản phẩm
        { wch: 30 },  // 3. Tên thông số
        { wch: 55 },  // 4. Yêu cầu kỹ thuật theo E-HSMT
        { wch: 55 },  // 5. Đáp ứng tự khai của Nhà thầu
        { wch: 60 },  // 6. Thông số trích xuất thực tế từ Catalogue
        { wch: 20 },  // 7. Mức độ đáp ứng
        { wch: 60 }   // 8. Nhận xét phân tích đối chiếu
      ];

      worksheet['!autofilter'] = { ref: `A1:${XLSX.utils.encode_col(range.e.c)}1` };

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Báo cáo đối chiếu');

      const timestamp = new Date().toISOString().slice(0,10).replace(/-/g, "");
      XLSX.writeFile(workbook, `Bao_cao_doi_chieu_ky_thuat_${timestamp}.xlsx`);
    } catch (err: any) {
      console.error("Lỗi xuất file Excel:", err);
      alert(`Không thể xuất dữ liệu báo cáo sang Excel: ${err.message || err}`);
    }
  };

  return (
    <div className="bg-white rounded-md border border-slate-200 shadow-xs overflow-hidden flex flex-col h-full font-sans">
      
      {/* Header tools */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/75">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <span>📋 Bảng đối chiếu Tuyên bố thầu & Catalogue của dự án</span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Nhập từ file hoặc chỉnh sửa thông số kỹ thuật E-HSMT cùng tuyên bố trực tiếp trên lưới thông tin.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            {/* Excel / CSV Import */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv,.xlsx,.xls"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isFileLoading}
              className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 border border-slate-250 text-slate-700 text-xs font-semibold px-2 py-1.5 rounded transition-colors shadow-2xs disabled:opacity-50"
              title="Tải tệp Excel hoặc CSV chứa danh sách yêu cầu kỹ thuật và tuyên bố của nhà thầu"
            >
              {isFileLoading ? (
                <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>Nạp File Tuyên bố (Excel/CSV)</span>
            </button>

            {/* Raw Text AI Import */}
            <button
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold px-2 py-1.5 rounded transition-colors shadow-2xs"
              title="Dán văn bản thô bị lộn xộn để AI tự động chuyển thành bảng dữ liệu"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
              <span>AI bóc tách Tuyên bố thô</span>
            </button>

            {/* Clear AI results */}
            {rows.some(r => r.complianceLevel) && (
              <button
                onClick={handleClearReportOnly}
                className="inline-flex items-center gap-1 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold px-2 py-1.5 rounded transition-colors"
                title="Chỉ xóa kết quả phân tích AI"
              >
                <span>Xóa kết quả AI</span>
              </button>
            )}

            {/* Reset Defaults */}
            <button
              onClick={onReset}
              className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold px-2 py-1.5 rounded transition-colors"
              title="Xóa toàn bộ các dòng thông số và catalogue hiện tại để chạy mới từ đầu"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset gốc</span>
            </button>

            {/* Delete Selected Rows */}
            {selectedRowIds.size > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="inline-flex items-center gap-1 bg-red-650 hover:bg-red-700 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-2 py-1.5 rounded transition-colors shadow-sm cursor-pointer"
                title="Xóa đồng loạt các dòng thông số đang được tích chọn"
              >
                <Trash2 className="w-3.5 h-3.5 text-white animate-bounce" />
                <span>Xóa dòng đã chọn ({selectedRowIds.size})</span>
              </button>
            )}

            <button
              onClick={handleExportXLSX}
              className="inline-flex items-center gap-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold px-2 py-1.5 rounded transition-colors shadow-2xs"
              title="Xuất file báo cáo sạch trực tiếp sang định dạng Microsoft Excel (.xlsx)"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Xuất Excel (.xlsx)</span>
            </button>

            {/* Run check */}
            <button
              onClick={onRunAiCheck}
              disabled={isChecking}
              className={`inline-flex items-center gap-1.5 text-white text-xs font-bold px-3 py-1.5 rounded transition-all shadow-xs ${
                isChecking
                  ? 'bg-blue-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-750 bg-blue-600 hover:bg-blue-700 active:scale-98 shadow-sm'
              }`}
            >
              {isChecking ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>AI đang đối chiếu...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-blue-100" />
                  <span>Chạy AI đối chiếu 🚀</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dashboard statistics badges */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2.5">
          <div className="bg-slate-50 border border-slate-250 rounded p-1.5 text-center">
            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Tổng số</span>
            <span className="text-sm font-extrabold text-slate-800 leading-none">{total}</span>
          </div>
          <div className="bg-emerald-50/50 border border-emerald-200 rounded p-1.5 text-center">
            <span className="block text-[9px] font-bold text-emerald-500 uppercase tracking-wider mb-0.5">PASSED</span>
            <span className="text-sm font-extrabold text-emerald-800 leading-none">{compliantCount}</span>
          </div>
          <div className="bg-rose-50/50 border border-rose-200 rounded p-1.5 text-center">
            <span className="block text-[9px] font-bold text-rose-500 uppercase tracking-wider mb-0.5">FAIL</span>
            <span className="text-sm font-extrabold text-rose-800 leading-none">{nonCompliantCount}</span>
          </div>
          <div className="bg-blue-50/50 border border-blue-200 rounded p-1.5 text-center">
            <span className="block text-[9px] font-bold text-blue-500 uppercase tracking-wider mb-0.5">SUPERIOR</span>
            <span className="text-sm font-extrabold text-blue-800 leading-none">{superiorCount}</span>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-slate-100/50 border border-slate-200 rounded p-1.5 text-center">
            <span className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">PENDING</span>
            <span className="text-sm font-extrabold text-slate-700 leading-none">{pendingCount}</span>
          </div>
        </div>
      </div>

      {/* Spreadsheet container */}
      <div className="flex-1 overflow-auto max-w-full custom-scrollbar min-h-[460px]">
        <table className="w-full text-left border-collapse table-fixed min-w-[1550px]">
          <thead>
            <tr className="bg-slate-100 text-slate-700 text-[11px] uppercase border-b border-slate-200 sticky top-0 font-bold z-10">
              <th className="w-8 py-1.5 px-1 text-center border-r border-slate-200">
                <input
                  type="checkbox"
                  id="select-all-rows-checkbox"
                  checked={rows.length > 0 && rows.every(r => selectedRowIds.has(r.id))}
                  onChange={handleToggleSelectAll}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                  title="Chọn tất cả các dòng"
                />
              </th>
              <th className="w-10 py-1.5 px-2 text-center border-r border-slate-200">STT</th>
              <th className="w-36 py-1.5 px-2 border-r border-slate-200">Hạng mục sản phẩm</th>
              <th className="w-32 py-1.5 px-2 border-r border-slate-200">Mã sản phẩm</th>
              <th className="w-48 py-1.5 px-2 border-r border-slate-200">Thông số kỹ thuật thầu</th>
              <th className="w-64 py-1.5 px-2 border-r border-slate-200">Yêu cầu kỹ thuật (E-HSMT)</th>
              <th className="w-64 py-1.5 px-2 border-r border-slate-200">Tự khai Nhà thầu</th>
              <th className="w-80 py-1.5 px-2 bg-slate-50 border-r border-slate-200 text-slate-800 border-b-2 border-b-blue-500">
                ⭐ Trích xuất từ Catalogue + Trang
              </th>
              <th className="w-36 py-1.5 px-2 bg-slate-50 border-r border-slate-200 text-slate-800 border-b-2 border-b-blue-500 text-center">
                Mức độ đáp ứng
              </th>
              <th className="w-72 py-1.5 px-2 bg-slate-50 text-slate-800 border-b-2 border-b-blue-500">
                Nhận xét phân tích (AI)
              </th>
              <th className="w-10 py-1.5 px-1 text-center">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-[11px] font-sans">
            {rows.map((row) => (
              <tr 
                key={row.id} 
                className={`hover:bg-slate-50/50 transition-colors ${
                  row.complianceLevel === 'Không đáp ứng' ? 'bg-rose-50/10' : ''
                }`}
              >
                {/* Chọn dòng */}
                <td className="py-1 px-1 text-center border-r border-slate-200">
                  <input
                    type="checkbox"
                    id={`select-row-checkbox-${row.id}`}
                    checked={selectedRowIds.has(row.id)}
                    onChange={() => handleToggleSelectRow(row.id)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5 cursor-pointer"
                  />
                </td>

                {/* STT */}
                <td className="py-1 px-1.5 text-center font-semibold text-slate-500 border-r border-slate-200">
                  <input
                    type="text"
                    value={row.stt}
                    onChange={(e) => handleCellChange(row.id, 'stt', e.target.value)}
                    className="w-full text-center bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5"
                  />
                </td>

                {/* Tên hàng hoá/Hạng mục */}
                <td className="py-1 px-1.5 border-r border-slate-200">
                  <input
                    type="text"
                    value={row.category}
                    onChange={(e) => handleCellChange(row.id, 'category', e.target.value)}
                    placeholder="Tên hàng hoá..."
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 font-semibold text-slate-800 truncate"
                  />
                </td>

                {/* Mã sản phẩm */}
                <td className="py-1 px-1.5 border-r border-slate-200">
                  <input
                    type="text"
                    value={row.model}
                    onChange={(e) => handleCellChange(row.id, 'model', e.target.value)}
                    placeholder="Mã SP..."
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 font-mono text-slate-600 truncate"
                  />
                </td>

                {/* Thông số kỹ thuật thầu (specName) */}
                <td className="py-1 px-1.5 border-r border-slate-200">
                  <input
                    type="text"
                    value={row.specName}
                    onChange={(e) => handleCellChange(row.id, 'specName', e.target.value)}
                    placeholder="Tên thông số..."
                    className="w-full bg-transparent font-bold text-slate-900 border-none focus:ring-1 focus:ring-blue-500 rounded px-0.5 py-0.5"
                  />
                </td>

                {/* Yêu cầu kỹ thuật theo E-HSMT */}
                <td className="py-1 px-1.5 border-r border-slate-200 text-slate-800">
                  <textarea
                    value={row.requiredSpec}
                    onChange={(e) => handleCellChange(row.id, 'requiredSpec', e.target.value)}
                    placeholder="Yêu cầu tối thiểu..."
                    className="w-full bg-transparent text-slate-600 text-[10.5px] border-none focus:ring-1 focus:ring-blue-500 rounded px-0.5 leading-tight resize-y h-12 custom-scrollbar"
                  />
                </td>

                {/* Đáp ứng thông số kỹ thuật của Nhà thầu */}
                <td className="py-1 px-1.5 border-r border-slate-200">
                  <textarea
                    value={row.builderSpec}
                    onChange={(e) => handleCellChange(row.id, 'builderSpec', e.target.value)}
                    placeholder="Nhập tuyên bố tự đáp ứng của nhà thầu thầu..."
                    className="w-full bg-transparent text-slate-600 text-[10.5px] border-none focus:ring-1 focus:ring-blue-500 rounded px-0.5 leading-tight resize-y h-12 custom-scrollbar"
                  />
                </td>

                {/* AI TRÍCH XUẤT */}
                <td className="py-1 px-1.5 bg-blue-50/15 border-r border-slate-200 font-mono text-[10px] text-slate-700 relative">
                  <textarea
                    value={row.extractedCatalog}
                    onChange={(e) => handleCellChange(row.id, 'extractedCatalog', e.target.value)}
                    placeholder={isChecking ? "Đang trích xuất..." : "Chưa có dữ liệu AI hoặc bấm để viết sửa đổi..."}
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded p-0.5 leading-normal h-12 focus:bg-white resize-y custom-scrollbar"
                  />
                </td>

                {/* MỨC ĐỘ ĐÁP ỨNG */}
                <td className="py-1 px-1.5 bg-blue-50/15 border-r border-slate-200 text-center">
                  <div className="flex flex-col items-center justify-center gap-1">
                    {renderComplianceBadge(row.complianceLevel, row.id)}
                    
                    <select
                      value={row.complianceLevel || ''}
                      onChange={(e) => handleCellChange(row.id, 'complianceLevel', e.target.value as any)}
                      className="text-[9px] font-sans bg-white border border-slate-250 rounded px-1 py-0.5 mt-0.5 font-medium text-slate-600 focus:outline-none"
                    >
                      <option value="">-- Sửa --</option>
                      <option value="Đáp ứng">Đáp ứng</option>
                      <option value="Không đáp ứng">Không đáp ứng</option>
                      <option value="Vượt trội">Vượt trội</option>
                      <option value="Chưa đánh giá">Chưa đánh giá</option>
                    </select>
                  </div>
                </td>

                {/* GHI CHÚ */}
                <td className="py-1 px-1.5 bg-blue-50/15">
                  <textarea
                    value={row.notes}
                    onChange={(e) => handleCellChange(row.id, 'notes', e.target.value)}
                    placeholder={isChecking ? "Đang lập luận phân tích..." : "Nhận xét chi tiết từ AI và thủ công..."}
                    className="w-full bg-transparent border-none focus:ring-1 focus:ring-blue-500 rounded p-0.5 leading-tight h-12 focus:bg-white resize-y custom-scrollbar text-slate-600 text-[10.5px]"
                  />
                </td>

                {/* HÀNH ĐỘNG XÓA */}
                <td className="py-1 px-1 text-center">
                  <button
                    onClick={() => handleDeleteRow(row.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                    title="Xóa dòng này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}

            {rows.length === 0 && (
              <tr>
                <td colSpan={11} className="py-8 text-center text-slate-400 text-xs">
                  Chưa có dòng thông số kỹ thuật nào. Bấm nút Thêm dòng thông số mới bên dưới để tạo!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer controls */}
      <div className="p-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
        <button
          onClick={handleAddRow}
          className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-bold px-2.5 py-1.5 border border-slate-250 rounded transition-colors shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5 text-slate-500" />
          <span>Thêm dòng mới</span>
        </button>

        <span className="text-[10px] text-slate-500 font-semibold">
          💡 Tất cả các ô dữ liệu đều có thể chỉnh sửa trực tiếp.
        </span>
      </div>

      {/* AI Raw Text Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-lg border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400 animate-pulse" />
                <h3 className="text-sm font-bold">AI Bóc tách Tài liệu Tuyên bố đáp ứng thô</h3>
              </div>
              <button 
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 flex-1 flex flex-col min-h-0 bg-slate-50">
              <div className="mb-2 text-xs text-slate-600 leading-snug">
                <p className="font-bold text-slate-800">💡 Hướng dẫn copy-paste:</p>
                Mở tài liệu tuyên bố thầu (file Word .docx hoặc file PDF) của dự án thầu, chọn toàn bộ (Ctrl+A), copy và dán trực tiếp vào ô bên dưới. AI Gemini sẽ tự động thông minh nhận dạng các cột <strong>STT, Hạng mục, Đề xuất kỹ thuật tối thiểu (E-HSMT)</strong> và <strong>Tuyên bố tự đáp ứng của nhà thầu</strong> để nạp thẳng lên lưới spreadsheet!
              </div>

              <textarea
                value={importRawText}
                onChange={(e) => setImportRawText(e.target.value)}
                placeholder="Dán toàn văn bản text tài liệu Hồ sơ yêu cầu thầu/Tuyên bố thầu lộn xộn ở đây..."
                disabled={isParsingDeclaration}
                className="flex-1 w-full p-3 border border-slate-300 rounded font-mono text-xs text-slate-700 bg-white resize-none focus:ring-1 focus:ring-blue-500 focus:outline-hidden min-h-[220px]"
              />
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                onClick={() => setShowImportModal(false)}
                disabled={isParsingDeclaration}
                className="px-3 py-1.5 border border-slate-250 text-slate-700 rounded text-xs font-bold bg-white hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Đóng
              </button>

              <button
                onClick={handleAiParseDeclaration}
                disabled={isParsingDeclaration || !importRawText.trim()}
                className={`inline-flex items-center gap-1.5 text-white text-xs font-bold px-4 py-1.5 rounded transition-all ${
                  isParsingDeclaration || !importRawText.trim()
                    ? 'bg-blue-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-750 bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {isParsingDeclaration ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>AI đang bóc tách lập bảng... (Mất tầm 10s)</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Chạy AI bóc tách nạp bảng 🚀</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
});