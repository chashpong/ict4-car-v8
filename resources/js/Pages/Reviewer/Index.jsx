"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { router, usePage } from '@inertiajs/react'
import {
  Search, CheckCircle2, Car, UserCircle, FileText,
  X, ClipboardList, CalendarIcon, MapPin, Loader2, RefreshCw, Phone,
  Settings, Pencil, LayoutGrid, List, Eye,
  ChevronLeft, ChevronRight, CalendarDays, Download, Trash2, Sparkles
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
  const clean = String(dateString).substring(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    const yearBE = y < 2500 ? y + 543 : y;
    return `${d} ${THAI_MONTHS_SHORT[m - 1]} ${yearBE}`;
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

const formatThaiTime = (timeString) => {
  if (!timeString) return "-";
  return `${timeString.substring(0, 5).replace(':', '.')} น.`;
};

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
};

function getProcessedStatusDisplay(booking) {
  if (booking.status === 'rejected') {
    if (booking.rejected_stage === 'approver') {
      return { text: 'ผู้อนุมัติไม่อนุมัติ', cls: "bg-rose-100 text-rose-700 border-rose-200" };
    }
    return { text: 'ตีกลับ (ขั้นตรวจสอบ)', cls: "bg-rose-100 text-rose-700 border-rose-200" };
  }
  if (booking.status === 'pending_approval') {
    return { text: 'รออนุมัติ', cls: "bg-yellow-100 text-yellow-700 border-yellow-200" };
  }
  return { text: 'อนุมัติแล้ว', cls: "bg-emerald-100 text-emerald-700 border-emerald-200" };
}

// --- คอมโพเนนต์ตัวกรองเดือน/ปีแบบไทย (พ.ศ.) ---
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
          "w-full h-11 pl-10 pr-8 rounded-lg border border-slate-300 bg-white flex items-center text-sm cursor-pointer select-none shadow-sm",
          selectedMonth !== null ? "font-bold text-slate-800" : "text-slate-500",
          open && "border-[#003366] ring-2 ring-blue-100"
        )}
      >
        <CalendarDays className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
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

