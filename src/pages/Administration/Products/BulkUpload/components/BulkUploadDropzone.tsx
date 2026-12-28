import React from 'react';
import {
  MdUploadFile,
  MdCloudUpload,
  MdFileDownload,
} from 'react-icons/md';
import Spinner from '../../../../../ui/Spinner';

interface BulkUploadDropzoneProps {
  isRTL: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleDownloadTemplate: () => void;
  getUrduText: (text: string) => string;
  analyzing: boolean;
}

export const BulkUploadDropzone: React.FC<BulkUploadDropzoneProps> = ({
  isRTL,
  fileInputRef,
  handleFileUpload,
  handleDownloadTemplate,
  getUrduText,
  analyzing,
}) => {
  const supportedColumns = [
    'CODE',
    'PRODUCT TITLE *',
    'PARENT CATEGORY',
    'SUB CATEGORY',
    'CATEGORY',
    'BRAND',
    'PURCHASE PRICE',
    'SALES PRICE',
    'UOM',
    'MINIMUM',
    'Allow Loose Sales (Yes/No)',
    'Loose / Secondary UOM',
    'Loose Conversion Ratio',
  ];

  return (
    <div className="bg-white dark:bg-boxdark rounded-3xl shadow-sm border border-slate-200 dark:border-strokedark p-8 text-center space-y-5">
      <div className="w-16 h-16 rounded-3xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-3xl mx-auto border border-emerald-200 dark:border-emerald-800">
        <MdUploadFile />
      </div>

      <div className="max-w-md mx-auto space-y-1">
        <h3 className="text-base font-bold text-black dark:text-white">
          {isRTL
            ? 'پروڈکٹس کی ایکسل یا CSV فائل اپلوڈ کریں'
            : 'Upload Products Excel or CSV Sheet'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isRTL
            ? 'معیاری اور لوز یونٹ (SET/PCS/MTR/PACK) پروڈکٹس ایک ساتھ اپلوڈ کریں۔'
            : 'Upload your bedding & home textile product catalog with standard and optional loose unit conversion settings.'}
        </p>
      </div>

      {/* TEMPLATE INFO BOX */}
      <div className="max-w-3xl mx-auto bg-slate-50 dark:bg-meta-4/20 p-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            {isRTL ? 'ایکسل فائل کے کالمز:' : 'Supported Columns in Excel / CSV:'}
          </span>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <MdFileDownload className="text-sm" /> {isRTL ? 'سیمپل ٹیمپلیٹ ڈاؤنلوڈ کریں' : 'Download Sample Template'}
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-1.5 text-[11px]">
          {supportedColumns.map((col) => (
            <span
              key={col}
              className="bg-white dark:bg-boxdark border border-stroke dark:border-strokedark px-2.5 py-1 rounded-lg font-mono font-semibold text-slate-700 dark:text-slate-300"
            >
              {isRTL ? getUrduText(col) : col}
            </span>
          ))}
        </div>

        <div className={`text-[11px] text-teal-700 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/40 p-2.5 rounded-xl border border-teal-200 dark:border-teal-800/50 space-y-1 ${isRTL ? 'text-right' : 'text-left'}`}>
          <div className="font-bold flex items-center gap-1">
            <span>⚡</span> {isRTL ? 'سمارٹ پروڈکٹ امپورٹ:' : 'Smart Catalog Import & Duplicate Protection:'}
          </div>
          <ul className={`list-disc list-inside space-y-0.5 text-[10px] text-slate-600 dark:text-slate-300 ${isRTL ? 'pr-1' : 'pl-1'}`}>
            <li>{isRTL ? <>لوز سیلز کے لیے <strong>Allow Loose Sales (Yes/No)</strong>، <strong>Loose / Secondary UOM</strong> اور <strong>Loose Conversion Ratio</strong> استعمال کریں۔</> : <>For pack/set items sold loose, fill <strong>Allow Loose Sales (Yes/No)</strong>, <strong>Loose / Secondary UOM</strong>, and <strong>Loose Conversion Ratio</strong>.</>}</li>
            <li>{isRTL ? <>ڈپلیکیٹ پروٹیکشن: ڈپلیکیٹ تب متحرک ہوتا ہے جب <strong>کوڈ اور نام دونوں ایک جیسے ہوں</strong>۔</> : <>2-Layer Duplicate Protection: Duplicate is triggered only if <strong>both Code AND Product Title match</strong>.</>}</li>
          </ul>
        </div>

        <div className="pt-2 flex items-center justify-center gap-3">
          <label className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-md">
            <MdCloudUpload className="text-base" /> {isRTL ? 'ایکسل فائل منتخب کریں (.xlsx, .csv)' : 'Browse Excel File (.xlsx, .csv)'}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-4 py-3 bg-white dark:bg-boxdark hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-stroke dark:border-strokedark text-xs font-bold rounded-xl transition cursor-pointer shadow-2xs"
          >
            <MdFileDownload className="text-base text-emerald-600" /> {isRTL ? 'ٹیمپلیٹ ڈاؤنلوڈ کریں' : 'Download Template'}
          </button>
        </div>
      </div>

      {analyzing && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 max-w-sm mx-auto flex items-center justify-center gap-3 text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
          <Spinner />
          <span>Analyzing file and checking catalog duplicates...</span>
        </div>
      )}
    </div>
  );
};
