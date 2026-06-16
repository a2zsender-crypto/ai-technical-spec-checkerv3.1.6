import React, { useState } from 'react';
import { Trash2, FolderOpen, Save, Play, Plus, Clock } from 'lucide-react';
import { ProjectSession } from '../types';

interface ProductSelectorProps {
  savedSessions: ProjectSession[];
  currentSessionId: string | null;
  onSaveSession: (name: string) => void;
  onLoadSession: (session: ProjectSession) => void;
  onDeleteSession: (id: string) => void;
  onNewSession: () => void;
  hasData: boolean;
}

export const ProductSelector: React.FC<ProductSelectorProps> = ({
  savedSessions,
  currentSessionId,
  onSaveSession,
  onLoadSession,
  onDeleteSession,
  onNewSession,
  hasData
}) => {
  const [sessionName, setSessionName] = useState('');
  const currentSession = savedSessions.find(s => s.id === currentSessionId);

  const handleSave = () => {
    if (!sessionName.trim() && !currentSession) {
      alert("Vui lòng nhập tên cho dự án / phiên làm việc mới.");
      return;
    }
    onSaveSession(sessionName.trim() || currentSession?.name || `Dự án ngày ${new Date().toLocaleDateString('vi-VN')}`);
    setSessionName('');
  };

  return (
    <div className="bg-white rounded-md border border-slate-200 p-4 shadow-sm font-sans">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        
        {/* Phần nhập liệu & Hành động Session hiện tại */}
        <div className="flex-1">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-1">
            <span className="p-1 bg-blue-50 text-blue-600 rounded">
              <FolderOpen className="w-4 h-4" />
            </span>
            <span>Bước 1: Quản lý Dự án Đối chiếu</span>
          </h2>
          <p className="text-[11px] text-slate-500 leading-relaxed max-w-2xl mb-4">
            Lưu lại tiến độ đối chiếu cấu hình hiện tại hoặc tải lên một dự án đã lưu. Việc xóa dự án sẽ gỡ bỏ hoàn toàn mọi dữ liệu khai báo, catalogue và mapping AI liên quan.
          </p>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <input
              type="text"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder={currentSession ? `Đang mở: ${currentSession.name}` : "Nhập tên dự án mới để lưu..."}
              className="text-xs border border-slate-300 rounded px-2.5 py-1.5 w-full md:w-64 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
            
            <button
              onClick={handleSave}
              disabled={!hasData}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded transition-all bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              title="Lưu tiến độ bảng lưới và cấu hình hiện tại"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{currentSession ? 'Lưu đè tiến độ' : 'Lưu dự án mới'}</span>
            </button>
            
            <button
              onClick={onNewSession}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded transition-all bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 shadow-sm"
              title="Tạo lưới màn hình mới tinh"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo dự án trống</span>
            </button>
          </div>
        </div>

        {/* Danh sách các Session đã lưu */}
        <div className="w-full md:w-1/2 lg:w-1/3 bg-slate-50 border border-slate-200 rounded p-2 max-h-[160px] flex flex-col">
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 shrink-0 flex items-center gap-1 px-1">
            <Clock className="w-3 h-3" />
            Dự án đã lưu ({savedSessions.length})
          </h3>
          
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
            {savedSessions.length === 0 ? (
              <div className="text-[11px] text-slate-400 italic text-center py-4">
                Chưa có dự án nào được lưu.
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {savedSessions.map(session => (
                  <div 
                    key={session.id} 
                    className={`flex items-center justify-between p-2 rounded border text-xs bg-white ${
                      currentSessionId === session.id 
                        ? 'border-blue-400 shadow-sm bg-blue-50/20' 
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className={`font-semibold truncate ${currentSessionId === session.id ? 'text-blue-700' : 'text-slate-700'}`}>
                        {session.name}
                      </div>
                      <div className="text-[9px] text-slate-400 mt-0.5 font-mono">
                        {new Date(session.updatedAt).toLocaleString('vi-VN')}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 shrink-0">
                      {currentSessionId !== session.id && (
                        <button
                          onClick={() => onLoadSession(session)}
                          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors bg-blue-50"
                          title="Tiếp tục làm việc dự án này"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if(window.confirm(`Bạn có chắc muốn xóa vĩnh viễn dự án "${session.name}" không? Toàn bộ dữ liệu của dự án này sẽ biến mất.`)) {
                            onDeleteSession(session.id);
                          }
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-100 rounded transition-colors bg-rose-50"
                        title="Xóa vĩnh viễn"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
};