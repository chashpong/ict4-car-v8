"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { router } from '@inertiajs/react'
import {
  Search, History, CalendarIcon, MapPin, Car,
  UserCircle, Gauge, CheckCircle2, XCircle, FileText,
  X, ImageIcon, Play, Square, AlertCircle, Download,
  ChevronLeft, ChevronRight, CalendarDays, Trash2, Loader2, Sparkles
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import Swal from 'sweetalert2'

import { PdfForm3Document, downloadForm3Pdf } from "@/components/pdf-form-3-document"

const THAI_MONTHS_FULL = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
];

const THAI_MONTHS_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."
];

const formatThaiDate = (dateString) => {
  if (!dateString) return "-";
  try {
    const str = String(dateString).trim();
    if (str === "undefined" || str === "null" || str === "") return "-";

    const cleanStr = str.substring(0, 10);
    let y, m, d;
    if (cleanStr.includes('/')) {
      [d, m, y] = cleanStr.split('/');
    } else if (cleanStr.includes('-')) {
      [y, m, d] = cleanStr.split('-');
    } else {
      return cleanStr;
    }
    if (!y || !m || !d) return cleanStr;

    let yearNum = parseInt(y, 10);
    const monthNum = parseInt(m, 10);
    const dayNum = parseInt(d, 10);
    if (isNaN(yearNum) || isNaN(monthNum) || isNaN(dayNum)) return cleanStr;
    if (yearNum > 2500) yearNum -= 543;

    const yearBE = yearNum + 543;
    return `${dayNum} ${THAI_MONTHS_SHORT[monthNum - 1] || ''} ${yearBE}`;
  } catch {
    return String(dateString);
  }
};

const getImageUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') {
    if (url instanceof File || url instanceof Blob) return URL.createObjectURL(url);
    return null;
  }
  if (url.startsWith('data:image') || url.startsWith('http')) return url;

  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
};

