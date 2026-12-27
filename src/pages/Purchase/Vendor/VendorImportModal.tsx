import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { toast } from 'react-hot-toast';
import Spinner from '../../../ui/Spinner';
import { MdClose, MdFileDownload, MdCloudUpload, MdStorefront, MdContentPaste } from 'react-icons/md';

import { VendorImportModalProps, ParsedVendor } from './import/types/vendorImportTypes';
import {
  handleDownloadVendorTemplate,
  handleDownloadVendorCsvTemplate,
} from './import/utils/vendorTemplateGenerator';
import { parseVendorMatrixData, executeVendorBatchImportAction } from './import/services/vendorImportService';
import { VendorImportDropzone } from './import/components/VendorImportDropzone';
import { VendorImportPreviewTable } from './import/components/VendorImportPreviewTable';

export type { ParsedVendor, VendorImportModalProps };

export const VendorImportModal: React.FC<VendorImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedVendor[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [pasteBoxText, setPasteBoxText] = useState('');
  const [importing, setImporting] = useState(false);
  const [parsing, setParsing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setParsedData([]);
      setFileName('');
      setPasteBoxText('');
      setSkipDuplicates(true);
      setImporting(false);
      setParsing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        const file = e.clipboardData.files[0];
        if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls') || file.name.endsWith('.csv')) {
          e.preventDefault();
          processFile(file);
          return;
        }
      }

      if (e.clipboardData) {
        const text = e.clipboardData.getData('text/plain');
        if (text && (text.includes('\t') || text.includes('\n'))) {
          e.preventDefault();
          processRawText(text);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const parseMatrix = async (matrix: any[][]) => {
    setParsing(true);
    try {
      const list = await parseVendorMatrixData(matrix);
      setParsedData(list);
      const valid = list.filter((r) => r.isValid).length;
      const dups = list.filter((r) => r.isValid && (r.isExisting || r.isInFileDuplicate)).length;
      toast.success(`Parsed ${list.length} rows (${valid - dups} new, ${dups} duplicates).`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to parse vendor rows');
    } finally {
      setParsing(false);
    }
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setParsing(true);
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '', raw: false });
        await parseMatrix(rows);
      } catch (err: any) {
        console.error('File parse error:', err);
        toast.error('Failed to parse file. Ensure valid .xlsx, .xls, or .csv format.');
      } finally {
        setParsing(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const processRawText = async (text: string) => {
    setFileName('Clipboard Paste');
    setParsing(true);
    try {
      const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
      const isTsv = lines.some((l) => l.includes('\t'));
      if (isTsv) {
        const matrix = lines.map((l) => l.split('\t'));
        await parseMatrix(matrix);
      } else {
        const wb = XLSX.read(text, { type: 'string' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: false });
        await parseMatrix(rows);
      }
    } catch (err: any) {
      toast.error('Failed to parse pasted data');
    } finally {
      setParsing(false);
    }
  };

  const validRows = parsedData.filter((r) => r.isValid);
  const duplicateCount = validRows.filter((r) => r.isExisting || r.isInFileDuplicate).length;
  const readyCount = skipDuplicates ? validRows.length - duplicateCount : validRows.length;

  const handleImport = async () => {
    if (readyCount === 0) {
      toast.error('No valid new vendor rows ready to import.');
      return;
    }

    setImporting(true);
    try {
      const res = await executeVendorBatchImportAction(parsedData, { skipDuplicates });
      toast.success(`Imported ${res.insertedCount} vendors successfully!${res.skippedCount > 0 ? ` (${res.skippedCount} skipped)` : ''}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Vendor import error:', err);
      toast.error('Import failed: ' + (err.message || 'Database error'));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#121926] shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-meta-4/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-xs shrink-0">
              <MdStorefront size={22} />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                Bulk Upload / Import Vendors
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                12-column Excel/CSV import with auto 2010-XXX COA accounts, City/Area sync &amp; Opening Balance vouchers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadVendorTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-primary/30 bg-primary/10 hover:bg-primary/15 text-primary transition cursor-pointer"
            >
              <MdFileDownload size={16} />
              <span>.xlsx Template</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadVendorCsvTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              <MdFileDownload size={16} />
              <span>.csv Template</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={importing}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-meta-4 cursor-pointer"
            >
              <MdClose size={20} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <VendorImportDropzone
            dragActive={dragActive}
            setDragActive={setDragActive}
            onFileSelected={processFile}
            fileInputRef={fileInputRef}
          />

          {/* Direct Paste Box for Excel / Google Sheets */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <MdContentPaste className="text-primary" size={14} />
                Paste directly from Excel / Google Sheets (TSV or CSV):
              </span>
              {pasteBoxText && (
                <button
                  type="button"
                  onClick={() => processRawText(pasteBoxText)}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Parse Pasted Text
                </button>
              )}
            </div>
            <textarea
              rows={2}
              value={pasteBoxText}
              onChange={(e) => setPasteBoxText(e.target.value)}
              onPaste={(e) => {
                const text = e.clipboardData.getData('text/plain');
                if (text && (text.includes('\t') || text.includes('\n'))) {
                  e.preventDefault();
                  setPasteBoxText(text);
                  processRawText(text);
                }
              }}
              placeholder="Click here and press Ctrl+V to paste copied spreadsheet rows (including header row)..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-boxdark px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:border-primary focus:outline-none font-mono"
            />
          </div>

          {parsing && (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
              <Spinner size="w-4 h-4" />
              <span>Parsing rows &amp; checking duplicates...</span>
            </div>
          )}

          {parsedData.length > 0 && (
            <VendorImportPreviewTable
              parsedData={parsedData}
              fileName={fileName}
              skipDuplicates={skipDuplicates}
              setSkipDuplicates={setSkipDuplicates}
              onClear={() => {
                setParsedData([]);
                setFileName('');
                setPasteBoxText('');
              }}
            />
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-meta-4/20">
          <button
            type="button"
            onClick={onClose}
            disabled={importing}
            className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            {parsedData.length > 0 && (
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Ready to import: <strong className="text-slate-900 dark:text-white">{readyCount}</strong> vendors
              </span>
            )}
            <button
              type="button"
              onClick={handleImport}
              disabled={importing || readyCount === 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {importing ? <Spinner size="w-4 h-4" /> : <MdCloudUpload size={16} />}
              <span>{importing ? 'Importing...' : `Import ${readyCount} Vendors`}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorImportModal;
