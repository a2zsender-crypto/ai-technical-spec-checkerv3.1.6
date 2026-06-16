import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { SpecRow, CatalogItem, ProjectSession } from './types';
import { ProductSelector } from './components/ProductSelector';
import { CatalogEditor } from './components/CatalogEditor';
import { ComplianceTable } from './components/ComplianceTable';
import { ProductCatalogMapper, ProductBlock } from './components/ProductCatalogMapper';
import { 
  Sparkles, 
  AlertTriangle, 
  Info,
  Cpu,
  FileCheck2
} from 'lucide-react';

export default function App() {
  const [activeRows, setActiveRows] = useState<SpecRow[]>(() => {
    const saved = localStorage.getItem('specchecker_active_rows');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [catalogs, setCatalogs] = useState<CatalogItem[]>(() => {
    const saved = localStorage.getItem('specchecker_catalogs');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [activeCatalogId, setActiveCatalogId] = useState<string>(() => {
    return localStorage.getItem('specchecker_active_catalog_id') || '';
  });

  const [productCatalogMaps, setProductCatalogMaps] = useState<Record<string, string[]>>(() => {
    const saved = localStorage.getItem('specchecker_product_catalog_maps');
    return saved ? JSON.parse(saved) : {};
  });

  const [savedSessions, setSavedSessions] = useState<ProjectSession[]>(() => {
    const saved = localStorage.getItem('specchecker_saved_sessions');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(() => {
    return localStorage.getItem('specchecker_current_session_id') || null;
  });
  
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isAutoMatchingAI, setIsAutoMatchingAI] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [allowRecheck, setAllowRecheck] = useState<boolean>(false);

  // GIẢI PHÁP CHỐNG LAG BƯỚC 2: Sử dụng useRef để lưu trữ tham chiếu State mới nhất, 
  // giúp các hàm useCallback phía dưới KHÔNG bị thay đổi Reference, ngăn chặn re-render bảng lưới.
  const stateRef = useRef({ activeRows, catalogs, productCatalogMaps, allowRecheck });
  useEffect(() => {
    stateRef.current = { activeRows, catalogs, productCatalogMaps, allowRecheck };
  }, [activeRows, catalogs, productCatalogMaps, allowRecheck]);

  // Persistence hooks
  useEffect(() => {
    localStorage.setItem('specchecker_active_rows', JSON.stringify(activeRows));
  }, [activeRows]);

  useEffect(() => {
    localStorage.setItem('specchecker_catalogs', JSON.stringify(catalogs));
  }, [catalogs]);

  useEffect(() => {
    localStorage.setItem('specchecker_active_catalog_id', activeCatalogId);
  }, [activeCatalogId]);

  useEffect(() => {
    localStorage.setItem('specchecker_product_catalog_maps', JSON.stringify(productCatalogMaps));
  }, [productCatalogMaps]);

  useEffect(() => {
    localStorage.setItem('specchecker_saved_sessions', JSON.stringify(savedSessions));
  }, [savedSessions]);

  useEffect(() => {
    if (currentSessionId) {
      localStorage.setItem('specchecker_current_session_id', currentSessionId);
    } else {
      localStorage.removeItem('specchecker_current_session_id');
    }
  }, [currentSessionId]);

  const handleSaveSession = (name: string) => {
    const newSession: ProjectSession = {
      id: currentSessionId || `session-${Date.now()}`,
      name: name || `Dự án ngày ${new Date().toLocaleDateString('vi-VN')}`,
      updatedAt: Date.now(),
      rows: activeRows,
      catalogs: catalogs,
      mapping: productCatalogMaps,
    };

    setSavedSessions(prev => {
      const existingIdx = prev.findIndex(s => s.id === newSession.id);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = newSession;
        return updated;
      }
      return [newSession, ...prev];
    });
    setCurrentSessionId(newSession.id);
    setSuccessMessage(`Đã lưu trữ tiến độ dự án "${newSession.name}" thành công!`);
  };

  const handleLoadSession = (session: ProjectSession) => {
    setActiveRows(session.rows || []);
    setCatalogs(session.catalogs || []);
    setProductCatalogMaps(session.mapping || {});
    setActiveCatalogId(session.catalogs?.[0]?.id || '');
    setCurrentSessionId(session.id);
    setErrorMessage(null);
    setSuccessMessage(`Đã nạp toàn bộ cấu hình dự án "${session.name}" thành công!`);
  };

  const handleClearAllData = useCallback(() => {
    setCurrentSessionId(null);
    setActiveRows([]);
    setCatalogs([]);
    setActiveCatalogId('');
    setProductCatalogMaps({});
    setErrorMessage(null);
    setSuccessMessage(null);
  }, []);

  const handleDeleteSession = (id: string) => {
    setSavedSessions(prev => prev.filter(s => s.id !== id));
    if (currentSessionId === id) {
      handleClearAllData();
    }
    setSuccessMessage(`Đã xóa vĩnh viễn dự án thành công. Mọi dữ liệu liên quan đã bị phá hủy.`);
  };

  const getProductBlocks = useCallback((rows: SpecRow[]): ProductBlock[] => {
    const blocks: ProductBlock[] = [];
    let currentBlock: ProductBlock | null = null;
    
    rows.forEach(row => {
      const cat = row.category?.trim();
      const mod = row.model?.trim();
      
      if (cat || mod || !currentBlock) {
        currentBlock = {
          id: row.id,
          category: cat || (currentBlock ? currentBlock.category : ''),
          model: mod || (currentBlock ? currentBlock.model : ''),
          rowCount: 1,
          rowIds: [row.id]
        };
        blocks.push(currentBlock);
      } else {
        currentBlock.rowCount++;
        currentBlock.rowIds.push(row.id);
      }
    });
    
    return blocks;
  }, []);

  // Tối ưu thuật toán: Chỉ tính toán lại blocks khi file Excel/Bảng dữ liệu thầu có thay đổi
  const blocks = useMemo(() => getProductBlocks(activeRows), [activeRows, getProductBlocks]);

  const getAutoMappedCatalogs = (category: string, model: string, availableCatalogs: CatalogItem[]): string[] => {
    const catIds: string[] = [];
    const catLower = category.toLowerCase().trim();
    const modLower = model.toLowerCase().trim();
    
    availableCatalogs.forEach(c => {
      const nameLower = c.name.toLowerCase();
      if (
        (modLower && nameLower.includes(modLower)) || 
        (catLower && (nameLower.includes(catLower) || catLower.includes(nameLower)))
      ) {
        catIds.push(c.id);
      }
    });
    
    return catIds;
  };

  const handleAutoMatchProductCatalogs = () => {
    const nextMapping: Record<string, string[]> = { ...productCatalogMaps };
    
    blocks.forEach(block => {
      const key = `${block.category || 'Sản phẩm không rõ nhóm'}||${block.model || 'Mã mặc định'}`;
      nextMapping[key] = getAutoMappedCatalogs(block.category, block.model, catalogs);
    });
    
    setProductCatalogMaps(nextMapping);
    setSuccessMessage("Đã phân tích tên Model và tự động liên kết nhanh thành công!");
  };

  const handleAutoMatchWithAI = async () => {
    if (activeRows.length === 0) {
      setErrorMessage("Không có hạng mục sản phẩm thầu nào để đối chiếu tự động. Vui lòng nạp file Excel trước.");
      return;
    }
    if (catalogs.length === 0) {
      setErrorMessage("Chưa có bất kỳ catalog nào để so khớp. Hãy điền hoặc tải lên catalog trước.");
      return;
    }

    setIsAutoMatchingAI(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/auto-match-catalogs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          products: blocks,
          catalogs: catalogs
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Gặp lỗi khi khớp nối Catalogue tự động bằng AI.");
      }

      if (data.success && Array.isArray(data.results)) {
        const nextMapping = { ...productCatalogMaps };
        data.results.forEach((item: any) => {
          if (item.key && Array.isArray(item.mappedCatalogIds)) {
            nextMapping[item.key] = item.mappedCatalogIds;
          }
        });

        setProductCatalogMaps(nextMapping);
        setSuccessMessage("AI đã phân tích sâu ngữ nghĩa từ Model và gán Catalogue tương thích thành thạo!");
      } else {
        throw new Error("Phản hồi so khớp từ AI không đúng định dạng.");
      }
    } catch (err: any) {
      console.error("Auto match AI error:", err);
      setErrorMessage(err.message || "Không thể thực hiện khớp nối tự động bằng AI.");
    } finally {
      setIsAutoMatchingAI(false);
    }
  };

  const handleDeleteBlockOfRows = (rowIds: string[]) => {
    setActiveRows(prevRows => prevRows.filter(row => !rowIds.includes(row.id)));
  };

  const handleRecheckBlockOfRows = async (rowIds: string[]) => {
    setIsChecking(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    setActiveRows(prev => prev.map(row => {
      if (rowIds.includes(row.id)) {
        return { ...row, extractedCatalog: '', complianceLevel: '', notes: '' };
      }
      return row;
    }));

    const nonemptyCatalogs = catalogs.filter(c => c.content.trim() !== '');
    if (nonemptyCatalogs.length === 0) {
      setErrorMessage("Vui lòng nhập cấu hình hoặc tải lên ít nhất một Catalogue sản phẩm ở bước 3.");
      setIsChecking(false);
      return;
    }

    try {
      const blockRows = activeRows.filter(row => rowIds.includes(row.id));
      if (blockRows.length === 0) {
        setIsChecking(false);
        return;
      }

      const validRows = blockRows.filter(row => row.requiredSpec.trim() !== '' || row.builderSpec.trim() !== '');
      if (validRows.length === 0) {
        setActiveRows(prevRows => prevRows.map(row => {
          if (rowIds.includes(row.id)) {
            return { ...row, extractedCatalog: '', complianceLevel: '', notes: '' };
          }
          return row;
        }));
        setSuccessMessage(`AI đã bỏ qua thao tác do toàn bộ các dòng thuộc nhóm này đều trống thông số đối chiếu!`);
        setIsChecking(false);
        return;
      }
      
      const firstRow = blockRows[0];
      const category = firstRow.category || '';
      const model = firstRow.model || '';
      const key = `${category || 'Sản phẩm không rõ nhóm'}||${model || 'Mã mặc định'}`;
      const mappedIds = productCatalogMaps[key] || [];
      
      const mappedCatalogsText = mappedIds
        .map(id => catalogs.find(c => c.id === id))
        .filter(Boolean)
        .map((cat, idx) => `=== TÀI LIỆU CATALOGUE SỐ ${idx + 1}: ${cat!.name} ===\n${cat!.content}\n=== KẾT THÚC TÀI LIỆU SỐ ${idx + 1} ===`)
        .join('\n\n');
      
      const finalCatalogText = mappedCatalogsText || catalogs
        .filter(c => c.content.trim() !== '')
        .map((cat, idx) => `=== TÀI LIỆU CATALOGUE SỐ ${idx + 1}: ${cat.name} ===\n${cat.content}`)
        .join('\n\n');

      const specsPayload = validRows.map(row => ({
        id: row.id,
        stt: row.stt,
        specName: row.specName,
        requiredSpec: row.requiredSpec,
        builderSpec: row.builderSpec
      }));

      const res = await fetch('/api/check-specs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requiredSpecs: specsPayload,
          catalogText: finalCatalogText
        })
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "Gặp lỗi dịch vụ AI");
      }

      if (data.success && Array.isArray(data.results)) {
        setActiveRows(prevRows => prevRows.map(row => {
          if (rowIds.includes(row.id)) {
            const isEmptyRow = row.requiredSpec.trim() === '' && row.builderSpec.trim() === '';
            if (isEmptyRow) {
               return { ...row, extractedCatalog: '', complianceLevel: '', notes: '' };
            }
            const aiResult = data.results.find((r: any) => String(r.id) === String(row.id));
            if (aiResult) {
              return {
                ...row,
                extractedCatalog: aiResult.extractedCatalog || 'Không tìm thấy trong catalogue',
                complianceLevel: aiResult.complianceLevel || 'Không đáp ứng',
                notes: aiResult.notes || ''
              };
            }
          }
          return row;
        }));
        setSuccessMessage(`AI đã hoàn tất đối soát lại thành công cho hạng mục "${category || model || 'Đặc tả'}"!`);
      } else {
        throw new Error("Phản hồi không đúng định dạng JSON");
      }
    } catch (err: any) {
      console.error(err);
      setErrorMessage(`Lỗi đối soát lại: ${err.message || err}`);
    } finally {
      setIsChecking(false);
    }
  };

  const handleSelectCatalog = (id: string) => {
    setActiveCatalogId(id);
  };

  const handleAddCatalog = (name: string, content = '') => {
    const newId = `cat-${Date.now()}`;
    const newCatalog: CatalogItem = { id: newId, name, content };
    setCatalogs(prev => [...prev, newCatalog]);
    setActiveCatalogId(newId);
  };

  const handleRemoveCatalog = (id: string) => {
    setCatalogs(prev => {
      const filtered = prev.filter(c => c.id !== id);
      if (activeCatalogId === id && filtered.length > 0) {
        setActiveCatalogId(filtered[0].id);
      } else if (filtered.length === 0) {
        setActiveCatalogId('');
      }
      return filtered;
    });
  };

  const handleUpdateCatalogContent = (id: string, text: string) => {
    setCatalogs(prev => prev.map(c => c.id === id ? { ...c, content: text } : c));
  };

  const handleUpdateCatalogName = (id: string, name: string) => {
    setCatalogs(prev => prev.map(c => c.id === id ? { ...c, name } : c));
  };

  const handleRowsChange = useCallback((newRows: SpecRow[]) => {
    const { activeRows } = stateRef.current;
    setActiveRows(newRows);
    
    const isSameList = newRows.length === activeRows.length && 
      newRows.every((row, idx) => row.id === activeRows[idx]?.id);
      
    if (!isSameList) {
      setProductCatalogMaps({});
    }
  }, []);

  const isBlockChecked = (block: ProductBlock) => {
    const blockRows = activeRows.filter(row => block.rowIds.includes(row.id));
    return blockRows.some(row => row.complianceLevel && row.complianceLevel !== 'Chưa đánh giá' && row.complianceLevel !== '');
  };

  const handleRunAiCheck = useCallback(async () => {
    const { activeRows, catalogs, productCatalogMaps, allowRecheck } = stateRef.current;

    if (activeRows.length === 0) {
      setErrorMessage("Không có thông số yêu cầu kỹ thuật nào để đối chiếu. Hãy tải file CSV hoặc dán văn bản bóc tách thô.");
      return;
    }

    const nonemptyCatalogs = catalogs.filter(c => c.content.trim() !== '');
    if (nonemptyCatalogs.length === 0) {
      setErrorMessage("Vui lòng nhập cấu hình hoặc tải lên ít nhất một Catalogue sản phẩm ở bước 3.");
      return;
    }

    const currentBlocks = getProductBlocks(activeRows);
    
    const blocksWithCatalogs = currentBlocks.filter(b => {
      const key = `${b.category || 'Sản phẩm không rõ nhóm'}||${b.model || 'Mã mặc định'}`;
      const mappedIds = productCatalogMaps[key] || [];
      return mappedIds.length > 0;
    });

    if (blocksWithCatalogs.length === 0) {
      setErrorMessage("Chao bạn, chưa có danh mục sản phẩm nào được gán Catalogue đối chiếu ở Bước 2. Vui lòng chọn gán ít nhất một Catalogue cho tối thiểu 1 sản phẩm trước khi chạy AI.");
      return;
    }

    const blocksToRun = allowRecheck 
      ? blocksWithCatalogs 
      : blocksWithCatalogs.filter(b => {
          const blockRows = activeRows.filter(row => b.rowIds.includes(row.id));
          return !blockRows.some(row => row.complianceLevel && row.complianceLevel !== 'Chưa đánh giá' && row.complianceLevel !== '');
        });

    if (blocksToRun.length === 0) {
      setSuccessMessage("Tất cả các hạng mục có Catalogue gán đều đã được đối chiếu trước đó. Bật tùy chọn 'Cho phép đối chiếu lại các mục đã duyệt' ở Bước 2 nếu muốn đối soát lại.");
      return;
    }

    setIsChecking(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    let completedCount = 0;
    const failedBlocks: string[] = [];

    try {
      const checkPromises = blocksToRun.map(async (block) => {
        const key = `${block.category || 'Sản phẩm không rõ nhóm'}||${block.model || 'Mã mặc định'}`;
        const mappedIds = productCatalogMaps[key] || [];
        
        const mappedCatalogsText = mappedIds
          .map(id => catalogs.find(c => c.id === id))
          .filter(Boolean)
          .map((cat, idx) => `=== TÀI LIỆU CATALOGUE SỐ ${idx + 1}: ${cat!.name} ===\n${cat!.content}\n=== KẾT THÚC TÀI LIỆU SỐ ${idx + 1} ===`)
          .join('\n\n');
        
        const finalCatalogText = mappedCatalogsText || catalogs
          .filter(c => c.content.trim() !== '')
          .map((cat, idx) => `=== TÀI LIỆU CATALOGUE SỐ ${idx + 1}: ${cat.name} ===\n${cat.content}`)
          .join('\n\n');

        const blockRows = activeRows.filter(row => block.rowIds.includes(row.id));
        
        const validRows = blockRows.filter(row => row.requiredSpec.trim() !== '' || row.builderSpec.trim() !== '');

        if (validRows.length === 0) {
            setActiveRows(prevRows => prevRows.map(row => {
              if (block.rowIds.includes(row.id)) {
                 return { ...row, extractedCatalog: '', complianceLevel: '', notes: '' };
              }
              return row;
            }));
            completedCount++;
            return;
        }

        const specsPayload = validRows.map(row => ({
          id: row.id,
          stt: row.stt,
          specName: row.specName,
          requiredSpec: row.requiredSpec,
          builderSpec: row.builderSpec
        }));

        try {
          const res = await fetch('/api/check-specs', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              requiredSpecs: specsPayload,
              catalogText: finalCatalogText
            })
          });

          const data = await res.json();
          if (!res.ok || data.error) {
            throw new Error(data.error || "Lỗi API");
          }

          if (data.success && Array.isArray(data.results)) {
            setActiveRows(prevRows => prevRows.map(row => {
              if (block.rowIds.includes(row.id)) {
                const isEmptyRow = row.requiredSpec.trim() === '' && row.builderSpec.trim() === '';
                if (isEmptyRow) {
                   return { ...row, extractedCatalog: '', complianceLevel: '', notes: '' };
                }

                const aiResult = data.results.find((r: any) => String(r.id) === String(row.id));
                if (aiResult) {
                  return {
                    ...row,
                    extractedCatalog: aiResult.extractedCatalog || 'Không tìm thấy trong catalogue',
                    complianceLevel: aiResult.complianceLevel || 'Không đáp ứng',
                    notes: aiResult.notes || ''
                  };
                }
              }
              return row;
            }));
            completedCount++;
          } else {
            throw new Error("Phản hồi sai cấu trúc JSON");
          }
        } catch (err: any) {
          console.error(`Lỗi đối chiếu block ${key}:`, err);
          failedBlocks.push(block.category || 'Sản phẩm thầu');
        }
      });

      await Promise.all(checkPromises);

      if (failedBlocks.length > 0) {
        setErrorMessage(`Đã xảy ra lỗi khi AI đối soát chéo một số hạng mục sản phẩm thầu: ${failedBlocks.join(', ')}. Xin vui lòng thử lại hoặc rà soát dung lượng đoạn catalogue.`);
      } else {
        const skippedCount = blocksWithCatalogs.length - blocksToRun.length;
        if (skippedCount > 0) {
          setSuccessMessage(`AI đã hoàn tất đối soát chéo thành công cho ${blocksToRun.length} nhóm hạng mục thầu (đã tự động bỏ qua ${skippedCount} hạng mục đã đối chiếu trước đó)!`);
        } else {
          setSuccessMessage(`AI đã hoàn tất đối soát chéo thành công cho tất cả ${blocksToRun.length} nhóm hạng mục thầu được gán Catalogue chỉ định!`);
        }
      }

    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "Không thể kết nối với dịch vụ AI Gemini. Kính mong bạn hãy kiểm tra lại cấu hình API Key.");
    } finally {
      setIsChecking(false);
    }
  }, [getProductBlocks]);

  const handleResetOrig = useCallback(() => {
    handleClearAllData();
  }, [handleClearAllData]);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col antialiased">
      <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md h-12 flex items-center">
        <div className="w-full px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 id="app-title" className="text-sm font-bold tracking-tight">
                  AI SpecChecker Enterprise <span className="text-blue-400 font-normal text-xs">| v3.1.5.3 Compliant</span>
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="hidden sm:flex items-center gap-1.5 text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded border border-slate-700 font-mono text-[10px]">
              <Cpu className="w-3 h-3 text-slate-400" />
              <span>Power by:</span>
              <span className="text-blue-400">Lmstudio</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-4 py-3 flex flex-col gap-3">
        
        {/* Step 1: Quản lý Phiên làm việc / Dự án */}
        <ProductSelector
          savedSessions={savedSessions}
          currentSessionId={currentSessionId}
          onSaveSession={handleSaveSession}
          onLoadSession={handleLoadSession}
          onDeleteSession={handleDeleteSession}
          onNewSession={handleClearAllData}
          hasData={activeRows.length > 0 || catalogs.length > 0}
        />

        {/* Notifications Bar */}
        {errorMessage && (
          <div className="bg-red-50 border-l-4 border-red-500 p-2.5 rounded text-red-900 flex items-start gap-2 shadow-xs animate-fadeIn">
            <AlertTriangle className="w-4 h-4 text-red-650 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-xs block">⚠️ Lỗi hệ thống:</strong>
              <p className="text-[11px] leading-snug">{errorMessage}</p>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="bg-emerald-50 border-l-4 border-emerald-500 p-2.5 rounded text-emerald-950 flex items-start gap-2 shadow-xs animate-fadeIn">
            <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-xs block">✨ Hoàn tất thao tác:</strong>
              <p className="text-[11px] leading-snug">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Step 2: Extract & Map Catalogues to dynamic thầu items */}
        <ProductCatalogMapper
          blocks={blocks}
          catalogs={catalogs}
          mapping={productCatalogMaps}
          onMappingChange={setProductCatalogMaps}
          onAutoMatch={handleAutoMatchProductCatalogs}
          onAutoMatchAI={handleAutoMatchWithAI}
          isAutoMatchingAI={isAutoMatchingAI}
          onDeleteBlock={handleDeleteBlockOfRows}
          isBlockChecked={isBlockChecked}
          onRecheckBlock={handleRecheckBlockOfRows}
          allowRecheck={allowRecheck}
          onAllowRecheckChange={setAllowRecheck}
        />

        {/* Dynamic Split Screen Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          
          {/* STEP 3: Catalogs Editor (Left 4 cols) */}
          <div className="lg:col-span-4 h-full min-w-0">
            <CatalogEditor
              catalogs={catalogs}
              activeCatalogId={activeCatalogId}
              onSelectCatalog={handleSelectCatalog}
              onAddCatalog={handleAddCatalog}
              onRemoveCatalog={handleRemoveCatalog}
              onUpdateCatalogContent={handleUpdateCatalogContent}
              onUpdateCatalogName={handleUpdateCatalogName}
            />
          </div>

          {/* STEP 4: Compliance Spreadsheet Table (Right 8 cols) */}
          <div className="lg:col-span-8 h-full min-w-0">
            <ComplianceTable
              rows={activeRows}
              onRowsChange={handleRowsChange}
              onRunAiCheck={handleRunAiCheck}
              isChecking={isChecking}
              onReset={handleResetOrig}
              onClearAll={handleClearAllData}
            />
          </div>

        </div>

        {/* Helpful user guide bottom banner */}
        <div className="bg-white rounded-md border border-slate-200 p-3 shadow-xs">
          <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mb-2">
            <Info className="w-4 h-4 text-blue-500" />
            <span>📖 Hướng dẫn thẩm định & đối soát thông số bằng AI</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-slate-600 leading-snug">
            <div className="flex gap-2">
              <div className="text-blue-600 bg-blue-50 font-bold w-5 h-5 rounded flex items-center justify-center shrink-0 text-xs">1</div>
              <div>
                <p className="font-bold text-slate-800 mb-0.5">Nạp bảng yêu cầu thầu & Tuyên bố đáp ứng</p>
                Nạp tệp danh sách (.csv), hoặc copy và dán văn bản bóc tách thô bất kỳ (AI tự xây dựng thành bảng lưới Excel!).
              </div>
            </div>

            <div className="flex gap-2">
              <div className="text-blue-600 bg-blue-50 font-bold w-5 h-5 rounded flex items-center justify-center shrink-0 text-xs">2</div>
              <div>
                <p className="font-bold text-slate-800 mb-0.5">Tải lên nhiều Catalogue</p>
                Tải lên và quản lý đồng thời nhiều văn bản Catalogue của các sản phẩm phụ trợ khác nhau. Chỉnh sửa văn bản trực tiếp.
              </div>
            </div>

            <div className="flex gap-2">
              <div className="text-blue-600 bg-blue-50 font-bold w-5 h-5 rounded flex items-center justify-center shrink-0 text-xs">3</div>
              <div>
                <p className="font-bold text-slate-800 mb-0.5">Đối chiếu thông minh chéo</p>
                Bấm <strong className="font-bold text-blue-650 text-blue-700">Chạy AI đối chiếu</strong>. AI sẽ đối soát chéo toàn bộ các Catalogue, kết xuất báo cáo nhanh và định vị số trang chuẩn xác!
              </div>
            </div>
          </div>
        </div>

      </main>

      {/* Footer section */}
      <footer className="bg-slate-900 text-slate-400 text-[10px] py-2.5 mt-auto border-t border-slate-800">
        <div className="w-full px-4 flex flex-col md:flex-row items-center justify-between gap-2">
          <div>
            <span>Hệ thống thẩm định hồ sơ kỹ thuật đấu thầu ứng dụng Generative AI thông minh.</span>
          </div>
          <div className="flex items-center gap-3 text-slate-500 font-mono">
            <span>Phiên bản v3.1.5.3</span>
            <span>•</span>
            <span>APAC-South Spec Engine</span>
          </div>
        </div>
      </footer>
    </div>
  );
}