// คอมโพเนนต์ตัวกรองเดือน/ปีแบบไทย (พ.ศ.)
function ThaiMonthPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const now = new Date();

  const [selectedYear, selectedMonth] = useMemo(() => {
    if (!value || !value.includes('-')) return [now.getFullYear(), null];
    const [y, m] = value.split('-').map(Number);
    return [y || now.getFullYear(), m ? m - 1 : null];
  }, [value]);

  const [viewYear, setViewYear] = useState(selectedYear);

  useEffect(() => {
    setViewYear(selectedYear);
  }, [selectedYear]);

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  const displayLabel = selectedMonth !== null
    ? `${THAI_MONTHS_FULL[selectedMonth]} ${selectedYear + 543}`
    : "ทุกเดือน / ปี";

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "w-full h-10 pl-9 pr-8 rounded-md border border-slate-300 bg-white flex items-center text-sm cursor-pointer select-none",
          selectedMonth !== null ? "font-bold text-slate-800" : "text-slate-500",
          open && "border-[#003366] ring-2 ring-blue-100"
        )}
      >
        <CalendarDays className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <span className="truncate">{displayLabel}</span>
        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
              setOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-0.5"
            title="ล้างตัวกรองเดือน"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 z-50 font-sarabun">
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm font-extrabold text-[#003366]">พ.ศ. {viewYear + 543}</span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {THAI_MONTHS_SHORT.map((mShort, idx) => {
              const monthVal = `${viewYear}-${String(idx + 1).padStart(2, '0')}`;
              const isSelected = value === monthVal;
              return (
                <button
                  key={mShort}
                  type="button"
                  onClick={() => {
                    onChange(monthVal);
                    setOpen(false);
                  }}
                  className={cn(
                    "py-2 rounded-lg text-xs font-bold transition-colors",
                    isSelected
                      ? "bg-[#003366] text-white"
                      : "bg-slate-50 text-slate-700 hover:bg-blue-50"
                  )}
                >
                  {mShort}
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex justify-between">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-xs font-bold text-rose-600 hover:underline"
            >
              แสดงทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-700"
            >
              ปิด
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ฟังก์ชันกลางสำหรับกำหนดข้อความ/สีของสถานะในหน้าประวัติ
function getHistoryStatusDisplay(booking) {
  if (booking?.status === 'completed') {
    return {
      text: 'งานเสร็จสิ้น',
      shortText: 'เสร็จสิ้น',
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: CheckCircle2,
    };
  }

  if (booking?.status === 'rejected') {
    if (booking?.rejected_stage === 'approver') {
      return {
        text: 'ผู้อนุมัติไม่อนุมัติ',
        shortText: 'ผู้อนุมัติไม่อนุมัติ',
        cls: "bg-rose-50 text-rose-700 border-rose-200",
        icon: XCircle,
      };
    }
    return {
      text: 'ตีกลับ (ขั้นตรวจสอบ)',
      shortText: 'ตีกลับ (ขั้นตรวจสอบ)',
      cls: "bg-rose-50 text-rose-700 border-rose-200",
      icon: XCircle,
    };
  }

  return {
    text: 'ไม่ทราบสถานะ',
    shortText: 'ไม่ทราบสถานะ',
    cls: "bg-slate-100 text-slate-600 border-slate-200",
    icon: AlertCircle,
  };
}

function HistoryDialogContent({ booking, vehicles = [], drivers = [], userProfile, onClose }) {
  const isCompletedOrRejected = ['completed', 'rejected'].includes(booking?.status);
  const [viewMode, setViewMode] = useState("document");
  const [previewImage, setPreviewImage] = useState(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const statusInfo = getHistoryStatusDisplay(booking);
  const isRejected = booking?.status === 'rejected';

  const safeLogbooks = Array.isArray(booking?.logbooks) ? booking.logbooks : [];

  const startLog = safeLogbooks.find(l => l?.start_mileage || l?.mileage_start_image) || {};
  const endLog = [...safeLogbooks].reverse().find(l => l?.end_mileage || l?.mileage_end_image) || {};
  const breakdownLog = safeLogbooks.find(l => l?.status === 'interrupted' || l?.status === 'breakdown' || l?.breakdown_image);

  const fuelRecords = [];

  safeLogbooks.forEach(log => {
    if (log?.fuel_cost || log?.receipt_image) {
      fuelRecords.push({
        id: log.id || Math.random(),
        log_date: log.log_date,
        fuel_liter: log.fuel_liter,
        fuel_cost: log.fuel_cost,
        receipt_image: log.receipt_image
      });
    }
    if (log?.fuels && Array.isArray(log.fuels)) {
      log.fuels.forEach(f => fuelRecords.push(f));
    }
  });

  const externalFuels = booking?.fuel_logs || booking?.fuelLogs || [];
  if (Array.isArray(externalFuels)) {
    externalFuels.forEach(f => {
      if (!fuelRecords.find(existing => String(existing.id) === String(f.id))) {
        fuelRecords.push({
          id: f.id || Math.random(),
          log_date: f.log_date || booking.start_date,
          fuel_liter: f.fuel_liter || f.liter || f.quantity,
          fuel_cost: f.fuel_cost || f.total_cost || f.price,
          receipt_image: f.receipt_image || f.image_url || f.image
        });
      }
    });
  }

  // ค่าสำหรับส่งเข้า PDF24 (ส่งค่าว่าง "" เมื่อไม่มีข้อมูล เพื่อไม่ให้ซ้อนกับเส้นประบนแบบฟอร์ม)
  const vehiclePlatePdf = booking?.vehicles?.license_plate || "";
  const driverNamePdf = booking?.drivers?.name || booking?.driver_name || "";
  const finalStartMileagePdf = startLog.start_mileage || booking?.start_mileage || booking?.vehicles?.last_mileage || "";
  const finalEndMileagePdf = endLog.end_mileage || booking?.end_mileage || "";

  const pdfBookingData = useMemo(() => ({
    ...booking,
    status: booking?.status === 'completed' ? 'approved' : booking?.status,
    start_mileage: finalStartMileagePdf,
    end_mileage: finalEndMileagePdf,
  }), [booking, finalStartMileagePdf, finalEndMileagePdf]);

  const handleDownloadPdf = async () => {
    try {
      setIsDownloadingPdf(true);
      await downloadForm3Pdf(pdfBookingData, vehicles, drivers);
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ดาวน์โหลด PDF ไม่สำเร็จ', text: err?.message || 'เกิดข้อผิดพลาดในการสร้างไฟล์ PDF' });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-slate-50 p-4 md:p-6">
      <div className="shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className={cn("p-3 rounded-lg", booking?.status === 'completed' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100')}>
            {booking?.status === 'completed' ? <CheckCircle2 className="size-6" /> : <XCircle className="size-6" />}
          </div>
          <div>
            <h3 className="font-bold text-[#003366] text-lg">
              {booking?.status === 'completed' ? "เอกสารสมบูรณ์" : statusInfo.text}
            </h3>
            <p className="text-sm text-slate-500 font-medium">
              {booking?.status === 'completed'
                ? "ตรวจสอบเอกสารแบบ ๓ (PDF24) หรือดูภาพประกอบการเดินทางของพนักงานขับรถ"
                : isRejected && booking?.rejected_stage === 'approver'
                  ? "คำขอผ่านขั้นตอนจัดสรรรถแล้ว แต่ผู้มีอำนาจอนุมัติไม่อนุมัติ"
                  : "คำขอนี้ถูกตีกลับตั้งแต่ขั้นตอนตรวจสอบ ยังไม่ถึงขั้นอนุมัติ"}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto">
          {isCompletedOrRejected && (
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 mr-1">
              <Button
                variant="ghost"
                onClick={() => setViewMode("document")}
                className={cn("h-9 px-4 text-xs font-bold rounded-md", viewMode === "document" ? "bg-white text-[#003366] shadow-sm" : "text-slate-500 hover:text-slate-700")}
              >
                <FileText className="size-4 mr-1.5" /> เอกสารพรีวิว PDF
              </Button>
              {booking?.status === 'completed' && (
                <Button
                  variant="ghost"
                  onClick={() => setViewMode("images")}
                  className={cn("h-9 px-4 text-xs font-bold rounded-md", viewMode === "images" ? "bg-white text-[#003366] shadow-sm" : "text-slate-500 hover:text-slate-700")}
                >
                  <ImageIcon className="size-4 mr-1.5" /> ภาพประกอบ
                </Button>
              )}
            </div>
          )}

          <Button onClick={onClose} variant="outline" className="flex-1 sm:flex-none h-10 px-4 rounded-lg font-bold border-slate-300 text-slate-600 hover:bg-slate-50">
            <X className="size-4 sm:mr-2" /> <span className="hidden sm:inline">ปิด</span>
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex justify-center pb-6 custom-scrollbar relative">
        {viewMode === "document" ? (
          <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-blue-50/80 p-3 rounded-xl border border-blue-100 gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <Sparkles className="size-5 text-[#003366] shrink-0" />
                <div>
                  <h3 className="font-extrabold text-[#003366] text-sm">ตัวอย่างแบบฟอร์ม ๓ (PDF24 Live Preview)</h3>
                  <p className="text-[10px] text-slate-500">เอกสารขออนุญาตใช้รถยนต์ส่วนกลางฉบับสมบูรณ์ พร้อมลายเซ็นและเลขไมล์</p>
                </div>
              </div>
              <Button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white border-transparent font-bold shadow-sm rounded-lg h-9 px-4"
              >
                {isDownloadingPdf ? (
                  <><Loader2 className="size-4 mr-2 animate-spin" /> กำลังสร้าง PDF...</>
                ) : (
                  <><Download className="size-4 mr-2" /> ดาวน์โหลดไฟล์ PDF (.pdf)</>
                )}
              </Button>
            </div>

            <div className="flex-1 min-h-[750px]">
              <PdfForm3Document
                booking={pdfBookingData}
                driverName={driverNamePdf}
                vehiclePlate={vehiclePlatePdf}
                signatureImage={booking?.approver_signature}
                adminName={booking?.admin_name || userProfile?.name || "เจ้าหน้าที่จัดรถ"}
                adminPosition={booking?.admin_position || "หัวหน้างานบริหารงานทั่วไป"}
                adminSignatureImage={booking?.admin_signature}
                userSignatureImage={booking?.user_signature}
                approverName={booking?.approver_name || ""}
                approverPosition={booking?.approver_position || ""}
                startMileage={finalStartMileagePdf}
                endMileage={finalEndMileagePdf}
                showDownloadButton={false}
              />
            </div>
          </div>
        ) : (
          <div className="w-full max-w-4xl space-y-4">
            {safeLogbooks.length === 0 && fuelRecords.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
                <ImageIcon className="size-12 text-slate-300 mb-3" />
                <p className="text-slate-500 font-bold text-lg">ไม่พบภาพประกอบ</p>
                <p className="text-slate-400 text-sm">ไม่มีข้อมูลการบันทึกภาพประกอบสำหรับการเดินทางนี้</p>
              </div>
            ) : (
              <Card className="border border-slate-200 shadow-sm rounded-xl bg-white animate-in fade-in zoom-in-95 duration-300">
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h4 className="font-bold text-[#003366] flex items-center gap-2">
                    <CalendarIcon className="size-4" /> รอบการเดินทาง: {formatThaiDate(booking?.start_date)} {booking?.end_date && booking?.end_date !== booking?.start_date ? `- ${formatThaiDate(booking?.end_date)}` : ''}
                  </h4>
                  {breakdownLog && (
                    <Badge className="bg-rose-50 text-rose-700 border-rose-200 font-bold self-start sm:self-auto">แจ้งรถเสีย / ขัดข้อง</Badge>
                  )}
                </div>

                <CardContent className="p-5">
                  {breakdownLog ? (
                    <div className="space-y-4">
                      <div className="bg-rose-50 p-4 rounded-md border border-rose-100">
                        <p className="text-sm font-bold text-rose-700 flex items-center gap-2 mb-1"><AlertCircle className="size-4" /> สาเหตุขัดข้อง:</p>
                        <p className="text-slate-700 text-sm">{String(breakdownLog?.note || "ไม่ระบุรายละเอียด")}</p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="space-y-2">
                          <p className="text-sm font-bold text-[#003366] flex items-center gap-1.5"><Play className="size-4 fill-current" /> ไมล์ก่อนเกิดเหตุ: <span className="font-mono text-slate-800">{String(startLog?.start_mileage || "-")}</span></p>
                          {startLog?.mileage_start_image ? (
                            <img src={getImageUrl(startLog.mileage_start_image)} alt="Start Mileage" className="w-full aspect-video rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(startLog.mileage_start_image))} />
                          ) : (
                            <div className="w-full aspect-video bg-slate-50 border border-dashed border-slate-300 rounded-md flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm font-bold text-rose-700 flex items-center gap-1.5"><Square className="size-4 fill-current" /> ไมล์ขณะเกิดเหตุ: <span className="font-mono text-slate-800">{String(breakdownLog?.end_mileage || "-")}</span></p>
                          {breakdownLog?.mileage_end_image ? (
                            <img src={getImageUrl(breakdownLog.mileage_end_image)} alt="End Mileage" className="w-full aspect-video rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(breakdownLog.mileage_end_image))} />
                          ) : (
                            <div className="w-full aspect-video bg-slate-50 border border-dashed border-slate-300 rounded-md flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                          )}
                        </div>

                        {breakdownLog?.breakdown_image && (
                          <div className="space-y-2">
                            <p className="text-sm font-bold text-rose-700 flex items-center gap-1.5"><AlertCircle className="size-4 fill-current" /> ภาพสภาพรถเสีย</p>
                            <img src={getImageUrl(breakdownLog.breakdown_image)} alt="Breakdown" className="w-full aspect-video rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(breakdownLog.breakdown_image))} />
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-[#003366] flex items-center gap-1.5"><Play className="size-4 fill-current" /> ขาไป (เริ่มเดินทาง)</p>
                        <p className="text-xs text-slate-500">เลขไมล์: <span className="font-bold font-mono text-slate-800 text-sm">{String(startLog?.start_mileage || "-")}</span></p>
                        {startLog?.mileage_start_image ? (
                          <img src={getImageUrl(startLog.mileage_start_image)} alt="Start Mileage" className="w-full max-h-60 rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(startLog.mileage_start_image))} />
                        ) : (
                          <div className="w-full h-40 bg-slate-50 border border-dashed border-slate-300 rounded-md flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-bold text-rose-700 flex items-center gap-1.5"><Square className="size-4 fill-current" /> ขากลับ (สิ้นสุด)</p>
                        <p className="text-xs text-slate-500">เลขไมล์: <span className="font-bold font-mono text-slate-800 text-sm">{String(endLog?.end_mileage || "-")}</span></p>
                        {endLog?.mileage_end_image ? (
                          <img src={getImageUrl(endLog.mileage_end_image)} alt="End Mileage" className="w-full max-h-60 rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(endLog.mileage_end_image))} />
                        ) : (
                          <div className="w-full h-40 bg-slate-50 border border-dashed border-slate-300 rounded-md flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="mt-8 border-t border-slate-100 pt-5">
                    <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5 mb-3">
                      <FileText className="size-4" /> ภาพประกอบใบเสร็จน้ำมัน ({fuelRecords.length} รายการ)
                    </p>

                    {fuelRecords.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {fuelRecords.map((fuel, idx) => (
                          <div key={fuel?.id || idx} className="space-y-1">
                            {fuel?.receipt_image ? (
                              <img src={getImageUrl(fuel.receipt_image)} alt="Receipt" className="w-full h-32 rounded-md border border-slate-200 object-cover cursor-pointer hover:opacity-90 transition-opacity" onClick={() => setPreviewImage(getImageUrl(fuel.receipt_image))} />
                            ) : (
                              <div className="w-full h-32 bg-slate-50 border border-dashed border-slate-300 rounded-md flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                            )}
                            <div className="text-center pt-1">
                              <p className="text-xs font-bold text-slate-700">{formatThaiDate(fuel?.log_date)}</p>
                              <p className="text-[10px] text-slate-500">{String(fuel?.fuel_liter || '-')} ลิตร / {String(fuel?.fuel_cost || '-')} บ.</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400 font-medium">ไม่มีการเบิกจ่ายน้ำมันในการเดินทางนี้</p>
                    )}
                  </div>

                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="sm:max-w-3xl p-0 border-none bg-transparent shadow-none [&>button]:hidden">
          <div className="relative bg-black/90 p-2 rounded-xl border border-white/20">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 bg-black/50 hover:bg-black text-white rounded-full p-2 transition-colors z-50 border border-white/20"
            >
              <X className="size-5" />
            </button>
            <div className="w-full flex justify-center items-center overflow-hidden min-h-[300px]">
              {previewImage && (
                <img
                  src={previewImage}
                  alt="ภาพประกอบขนาดใหญ่"
                  className="w-full h-auto max-h-[85vh] object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function HistoryPage({ auth, histories = [], initialVehicles = [], initialDrivers = [] }) {
  const user = auth?.user
  const [search, setSearch] = useState("")
  const [filterMonth, setFilterMonth] = useState("")
  const [selectedBooking, setSelectedBooking] = useState(null)

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const searchParam = params.get('search');

    if (searchParam) {
      setSearch(searchParam);
    }
  }, []);

  const getBookingVehicles = (b) => {
    if (initialVehicles.length > 0) return initialVehicles;
    return b?.vehicles ? [b.vehicles] : [];
  };

  const getBookingDrivers = (b) => {
    if (initialDrivers.length > 0) return initialDrivers;
    return b?.drivers ? [b.drivers] : [];
  };

  const handleQuickDownloadPdf = (booking) => {
    const logs = Array.isArray(booking?.logbooks) ? booking.logbooks : [];
    const sLog = logs.find(l => l?.start_mileage);
    const eLog = [...logs].reverse().find(l => l?.end_mileage);

    const preparedBooking = {
      ...booking,
      status: booking?.status === 'completed' ? 'approved' : booking?.status,
      start_mileage: sLog?.start_mileage || booking?.start_mileage || booking?.vehicles?.last_mileage || "",
      end_mileage: eLog?.end_mileage || booking?.end_mileage || "",
    };

    downloadForm3Pdf(preparedBooking, getBookingVehicles(booking), getBookingDrivers(booking));
  };

  const handleDeleteBooking = async (id) => {
    const result = await Swal.fire({
      title: 'ลบข้อมูลประวัติ?',
      text: "คุณต้องการลบข้อมูลประวัตินี้ออกจากระบบใช่หรือไม่?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ยืนยันลบ',
      cancelButtonText: 'ยกเลิก',
      focusConfirm: false
    });

    if (result.isConfirmed) {
      router.post(route('bookings.destroy', id), { _method: 'delete' }, {
        preserveState: true,
        onSuccess: () => {
          Swal.fire({ icon: 'success', title: 'ลบรายการสำเร็จ', timer: 1500, showConfirmButton: false });
        }
      });
    }
  };

  const enrichedHistories = histories.map(booking => {
    const logs = Array.isArray(booking?.logbooks) ? booking.logbooks : [];

    let finalStartMileage = booking?.vehicles?.last_mileage || "";
    let finalEndMileage = "";

    if (logs.length > 0) {
      const sLog = logs.find(l => l?.start_mileage);
      const eLog = [...logs].reverse().find(l => l?.end_mileage);
      finalStartMileage = sLog?.start_mileage || finalStartMileage;
      finalEndMileage = eLog?.end_mileage || "";
    }

    return {
      ...booking,
      display_license_plate: booking?.vehicles?.license_plate || "-",
      display_driver_name: booking?.drivers?.name || booking?.driver_name || "ไม่ระบุคนขับ",
      logbook_start_mileage: finalStartMileage,
      logbook_end_mileage: finalEndMileage
    };
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterMonth]);

  const filteredHistories = enrichedHistories.filter((h) => {
    const term = search.toLowerCase();
    const reqNumber = `req-${String(h?.id).padStart(4, '0')}`;

    const matchesSearch = (
      h?.user_name?.toLowerCase().includes(term) ||
      h?.department?.toLowerCase().includes(term) ||
      h?.destination?.toLowerCase().includes(term) ||
      h?.display_license_plate?.toLowerCase().includes(term) ||
      reqNumber.includes(term)
    );

    let matchesMonth = true;
    if (filterMonth !== "") {
      matchesMonth = h?.start_date?.startsWith(filterMonth);
    }

    return matchesSearch && matchesMonth;
  });

  const totalPages = Math.ceil(filteredHistories.length / itemsPerPage);
  const paginatedHistories = filteredHistories.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
        .swal2-container {
          pointer-events: auto !important;
          z-index: 99999 !important;
        }
      `}} />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <div className="relative z-10 border-b border-slate-200 bg-white">
          <PageHeader title="ประวัติการใช้งานยานพาหนะ" />
        </div>

        <div className="flex flex-1 flex-col gap-4 sm:gap-6 p-3 sm:p-4 md:p-8 max-w-7xl mx-auto w-full relative z-10">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#003366] flex items-center gap-2">
                <History className="size-5 sm:size-6 shrink-0" /> ประวัติการใช้งานยานพาหนะ
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                ตรวจสอบรายงานการเดินทางที่เสร็จสิ้นแล้ว เอกสารแบบ ๓ (PDF24) ภาพประกอบ และรายการที่ไม่อนุมัติ
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <div className="flex-1 sm:w-48">
                <ThaiMonthPicker value={filterMonth} onChange={setFilterMonth} />
              </div>

              <div className="relative flex-[2] sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <Input
                  placeholder="ค้นหาชื่อ, หน่วยงาน, ปลายทาง, เลขที่เอกสาร..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 rounded-md border-slate-300 bg-white focus-visible:ring-[#003366] text-sm"
                />
              </div>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {paginatedHistories.length === 0 ? (
              <Card className="border border-slate-200 shadow-sm rounded-md bg-white">
                <CardContent className="py-12 text-center text-slate-500">
                  <History className="size-8 mx-auto mb-2 text-slate-300" />
                  <p className="font-medium">
                    ไม่พบประวัติการใช้งานในระบบ {filterMonth !== "" && `สำหรับเดือนที่เลือก`}
                  </p>
                </CardContent>
              </Card>
            ) : (
              paginatedHistories.map((h) => {
                const isCompleted = h.status === 'completed';
                const statusInfo = getHistoryStatusDisplay(h);
                const StatusIcon = statusInfo.icon;
                const logs = Array.isArray(h?.logbooks) ? h.logbooks : [];
                let start = 0;
                let end = 0;
                for (let i = 0; i < logs.length; i++) {
                  if (logs[i]?.start_mileage) { start = logs[i].start_mileage; break; }
                }
                for (let i = logs.length - 1; i >= 0; i--) {
                  if (logs[i]?.end_mileage) { end = logs[i].end_mileage; break; }
                }
                const distance = (end && start) ? (Number(end) - Number(start)) : 0;

                return (
                  <Card key={h.id} className="border border-slate-200 shadow-sm rounded-md bg-white overflow-hidden">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] font-bold text-slate-500 mb-0.5">
                            REQ-{String(h.id).padStart(4, '0')}
                          </p>
                          <p className="font-bold text-slate-900 text-sm truncate">{h.user_name}</p>
                          <p className="text-[11px] text-slate-500">{h.department}</p>
                        </div>
                        <Badge className={cn("border shadow-none font-bold rounded px-2 py-1 text-[10px] shrink-0 whitespace-nowrap", statusInfo.cls)}>
                          <StatusIcon className="size-3 mr-1" /> {statusInfo.shortText}
                        </Badge>
                      </div>

                      <div className="border-t border-slate-100 pt-3 space-y-1.5">
                        <p className="font-bold text-[#003366] text-sm flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-rose-500 shrink-0" /> {h.destination}
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <CalendarIcon className="size-3 shrink-0" />
                          {formatThaiDate(h.start_date)} {h.end_date && h.end_date !== h.start_date ? `- ${formatThaiDate(h.end_date)}` : ''}
                        </p>
                      </div>

                      {h.display_license_plate !== "-" && (
                        <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 text-[10px] font-bold rounded mb-1">
                              <Car className="size-3 mr-1" /> {h.display_license_plate}
                            </Badge>
                            <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                              <UserCircle className="size-3" /> {h.display_driver_name}
                            </p>
                          </div>
                          {isCompleted && (
                            <div className="text-right">
                              <p className="text-[10px] text-slate-500 font-bold tracking-wider uppercase">ระยะทางรวม</p>
                              <p className="font-mono font-bold text-[#003366] text-sm flex items-center justify-end gap-1">
                                <Gauge className="size-3.5" /> {distance > 0 ? distance : "-"} <span className="text-[10px] text-slate-500 font-sarabun">กม.</span>
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex gap-2 mt-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleQuickDownloadPdf(h)}
                          className="h-9 px-3 text-xs text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200 rounded font-bold shrink-0"
                          title="ดาวน์โหลดไฟล์ PDF"
                        >
                          <Download className="size-3.5 mr-1" /> PDF
                        </Button>
                        <Button
                          onClick={() => setSelectedBooking(h)}
                          variant="outline"
                          className="flex-1 h-9 text-xs text-[#003366] hover:bg-blue-50 border-slate-200 rounded font-bold"
                        >
                          <FileText className="size-3.5 mr-1.5" />
                          รายละเอียด
                        </Button>
                        {user?.role === 'admin' && (
                          <Button
                            onClick={() => handleDeleteBooking(h.id)}
                            variant="outline"
                            size="icon"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-slate-200 rounded h-9 w-9 shrink-0 shadow-sm"
                            title="ลบข้อมูล"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </div>

          <Card className="hidden md:block border border-slate-200 shadow-sm rounded-md bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-50 border-b border-slate-200">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="py-4 pl-6 font-bold text-slate-600 text-xs uppercase tracking-wider w-24">เลขที่</TableHead>
                    <TableHead className="py-4 font-bold text-slate-600 text-xs uppercase tracking-wider">ผู้ขอ / หน่วยงาน</TableHead>
                    <TableHead className="py-4 font-bold text-slate-600 text-xs uppercase tracking-wider">ปลายทาง / วันที่</TableHead>
                    <TableHead className="py-4 font-bold text-slate-600 text-xs uppercase tracking-wider">รถ / คนขับ</TableHead>
                    <TableHead className="py-4 text-center font-bold text-slate-600 text-xs uppercase tracking-wider">บันทึกไมล์สะสม</TableHead>
                    <TableHead className="py-4 pr-6 text-right font-bold text-slate-600 text-xs uppercase tracking-wider">สถานะ / เอกสาร</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedHistories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-48 text-center text-slate-500">
                        <History className="size-8 mx-auto mb-2 text-slate-300" />
                        <p className="font-medium">
                          ไม่พบประวัติการใช้งานในระบบ {filterMonth !== "" && `สำหรับเดือนที่เลือก`}
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedHistories.map((h) => {
                      const isCompleted = h.status === 'completed';
                      const statusInfo = getHistoryStatusDisplay(h);
                      const StatusIcon = statusInfo.icon;
                      const logs = Array.isArray(h?.logbooks) ? h.logbooks : [];
                      let start = 0;
                      let end = 0;
                      for (let i = 0; i < logs.length; i++) {
                        if (logs[i]?.start_mileage) { start = logs[i].start_mileage; break; }
                      }
                      for (let i = logs.length - 1; i >= 0; i--) {
                        if (logs[i]?.end_mileage) { end = logs[i].end_mileage; break; }
                      }
                      const distance = (end && start) ? (Number(end) - Number(start)) : 0;

                      return (
                        <TableRow key={h.id} className="hover:bg-slate-50/50 border-b border-slate-100 transition-colors">
                          <TableCell className="pl-6 font-mono text-xs font-bold text-slate-500">
                            REQ-{String(h.id).padStart(4, '0')}
                          </TableCell>

                          <TableCell>
                            <p className="font-bold text-slate-900 text-sm">{h.user_name}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{h.department}</p>
                          </TableCell>

                          <TableCell>
                            <p className="font-bold text-[#003366] text-sm flex items-center gap-1.5">
                              <MapPin className="size-3.5 text-rose-500" /> {h.destination}
                            </p>
                            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-1">
                              <CalendarIcon className="size-3" />
                              {formatThaiDate(h.start_date)} {h.end_date && h.end_date !== h.start_date ? `- ${formatThaiDate(h.end_date)}` : ''}
                            </p>
                          </TableCell>

                          <TableCell>
                            {h.display_license_plate !== "-" ? (
                              <>
                                <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200 text-[10px] font-bold rounded mb-1.5">
                                  <Car className="size-3 mr-1" /> {h.display_license_plate}
                                </Badge>
                                <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                                  <UserCircle className="size-3" /> {h.display_driver_name}
                                </p>
                              </>
                            ) : (
                              <span className="text-xs text-slate-400">-</span>
                            )}
                          </TableCell>

                          <TableCell className="text-center">
                            {isCompleted ? (
                              <div className="inline-flex flex-col items-center bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200">
                                <p className="text-[10px] text-slate-500 font-bold tracking-wider mb-0.5 uppercase">ระยะทางรวม</p>
                                <p className="font-mono font-bold text-[#003366] text-sm flex items-center gap-1">
                                  <Gauge className="size-3.5" /> {distance > 0 ? distance : "-"} <span className="text-[10px] text-slate-500 font-sarabun">กม.</span>
                                </p>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">-</span>
                            )}
                          </TableCell>

                          <TableCell className="pr-6 text-right">
                            <div className="flex flex-col items-end gap-2">
                              <Badge className={cn("border shadow-none font-bold rounded px-2.5 py-1 text-[11px] whitespace-nowrap", statusInfo.cls)}>
                                <StatusIcon className="size-3.5 mr-1" /> {statusInfo.text}
                              </Badge>

                              <div className="flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleQuickDownloadPdf(h)}
                                  className="h-7 px-2.5 rounded text-[11px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200"
                                >
                                  <Download className="size-3 mr-1" /> PDF
                                </Button>
                                <Button
                                  onClick={() => setSelectedBooking(h)}
                                  variant="ghost"
                                  className="h-8 text-xs text-[#003366] hover:bg-blue-50 border border-transparent hover:border-blue-100 rounded font-bold px-3"
                                >
                                  <FileText className="size-3.5 mr-1.5" />
                                  รายละเอียด
                                </Button>
                                {user?.role === 'admin' && (
                                  <Button
                                    onClick={() => handleDeleteBooking(h.id)}
                                    variant="ghost"
                                    size="icon"
                                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded h-8 w-8 transition-colors border border-transparent hover:border-rose-200"
                                    title="ลบข้อมูล"
                                  >
                                    <Trash2 className="size-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </TableCell>

                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-2 p-4 bg-white rounded-md border border-slate-200 shadow-sm">
              <span className="text-sm text-slate-600 font-medium">
                แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, filteredHistories.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{filteredHistories.length}</span> รายการ
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-9 px-3 rounded-md border-slate-300 text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="size-4 mr-1" /> ก่อนหน้า
                </Button>
                <div className="px-4 text-sm font-bold text-slate-700">
                  หน้า {currentPage} / {totalPages}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-9 px-3 rounded-md border-slate-300 text-slate-600 hover:bg-slate-50"
                >
                  ถัดไป <ChevronRight className="size-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

        </div>
      </div>

      <Dialog open={!!selectedBooking} onOpenChange={(open) => { if (!open && !document.querySelector('.swal2-container')) setSelectedBooking(null) }}>
        <DialogContent className="sm:max-w-[min(96vw,1250px)] p-0 overflow-hidden border-none rounded-2xl shadow-2xl bg-white h-[95vh] flex flex-col [&>button]:hidden">
          <DialogHeader className="p-4 sm:p-5 bg-[#003366] text-white shrink-0 flex flex-row items-center justify-between">
            <DialogTitle className="text-sm sm:text-xl font-bold font-sarabun text-white flex items-center gap-2 pr-8">
              <FileText className="size-4 sm:size-5 shrink-0" /> รายละเอียดเอกสารแบบ ๓ (PDF24) และภาพประกอบ
            </DialogTitle>
            <DialogDescription className="hidden">แสดงพรีวิวเอกสาร PDF และภาพประกอบการเดินทาง</DialogDescription>
            <button
              onClick={() => setSelectedBooking(null)}
              className="shrink-0 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 sm:px-3 sm:py-2 rounded-lg transition-all font-bold"
            >
              <span className="text-sm hidden sm:inline">ปิด</span>
              <X className="size-4" />
            </button>
          </DialogHeader>

          <div className="overflow-hidden flex-1 flex flex-col bg-slate-50 min-h-0">
            {selectedBooking && (
              <HistoryDialogContent
                booking={selectedBooking}
                vehicles={getBookingVehicles(selectedBooking)}
                drivers={getBookingDrivers(selectedBooking)}
                userProfile={user}
                onClose={() => setSelectedBooking(null)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

HistoryPage.layout = (page) => (
  <SidebarProvider>
    <div className="font-sarabun text-slate-900 min-h-screen bg-[#f4f6f8] w-full flex">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);