function ReviewerGridCard({ booking, onReview, onDelete, onDownloadPdf, activeTab, isAdmin }) {
  return (
    <Card className="border border-slate-200 shadow-sm hover:shadow-md hover:border-[#003366]/30 transition-all duration-300 rounded-xl overflow-hidden flex flex-col bg-white">
      <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50">
        <div>
          <p className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">REQ-{String(booking.id).padStart(4, '0')}</p>
          <h3 className="font-extrabold text-[#003366] text-base mt-1 line-clamp-1" title={booking.user_name}>{booking.user_name}</h3>
          <p className="text-[11px] text-slate-500 truncate mt-0.5">{booking.department || "-"}</p>
        </div>

        {activeTab === 'pending' ? (
          <Badge className="px-2.5 py-0.5 rounded-md text-[10px] font-bold border shadow-sm whitespace-nowrap bg-blue-50 text-blue-700 border-blue-200">
            รอตรวจสอบ
          </Badge>
        ) : (
          <Badge className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-bold border shadow-sm whitespace-nowrap", getProcessedStatusDisplay(booking).cls)}>
            {getProcessedStatusDisplay(booking).text}
          </Badge>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CalendarIcon className="size-4 text-[#003366] shrink-0" />
          <p className="text-xs font-medium text-slate-700">
            {formatThaiDate(booking.start_date)} {booking.end_date !== booking.start_date ? `- ${formatThaiDate(booking.end_date)}` : ''}
          </p>
        </div>

        <div className="flex items-start gap-2">
          <MapPin className="size-4 text-slate-400 shrink-0 mt-0.5" />
          <p className="text-xs font-bold text-slate-800 line-clamp-1">{booking.destination || "-"}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-auto pt-2">
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-1">รถที่ระบุ</p>
            <p className="text-xs font-bold text-[#003366] line-clamp-1">
              {booking.vehicles?.license_plate || booking.vehicle_type_preference || "-"}
            </p>
          </div>
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 text-center">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-1">ผู้โดยสาร</p>
            <p className="text-xs font-bold text-[#003366]">{booking.passengers} คน</p>
          </div>
        </div>
      </div>

      <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onDownloadPdf(booking)}
          className="h-9 px-2.5 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200 shrink-0"
          title="ดาวน์โหลดไฟล์ PDF"
        >
          <Download className="size-3.5 mr-1" /> PDF
        </Button>

        {activeTab === 'pending' ? (
          <Button onClick={() => onReview(booking)} className="bg-[#003366] hover:bg-blue-900 text-white rounded-lg h-9 text-xs font-bold shadow-sm transition-transform hover:scale-[1.02] flex-1">
            <CheckCircle2 className="size-4 mr-1.5" /> ตรวจสอบ
          </Button>
        ) : (
          <div className="flex gap-1.5 flex-1">
            <Button onClick={() => onReview(booking)} variant="outline" className="bg-white text-slate-600 hover:bg-slate-100 border-slate-300 rounded-lg h-9 text-xs font-bold shadow-sm flex-1">
              <Eye className="size-4 mr-1.5" /> ดูรายละเอียด
            </Button>
            {isAdmin && (
              <Button onClick={() => onDelete(booking.id)} variant="outline" size="icon" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-slate-200 rounded-lg h-9 w-9 shrink-0 shadow-sm" title="ลบข้อมูล">
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}

function ReviewDialogContent({ booking, vehicles, drivers, onClose, onApprove, onReject, userProfile, isReadOnly, defaultSignature = null }) {
  const [mobileTab, setMobileTab] = useState("review");
  const [allocationMode, setAllocationMode] = useState(booking?.status === 'rejected' ? "reject" : "approve");

  const [allocationData, setAllocationData] = useState({
    reject_reason: booking?.reject_reason || ""
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const fileInputRef = useRef(null);

  const defaultAdminName = userProfile?.name || "เจ้าหน้าที่จัดรถ";
  const [adminName, setAdminName] = useState(booking?.admin_name || defaultAdminName);
  const [adminPosition, setAdminPosition] = useState(booking?.admin_position || "หัวหน้างานบริหารงานทั่วไป");

  // ดึงลายเซ็นที่เคยบันทึกไว้ในระบบมาใช้อัตโนมัติ
  const initialAdminSig = booking?.admin_signature || defaultSignature || userProfile?.signature || null;
  const [adminSignature, setAdminSignature] = useState(initialAdminSig);

  useEffect(() => {
    const currentSig = booking?.admin_signature || defaultSignature || userProfile?.signature || null;
    setAdminSignature(currentSig);
    if (booking?.admin_name) setAdminName(booking.admin_name);
    if (booking?.admin_position) setAdminPosition(booking.admin_position);
  }, [booking, defaultSignature, userProfile]);

  const handleSignatureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAdminSignature(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAction = () => {
    if (allocationMode === "reject" && !allocationData.reject_reason) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'กรุณาระบุเหตุผลที่ไม่อนุมัติ' });
      return;
    }

    setIsSubmitting(true);
    setTimeout(async () => {
      try {
        if (allocationMode === "approve") {
          await onApprove(booking.id, booking.vehicle_id, booking.driver_id, adminSignature, adminName, adminPosition);
        } else {
          await onReject(booking.id, allocationData.reject_reason, booking.vehicle_id, booking.driver_id, adminSignature, adminName, adminPosition);
        }
      } finally {
        setIsSubmitting(false);
      }
    }, 50);
  };

  const selectedVehicle = vehicles.find(v => String(v.id) === String(booking?.vehicle_id)) || booking?.vehicles;
  const selectedVehiclePlate = selectedVehicle?.license_plate || "";
  const selectedVehicleMileage = booking?.start_mileage || selectedVehicle?.last_mileage || "";
  const selectedDriver = drivers.find(d => String(d.id) === String(booking?.driver_id)) || booking?.drivers;
  const selectedDriverName = selectedDriver?.name || booking?.driver_name || "";

  // ข้อมูลล่าสุดสำหรับพรีวิวและดาวน์โหลด PDF24
  const liveBookingData = useMemo(() => ({
    ...booking,
    status: booking?.status === 'completed' ? 'approved' : booking?.status,
    admin_name: adminName,
    admin_position: adminPosition,
    admin_signature: adminSignature,
  }), [booking, adminName, adminPosition, adminSignature]);

  const handleDownloadPdf = async () => {
    try {
      setIsDownloadingPdf(true);
      await downloadForm3Pdf(liveBookingData, vehicles, drivers);
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'ดาวน์โหลด PDF ไม่สำเร็จ', text: err?.message || 'เกิดข้อผิดพลาดในการสร้างไฟล์ PDF' });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const ReviewPanel = (
    <div className="space-y-5 pb-6">
      <div className="grid grid-cols-2 gap-4 bg-[#003366] p-5 rounded-xl text-white shadow-sm border border-blue-900">
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">ผู้ขอใช้รถ</p>
          <div className="flex items-center gap-2">
            <UserCircle className="size-4 text-white shrink-0" />
            <p className="text-base font-bold leading-tight">{booking.user_name}</p>
          </div>
          <p className="text-sm text-blue-100 ml-6">{booking.position || 'ไม่ระบุตำแหน่ง'}</p>
        </div>
        <div className="text-right space-y-1">
          <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">หน่วยงาน</p>
          <p className="text-sm font-semibold">{booking.department}</p>
          <p className="text-xs text-blue-100 mt-1 flex items-center justify-end gap-1"><Phone className="size-3" /> {booking.contact_phone}</p>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start gap-3">
          <MapPin className="size-4 text-[#003366] shrink-0 mt-0.5" />
          <div className="w-full">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">ปลายทาง / วัตถุประสงค์</p>
            <p className="font-bold text-sm text-slate-900 mt-0.5">{booking.destination}</p>
            <p className="text-xs text-slate-600 mt-0.5">{booking.purpose}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">เริ่มเดินทาง</p>
            <p className="text-xs font-bold text-slate-900 mt-0.5">{formatThaiDate(booking.start_date)}</p>
            <p className="text-xs text-[#003366] font-bold">{formatThaiTime(booking.start_time)}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">เดินทางกลับ</p>
            <p className="text-xs font-bold text-slate-900 mt-0.5">{formatThaiDate(booking.end_date)}</p>
            <p className="text-xs text-rose-600 font-bold">{formatThaiTime(booking.end_time)}</p>
          </div>
        </div>
        <div className="flex gap-4 pt-3 border-t border-slate-100">
          <div className="flex-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-center">
            <p className="text-[10px] font-bold text-slate-500">ประเภทรถที่ขอ</p>
            <p className="font-extrabold text-[#003366] text-xs mt-0.5">{booking.vehicle_type_preference || "-"}</p>
          </div>
          <div className="flex-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-center">
            <p className="text-[10px] font-bold text-slate-500">จำนวนผู้โดยสาร</p>
            <p className="font-extrabold text-[#003366] text-xs mt-0.5">{booking.passengers} คน</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="font-bold text-sm text-[#003366] flex items-center gap-2">
          <ClipboardList className="size-4 text-[#003366]" /> การตัดสินใจตรวจสอบ
        </h4>

        <div className={cn("flex gap-3 bg-slate-100 p-1 rounded-xl border border-slate-200", isReadOnly && "pointer-events-none opacity-80")}>
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => setAllocationMode("approve")}
            className={cn("flex-1 py-2.5 rounded-lg text-sm font-bold transition-all", allocationMode === "approve" ? "bg-white text-emerald-700 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700")}
          >
            ผ่าน & จัดสรรรถ
          </button>
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => setAllocationMode("reject")}
            className={cn("flex-1 py-2.5 rounded-lg text-sm font-bold transition-all", allocationMode === "reject" ? "bg-white text-rose-700 shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700")}
          >
            ตีกลับ / ไม่อนุมัติ
          </button>
        </div>

        <div className="space-y-4 bg-blue-50/50 p-5 rounded-xl border border-blue-100">
          <h4 className="font-bold text-[#003366] flex items-center gap-2 text-sm">
            <Car className="size-4" /> ยานพาหนะและพนักงานขับรถ (ที่ผู้ขอระบุ)
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-500 uppercase">รถยนต์</p>
              <div className="font-bold text-sm text-[#003366] mt-1">
                {selectedVehicle ? (
                  <div className="flex flex-col">
                    <span>{selectedVehicle.license_plate}</span>
                    <span className="text-[10px] text-slate-500 font-medium">{selectedVehicle.brand}</span>
                  </div>
                ) : <span className="text-slate-400 font-medium">ไม่ได้ระบุ</span>}
              </div>
            </div>
            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
              <p className="text-[10px] font-bold text-slate-500 uppercase">พนักงานขับรถ</p>
              <div className="font-bold text-sm text-[#003366] mt-1">
                {selectedDriverName ? selectedDriverName : <span className="text-slate-400 font-medium">ไม่ได้ระบุ</span>}
              </div>
            </div>
          </div>
        </div>

        {allocationMode === "reject" && (
          <div className="space-y-2 bg-rose-50/50 p-5 rounded-xl border border-rose-100">
            <Label className="font-bold text-rose-800">เหตุผลที่ตีกลับ <span className="text-red-500">*</span></Label>
            <Textarea
              disabled={isReadOnly}
              rows={3}
              placeholder="ระบุเหตุผลให้ผู้ขอทราบ..."
              value={allocationData.reject_reason}
              onChange={(e) => setAllocationData({ ...allocationData, reject_reason: e.target.value })}
              className={cn("rounded-lg resize-none font-sarabun bg-white border-rose-200 focus-visible:ring-rose-500", isReadOnly && "bg-slate-50 text-slate-500 opacity-90")}
            />
          </div>
        )}
      </div>

      <div className="space-y-4 pt-4 border-t border-slate-100">
        <h4 className="font-bold text-sm text-[#003366] flex items-center gap-2">
          <Pencil className="size-4 text-[#003366]" /> ข้อมูลผู้ลงนาม (สำหรับเอกสารแบบ ๓)
        </h4>
        <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">ชื่อผู้ลงนาม (เจ้าหน้าที่จัดรถ)</Label>
            <Input
              list="admin-names"
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              disabled={isReadOnly}
              className={cn("h-10 rounded-lg bg-white border-slate-200 text-sm focus-visible:ring-[#003366]", isReadOnly && "bg-slate-100 text-slate-500 opacity-90")}
              placeholder="พิมพ์ชื่อหรือเลือก..."
              autoComplete="off"
            />
            <datalist id="admin-names">
              <option value={defaultAdminName} />
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">ตำแหน่ง</Label>
            <Input
              list="admin-positions"
              value={adminPosition}
              onChange={(e) => setAdminPosition(e.target.value)}
              disabled={isReadOnly}
              className={cn("h-10 rounded-lg bg-white border-slate-200 text-sm focus-visible:ring-[#003366]", isReadOnly && "bg-slate-100 text-slate-500 opacity-90")}
              placeholder="พิมพ์ตำแหน่งหรือเลือก..."
              autoComplete="off"
            />
            <datalist id="admin-positions">
              <option value="หัวหน้างานบริหารงานทั่วไป" />
              <option value="เจ้าหน้าที่จัดรถ" />
              <option value="เจ้าพนักงานธุรการ" />
            </datalist>
          </div>

          {/* ช่องลายเซ็น Reviewer แสดงรูปจากฐานข้อมูล พร้อมปุ่มเปลี่ยน/ลบ */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                รูปลายเซ็น (ไม่บังคับ)
              </Label>
              {adminSignature && (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] font-bold">
                  ✓ พร้อมใช้งาน
                </Badge>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleSignatureUpload}
              className="hidden"
            />

            {adminSignature ? (
              <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-28 bg-slate-50 rounded-lg border border-slate-200 p-1 flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={getImageUrl(adminSignature)}
                      alt="Admin Signature"
                      className="max-h-full max-w-full object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-800">รูปลายเซ็นในระบบ</p>
                    <p className="text-[10px] text-slate-500">แสดงบนเอกสาร PDF แบบ ๓ ทันที</p>
                  </div>
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white hover:bg-slate-50 text-[#003366] border-slate-300 font-bold h-8 text-xs"
                    >
                      <Pencil className="size-3 mr-1" /> เปลี่ยน
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAdminSignature(null)}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-slate-200 font-bold h-8 text-xs"
                    >
                      ลบ
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              !isReadOnly && (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 border-2 border-dashed border-slate-300 hover:border-[#003366] rounded-xl flex flex-col items-center justify-center cursor-pointer bg-white hover:bg-slate-50/80 transition-all group"
                >
                  <div className="p-2 rounded-full bg-slate-100 text-slate-500 group-hover:text-[#003366] group-hover:bg-blue-50 transition-colors mb-1">
                    <Pencil className="size-4" />
                  </div>
                  <p className="text-xs font-bold text-slate-700">คลิกเพื่ออัปโหลดรูปลายเซ็น</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">รองรับไฟล์ภาพ PNG, JPG</p>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={onClose} className="flex-1 text-slate-600 bg-white border-slate-300 hover:bg-slate-100 font-bold h-11 rounded-lg">
          {isReadOnly ? "ปิดหน้าต่าง" : "ยกเลิก"}
        </Button>

        {!isReadOnly && (
          <Button
            onClick={handleAction}
            disabled={isSubmitting}
            className={cn("flex-1 font-bold h-11 rounded-lg text-white shadow-sm transition-all hover:scale-[1.02]", allocationMode === "approve" ? "bg-[#003366] hover:bg-blue-900" : "bg-rose-600 hover:bg-rose-700")}
          >
            {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
            <CheckCircle2 className="mr-2 size-4" />
            {allocationMode === "approve" ? "ผ่านคำขอจองรถ" : "ยืนยันตีกลับ"}
          </Button>
        )}
      </div>
    </div>
  );

  const approverSignature = booking?.approver_signature || null;

  const PreviewPanel = (
    <div className="flex-1 min-h-0 bg-[#f4f6f8] rounded-xl p-3 sm:p-4 overflow-y-auto border border-slate-200 custom-scrollbar flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-blue-50/80 p-3 rounded-xl border border-blue-100 gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-[#003366] shrink-0" />
          <div>
            <h3 className="font-extrabold text-[#003366] text-sm">ตัวอย่างแบบฟอร์ม ๓ (PDF24 Live Preview)</h3>
            <p className="text-[10px] text-slate-500">อัปเดตข้อมูลและลายเซ็นเจ้าหน้าที่ลงบนไฟล์ PDF อัตโนมัติ</p>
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
          booking={liveBookingData}
          driverName={selectedDriverName}
          vehiclePlate={selectedVehiclePlate}
          signatureImage={approverSignature}
          adminName={adminName}
          adminPosition={adminPosition}
          adminSignatureImage={adminSignature}
          userSignatureImage={booking?.user_signature}
          startMileage={selectedVehicleMileage}
          endMileage={booking?.end_mileage || ''}
          approverName={booking?.approver_name || ''}
          approverPosition={booking?.approver_position || ''}
          showDownloadButton={false}
        />
      </div>
    </div>
  );

  return (
    <div className="font-sarabun text-black bg-white h-full w-full flex flex-col lg:flex-row gap-0 lg:gap-6 min-h-0">
      <div className="flex flex-col h-full lg:hidden w-full min-h-0">
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 mb-4 shrink-0 border border-slate-200">
          <button type="button" onClick={() => setMobileTab("review")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${mobileTab === "review" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500"}`}>
            <Settings className="size-4" /> ตรวจสอบคำขอ
          </button>
          <button type="button" onClick={() => setMobileTab("preview")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${mobileTab === "preview" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500"}`}>
            <FileText className="size-4" /> พรีวิวเอกสาร PDF
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pb-4 custom-scrollbar min-h-0">
          {mobileTab === "review" ? ReviewPanel : PreviewPanel}
        </div>
      </div>
      <div className="hidden lg:flex w-[420px] shrink-0 h-full overflow-y-auto pr-2 pb-4 custom-scrollbar flex-col">{ReviewPanel}</div>
      <div className="hidden lg:flex flex-1 h-full min-w-0 flex-col">{PreviewPanel}</div>
    </div>
  );
}

export default function ReviewerBookingsPage({ auth, initialBookings = [], initialVehicles = [], initialDrivers = [], savedSignature = null }) {
  const pageProps = usePage().props;
  const user = auth?.user || pageProps?.auth?.user;
  const reviewerSig = savedSignature || pageProps?.savedSignature || user?.signature || null;

  const [bookings, setBookings] = useState(initialBookings);
  const [vehicles, setVehicles] = useState(initialVehicles);
  const [drivers, setDrivers] = useState(initialDrivers);

  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [activeTab, setActiveTab] = useState("pending");
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [viewMode, setViewMode] = useState("list");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    setBookings(initialBookings);
    setVehicles(initialVehicles);
    setDrivers(initialDrivers);
  }, [initialBookings, initialVehicles, initialDrivers]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, activeTab, filterMonth]);

  const loadData = useCallback(() => {
    router.get(route('reviewer.index'), {}, { only: ['initialBookings', 'initialVehicles', 'initialDrivers', 'savedSignature'] });
  }, []);

  const handleOpenReview = (booking) => {
    setSelectedBooking(booking);
    setReviewModalOpen(true);
  };

  const approveBooking = async (id, vehicleId, driverId, adminSignature, adminName, adminPosition) => {
    return new Promise((resolve) => {
      router.post(route('reviewer.process', id), {
        _method: 'put',
        action: 'forward',
        vehicle_id: vehicleId,
        driver_id: driverId,
        admin_signature: adminSignature,
        admin_name: adminName,
        admin_position: adminPosition
      }, {
        preserveState: true,
        onSuccess: () => {
          setReviewModalOpen(false);
          Swal.fire({ icon: 'success', title: 'ผ่านคำขอเรียบร้อย', timer: 1500, showConfirmButton: false });
        },
        onFinish: () => resolve()
      });
    });
  };

  const rejectBooking = async (id, reason, vehicleId, driverId, adminSignature, adminName, adminPosition) => {
    return new Promise((resolve) => {
      router.post(route('reviewer.process', id), {
        _method: 'put',
        action: 'reject',
        reject_reason: reason,
        vehicle_id: vehicleId,
        driver_id: driverId,
        admin_signature: adminSignature,
        admin_name: adminName,
        admin_position: adminPosition
      }, {
        preserveState: true,
        onSuccess: () => {
          setReviewModalOpen(false);
          Swal.fire({ icon: 'success', title: 'ตีกลับคำขอแล้ว', timer: 1500, showConfirmButton: false });
        },
        onFinish: () => resolve()
      });
    });
  };

  const handleDeleteBooking = async (id) => {
    const result = await Swal.fire({
      title: 'ลบข้อมูลคำขอ?',
      text: "คุณต้องการลบข้อมูลการจองรถนี้ออกจากระบบใช่หรือไม่?",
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

  const displayedBookings = bookings.filter(b => {
    const matchesSearch = b.user_name?.toLowerCase().includes(search.toLowerCase()) || b.department?.toLowerCase().includes(search.toLowerCase()) || b.destination?.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === "pending" ? b.status === "pending_review" : b.status !== "pending_review";

    let matchesMonth = true;
    if (filterMonth !== "") {
      matchesMonth = b.start_date?.startsWith(filterMonth);
    }

    return matchesSearch && matchesTab && matchesMonth;
  });

  const totalPages = Math.ceil(displayedBookings.length / itemsPerPage);
  const paginatedBookings = displayedBookings.slice(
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
          <PageHeader title="ตรวจสอบยานพาหนะ" />
        </div>

        <div className="relative z-10 p-4 md:p-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">ตรวจสอบยานพาหนะ</h1>
              <p className="text-slate-600 mt-1">คัดกรองคำขอ และลงนามผ่านคำขอใช้รถยนต์ส่วนกลาง (PDF24 แบบฟอร์ม ๓)</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 justify-between items-center mb-6">
            <div className="flex bg-slate-100 p-1 rounded-xl w-full lg:w-auto border border-slate-200 shadow-sm">
              <button
                onClick={() => setActiveTab("pending")}
                className={cn("flex-1 sm:px-8 py-2.5 rounded-lg font-bold text-sm transition-all duration-200", activeTab === "pending" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700")}
              >
                รอตรวจสอบ ({bookings.filter(b => b.status === 'pending_review').length})
              </button>
              <button
                onClick={() => setActiveTab("processed")}
                className={cn("flex-1 sm:px-8 py-2.5 rounded-lg font-bold text-sm transition-all duration-200", activeTab === "processed" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700")}
              >
                ดำเนินการแล้ว
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto flex-1 max-w-3xl justify-end">
              <div className="relative flex-[1.5] sm:max-w-[260px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                <Input placeholder="ค้นหาชื่อผู้ขอ / สถานที่..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-11 rounded-lg border-slate-300 shadow-sm bg-white focus:ring-[#003366]" />
              </div>

              <div className="flex-1 sm:max-w-[200px]">
                <ThaiMonthPicker value={filterMonth} onChange={setFilterMonth} />
              </div>

              <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-sm shrink-0 h-11">
                <Button variant="ghost" size="sm" onClick={() => setViewMode("grid")} className={cn("h-9 px-4 rounded-md text-sm font-bold transition-all", viewMode === "grid" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200")}>
                  <LayoutGrid className="size-4 mr-2" /> การ์ด
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setViewMode("list")} className={cn("h-9 px-4 rounded-md text-sm font-bold transition-all", viewMode === "list" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200")}>
                  <List className="size-4 mr-2" /> รายการ
                </Button>
              </div>

              <Button variant="outline" size="icon" onClick={loadData} disabled={isLoading} className="h-11 w-11 rounded-lg bg-white border-slate-300 shadow-sm text-slate-600 hover:text-[#003366] hover:bg-slate-50 shrink-0 hidden sm:flex" title="โหลดข้อมูลใหม่">
                <RefreshCw className={cn("size-4", isLoading && "animate-spin text-[#003366]")} />
              </Button>
            </div>
          </div>

          <div className="mt-4">
            {isLoading ? (
              <div className="py-24 text-center text-slate-500 bg-white border border-slate-200 rounded-xl shadow-sm"><Loader2 className="animate-spin mx-auto mb-2 text-[#003366] size-6" />กำลังโหลดข้อมูล...</div>
            ) : paginatedBookings.length === 0 ? (
              <div className="py-24 text-center bg-white border border-slate-200 rounded-xl text-slate-500 font-medium shadow-sm">
                ไม่มีรายการคำขอ {filterMonth !== "" && `สำหรับเดือนที่เลือก`}
              </div>
            ) : (
              <>
                {(viewMode === "grid" || (typeof window !== 'undefined' && window.innerWidth < 640)) && (
                  <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4", viewMode === "list" ? "sm:hidden" : "")}>
                    {paginatedBookings.map(b => (
                      <ReviewerGridCard
                        key={b.id}
                        booking={b}
                        onReview={handleOpenReview}
                        onDelete={handleDeleteBooking}
                        onDownloadPdf={(item) => downloadForm3Pdf(item, vehicles, drivers)}
                        activeTab={activeTab}
                        isAdmin={user?.role === 'admin'}
                      />
                    ))}
                  </div>
                )}

                <div className={cn("overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm", viewMode === "grid" ? "hidden" : "hidden sm:block")}>
                  <Table>
                    <TableHeader className="bg-slate-100">
                      <TableRow className="border-b border-slate-200">
                        <TableHead className="pl-6 font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4">เลขที่</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4">ผู้ขอ / หน่วยงาน</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4">เดินทาง</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4">รถที่ระบุ</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4 text-center">คน</TableHead>
                        {activeTab === 'processed' && <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4 text-center">สถานะ</TableHead>}
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4 text-center">เอกสาร PDF</TableHead>
                        <TableHead className="pr-6 text-right font-bold text-[#003366] uppercase text-[11px] tracking-widest py-4">จัดการ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedBookings.map((b) => (
                        <TableRow key={b.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                          <TableCell className="pl-6 font-mono text-xs font-bold text-slate-500 uppercase">REQ-{String(b.id).padStart(4, '0')}</TableCell>
                          <TableCell>
                            <p className="font-bold text-slate-900">{b.user_name}</p>
                            <p className="text-[11px] text-slate-500">{b.department}</p>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                              <CalendarIcon className="size-3 text-slate-400" />
                              {formatThaiDate(b.start_date)} - {formatThaiDate(b.end_date)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 text-[10px] font-bold">
                              {b.vehicles?.license_plate || b.vehicle_type_preference || "-"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-bold text-[#003366]">{b.passengers}</TableCell>

                          {activeTab === 'processed' && (
                            <TableCell className="text-center">
                              <Badge className={cn("text-[9px] px-2 py-0.5 border shadow-sm font-bold", getProcessedStatusDisplay(b).cls)}>
                                {getProcessedStatusDisplay(b).text}
                              </Badge>
                            </TableCell>
                          )}

                          <TableCell className="text-center">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => downloadForm3Pdf(b, vehicles, drivers)}
                              className="h-7 px-3 rounded-md text-[11px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200"
                            >
                              <Download className="size-3 mr-1" /> ดาวน์โหลด PDF
                            </Button>
                          </TableCell>

                          <TableCell className="pr-6 text-right">
                            <div className="flex justify-end gap-1.5">
                              {activeTab === "pending" ? (
                                <Button onClick={() => handleOpenReview(b)} className="bg-[#003366] hover:bg-blue-900 text-white rounded-lg h-9 text-xs font-bold shadow-sm transition-transform hover:scale-[1.02]">
                                  ตรวจสอบ
                                </Button>
                              ) : (
                                <>
                                  <Button onClick={() => handleOpenReview(b)} variant="outline" className="rounded-lg h-9 text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 border-slate-300 shadow-sm">
                                    ดูรายละเอียด
                                  </Button>
                                  {user?.role === 'admin' && (
                                    <Button onClick={() => handleDeleteBooking(b.id)} variant="outline" size="icon" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-slate-200 rounded-lg h-9 w-9 shrink-0 shadow-sm" title="ลบข้อมูล">
                                      <Trash2 className="size-4" />
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-sm text-slate-600 font-medium">
                      แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, displayedBookings.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{displayedBookings.length}</span> รายการ
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="h-9 px-3 rounded-lg border-slate-300 text-slate-600 hover:bg-slate-50"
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
                        className="h-9 px-3 rounded-lg border-slate-300 text-slate-600 hover:bg-slate-50"
                      >
                        ถัดไป <ChevronRight className="size-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <Dialog
            open={reviewModalOpen}
            onOpenChange={(open) => {
              if (!open && !document.querySelector('.swal2-container')) {
                setSelectedBooking(null);
                setReviewModalOpen(false);
              }
            }}
          >
            <DialogContent
              onPointerDownOutside={(e) => {
                if (e.target.closest('.swal2-container')) e.preventDefault();
              }}
              onInteractOutside={(e) => {
                if (e.target.closest('.swal2-container')) e.preventDefault();
              }}
              onFocusOutside={(e) => {
                if (e.target.closest('.swal2-container')) e.preventDefault();
              }}
              className="sm:max-w-[min(96vw,1700px)] p-0 overflow-hidden border border-slate-200 rounded-2xl shadow-2xl bg-white h-[95vh] lg:h-[90vh] flex flex-col [&>button]:hidden"
            >
              <DialogHeader className="hidden">
                <DialogTitle>จัดการคำขอจองรถ</DialogTitle>
                <DialogDescription>ตรวจสอบและลงนามคำขอใช้รถยนต์ส่วนกลาง</DialogDescription>
              </DialogHeader>

              <div className="p-4 lg:p-5 bg-[#003366] text-white shrink-0 relative flex flex-row items-center justify-center border-b border-blue-900">
                <h2 className="text-lg lg:text-xl font-bold font-sarabun tracking-tight mx-auto">
                  ตรวจสอบการขอใช้รถส่วนกลาง (แบบ ๓)
                </h2>
                <button
                  onClick={() => setReviewModalOpen(false)}
                  className="absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg transition-all font-bold"
                >
                  <span className="text-sm hidden sm:inline">ปิด</span>
                  <X className="size-4" />
                </button>
              </div>

              <div className="px-4 lg:px-6 pb-4 lg:pb-6 pt-4 overflow-hidden flex-1 bg-white flex flex-col min-h-0">
                {selectedBooking && (
                  <ReviewDialogContent
                    booking={selectedBooking}
                    vehicles={vehicles}
                    drivers={drivers}
                    onClose={() => setReviewModalOpen(false)}
                    onApprove={approveBooking}
                    onReject={rejectBooking}
                    userProfile={user}
                    defaultSignature={reviewerSig}
                    isReadOnly={activeTab === "processed"}
                  />
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </>
  );
}

ReviewerBookingsPage.layout = (page) => (
  <SidebarProvider>
    <div className="min-h-screen flex w-full font-sarabun text-black relative bg-[#f4f6f8]">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);