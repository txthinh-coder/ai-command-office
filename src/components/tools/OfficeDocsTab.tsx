import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FileText,
  Italic,
  List,
  Plus,
  Printer,
  Redo2,
  Search,
  Send,
  Underline,
  Undo2,
  Upload,
} from 'lucide-react';
import { useOfficeStore } from '../../store/useOfficeStore';

interface LoadedExcelDoc {
  kind: 'excel';
  fileName: string;
  sheets: Record<string, string[][]>;
  sheetNames: string[];
}

interface LoadedWordDoc {
  kind: 'word';
  fileName: string;
  html: string;
  rawText: string;
}

interface LoadedPdfDoc {
  kind: 'pdf';
  fileName: string;
  blobUrl: string;
  base64: string;
  sizeBytes: number;
}

type LoadedDoc = LoadedExcelDoc | LoadedWordDoc | LoadedPdfDoc;

interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  bg?: 'none' | 'yellow' | 'green' | 'blue';
}

type MenuId = 'file' | 'edit' | 'view' | 'insert' | 'format' | 'data';

function colIndexToLetter(col: number): string {
  let n = col + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const SAMPLE_INVENTORY_ROWS: string[][] = [
  ['Chi nhánh', 'Hostname', 'Loại thiết bị', 'IP', 'MAC Address', 'Switch & Port', 'Trạng thái', 'Last Seen'],
  ['CN-HCM', 'RTR-BIDV-01', 'Router', '10.10.0.1', '00:0C:29:AA:00:01', 'WAN VNPT', 'Online', '1 phút trước'],
  ['CN-HCM', 'SW-ACC-T1', 'Access Switch', '10.10.1.11', '68:CA:E4:DD:00:11', 'SW-CORE-01 Te1/0/2', 'Online', '1 phút trước'],
  ['CN-HCM', 'PC-GDV-01', 'Máy trạm PC', '10.10.10.21', '00:1A:2B:3C:4D:05', 'SW-ACC-T1 Gi1/0/5', 'Online', '2 phút trước'],
  ['CN-HCM', 'ATM-CN01-01', 'ATM (Riêng)', '10.10.20.11', 'D4:BE:D9:88:11:14', 'SW-ACC-T1 Gi1/0/14', 'Online', '30 giây trước'],
  ['CN-HCM', 'PC-KT-05', 'Máy trạm PC', '10.10.15.29', 'A4:BB:6D:91:00:12', 'SW-ACC-T2 Gi1/0/12', 'Cảnh báo', '4 giờ trước'],
  ['', '', '', '', '', '', '', ''],
  ['', '', '', '', '', '', '', ''],
];

const SAMPLE_SOFTWARE_ROWS: string[][] = [
  ['Máy trạm', 'Phần mềm', 'Phiên bản', 'Ngày thu thập', 'Nguồn', 'Trạng thái đối chiếu'],
  ['PC-GDV-01', 'Google Chrome Enterprise', '131.0.6778', '2026-11-29', 'PDQ Inventory', 'Được phép'],
  ['PC-GDV-01', 'BIDV SmartPKI Client', '3.4.2', '2026-11-29', 'GLPI Agent', 'Được phép'],
  ['PC-TD-07', 'AnyDesk Portable', '8.0.10', '2026-11-29', 'PDQ Inventory', 'Không có trong danh sách được phép'],
  ['PC-KT-04', 'WinRAR Trial', '6.24', '2026-11-29', 'GLPI Agent', 'Cần xác minh'],
  ['', '', '', '', '', ''],
];

const SAMPLE_WORD_HTML = `
<h1 style="color:#004D4A;border-bottom:2px solid #006B68;padding-bottom:6px;">BIÊN BẢN RÀ SOÁT HỆ THỐNG MẠNG &amp; THIẾT BỊ CHI NHÁNH</h1>
<p><i>Đơn vị: BIDV TTCNTT • Chế độ rà soát chuẩn chỉ đọc (Read-Only)</i></p>
<h2 style="color:#006B68;margin-top:18px;">1. THÔNG TIN CHUNG</h2>
<ul>
  <li><b>Chi nhánh:</b> CN TP.HCM (CN-01)</li>
  <li><b>Thời điểm kiểm tra:</b> 29/11/2026</li>
  <li><b>Nguồn dữ liệu đối chiếu:</b> SNMPv3 Read-Only, Zabbix WAN SLA, PDQ Inventory</li>
</ul>
<h2 style="color:#006B68;margin-top:18px;">2. KẾT QUẢ KIỂM KÊ &amp; KÊNH TRUYỀN</h2>
<p>Toàn bộ 4 Router/Firewall và 14 ATM (phân vùng riêng) đang hoạt động bình thường. Phát hiện 01 cổng Access Switch (<code>Gi1/0/18</code>) có hiện tượng Port Flapping cần kiểm tra dây patch cord.</p>
<h2 style="color:#006B68;margin-top:18px;">3. ĐỀ XUẤT &amp; PHÊ DUYỆT</h2>
<p>Mọi điều chỉnh cấu hình mạng hoặc triển khai gói PDQ đều phải có phiếu Change Request phê duyệt trước khi thực hiện ngoài giờ giao dịch.</p>
`;

function cloneGrid(rows: string[][]): string[][] {
  return rows.map((r) => [...r]);
}

export const OfficeDocsTab: React.FC = () => {
  const addTaskAttachments = useOfficeStore((s) => s.addTaskAttachments);
  const setTaskInput = useOfficeStore((s) => s.setTaskInput);

  const [doc, setDoc] = useState<LoadedDoc>({
    kind: 'excel',
    fileName: 'Bang_Kiem_Ke_Mang_BIDV.xlsx',
    sheetNames: ['Kiểm kê Thiết bị', 'Rà soát Phần mềm'],
    sheets: {
      'Kiểm kê Thiết bị': cloneGrid(SAMPLE_INVENTORY_ROWS),
      'Rà soát Phần mềm': cloneGrid(SAMPLE_SOFTWARE_ROWS),
    },
  });
  const [activeSheet, setActiveSheet] = useState('Kiểm kê Thiết bị');
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({
    r: 0,
    c: 0,
  });
  const [cellStyles, setCellStyles] = useState<Record<string, CellStyle>>({});
  const [undoStack, setUndoStack] = useState<Record<string, string[][]>[]>([]);
  const [redoStack, setRedoStack] = useState<Record<string, string[][]>[]>([]);

  // View preferences
  const [showGridlines, setShowGridlines] = useState(true);
  const [showFormulaBar, setShowFormulaBar] = useState(true);
  const [showWordOutline, setShowWordOutline] = useState(true);
  const [zoomPct, setZoomPct] = useState<number>(100);

  // Interactive Menu Bar state
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);
  const wordEditorRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const pushExcelUndo = (sheets: Record<string, string[][]>) => {
    const snap: Record<string, string[][]> = {};
    Object.keys(sheets).forEach((k) => {
      snap[k] = cloneGrid(sheets[k]);
    });
    setUndoStack((prev) => [...prev.slice(-19), snap]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    setOpenMenu(null);
    if (doc.kind === 'word') {
      document.execCommand('undo');
      wordEditorRef.current?.focus();
      notify('↩️ Đã hoàn tác trong tài liệu Word');
      return;
    }
    if (doc.kind !== 'excel') return;
    if (undoStack.length === 0) {
      notify('Không có bước nào để hoàn tác.');
      return;
    }
    const last = undoStack[undoStack.length - 1];
    const currSnap: Record<string, string[][]> = {};
    Object.keys(doc.sheets).forEach((k) => {
      currSnap[k] = cloneGrid(doc.sheets[k]);
    });
    setRedoStack((prev) => [...prev.slice(-19), currSnap]);
    setUndoStack((prev) => prev.slice(0, -1));
    setDoc((prev) => (prev.kind === 'excel' ? { ...prev, sheets: last } : prev));
    notify('↩️ Đã hoàn tác thay đổi trang tính');
  };

  const handleRedo = () => {
    setOpenMenu(null);
    if (doc.kind === 'word') {
      document.execCommand('redo');
      wordEditorRef.current?.focus();
      notify('↪️ Đã làm lại trong tài liệu Word');
      return;
    }
    if (doc.kind !== 'excel') return;
    if (redoStack.length === 0) {
      notify('Không có bước nào để làm lại.');
      return;
    }
    const next = redoStack[redoStack.length - 1];
    const currSnap: Record<string, string[][]> = {};
    Object.keys(doc.sheets).forEach((k) => {
      currSnap[k] = cloneGrid(doc.sheets[k]);
    });
    setUndoStack((prev) => [...prev.slice(-19), currSnap]);
    setRedoStack((prev) => prev.slice(0, -1));
    setDoc((prev) => (prev.kind === 'excel' ? { ...prev, sheets: next } : prev));
    notify('↪️ Đã làm lại thao tác trang tính');
  };

  const switchToSampleWord = () => {
    setOpenMenu(null);
    setDoc({
      kind: 'word',
      fileName: 'Bien_Ban_Ra_Soat_IT_BIDV.docx',
      html: SAMPLE_WORD_HTML,
      rawText: 'Biên bản rà soát hệ thống mạng & thiết bị chi nhánh BIDV.',
    });
  };

  const switchToSampleExcel = () => {
    setOpenMenu(null);
    setDoc({
      kind: 'excel',
      fileName: 'Bang_Kiem_Ke_Mang_BIDV.xlsx',
      sheetNames: ['Kiểm kê Thiết bị', 'Rà soát Phần mềm'],
      sheets: {
        'Kiểm kê Thiết bị': cloneGrid(SAMPLE_INVENTORY_ROWS),
        'Rà soát Phần mềm': cloneGrid(SAMPLE_SOFTWARE_ROWS),
      },
    });
    setActiveSheet('Kiểm kê Thiết bị');
    setSelectedCell({ r: 0, c: 0 });
    setCellStyles({});
  };

  const handleCreateBlank = () => {
    setOpenMenu(null);
    if (doc.kind === 'excel') {
      const empty = Array.from({ length: 15 }, () => Array(8).fill(''));
      setDoc({
        kind: 'excel',
        fileName: 'Bang_Tinh_Moi.xlsx',
        sheetNames: ['Trang tính 1'],
        sheets: { 'Trang tính 1': empty },
      });
      setActiveSheet('Trang tính 1');
      setSelectedCell({ r: 0, c: 0 });
      setCellStyles({});
      notify('✓ Đã tạo trang tính Excel trống mới');
    } else {
      setDoc({
        kind: 'word',
        fileName: 'Tai_Lieu_Moi.docx',
        html: '<h1>Tiêu đề tài liệu mới</h1><p>Nhập nội dung tại đây...</p>',
        rawText: 'Tiêu đề tài liệu mới',
      });
      notify('✓ Đã tạo tài liệu Word trống mới');
    }
  };

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    try {
      const arrayBuffer = await file.arrayBuffer();
      if (ext === 'pdf') {
        const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            resolve(res.includes(',') ? res.split(',')[1] : '');
          };
          reader.onerror = () => reject(new Error('Không thể đọc dữ liệu PDF'));
          reader.readAsDataURL(file);
        });
        setDoc((prev) => {
          if (prev.kind === 'pdf') URL.revokeObjectURL(prev.blobUrl);
          return {
            kind: 'pdf',
            fileName: file.name,
            blobUrl,
            base64,
            sizeBytes: file.size,
          };
        });
        notify(
          `📕 Đã mở tệp PDF "${file.name}" (${(file.size / 1024).toFixed(1)} KB) — có thể xem trực tiếp hoặc bấm "Gửi AI phân tích"!`
        );
      } else if (ext === 'docx') {
        const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
        const rawResult = await mammoth.extractRawText({ arrayBuffer });
        setDoc((prev) => {
          if (prev.kind === 'pdf') URL.revokeObjectURL(prev.blobUrl);
          return {
            kind: 'word',
            fileName: file.name,
            html: htmlResult.value || '<p>(Tài liệu Word trống)</p>',
            rawText: rawResult.value || '',
          };
        });
        notify(`✓ Đã mở tệp Word "${file.name}"`);
      } else if (['xlsx', 'xls', 'csv'].includes(ext)) {
        const wb = XLSX.read(arrayBuffer, { type: 'array' });
        const sheets: Record<string, string[][]> = {};
        wb.SheetNames.forEach((name) => {
          const ws = wb.Sheets[name];
          const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
            header: 1,
            defval: '',
          });
          const normalized = rows.map((r) =>
            (Array.isArray(r) ? r : []).map((c) => String(c ?? ''))
          );
          const maxCols = Math.max(8, ...normalized.map((r) => r.length));
          const padded = normalized.map((r) => [
            ...r,
            ...Array(Math.max(0, maxCols - r.length)).fill(''),
          ]);
          while (padded.length < 15) {
            padded.push(Array(maxCols).fill(''));
          }
          sheets[name] = padded;
        });
        setDoc((prev) => {
          if (prev.kind === 'pdf') URL.revokeObjectURL(prev.blobUrl);
          return {
            kind: 'excel',
            fileName: file.name,
            sheetNames: wb.SheetNames,
            sheets,
          };
        });
        setActiveSheet(wb.SheetNames[0] || '');
        setSelectedCell({ r: 0, c: 0 });
        setCellStyles({});
        setSearchTerm('');
        notify(`✓ Đã mở bảng tính "${file.name}" (${wb.SheetNames.length} sheet)`);
      } else {
        setError('Chỉ hỗ trợ file Excel (.xlsx, .xls, .csv), Word (.docx) hoặc PDF (.pdf).');
      }
    } catch (err: unknown) {
      setError(
        `Không thể đọc tệp "${file.name}": ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const currentRows = useMemo(() => {
    if (doc.kind !== 'excel') return [];
    const rows = doc.sheets[activeSheet] ?? [];
    if (!searchTerm.trim()) return rows;
    const q = searchTerm.toLowerCase();
    return rows.filter(
      (row, idx) => idx === 0 || row.some((cell) => cell.toLowerCase().includes(q))
    );
  }, [doc, activeSheet, searchTerm]);

  const colCount = useMemo(() => {
    if (doc.kind !== 'excel') return 0;
    const rows = doc.sheets[activeSheet] ?? [];
    return Math.max(8, ...rows.map((r) => r.length));
  }, [doc, activeSheet]);

  const wordHeadings = useMemo(() => {
    if (doc.kind !== 'word') return [];
    const matches = Array.from(
      doc.html.matchAll(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi)
    );
    return matches.map((m, idx) => ({
      id: idx,
      level: Number(m[1]),
      text: m[2].replace(/<[^>]+>/g, '').trim(),
    }));
  }, [doc]);

  const cellKey = (r: number, c: number) => `${activeSheet}::${r}:${c}`;

  const mutateActiveSheet = (
    mutator: (rows: string[][]) => string[][],
    toastMsg?: string
  ) => {
    if (doc.kind !== 'excel') return;
    pushExcelUndo(doc.sheets);
    setDoc((prev) => {
      if (prev.kind !== 'excel') return prev;
      const curr = prev.sheets[activeSheet] ?? [];
      return {
        ...prev,
        sheets: {
          ...prev.sheets,
          [activeSheet]: mutator(cloneGrid(curr)),
        },
      };
    });
    if (toastMsg) notify(toastMsg);
  };

  const handleCellEdit = (rowIdx: number, colIdx: number, val: string) => {
    if (doc.kind !== 'excel') return;
    setDoc((prev) => {
      if (prev.kind !== 'excel') return prev;
      const nextSheet = (prev.sheets[activeSheet] ?? []).map((r, ri) =>
        ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? val : c)) : r
      );
      return {
        ...prev,
        sheets: { ...prev.sheets, [activeSheet]: nextSheet },
      };
    });
  };

  const handleInsertRowAt = (position: 'above' | 'below' | 'end') => {
    setOpenMenu(null);
    mutateActiveSheet((rows) => {
      const blank = Array(colCount).fill('');
      if (position === 'end') return [...rows, blank];
      const idx = position === 'above' ? selectedCell.r : selectedCell.r + 1;
      rows.splice(idx, 0, blank);
      return rows;
    }, '✓ Đã chèn thêm 1 dòng mới');
  };

  const handleDeleteSelectedRow = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const rows = doc.sheets[activeSheet] ?? [];
    if (rows.length <= 2) return;
    mutateActiveSheet((grid) => {
      grid.splice(selectedCell.r, 1);
      return grid;
    }, `🗑️ Đã xóa dòng ${selectedCell.r + 1}`);
  };

  const handleAddCol = () => {
    setOpenMenu(null);
    mutateActiveSheet(
      (rows) => rows.map((r) => [...r, '']),
      '✓ Đã chèn thêm 1 cột mới bên phải'
    );
  };

  const handleAddSheet = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const newName = `Trang tính ${doc.sheetNames.length + 1}`;
    const emptyGrid = Array.from({ length: 12 }, () => Array(8).fill(''));
    setDoc((prev) => {
      if (prev.kind !== 'excel') return prev;
      return {
        ...prev,
        sheetNames: [...prev.sheetNames, newName],
        sheets: { ...prev.sheets, [newName]: emptyGrid },
      };
    });
    setActiveSheet(newName);
    notify(`✓ Đã tạo "${newName}"`);
  };

  const handleInsertSumInSelectedCell = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const rows = doc.sheets[activeSheet] ?? [];
    let sum = 0;
    let count = 0;
    rows.forEach((r, ri) => {
      if (ri === 0 || ri === selectedCell.r) return;
      const num = Number(String(r[selectedCell.c] ?? '').replace(/,/g, '').trim());
      if (Number.isFinite(num) && String(r[selectedCell.c] ?? '').trim() !== '') {
        sum += num;
        count += 1;
      }
    });
    const colLetter = colIndexToLetter(selectedCell.c);
    mutateActiveSheet((grid) => {
      if (!grid[selectedCell.r]) return grid;
      grid[selectedCell.r][selectedCell.c] =
        count > 0 ? `${sum}` : `Tổng (${rows.filter((r, i) => i > 0 && r[selectedCell.c]?.trim()).length} mục)`;
      return grid;
    }, `∑ Đã chèn tổng cột ${colLetter} vào ô ${colLetter}${selectedCell.r + 1}`);
  };

  const updateSelectedCellStyle = (patch: Partial<CellStyle>, clearAll = false) => {
    setOpenMenu(null);
    const k = cellKey(selectedCell.r, selectedCell.c);
    setCellStyles((prev) => {
      if (clearAll) {
        const next = { ...prev };
        delete next[k];
        return next;
      }
      return { ...prev, [k]: { ...(prev[k] ?? {}), ...patch } };
    });
  };

  const handleSortBySelectedCol = (dir: 'asc' | 'desc') => {
    setOpenMenu(null);
    const colIdx = selectedCell.c;
    const colLetter = colIndexToLetter(colIdx);
    mutateActiveSheet((rows) => {
      if (rows.length <= 2) return rows;
      const header = rows[0];
      const dataRows = rows.slice(1).filter((r) => r.some((c) => c.trim() !== ''));
      const emptyRows = rows.slice(1).filter((r) => !r.some((c) => c.trim() !== ''));
      dataRows.sort((a, b) => {
        const va = (a[colIdx] ?? '').trim();
        const vb = (b[colIdx] ?? '').trim();
        const na = Number(va.replace(/,/g, ''));
        const nb = Number(vb.replace(/,/g, ''));
        if (va && vb && Number.isFinite(na) && Number.isFinite(nb)) {
          return dir === 'asc' ? na - nb : nb - na;
        }
        return dir === 'asc'
          ? va.localeCompare(vb, 'vi')
          : vb.localeCompare(va, 'vi');
      });
      return [header, ...dataRows, ...emptyRows];
    }, `✓ Đã sắp xếp cột ${colLetter} theo thứ tự ${dir === 'asc' ? 'A → Z' : 'Z → A'}`);
  };

  const handleRemoveEmptyRows = () => {
    setOpenMenu(null);
    mutateActiveSheet((rows) => {
      const kept = rows.filter((r, i) => i === 0 || r.some((c) => c.trim() !== ''));
      return kept.length > 0 ? kept : [Array(colCount).fill('')];
    }, '🧹 Đã xóa toàn bộ các dòng trống');
  };

  const handleColumnStats = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const rows = doc.sheets[activeSheet] ?? [];
    const colIdx = selectedCell.c;
    const colLetter = colIndexToLetter(colIdx);
    const nonEmpty = rows.slice(1).filter((r) => (r[colIdx] ?? '').trim() !== '');
    const nums = nonEmpty
      .map((r) => Number(String(r[colIdx]).replace(/,/g, '').trim()))
      .filter((n) => Number.isFinite(n));
    const sum = nums.reduce((a, b) => a + b, 0);
    const avg = nums.length > 0 ? (sum / nums.length).toFixed(2) : '—';
    notify(
      `📊 Thống kê cột ${colLetter}: ${nonEmpty.length} dòng có dữ liệu • ${nums.length} giá trị số • Tổng: ${nums.length ? sum : '—'} • TB: ${avg}`
    );
  };

  const handleCopyActive = async () => {
    setOpenMenu(null);
    try {
      if (doc.kind === 'excel') {
        const val = doc.sheets[activeSheet]?.[selectedCell.r]?.[selectedCell.c] ?? '';
        await navigator.clipboard.writeText(val);
        notify(`📋 Đã sao chép ô ${colIndexToLetter(selectedCell.c)}${selectedCell.r + 1}: "${val}"`);
      } else if (doc.kind === 'word') {
        const text = wordEditorRef.current?.innerText || doc.rawText;
        await navigator.clipboard.writeText(text);
        notify('📋 Đã sao chép toàn bộ nội dung Word vào Clipboard');
      } else {
        await navigator.clipboard.writeText(doc.fileName);
        notify(`📋 Đã sao chép tên tệp PDF "${doc.fileName}"`);
      }
    } catch {
      notify('⚠️ Trình duyệt chặn Clipboard — hãy dùng Ctrl+C.');
    }
  };

  const handleExportXlsx = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const wb = XLSX.utils.book_new();
    doc.sheetNames.forEach((name) => {
      const ws = XLSX.utils.aoa_to_sheet(doc.sheets[name] ?? []);
      XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
    });
    XLSX.writeFile(
      wb,
      doc.fileName.endsWith('.xlsx') ? doc.fileName : `${doc.fileName}.xlsx`
    );
    notify('💾 Đã tải xuống tệp .xlsx');
  };

  const handleExportCsv = () => {
    setOpenMenu(null);
    if (doc.kind !== 'excel') return;
    const rows = doc.sheets[activeSheet] ?? [];
    const csv = rows
      .map((r) =>
        r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.fileName.replace(/\.[^.]+$/, '')}_${activeSheet}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('📊 Đã tải xuống tệp .csv (UTF-8)');
  };

  const handleExportWordHtml = () => {
    setOpenMenu(null);
    if (doc.kind !== 'word') return;
    const htmlContent = wordEditorRef.current?.innerHTML || doc.html;
    const fullDoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${doc.fileName}</title></head><body style="font-family:Segoe UI,sans-serif;padding:32px;">${htmlContent}</body></html>`;
    const blob = new Blob([fullDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName.replace(/\.docx?$/i, '') + '.doc';
    a.click();
    URL.revokeObjectURL(url);
    notify('💾 Đã tải xuống tệp .doc');
  };

  const execWordFormat = (cmd: string, value?: string) => {
    setOpenMenu(null);
    wordEditorRef.current?.focus();
    document.execCommand(cmd, false, value);
  };

  const insertWordHtmlSnippet = (html: string, toastMsg: string) => {
    setOpenMenu(null);
    wordEditorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    notify(toastMsg);
  };

  const handleWordStats = () => {
    setOpenMenu(null);
    const fallback = doc.kind === 'word' ? doc.rawText : '';
    const txt = (wordEditorRef.current?.innerText || fallback).trim();
    const words = txt ? txt.split(/\s+/).length : 0;
    notify(`📊 Tài liệu Word hiện có ${words} từ • ${txt.length} ký tự.`);
  };

  const handleExportPdf = () => {
    setOpenMenu(null);
    if (doc.kind === 'pdf') {
      const a = document.createElement('a');
      a.href = doc.blobUrl;
      a.download = doc.fileName.endsWith('.pdf') ? doc.fileName : `${doc.fileName}.pdf`;
      a.click();
      notify(`📕 Đã tải xuống tệp ${doc.fileName}`);
      return;
    }

    const escapeHtml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const ts = new Date().toLocaleString('vi-VN');
    let bodyHtml = '';

    if (doc.kind === 'excel') {
      const rows = (doc.sheets[activeSheet] ?? []).filter(
        (r, i) => i === 0 || r.some((c) => c.trim() !== '')
      );
      const tableRows = rows
        .map((row, ri) => {
          const cells = Array.from({ length: colCount }, (_, ci) => {
            const val = escapeHtml(row[ci] ?? '');
            const st = cellStyles[cellKey(ri, ci)] ?? {};
            const bg =
              ri === 0
                ? '#005B58'
                : st.bg === 'yellow'
                ? '#FEF3C7'
                : st.bg === 'green'
                ? '#D1FAE5'
                : st.bg === 'blue'
                ? '#E0F2FE'
                : '#FFFFFF';
            const color = ri === 0 ? '#FFFFFF' : '#111827';
            const weight = ri === 0 || st.bold ? '700' : '400';
            const italic = st.italic ? 'italic' : 'normal';
            const align = st.align || 'left';
            const tag = ri === 0 ? 'th' : 'td';
            return `<${tag} style="border:1px solid #CBD5E1;padding:6px 8px;background:${bg};color:${color};font-weight:${weight};font-style:${italic};text-align:${align};font-size:11px;">${val}</${tag}>`;
          }).join('');
          return `<tr style="break-inside:avoid;">${cells}</tr>`;
        })
        .join('');

      bodyHtml = `
        <div class="meta">Báo cáo bảng tính: <strong>${escapeHtml(doc.fileName)}</strong> • Sheet: <strong>${escapeHtml(activeSheet)}</strong> • Xuất lúc: ${ts}</div>
        <table style="width:100%;border-collapse:collapse;margin-top:10px;">${tableRows}</table>
      `;
    } else {
      const liveHtml = wordEditorRef.current?.innerHTML || doc.html;
      bodyHtml = `
        <div class="meta">Tài liệu báo cáo: <strong>${escapeHtml(doc.fileName)}</strong> • Xuất lúc: ${ts}</div>
        <div class="doc-body">${liveHtml}</div>
      `;
    }

    const pdfHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(doc.fileName.replace(/\.[^.]+$/, ''))}.pdf</title>
  <style>
    @page { size: ${doc.kind === 'excel' ? 'A4 landscape' : 'A4 portrait'}; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { font-family: "Segoe UI", Arial, sans-serif; color: #111827; margin: 0; padding: 0; font-size: 12px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #006B68; padding-bottom: 8px; margin-bottom: 12px; }
    .brand { font-size: 15px; font-weight: 800; color: #006B68; letter-spacing: 0.3px; }
    .meta { font-size: 11px; color: #475569; margin-bottom: 10px; }
    .doc-body h1 { font-size: 18px; color: #004D4A; }
    .doc-body h2 { font-size: 14px; color: #006B68; margin-top: 14px; }
    table { page-break-inside: auto; }
    tr { page-break-inside: avoid; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">BIDV AI COMMAND OFFICE • BÁO CÁO XUẤT PDF</div>
    <div style="font-size:11px;color:#006B68;font-weight:700;">${ts}</div>
  </div>
  ${bodyHtml}
</body>
</html>`;

    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);

    const frameDoc = printFrame.contentWindow?.document;
    if (frameDoc && printFrame.contentWindow) {
      frameDoc.open();
      frameDoc.write(pdfHtml);
      frameDoc.close();
      window.setTimeout(() => {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
        window.setTimeout(() => {
          if (document.body.contains(printFrame)) {
            document.body.removeChild(printFrame);
          }
        }, 1200);
      }, 250);
      notify(
        '📕 Đã mở hộp thoại Xuất PDF chuẩn A4 (chọn "Lưu dưới dạng PDF / Save as PDF" để lưu tệp .pdf sắc nét)!'
      );
    }
  };

  const handleSendToAI = () => {
    setOpenMenu(null);
    if (doc.kind === 'pdf') {
      addTaskAttachments([
        {
          id: `pdf-${Date.now()}`,
          name: doc.fileName,
          mimeType: 'application/pdf',
          size: doc.sizeBytes,
          kind: 'pdf',
          base64: doc.base64,
        },
      ]);
      setTaskInput(
        `Đọc và phân tích tệp PDF "${doc.fileName}" đính kèm, trích xuất bảng số liệu chính và lập báo cáo tổng hợp chi tiết.`
      );
      setSentNotice(true);
      notify('🤖 Đã đính kèm tệp PDF gốc gửi sang đội AI (Gemini đọc trực tiếp PDF)!');
      window.setTimeout(() => setSentNotice(false), 2600);
      return;
    }

    let textContent = '';
    if (doc.kind === 'excel') {
      const rows = (doc.sheets[activeSheet] ?? []).filter((r) =>
        r.some((c) => c.trim())
      );
      textContent =
        `# Dữ liệu Excel: ${doc.fileName} (Sheet: ${activeSheet})\n` +
        rows.map((r) => r.join(' | ')).join('\n');
    } else {
      const liveText = wordEditorRef.current?.innerText || doc.rawText;
      textContent = `# Tài liệu Word: ${doc.fileName}\n\n${liveText}`;
    }

    addTaskAttachments([
      {
        id: `doc-${Date.now()}`,
        name:
          doc.kind === 'excel'
            ? `${doc.fileName}_${activeSheet}.csv`
            : `${doc.fileName}.txt`,
        mimeType: 'text/plain',
        size: textContent.length,
        kind: 'text',
        textContent: textContent.slice(0, 22_000),
      },
    ]);
    setTaskInput(
      `Phân tích tệp "${doc.fileName}" đính kèm và lập báo cáo thống kê / đối chiếu chi tiết theo đúng chuẩn vận hành BIDV.`
    );
    setSentNotice(true);
    notify('🤖 Đã đính kèm tài liệu & gửi vào ô Nhiệm vụ cho đội ngũ AI!');
    window.setTimeout(() => setSentNotice(false), 2600);
  };

  const selectedCellValue =
    doc.kind === 'excel'
      ? doc.sheets[activeSheet]?.[selectedCell.r]?.[selectedCell.c] ?? ''
      : '';

  const activeCellStyle = cellStyles[cellKey(selectedCell.r, selectedCell.c)] ?? {};

  const menuDefinitions: Record<
    MenuId,
    Array<{ label: string; shortcut?: string; onClick: () => void; divider?: boolean }>
  > = {
    file: [
      {
        label: '📂 Mở tệp từ máy (.xlsx / .docx / .pdf)',
        shortcut: 'Ctrl+O',
        onClick: () => {
          setOpenMenu(null);
          fileRef.current?.click();
        },
      },
      {
        label: doc.kind === 'excel' ? '📄 Tạo trang tính trống mới' : '📄 Tạo tài liệu Word trống',
        onClick: handleCreateBlank,
      },
      ...(doc.kind !== 'pdf'
        ? [
            {
              label:
                doc.kind === 'excel'
                  ? '💾 Tải xuống Excel (.xlsx)'
                  : '💾 Tải xuống Word (.doc)',
              onClick:
                doc.kind === 'excel' ? handleExportXlsx : handleExportWordHtml,
              divider: true,
            },
          ]
        : []),
      ...(doc.kind === 'excel'
        ? [{ label: '📊 Tải xuống CSV (.csv)', onClick: handleExportCsv }]
        : []),
      {
        label: '📕 Xuất báo cáo PDF (.pdf chuẩn A4)',
        onClick: handleExportPdf,
      },
      {
        label: '🖨️ In tài liệu hiện tại',
        shortcut: 'Ctrl+P',
        onClick: () => {
          setOpenMenu(null);
          window.print();
        },
        divider: true,
      },
      {
        label: '🤖 Gửi sang đội AI phân tích',
        onClick: handleSendToAI,
      },
    ],
    edit: [
      { label: '↩️ Hoàn tác (Undo)', shortcut: 'Ctrl+Z', onClick: handleUndo },
      { label: '↪️ Làm lại (Redo)', shortcut: 'Ctrl+Y', onClick: handleRedo },
      {
        label: doc.kind === 'excel' ? '📋 Sao chép ô đang chọn' : '📋 Sao chép toàn bộ văn bản',
        shortcut: 'Ctrl+C',
        onClick: () => void handleCopyActive(),
        divider: true,
      },
      ...(doc.kind === 'excel'
        ? [
            {
              label: '🧹 Xóa nội dung ô đang chọn',
              onClick: () => {
                setOpenMenu(null);
                mutateActiveSheet((grid) => {
                  if (grid[selectedCell.r]) grid[selectedCell.r][selectedCell.c] = '';
                  return grid;
                }, '🧹 Đã xóa nội dung ô đang chọn');
              },
            },
            {
              label: `🗑️ Xóa dòng ${selectedCell.r + 1}`,
              onClick: handleDeleteSelectedRow,
            },
            {
              label: '🔍 Tìm & lọc nhanh trong bảng',
              shortcut: 'Ctrl+F',
              onClick: () => {
                setOpenMenu(null);
                searchInputRef.current?.focus();
              },
              divider: true,
            },
          ]
        : [
            {
              label: '✂️ Xóa chọn trong Word',
              onClick: () => execWordFormat('delete'),
            },
          ]),
    ],
    view: [
      ...(doc.kind === 'excel'
        ? [
            {
              label: `${showGridlines ? '✓' : '○'} Hiện đường lưới ô (Gridlines)`,
              onClick: () => {
                setShowGridlines((v) => !v);
                setOpenMenu(null);
              },
            },
            {
              label: `${showFormulaBar ? '✓' : '○'} Hiện thanh công thức (fx)`,
              onClick: () => {
                setShowFormulaBar((v) => !v);
                setOpenMenu(null);
              },
            },
          ]
        : [
            {
              label: `${showWordOutline ? '✓' : '○'} Hiện cột Mục lục bên trái`,
              onClick: () => {
                setShowWordOutline((v) => !v);
                setOpenMenu(null);
              },
            },
          ]),
      {
        label: '🔍 Phóng to (115%)',
        onClick: () => {
          setZoomPct(115);
          setOpenMenu(null);
        },
        divider: true,
      },
      {
        label: '🔍 Mặc định (100%)',
        onClick: () => {
          setZoomPct(100);
          setOpenMenu(null);
        },
      },
      {
        label: '🔍 Thu nhỏ (90%)',
        onClick: () => {
          setZoomPct(90);
          setOpenMenu(null);
        },
      },
    ],
    insert:
      doc.kind === 'excel'
        ? [
            { label: '⬆️ Chèn 1 dòng ở trên', onClick: () => handleInsertRowAt('above') },
            { label: '⬇️ Chèn 1 dòng ở dưới', onClick: () => handleInsertRowAt('below') },
            { label: '➡️ Chèn 1 cột bên phải', onClick: handleAddCol },
            { label: '📑 Thêm trang tính (Sheet mới)', onClick: handleAddSheet, divider: true },
            { label: '∑ Chèn Tổng cột vào ô đang chọn', onClick: handleInsertSumInSelectedCell },
          ]
        : [
            {
              label: 'H1 Chèn Tiêu đề lớn (Heading 1)',
              onClick: () =>
                insertWordHtmlSnippet(
                  '<h1 style="color:#004D4A;margin-top:14px;">Tiêu đề mục lớn</h1>',
                  '✓ Đã chèn Tiêu đề H1'
                ),
            },
            {
              label: 'H2 Chèn Tiêu đề phụ (Heading 2)',
              onClick: () =>
                insertWordHtmlSnippet(
                  '<h2 style="color:#006B68;margin-top:12px;">Tiêu đề mục phụ</h2>',
                  '✓ Đã chèn Tiêu đề H2'
                ),
            },
            {
              label: '📋 Chèn Bảng dữ liệu 3×3',
              onClick: () =>
                insertWordHtmlSnippet(
                  '<table style="width:100%;border-collapse:collapse;margin:12px 0;" border="1"><tr><th style="padding:6px;background:#E6F4F3;">Hạng mục</th><th style="padding:6px;background:#E6F4F3;">Thông số</th><th style="padding:6px;background:#E6F4F3;">Ghi chú</th></tr><tr><td style="padding:6px;">Thiết bị 1</td><td style="padding:6px;">Online</td><td style="padding:6px;">Bình thường</td></tr><tr><td style="padding:6px;">Thiết bị 2</td><td style="padding:6px;">Online</td><td style="padding:6px;">Bình thường</td></tr></table>',
                  '✓ Đã chèn bảng 3×3 vào tài liệu Word'
                ),
              divider: true,
            },
            {
              label: '— Chèn đường kẻ ngang',
              onClick: () =>
                insertWordHtmlSnippet(
                  '<hr style="border:none;border-top:1px solid #CBD5E1;margin:12px 0;" />',
                  '✓ Đã chèn đường kẻ ngang'
                ),
            },
            {
              label: '📅 Chèn ngày giờ hiện tại',
              onClick: () =>
                insertWordHtmlSnippet(
                  `<span>${new Date().toLocaleString('vi-VN')}</span>`,
                  '✓ Đã chèn ngày giờ hiện tại'
                ),
            },
          ],
    format:
      doc.kind === 'excel'
        ? [
            {
              label: `${activeCellStyle.bold ? '✓' : 'B'} In đậm ô đang chọn`,
              onClick: () => updateSelectedCellStyle({ bold: !activeCellStyle.bold }),
            },
            {
              label: `${activeCellStyle.italic ? '✓' : 'I'} In nghiêng ô đang chọn`,
              onClick: () => updateSelectedCellStyle({ italic: !activeCellStyle.italic }),
            },
            {
              label: '⬅ Căn trái ô',
              onClick: () => updateSelectedCellStyle({ align: 'left' }),
              divider: true,
            },
            {
              label: '⬌ Căn giữa ô',
              onClick: () => updateSelectedCellStyle({ align: 'center' }),
            },
            {
              label: '➡ Căn phải ô',
              onClick: () => updateSelectedCellStyle({ align: 'right' }),
            },
            {
              label: '🟡 Tô nền vàng nổi bật',
              onClick: () => updateSelectedCellStyle({ bg: 'yellow' }),
              divider: true,
            },
            {
              label: '🟢 Tô nền xanh ngọc nhạt',
              onClick: () => updateSelectedCellStyle({ bg: 'green' }),
            },
            {
              label: '🔵 Tô nền xanh dương nhạt',
              onClick: () => updateSelectedCellStyle({ bg: 'blue' }),
            },
            {
              label: '✂️ Xóa định dạng ô',
              onClick: () => updateSelectedCellStyle({}, true),
            },
          ]
        : [
            { label: 'B In đậm (Bold)', shortcut: 'Ctrl+B', onClick: () => execWordFormat('bold') },
            { label: 'I In nghiêng (Italic)', shortcut: 'Ctrl+I', onClick: () => execWordFormat('italic') },
            { label: 'U Gạch chân (Underline)', shortcut: 'Ctrl+U', onClick: () => execWordFormat('underline') },
            { label: '⬅ Căn trái', onClick: () => execWordFormat('justifyLeft'), divider: true },
            { label: '⬌ Căn giữa', onClick: () => execWordFormat('justifyCenter') },
            { label: '➡ Căn phải', onClick: () => execWordFormat('justifyRight') },
            { label: '• Danh sách gạch đầu dòng', onClick: () => execWordFormat('insertUnorderedList'), divider: true },
            { label: '1. Danh sách đánh số', onClick: () => execWordFormat('insertOrderedList') },
            { label: '✂️ Xóa định dạng vùng chọn', onClick: () => execWordFormat('removeFormat') },
          ],
    data:
      doc.kind === 'excel'
        ? [
            {
              label: `🔼 Sắp xếp tăng dần A → Z (Cột ${colIndexToLetter(selectedCell.c)})`,
              onClick: () => handleSortBySelectedCol('asc'),
            },
            {
              label: `🔽 Sắp xếp giảm dần Z → A (Cột ${colIndexToLetter(selectedCell.c)})`,
              onClick: () => handleSortBySelectedCol('desc'),
            },
            {
              label: '🧹 Xóa các dòng trống',
              onClick: handleRemoveEmptyRows,
              divider: true,
            },
            {
              label: `📊 Thống kê nhanh cột ${colIndexToLetter(selectedCell.c)}`,
              onClick: handleColumnStats,
            },
            {
              label: '↺ Khôi phục bảng mẫu kiểm kê BIDV',
              onClick: switchToSampleExcel,
              divider: true,
            },
          ]
        : [
            { label: '📊 Đếm số từ & số ký tự', onClick: handleWordStats },
            { label: '↺ Khôi phục biên bản mẫu BIDV', onClick: switchToSampleWord, divider: true },
          ],
  };

  const MENU_LABELS: Array<{ id: MenuId; label: string }> = [
    { id: 'file', label: 'Tệp' },
    { id: 'edit', label: 'Chỉnh sửa' },
    { id: 'view', label: 'Xem' },
    { id: 'insert', label: 'Chèn' },
    { id: 'format', label: 'Định dạng' },
    { id: 'data', label: 'Dữ liệu' },
  ];

  return (
    <div className="flex h-full w-full flex-col bg-[#F9FBFD] text-[#1F1F1F]">
      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls,.csv,.docx,.pdf"
        onChange={handleOpenFile}
        className="hidden"
      />

      {/* Google Sheets / Google Docs / PDF Style Top App Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-xs ${
              doc.kind === 'excel'
                ? 'bg-[#0F9D58]'
                : doc.kind === 'pdf'
                ? 'bg-[#D93025]'
                : 'bg-[#4285F4]'
            }`}
          >
            {doc.kind === 'excel' ? (
              <FileSpreadsheet className="h-4.5 w-4.5" />
            ) : (
              <FileText className="h-4.5 w-4.5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={doc.fileName}
                onChange={(e) =>
                  setDoc((prev) => ({ ...prev, fileName: e.target.value }))
                }
                className="max-w-[240px] truncate rounded px-1 text-sm font-semibold text-slate-800 outline-none hover:border hover:border-slate-300 focus:border-[#006B68]"
              />
              <div className="flex items-center rounded-full border border-slate-200 bg-slate-100 p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={switchToSampleExcel}
                  className={`rounded-full px-2 py-0.5 font-bold transition ${
                    doc.kind === 'excel'
                      ? 'bg-[#0F9D58] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sheets (Excel)
                </button>
                <button
                  type="button"
                  onClick={switchToSampleWord}
                  className={`rounded-full px-2 py-0.5 font-bold transition ${
                    doc.kind === 'word'
                      ? 'bg-[#4285F4] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Docs (Word)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (doc.kind !== 'pdf') fileRef.current?.click();
                  }}
                  className={`rounded-full px-2 py-0.5 font-bold transition ${
                    doc.kind === 'pdf'
                      ? 'bg-[#D93025] text-white'
                      : 'text-slate-600 hover:text-[#D93025]'
                  }`}
                  title="Mở & đọc file PDF trực tiếp"
                >
                  PDF
                </button>
              </div>
            </div>

            {/* Interactive Real Dropdown Menu Bar */}
            <div
              ref={menuBarRef}
              className="relative mt-0.5 flex items-center gap-0.5 text-[11px] text-slate-700"
            >
              {MENU_LABELS.map((m) => {
                const isOpen = openMenu === m.id;
                return (
                  <div key={m.id} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenMenu(isOpen ? null : m.id)}
                      onMouseEnter={() => {
                        if (openMenu && openMenu !== m.id) setOpenMenu(m.id);
                      }}
                      className={`rounded px-2 py-0.5 font-medium transition ${
                        isOpen
                          ? 'bg-[#E1E9F8] text-[#0B57D0] font-semibold'
                          : 'hover:bg-slate-100'
                      }`}
                    >
                      {m.label}
                    </button>
                    {isOpen && (
                      <div className="absolute left-0 top-full z-40 mt-0.5 w-64 rounded-lg border border-slate-200 bg-white py-1 shadow-xl">
                        {menuDefinitions[m.id].map((item, idx) => (
                          <React.Fragment key={idx}>
                            {item.divider && (
                              <div className="my-1 border-t border-slate-100" />
                            )}
                            <button
                              type="button"
                              onClick={item.onClick}
                              className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[11.5px] text-slate-700 hover:bg-[#EDF2FA] hover:text-[#0B57D0]"
                            >
                              <span>{item.label}</span>
                              {item.shortcut && (
                                <span className="text-[10px] text-slate-400">
                                  {item.shortcut}
                                </span>
                              )}
                            </button>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-[#006B68]" />
            <span>Mở .xlsx / .docx / .pdf</span>
          </button>

          {doc.kind === 'excel' && (
            <button
              type="button"
              onClick={handleExportXlsx}
              className="flex items-center gap-1 rounded-full bg-[#C2E7FF] px-3 py-1 text-[11px] font-bold text-[#001D35] hover:brightness-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải .xlsx</span>
            </button>
          )}
          {doc.kind === 'word' && (
            <button
              type="button"
              onClick={handleExportWordHtml}
              className="flex items-center gap-1 rounded-full bg-[#C2E7FF] px-3 py-1 text-[11px] font-bold text-[#001D35] hover:brightness-95"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải .doc</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportPdf}
            className="flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
            title={
              doc.kind === 'pdf'
                ? 'Tải lại file PDF hiện tại'
                : 'Xuất báo cáo hiện tại sang file .pdf chuẩn A4 tiếng Việt sắc nét'
            }
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>{doc.kind === 'pdf' ? 'Tải .pdf' : 'Xuất .pdf'}</span>
          </button>

          <button
            type="button"
            onClick={handleSendToAI}
            className="flex items-center gap-1 rounded-full bg-[#FFC62F] px-3 py-1 text-[11px] font-extrabold text-[#004D4A] shadow-xs hover:brightness-95"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{sentNotice ? '✓ Đã gửi cho AI!' : 'Gửi AI phân tích'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-1.5 text-xs font-semibold text-rose-700">
          ⚠️ {error}
        </div>
      )}

      {statusToast && (
        <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50 px-4 py-1 text-[11px] font-semibold text-emerald-800">
          <span>{statusToast}</span>
          <button
            type="button"
            onClick={() => setStatusToast(null)}
            className="text-emerald-600 hover:text-emerald-900"
          >
            ✕
          </button>
        </div>
      )}

      {/* ================= GOOGLE SHEETS / PDF / GOOGLE DOCS MODE ================= */}
      {doc.kind === 'pdf' ? (
        <div className="flex flex-1 flex-col min-h-0">
          <div className="mx-3 mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-full bg-[#FEE2E2]/70 px-3 py-1 text-[11px] text-rose-900">
            <div className="flex items-center gap-2 font-semibold">
              <span>📕 Đang xem tài liệu PDF:</span>
              <span className="font-mono font-bold">{doc.fileName}</span>
              <span className="rounded-full bg-white px-2 py-0.2 text-[10px] text-slate-600">
                {(doc.sizeBytes / 1024).toFixed(1)} KB
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={doc.blobUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-full border border-rose-300 bg-white px-2.5 py-0.5 font-bold text-rose-700 hover:bg-rose-50"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Mở tab mới</span>
              </a>
              <button
                type="button"
                onClick={handleExportPdf}
                className="flex items-center gap-1 rounded-full bg-[#D93025] px-2.5 py-0.5 font-bold text-white hover:brightness-95"
              >
                <Download className="h-3 w-3" />
                <span>Tải .pdf</span>
              </button>
            </div>
          </div>
          <div className="mt-2 flex-1 min-h-0 overflow-hidden bg-slate-800 p-2">
            <iframe
              src={doc.blobUrl}
              title={doc.fileName}
              className="h-full w-full rounded-lg border border-slate-700 bg-white shadow-inner"
            />
          </div>
        </div>
      ) : doc.kind === 'excel' ? (
        <div className="flex flex-1 flex-col min-h-0">
          {/* Pill Formatting Toolbar */}
          <div className="mx-2 mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-full bg-[#EDF2FA] px-3 py-1 text-[11px] text-slate-700">
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                className="rounded p-1 hover:bg-white"
                title="Hoàn tác (Undo)"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                className="rounded p-1 hover:bg-white"
                title="Làm lại (Redo)"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded p-1 hover:bg-white"
                title="In trang tính"
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
              <span className="mx-1 h-4 w-px bg-slate-300" />
              <button
                type="button"
                onClick={() =>
                  updateSelectedCellStyle({ bold: !activeCellStyle.bold })
                }
                className={`rounded p-1 ${
                  activeCellStyle.bold ? 'bg-[#D3E3FD] text-[#041E49]' : 'hover:bg-white'
                }`}
                title="In đậm ô đang chọn"
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSelectedCellStyle({ italic: !activeCellStyle.italic })
                }
                className={`rounded p-1 ${
                  activeCellStyle.italic ? 'bg-[#D3E3FD] text-[#041E49]' : 'hover:bg-white'
                }`}
                title="In nghiêng ô đang chọn"
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedCellStyle({ align: 'left' })}
                className="rounded p-1 hover:bg-white"
                title="Căn trái ô"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedCellStyle({ align: 'center' })}
                className="rounded p-1 hover:bg-white"
                title="Căn giữa ô"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateSelectedCellStyle({ align: 'right' })}
                className="rounded p-1 hover:bg-white"
                title="Căn phải ô"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>
              <span className="mx-1 h-4 w-px bg-slate-300" />
              <button
                type="button"
                onClick={() => handleInsertRowAt('end')}
                className="flex items-center gap-0.5 rounded px-2 py-0.5 font-semibold hover:bg-white"
              >
                <Plus className="h-3 w-3" />
                <span>Thêm dòng</span>
              </button>
              <button
                type="button"
                onClick={handleAddCol}
                className="flex items-center gap-0.5 rounded px-2 py-0.5 font-semibold hover:bg-white"
              >
                <Plus className="h-3 w-3" />
                <span>Thêm cột</span>
              </button>
              <button
                type="button"
                onClick={() => handleSortBySelectedCol('asc')}
                className="rounded px-2 py-0.5 font-semibold hover:bg-white"
                title="Sắp xếp A→Z theo cột đang chọn"
              >
                A→Z
              </button>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-2.5 py-0.5">
              <Search className="h-3 w-3 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm nhanh trong trang tính..."
                className="w-40 text-[11px] outline-none"
              />
            </div>
          </div>

          {/* Formula Bar: A1 | fx <value> */}
          {showFormulaBar && (
            <div className="mt-1.5 flex items-center border-y border-slate-200 bg-white text-xs">
              <div className="w-16 shrink-0 border-r border-slate-200 px-2.5 py-1 text-center font-mono font-bold text-slate-700">
                {colIndexToLetter(selectedCell.c)}
                {selectedCell.r + 1}
              </div>
              <div className="px-2.5 font-serif italic font-bold text-slate-400">
                fx
              </div>
              <input
                type="text"
                value={selectedCellValue}
                onChange={(e) =>
                  !searchTerm &&
                  handleCellEdit(selectedCell.r, selectedCell.c, e.target.value)
                }
                readOnly={Boolean(searchTerm)}
                placeholder="Nhập giá trị cho ô đang chọn..."
                className="flex-1 px-1 py-1 text-xs outline-none"
              />
            </div>
          )}

          {/* Spreadsheet Grid with A, B, C... Column Headers */}
          <div className="flex-1 overflow-auto bg-white">
            <table
              className="w-full border-collapse text-left text-xs"
              style={{ fontSize: `${(12 * zoomPct) / 100}px` }}
            >
              <thead className="sticky top-0 z-10 bg-[#F8F9FA]">
                <tr>
                  <th className="w-10 border-b border-r border-slate-300 bg-[#F1F3F4] text-center text-[10px] text-slate-500" />
                  {Array.from({ length: colCount }, (_, ci) => (
                    <th
                      key={ci}
                      onClick={() => setSelectedCell((prev) => ({ ...prev, c: ci }))}
                      className={`min-w-[115px] cursor-pointer border-b border-r border-slate-300 px-2 py-1 text-center text-[11px] font-semibold ${
                        selectedCell.c === ci
                          ? 'bg-[#D3E3FD] text-[#041E49]'
                          : 'text-slate-600'
                      }`}
                    >
                      {colIndexToLetter(ci)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {currentRows.map((row, ri) => (
                  <tr key={ri}>
                    <td
                      onClick={() => setSelectedCell((prev) => ({ ...prev, r: ri }))}
                      className={`cursor-pointer border-b border-r border-slate-300 text-center font-mono text-[10.5px] ${
                        selectedCell.r === ri
                          ? 'bg-[#D3E3FD] font-bold text-[#041E49]'
                          : 'bg-[#F8F9FA] text-slate-500'
                      }`}
                    >
                      {ri + 1}
                    </td>
                    {Array.from({ length: colCount }, (_, ci) => {
                      const val = row[ci] ?? '';
                      const isSel =
                        selectedCell.r === ri && selectedCell.c === ci;
                      const isHeaderRow = ri === 0;
                      const st = cellStyles[cellKey(ri, ci)] ?? {};
                      const bgCls = isHeaderRow
                        ? 'bg-[#005B58] text-white'
                        : st.bg === 'yellow'
                        ? 'bg-amber-100'
                        : st.bg === 'green'
                        ? 'bg-emerald-100/80'
                        : st.bg === 'blue'
                        ? 'bg-sky-100/80'
                        : isSel
                        ? 'bg-blue-50/30'
                        : 'bg-white';
                      const alignCls =
                        st.align === 'center'
                          ? 'text-center'
                          : st.align === 'right'
                          ? 'text-right'
                          : 'text-left';

                      return (
                        <td
                          key={ci}
                          onClick={() => setSelectedCell({ r: ri, c: ci })}
                          className={`p-0 ${
                            showGridlines ? 'border-b border-r border-slate-200' : ''
                          } ${bgCls} ${
                            isSel ? 'ring-2 ring-inset ring-[#1A73E8]' : ''
                          }`}
                        >
                          <input
                            type="text"
                            value={val}
                            onFocus={() => setSelectedCell({ r: ri, c: ci })}
                            onChange={(e) =>
                              !searchTerm &&
                              handleCellEdit(ri, ci, e.target.value)
                            }
                            readOnly={Boolean(searchTerm)}
                            className={`w-full bg-transparent px-2 py-1 outline-none ${alignCls} ${
                              isHeaderRow
                                ? 'font-bold text-white'
                                : `${st.bold ? 'font-bold' : ''} ${
                                    st.italic ? 'italic' : ''
                                  }`
                            }`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bottom Google Sheets Tabs Bar */}
          <div className="flex shrink-0 items-center gap-1 border-t border-slate-300 bg-[#F0F4F9] px-3 py-1">
            <button
              type="button"
              onClick={handleAddSheet}
              className="flex h-6 w-6 items-center justify-center rounded-full text-slate-700 hover:bg-slate-200"
              title="Thêm trang tính mới"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            {doc.sheetNames.map((name) => {
              const active = activeSheet === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setActiveSheet(name);
                    setSelectedCell({ r: 0, c: 0 });
                  }}
                  className={`rounded-t-lg px-3 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#E1E9F8] text-[#0B57D0] border-b-2 border-[#0B57D0]'
                      : 'text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* ================= GOOGLE DOCS MODE (WORD) ================= */
        <div className="flex flex-1 flex-col min-h-0">
          {/* Google Docs Pill Toolbar */}
          <div className="mx-3 mt-1.5 flex flex-wrap items-center gap-1 rounded-full bg-[#EDF2FA] px-3 py-1 text-slate-700">
            <button
              type="button"
              onClick={handleUndo}
              className="rounded p-1 hover:bg-white"
              title="Hoàn tác"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="rounded p-1 hover:bg-white"
              title="Làm lại"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded p-1 hover:bg-white"
              title="In tài liệu"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button
              type="button"
              onClick={() => execWordFormat('bold')}
              className="rounded p-1 hover:bg-white"
              title="In đậm"
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execWordFormat('italic')}
              className="rounded p-1 hover:bg-white"
              title="In nghiêng"
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execWordFormat('underline')}
              className="rounded p-1 hover:bg-white"
              title="Gạch chân"
            >
              <Underline className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-slate-300" />
            <button
              type="button"
              onClick={() => execWordFormat('justifyLeft')}
              className="rounded p-1 hover:bg-white"
              title="Căn trái"
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execWordFormat('justifyCenter')}
              className="rounded p-1 hover:bg-white"
              title="Căn giữa"
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execWordFormat('justifyRight')}
              className="rounded p-1 hover:bg-white"
              title="Căn phải"
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => execWordFormat('insertUnorderedList')}
              className="rounded p-1 hover:bg-white"
              title="Danh sách gạch đầu dòng"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <span className="ml-auto text-[10.5px] font-medium text-slate-500">
              Nhấp menu phía trên hoặc nhấp thẳng vào trang A4 để soạn thảo
            </span>
          </div>

          {/* Left Outline Sidebar + Centered A4 Paper Canvas */}
          <div className="mt-2 flex flex-1 min-h-0 overflow-hidden bg-[#F0F4F9]">
            {showWordOutline && (
              <aside className="hidden w-52 shrink-0 flex-col border-r border-slate-200 bg-[#F9FBFD] p-3 md:flex">
                <div className="mb-2 text-[11px] font-bold text-slate-600">
                  Các thẻ trong tài liệu
                </div>
                <div className="mb-2 rounded-full bg-[#D3E3FD] px-3 py-1 text-xs font-bold text-[#041E49]">
                  📄 Thẻ 1 (Tài liệu chính)
                </div>
                <div className="flex-1 overflow-y-auto space-y-1 pl-2 text-[11px] text-slate-600">
                  {wordHeadings.length > 0 ? (
                    wordHeadings.map((h) => (
                      <div
                        key={h.id}
                        style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                        className="truncate rounded px-1.5 py-0.5 hover:bg-slate-200/70"
                      >
                        {h.text}
                      </div>
                    ))
                  ) : (
                    <div className="text-[10.5px] italic text-slate-400">
                      Mở tệp .docx để tự trích xuất mục lục
                    </div>
                  )}
                </div>
              </aside>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              <div
                ref={wordEditorRef}
                contentEditable
                suppressContentEditableWarning
                style={{
                  transform: zoomPct !== 100 ? `scale(${zoomPct / 100})` : undefined,
                  transformOrigin: 'top center',
                }}
                className="mx-auto min-h-[720px] max-w-[760px] rounded bg-white p-10 text-sm leading-relaxed text-slate-800 shadow-[0_1px_6px_rgba(0,0,0,0.12)] outline-none"
                dangerouslySetInnerHTML={{ __html: doc.html }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
