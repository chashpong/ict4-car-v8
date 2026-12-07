"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { router, usePage } from '@inertiajs/react'
import { cn } from "@/lib/utils"
import {
  Check, X, CalendarIcon, UserCircle, Car, Info, UserPlus,
  PenTool, Eraser, Image as ImageIcon, Save, CheckCircle2,
  Trash2, Upload, RefreshCw, Loader2, FileText, AlertCircle, Search, Eye,
  LayoutGrid, List, ChevronLeft, ChevronRight, CalendarDays, Download, Sparkles
} from "lucide-react"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Swal from 'sweetalert2'
import SignatureCanvas from 'react-signature-canvas'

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

const formatThaiTime = (timeString) => {
  if (!timeString) return "-";
  return `${String(timeString).substring(0, 5).replace(':', '.')} น.`;
};

const getImageUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') {
    try {
      if (url instanceof File || url instanceof Blob) return URL.createObjectURL(url);
    } catch {
      return null;
    }
    return null;
  }
  if (url.startsWith('data:image') || url.startsWith('http')) return url;

  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
};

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

function ApprovalGridCard({ booking, vehicles = [], drivers = [], onReview, onDelete, onDownloadPdf, activeTab, isAdmin }) {
  const assignedVehiclePlate = vehicles.find(v => String(v.id) === String(booking.vehicle_id))?.license_plate || booking.vehicles?.license_plate || "ไม่ได้ระบุรถ";
  const assignedDriverName = drivers.find(d => String(d.id) === String(booking.driver_id))?.name || booking.driver_name || booking.drivers?.name || "ไม่ได้ระบุคนขับ";

  return (
    <Card className="border border-slate-200 shadow-sm hover:shadow-md hover:border-[#003366]/30 transition-all duration-300 rounded-xl overflow-hidden flex flex-col bg-white">
      <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50">
        <div>
          <p className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">REQ-{String(booking.id).padStart(4, '0')}</p>
          <h3 className="font-extrabold text-[#003366] text-base mt-1 line-clamp-1" title={booking.user_name}>{booking.user_name}</h3>
          <p className="text-[11px] text-slate-500 truncate mt-0.5">{booking.department || "-"}</p>
        </div>

        {activeTab === 'pending' ? (
          <Badge className="px-2.5 py-0.5 rounded-md text-[10px] font-bold border shadow-sm whitespace-nowrap bg-yellow-100 text-yellow-700 border-yellow-200">
            รอพิจารณา
          </Badge>
        ) : (
          <Badge className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-bold border shadow-sm whitespace-nowrap",
            booking.status === 'rejected' ? "bg-rose-100 text-rose-700 border-rose-200" : "bg-emerald-100 text-emerald-700 border-emerald-200"
          )}>
            {booking.status === 'rejected' ? 'ไม่อนุมัติ' : 'อนุมัติแล้ว'}
          </Badge>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <CalendarIcon className="size-4 text-[#003366] shrink-0" />
          <p className="text-xs font-medium text-slate-700">
            {formatThaiDate(booking.start_date)} - {formatThaiDate(booking.end_date)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-2">
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-1 flex items-center gap-1"><Car className="size-3" /> รถที่จัดสรร</p>
            <p className="text-xs font-bold text-[#003366] line-clamp-1">{assignedVehiclePlate}</p>
          </div>
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-1 flex items-center gap-1"><UserCircle className="size-3" /> คนขับ</p>
            <p className="text-xs font-bold text-[#003366] line-clamp-1">{assignedDriverName}</p>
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
            <Check className="size-4 mr-1.5" /> พิจารณาอนุมัติ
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

function ApprovalDialogContent({ booking, vehicles = [], drivers = [], onApprove, onReject, userProfile, defaultSignature = null, isReadOnly, onClose }) {
  const sigCanvas = useRef(null)

  const [mobileTab, setMobileTab] = useState("approve")
  const [isRejectMode, setIsRejectMode] = useState(booking?.status === 'rejected')
  const [rejectReason, setRejectReason] = useState(booking?.reject_reason || "")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)

  const [adminName] = useState(booking?.admin_name || "เจ้าหน้าที่จัดรถ")
  const [adminPosition] = useState(booking?.admin_position || "หัวหน้างานบริหารงานทั่วไป")

  const [approverName, setApproverName] = useState(booking?.approver_name || userProfile?.name || "ผู้อำนวยการ")
  const [approverPosition, setApproverPosition] = useState(booking?.approver_position || "ผู้อำนวยการศูนย์ฯ")

  const [savedSignatures, setSavedSignatures] = useState(() => {
    try {
      const stored = localStorage.getItem(`signatures_${userProfile?.id}`);
      const list = stored ? JSON.parse(stored) : [];
      const profileSig = defaultSignature || userProfile?.signature;
      if (list.length === 0 && profileSig) {
        return [{ id: 'profile-default', data: profileSig }];
      }
      return list;
    } catch {
      return [];
    }
  });

  const canSaveMore = savedSignatures.length < 5;
  const [signatureMode, setSignatureMode] = useState(savedSignatures.length > 0 ? 'saved' : 'draw')

  const [currentSignature, setCurrentSignature] = useState(
    booking?.approver_signature
      ? booking.approver_signature
      : (savedSignatures.length > 0 ? savedSignatures[0].data : (defaultSignature || userProfile?.signature || null))
  )

  const clearSignature = () => {
    if (sigCanvas.current) {
      sigCanvas.current.clear();
      setCurrentSignature(null);
    }
  }

  const handleSignatureEnd = () => {
    if (sigCanvas.current && !sigCanvas.current.isEmpty()) {
      try {
        const trimmed = sigCanvas.current.getTrimmedCanvas();
        if (trimmed.width > 0 && trimmed.height > 0) {
          setCurrentSignature(trimmed.toDataURL('image/png'));
          return;
        }
      } catch (e) {
        console.warn("Trim Error:", e);
      }
      setCurrentSignature(sigCanvas.current.getCanvas().toDataURL('image/png'));
    }
  };

  const handleSignatureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = (event) => {
        const img = new window.Image();
        img.onload = () => {
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 400;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) { height *= MAX_WIDTH / width; width = MAX_WIDTH; }
          if (height > MAX_HEIGHT) { width *= MAX_HEIGHT / height; height = MAX_HEIGHT; }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          setCurrentSignature(canvas.toDataURL('image/png'));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    }
    e.target.value = null;
  };

  useEffect(() => {
    if (isReadOnly) return;

    if (signatureMode === 'saved') {
      if (savedSignatures.length > 0) {
        const exists = savedSignatures.find(s => s.data === currentSignature);
        if (!exists) setCurrentSignature(savedSignatures[0].data);
      } else {
        setCurrentSignature(null);
      }
    } else if (signatureMode === 'upload') {
      setCurrentSignature(null);
    }
  }, [signatureMode, savedSignatures, isReadOnly]);

  const updateSignaturesList = (newList) => {
    setSavedSignatures(newList);
    localStorage.setItem(`signatures_${userProfile?.id}`, JSON.stringify(newList));
  };

  const handleDeleteSignature = (e, idToDelete) => {
    e.preventDefault();
    e.stopPropagation();
    Swal.fire({
      title: 'ลบลายเซ็นนี้?',
      text: "คุณจะไม่สามารถกู้คืนได้",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ลบทิ้ง',
      cancelButtonText: 'ยกเลิก',
      focusConfirm: false,
    }).then((result) => {
      if (result.isConfirmed) {
        const updated = savedSignatures.filter(sig => sig.id !== idToDelete);
        updateSignaturesList(updated);
        if (updated.length > 0) {
          setCurrentSignature(updated[0].data);
        } else {
          setCurrentSignature(null);
          setSignatureMode('draw');
        }
      }
    })
  }

  const handleInstantSave = () => {
    let sig = currentSignature;
    if (!sig && sigCanvas.current && !sigCanvas.current.isEmpty()) {
      try {
        sig = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
      } catch {
        sig = sigCanvas.current.getCanvas().toDataURL('image/png');
      }
      setCurrentSignature(sig);
    }

    if (!sig) {
      Swal.fire({ icon: 'warning', title: 'กรุณาวาดลายเซ็นก่อน', focusConfirm: false });
      return;
    }

    const newSignatureObj = { id: Date.now().toString(), data: sig };
    updateSignaturesList([...savedSignatures, newSignatureObj]);
    Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ!', timer: 1500, showConfirmButton: false });
    setSignatureMode('saved');
  }

  const handleApproveClick = () => {
    let sig = currentSignature;
    if (signatureMode === 'draw' && sigCanvas.current && !sigCanvas.current.isEmpty()) {
      try {
        sig = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
      } catch {
        sig = sigCanvas.current.getCanvas().toDataURL('image/png');
      }
      setCurrentSignature(sig);
    }

    if (!sig) {
      Swal.fire({ icon: 'warning', title: 'กรุณาวาดหรือแนบลายเซ็นก่อน', confirmButtonColor: '#003366', focusConfirm: false })
      return
    }

    setIsSubmitting(true);
    setTimeout(async () => {
      try {
        await onApprove(booking.id, sig, approverName, approverPosition);
      } finally {
        setIsSubmitting(false);
      }
    }, 50);
  }

  const handleConfirmReject = () => {
    if (!rejectReason.trim()) {
      Swal.fire({ icon: 'warning', title: 'กรุณากรอกเหตุผล', text: 'ต้องระบุเหตุผลในการไม่อนุมัติคำขอครับ', focusConfirm: false });
      return;
    }

    let sig = currentSignature;
    if (signatureMode === 'draw' && sigCanvas.current && !sigCanvas.current.isEmpty()) {
      try {
        sig = sigCanvas.current.getTrimmedCanvas().toDataURL('image/png');
      } catch {
        sig = sigCanvas.current.getCanvas().toDataURL('image/png');
      }
      setCurrentSignature(sig);
    }

    if (!sig) {
      Swal.fire({ icon: 'warning', title: 'กรุณาวาดหรือแนบลายเซ็นก่อน', confirmButtonColor: '#003366', focusConfirm: false })
      return
    }

    setIsSubmitting(true);
    setTimeout(async () => {
      try {
        await onReject(booking.id, rejectReason.trim(), sig, approverName, approverPosition);
      } finally {
        setIsSubmitting(false);
      }
    }, 50);
  }

  const assignedVehicle = vehicles.find(v => String(v.id) === String(booking.vehicle_id)) || booking?.vehicles;
  const assignedVehiclePlateDisplay = assignedVehicle?.license_plate || "ไม่ได้ระบุ";
  const assignedVehiclePlatePdf = assignedVehicle?.license_plate || "";

  const assignedDriver = drivers.find(d => String(d.id) === String(booking.driver_id)) || booking?.drivers;
  const assignedDriverNameDisplay = assignedDriver?.name || booking?.driver_name || "ไม่ได้ระบุ";
  const assignedDriverNamePdf = assignedDriver?.name || booking?.driver_name || "";

  const safeLogbooks = Array.isArray(booking?.logbooks) ? booking.logbooks : [];
  const startLog = safeLogbooks.find(l => l?.start_mileage) || {};
  const endLog = [...safeLogbooks].reverse().find(l => l?.end_mileage) || {};
  const startMileagePdf = startLog.start_mileage || booking?.start_mileage || assignedVehicle?.last_mileage || "";
  const endMileagePdf = endLog.end_mileage || booking?.end_mileage || "";

  // ข้อมูลล่าสุดสำหรับพรีวิวและดาวน์โหลด PDF24
  const liveBookingData = useMemo(() => ({
    ...booking,
    status: isRejectMode ? 'rejected' : booking.status,
    admin_name: adminName,
    admin_position: adminPosition,
    approver_name: approverName,
    approver_position: approverPosition,
    approver_signature: currentSignature,
  }), [booking, isRejectMode, adminName, adminPosition, approverName, approverPosition, currentSignature]);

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

  const ApprovalPanel = (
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
        </div>
      </div>

      {isRejectMode ? (
        <div className="space-y-4 bg-rose-50 border border-rose-200 p-5 rounded-xl animate-in fade-in-50 duration-200">
          <div className="flex items-center gap-2 text-rose-800">
            <AlertCircle className="size-5 shrink-0" />
            <h4 className="font-extrabold text-sm">เหตุผลที่ไม่พิจารณาอนุมัติ</h4>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-500">ข้อความชี้แจงผู้ขอใช้รถ <span className="text-red-500">*</span></Label>
            <Textarea rows={5} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} disabled={isSubmitting || isReadOnly} placeholder="เช่น ยานพาหนะไม่เพียงพอ..." className="rounded-lg font-sarabun text-black bg-white border-rose-300 focus-visible:ring-rose-500 text-sm shadow-sm" />
          </div>

          {!isReadOnly && (
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={() => setIsRejectMode(false)} disabled={isSubmitting} className="flex-1 text-slate-600 bg-white border-slate-300 hover:bg-slate-100 font-bold h-11 rounded-lg">ย้อนกลับ</Button>
              <Button onClick={handleConfirmReject} disabled={isSubmitting} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold h-11 rounded-lg shadow-sm">
                {isSubmitting && <Loader2 className="mr-2 size-4 animate-spin" />}
                ยืนยันไม่อนุมัติ
              </Button>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">เริ่มเดินทาง</p>
              <p className="text-sm font-bold text-black">{formatThaiDate(booking.start_date)}</p>
              <p className="text-xs text-[#003366] font-bold bg-blue-50 w-fit px-2 py-0.5 rounded-md">{formatThaiTime(booking.start_time)}</p>
            </div>
            <div className="space-y-1 text-right">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">เดินทางกลับ</p>
              <p className="text-sm font-bold text-black">{formatThaiDate(booking.end_date)}</p>
              <p className="text-xs text-rose-600 font-bold bg-rose-50 w-fit px-2 py-0.5 rounded-md ml-auto">{formatThaiTime(booking.end_time)}</p>
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="font-bold text-sm text-[#003366] flex items-center gap-2">
              <div className="h-3.5 w-1 bg-[#003366] rounded-full" />
              <UserPlus className="size-4" /> 1. ข้อมูลการจัดสรรรถ (โดยผู้ตรวจสอบ)
            </h4>

            <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <div>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">พนักงานขับรถ</p>
                  <p className="font-bold text-[#003366] text-sm mt-0.5">{assignedDriverNameDisplay}</p>
                </div>
              </div>

              <div>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">รถยนต์ที่จัดสรร</p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-10 bg-slate-100 flex items-center justify-center rounded border border-slate-200 shrink-0">
                    <Car className="size-5 text-slate-400" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm leading-tight text-[#003366]">{assignedVehiclePlateDisplay}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="space-y-4 p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="font-bold text-sm text-[#003366] flex items-center gap-2">
            <PenTool className="size-4" /> 2. ลงลายมือชื่อผู้อนุมัติ
          </h4>

          {!isReadOnly && (
            <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 gap-1">
              {[
                { key: 'saved', icon: <ImageIcon className="size-3" />, label: `คลัง (${savedSignatures.length}/5)` },
                { key: 'draw', icon: <PenTool className="size-3" />, label: 'วาดใหม่' },
                { key: 'upload', icon: <Upload className="size-3" />, label: 'รูปภาพ' },
              ].map(tab => (
                <button key={tab.key} type="button" onClick={() => setSignatureMode(tab.key)} className={`flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold rounded-md transition-all whitespace-nowrap ${signatureMode === tab.key ? 'bg-white shadow-sm text-[#003366] border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {isReadOnly ? (
          <div className="flex justify-center p-4 bg-slate-50 rounded-lg border border-slate-200">
            {currentSignature ? (
              <img src={getImageUrl(currentSignature)} className="max-h-24 object-contain mix-blend-multiply" alt="ลายเซ็นผู้อนุมัติ" />
            ) : (
              <p className="text-slate-400 font-medium text-sm">ไม่มีข้อมูลลายเซ็น</p>
            )}
          </div>
        ) : (
          <>
            {signatureMode === 'saved' && (
              <div>
                {savedSignatures.length === 0 ? (
                  <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-300 rounded-lg text-slate-400">
                    <p className="text-sm font-medium">ยังไม่มีลายเซ็นในคลัง</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-52 overflow-y-auto pr-1">
                    {savedSignatures.map((sig, index) => (
                      <div key={sig.id} onClick={() => setCurrentSignature(sig.data)} className={`relative border-2 rounded-lg p-2 cursor-pointer transition-all ${currentSignature === sig.data ? 'border-emerald-500 bg-emerald-50 shadow-sm' : 'border-slate-200 bg-white hover:border-[#003366]/40'}`}>
                        {currentSignature === sig.data && (
                          <div className="absolute top-2 left-2 text-emerald-600 z-10 pointer-events-none"><CheckCircle2 className="size-4" /></div>
                        )}
                        <button type="button" onClick={(e) => handleDeleteSignature(e, sig.id)} className="absolute top-2 right-2 text-slate-400 hover:text-red-500 hover:bg-red-50 bg-white shadow-sm border border-slate-100 rounded-md p-1 transition-colors z-20"><Trash2 className="size-3" /></button>
                        <div className="h-14 flex items-center justify-center mt-4 mb-1 pointer-events-none">
                          <img src={getImageUrl(sig.data)} alt="signature" className="max-h-full max-w-full object-contain mix-blend-multiply" />
                        </div>
                        <p className="text-center text-[10px] font-semibold text-slate-500 pointer-events-none">ลายเซ็น {index + 1}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {signatureMode === 'draw' && (
              <div className="space-y-3">
                <div className="border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 overflow-hidden cursor-crosshair relative">
                  <Button variant="ghost" size="sm" onClick={clearSignature} className="absolute top-2 right-2 text-slate-500 hover:text-red-600 h-7 text-xs bg-white border border-slate-200 shadow-sm z-10"><Eraser className="size-3 mr-1" /> ล้าง</Button>
                  <SignatureCanvas ref={sigCanvas} penColor="#003366" canvasProps={{ className: 'sigCanvas w-full h-32' }} onEnd={handleSignatureEnd} />
                </div>
                <div className="flex justify-center pt-1 border-t border-slate-100">
                  {canSaveMore ? (
                    <Button type="button" variant="outline" size="sm" className="text-[#003366] border-slate-300 hover:bg-slate-100 bg-white rounded-lg h-9 px-4 shadow-sm" onClick={handleInstantSave}>
                      <Save className="size-3.5 mr-1.5" /> บันทึกลายเซ็นนี้ลงคลัง
                    </Button>
                  ) : (<p className="text-xs text-rose-500 font-bold flex items-center gap-1"><Info className="size-3" /> คลังเต็มแล้ว</p>)}
                </div>
              </div>
            )}

            {signatureMode === 'upload' && (
              <div className="space-y-3">
                <div className="border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 overflow-hidden flex flex-col items-center justify-center h-32 relative group">
                  <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer rounded-lg relative">
                    {currentSignature ? (
                      <img src={getImageUrl(currentSignature)} alt="Uploaded" className="max-h-full max-w-full object-contain mix-blend-multiply" />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-slate-400 hover:text-[#003366] w-full h-full hover:bg-blue-50/50 transition-colors">
                        <Upload className="size-7 mb-1.5" />
                        <span className="text-sm font-bold">คลิกเพื่ออัปโหลดรูปลายเซ็น</span>
                      </div>
                    )}
                    <input type="file" className="hidden" accept="image/png, image/jpeg" onChange={handleSignatureUpload} />
                  </label>
                </div>
                <div className="flex justify-center pt-1 border-t border-slate-100">
                  {canSaveMore && (
                    <Button type="button" variant="outline" size="sm" className="text-[#003366] border-slate-300 hover:bg-slate-100 bg-white rounded-lg h-9 px-4 shadow-sm" onClick={handleInstantSave}>
                      <Save className="size-3.5 mr-1.5" /> บันทึกรูปนี้ลงคลัง
                    </Button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
        <h4 className="font-bold text-sm text-[#003366] flex items-center gap-2">
          <UserCircle className="size-4" /> ข้อมูลผู้อนุมัติ (สำหรับแสดงบนเอกสาร)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-slate-500 uppercase">ชื่อผู้อนุมัติ (ในวงเล็บ)</Label>
            <Input disabled={isSubmitting || isReadOnly} value={approverName} onChange={(e) => setApproverName(e.target.value)} className="h-10 rounded-lg bg-white border-slate-300 text-sm focus-visible:ring-[#003366]" placeholder="พิมพ์ชื่อผู้อนุมัติ..." />
          </div>
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-slate-500 uppercase">ตำแหน่งผู้อนุมัติ</Label>
            <Input disabled={isSubmitting || isReadOnly} value={approverPosition} onChange={(e) => setApproverPosition(e.target.value)} className="h-10 rounded-lg bg-white border-slate-300 text-sm focus-visible:ring-[#003366]" placeholder="พิมพ์ตำแหน่ง..." />
          </div>
        </div>
      </div>

      {!isReadOnly && !isRejectMode && (
        <div className="flex gap-3 pt-1">
          <Button variant="outline" disabled={isSubmitting} className="flex-1 text-slate-600 bg-white border-slate-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 font-bold h-11 rounded-lg shadow-sm transition-all" onClick={() => setIsRejectMode(true)}>
            <X className="size-4 mr-2" /> ไม่อนุมัติ
          </Button>
          <Button disabled={isSubmitting} className="flex-1 bg-[#003366] hover:bg-blue-900 font-bold h-11 rounded-lg text-white shadow-sm transition-all hover:scale-[1.02]" onClick={handleApproveClick}>
            {isSubmitting ? <Loader2 className="size-4 mr-2 animate-spin" /> : <Check className="size-4 mr-2" />}
            อนุมัติการเดินทาง
          </Button>
        </div>
      )}

      {isReadOnly && (
        <div className="pt-2">
          <Button variant="outline" onClick={onClose} className="w-full text-slate-600 bg-white border-slate-300 hover:bg-slate-100 font-bold h-11 rounded-lg shadow-sm">
            ปิดหน้าต่าง
          </Button>
        </div>
      )}
    </div>
  )

  const PreviewPanel = (
    <div className="flex-1 min-h-0 bg-[#f4f6f8] rounded-xl p-3 sm:p-4 overflow-y-auto border border-slate-200 custom-scrollbar flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-blue-50/80 p-3 rounded-xl border border-blue-100 gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-[#003366] shrink-0" />
          <div>
            <h3 className="font-extrabold text-[#003366] text-sm">ตัวอย่างแบบฟอร์ม ๓ (PDF24 Live Preview)</h3>
            <p className="text-[10px] text-slate-500">อัปเดตข้อมูลและลายเซ็นผู้อนุมัติลงบนไฟล์ PDF อัตโนมัติ</p>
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

      {!isReadOnly && (
        <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-700 text-xs text-left w-full shadow-sm flex items-start gap-2 shrink-0">
          <Info className="size-4 shrink-0 mt-0.5" />
          <span>หากต้องการให้ชื่อและลายเซ็นของท่านถูกบันทึกลงในระบบ กรุณากด <b>"อนุมัติการเดินทาง"</b> หรือ <b>"ไม่อนุมัติ"</b> ด้านซ้ายมือด้วยครับ</span>
        </div>
      )}

      <div className="flex-1 min-h-[750px]">
        <PdfForm3Document
          booking={liveBookingData}
          driverName={assignedDriverNamePdf}
          vehiclePlate={assignedVehiclePlatePdf}
          signatureImage={currentSignature}
          adminName={adminName}
          adminPosition={adminPosition}
          adminSignatureImage={booking?.admin_signature}
          userSignatureImage={booking?.user_signature}
          approverName={approverName}
          approverPosition={approverPosition}
          startMileage={startMileagePdf}
          endMileage={endMileagePdf}
          showDownloadButton={false}
        />
      </div>
    </div>
  );

  return (
    <div className="font-sarabun text-black bg-white h-full w-full flex flex-col lg:flex-row gap-0 lg:gap-6 min-h-0">
      <div className="flex flex-col h-full lg:hidden w-full min-h-0">
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 mb-4 shrink-0 border border-slate-200">
          <button type="button" onClick={() => setMobileTab("approve")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${mobileTab === "approve" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500"}`}>
            <PenTool className="size-4" /> พิจารณาอนุมัติ
          </button>
          <button type="button" onClick={() => setMobileTab("preview")} className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-bold rounded-lg transition-all ${mobileTab === "preview" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500"}`}>
            <FileText className="size-4" /> พรีวิวเอกสาร PDF
          </button>
        </div>
        <div className="flex-1 overflow-y-auto pb-4 custom-scrollbar min-h-0">
          {mobileTab === "approve" ? ApprovalPanel : PreviewPanel}
        </div>
      </div>
      <div className="hidden lg:flex w-[420px] shrink-0 h-full overflow-y-auto pr-2 pb-4 custom-scrollbar flex-col">{ApprovalPanel}</div>
      <div className="hidden lg:flex flex-1 h-full min-w-0 flex-col">{PreviewPanel}</div>
    </div>
  );
}

export default function ApprovalsPage({ auth, initialBookings = [], initialVehicles = [], initialDrivers = [], savedSignature = null }) {
  const pageProps = usePage().props;
  const user = auth?.user || pageProps?.auth?.user;
  const approverDefaultSig = savedSignature || pageProps?.savedSignature || user?.signature || null;

  const [bookings, setBookings] = useState(initialBookings)
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [drivers, setDrivers] = useState(initialDrivers)
  const [selectedBooking, setSelectedBooking] = useState(null)

  const [search, setSearch] = useState("")
  const [filterMonth, setFilterMonth] = useState("")
  const [activeTab, setActiveTab] = useState("pending")
  const [viewMode, setViewMode] = useState("list")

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

  const loadAllData = useCallback(() => router.reload({ only: ['initialBookings', 'initialVehicles', 'initialDrivers', 'savedSignature'] }), []);

  const approveBooking = async (id, signatureBase64, appName, appPosition) => {
    return new Promise((resolve) => {
      router.post(route('approvals.process', id), {
        _method: 'put',
        action: 'approve',
        approver_signature: signatureBase64,
        approver_name: appName,
        approver_position: appPosition
      }, {
        preserveState: true,
        onSuccess: () => {
          Swal.fire({ icon: 'success', title: 'อนุมัติสำเร็จ!', timer: 1500, showConfirmButton: false });
          setSelectedBooking(null);
        },
        onFinish: () => resolve()
      });
    });
  }

  const rejectBooking = async (id, reason, signatureBase64, appName, appPosition) => {
    return new Promise((resolve) => {
      router.post(route('approvals.process', id), {
        _method: 'put',
        action: 'reject',
        reject_reason: reason,
        approver_signature: signatureBase64,
        approver_name: appName,
        approver_position: appPosition
      }, {
        preserveState: true,
        onSuccess: () => {
          Swal.fire({ icon: 'success', title: 'ดำเนินการแล้ว', text: 'ไม่อนุมัติคำขอจองเรียบร้อย', timer: 1500, showConfirmButton: false });
          setSelectedBooking(null);
        },
        onFinish: () => resolve()
      });
    });
  }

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

  const filteredBookings = bookings.filter((b) => {
    const term = search.toLowerCase();
    const matchesSearch = b.user_name?.toLowerCase().includes(term) || b.department?.toLowerCase().includes(term) || b.destination?.toLowerCase().includes(term);

    const wasRejectedByApprover = b.status === 'rejected' && !!b.vehicle_id;
    const matchesTab = activeTab === "pending"
      ? b.status === "pending_approval"
      : (b.status === "approved" || b.status === "in_progress" || b.status === "completed" || b.status === "interrupted" || wasRejectedByApprover);

    let matchesMonth = true;
    if (filterMonth !== "") {
      matchesMonth = b.start_date?.startsWith(filterMonth);
    }

    return matchesSearch && matchesTab && matchesMonth;
  });

  const totalPages = Math.ceil(filteredBookings.length / itemsPerPage);
  const paginatedBookings = filteredBookings.slice(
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
      <div className="flex-1 flex flex-col min-w-0 relative z-10">

        <div className="relative z-10 border-b border-slate-200 bg-white">
          <PageHeader title="พิจารณาคำขอใช้รถยนต์" />
        </div>

        <div className="flex flex-1 flex-col p-4 md:p-8 relative z-10 max-w-7xl mx-auto w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">พิจารณาคำขอใช้รถยนต์</h1>
              <p className="text-slate-600 mt-1">ตรวจสอบเอกสารและลงลายมือชื่ออนุมัติ (PDF24 แบบฟอร์ม ๓)</p>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 justify-between items-center mb-6">

            <div className="flex bg-slate-100 p-1 rounded-xl w-full lg:w-auto border border-slate-200 shadow-sm">
              <button
                onClick={() => setActiveTab("pending")}
                className={cn("flex-1 sm:px-8 py-2.5 rounded-lg font-bold text-sm transition-all duration-200", activeTab === "pending" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700")}
              >
                รอพิจารณา ({bookings.filter(b => b.status === 'pending_approval').length})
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
                <Input placeholder="ค้นหาชื่อผู้ขอ / หน่วยงาน..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 h-11 rounded-lg border-slate-300 shadow-sm bg-white focus:ring-[#003366]" />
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

              <Button variant="outline" size="icon" onClick={loadAllData} className="h-11 w-11 rounded-lg bg-white border-slate-300 shadow-sm text-slate-600 hover:text-[#003366] shrink-0 hidden sm:flex" title="โหลดข้อมูลใหม่">
                <RefreshCw className="size-4" />
              </Button>
            </div>
          </div>

          <div className="mt-4">
            {paginatedBookings.length === 0 ? (
              <div className="py-24 text-center bg-white border border-slate-200 rounded-xl text-slate-500 font-medium shadow-sm">
                ไม่พบรายการคำขอ {filterMonth !== "" && `สำหรับเดือนที่เลือก`}
              </div>
            ) : (
              <>
                {(viewMode === "grid" || (typeof window !== 'undefined' && window.innerWidth < 640)) && (
                  <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4", viewMode === "list" ? "sm:hidden" : "")}>
                    {paginatedBookings.map(b => (
                      <ApprovalGridCard
                        key={b.id}
                        booking={b}
                        vehicles={vehicles}
                        drivers={drivers}
                        onReview={setSelectedBooking}
                        onDelete={handleDeleteBooking}
                        onDownloadPdf={(item) => downloadForm3Pdf(item, vehicles, drivers)}
                        activeTab={activeTab}
                        isAdmin={user?.role === 'admin'}
                      />
                    ))}
                  </div>
                )}

                <div className={cn("overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-sm", viewMode === "grid" ? "hidden" : "hidden sm:block")}>
                  <Table>
                    <TableHeader className="bg-slate-100">
                      <TableRow className="border-b border-slate-200">
                        <TableHead className="pl-6 py-4 font-bold text-[#003366] uppercase text-[11px] tracking-widest">เลขที่</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest">ผู้ขอ / หน่วยงาน</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest">เดินทาง</TableHead>
                        <TableHead className="font-bold text-[#003366] uppercase text-[11px] tracking-widest">รถที่จัดสรร</TableHead>
                        <TableHead className="font-bold text-[#003366] text-center uppercase text-[11px] tracking-widest">คนขับ</TableHead>
                        {activeTab === 'processed' && <TableHead className="font-bold text-[#003366] text-center uppercase text-[11px] tracking-widest">สถานะ</TableHead>}
                        <TableHead className="font-bold text-[#003366] text-center uppercase text-[11px] tracking-widest">เอกสาร PDF</TableHead>
                        <TableHead className="pr-6 text-right font-bold text-[#003366] uppercase text-[11px] tracking-widest">จัดการ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedBookings.map((b) => {
                        const assignedVehiclePlate = vehicles.find(v => String(v.id) === String(b.vehicle_id))?.license_plate || b.vehicles?.license_plate || "-";
                        const assignedDriverName = drivers.find(d => String(d.id) === String(b.driver_id))?.name || b.driver_name || b.drivers?.name || "-";

                        return (
                          <TableRow key={b.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200 group">
                            <TableCell className="pl-6 font-mono text-xs font-bold text-slate-500 uppercase">REQ-{String(b.id).padStart(4, '0')}</TableCell>
                            <TableCell>
                              <p className="font-bold text-slate-900">{b.user_name}</p>
                              <p className="text-[11px] text-slate-500">{b.department}</p>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                                <CalendarIcon className="size-3 text-slate-400" />
                                {formatThaiDate(b.start_date)} - {formatThaiDate(b.end_date)}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 text-[10px] font-bold">
                                <Car className="size-3 mr-1" /> {assignedVehiclePlate}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center font-bold text-[#003366] text-xs">
                              {assignedDriverName}
                            </TableCell>

                            {activeTab === 'processed' && (
                              <TableCell className="text-center">
                                <Badge className={cn("text-[9px] px-2 py-0.5 border shadow-sm font-bold",
                                  b.status === 'rejected' ? "bg-rose-100 text-rose-700 border-rose-200" : "bg-emerald-100 text-emerald-700 border-emerald-200"
                                )}>
                                  {b.status === 'rejected' ? 'ไม่อนุมัติ' : 'อนุมัติแล้ว'}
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
                                {activeTab === 'processed' ? (
                                  <>
                                    <Button onClick={() => setSelectedBooking(b)} variant="outline" className="bg-white text-slate-600 hover:bg-slate-100 border-slate-300 rounded-lg h-9 text-xs font-bold shadow-sm">
                                      ดูรายละเอียด
                                    </Button>
                                    {user?.role === 'admin' && (
                                      <Button onClick={() => handleDeleteBooking(b.id)} variant="outline" size="icon" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-slate-200 rounded-lg h-9 w-9 shrink-0 shadow-sm" title="ลบข้อมูล">
                                        <Trash2 className="size-4" />
                                      </Button>
                                    )}
                                  </>
                                ) : (
                                  <Button onClick={() => setSelectedBooking(b)} className="bg-[#003366] hover:bg-blue-900 text-white rounded-lg h-9 text-xs font-bold shadow-sm transition-transform hover:scale-[1.02]">
                                    <Eye className="size-3.5 mr-1.5" /> พิจารณา
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-sm text-slate-600 font-medium">
                      แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, filteredBookings.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{filteredBookings.length}</span> รายการ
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
        </div>

        <Dialog open={!!selectedBooking} onOpenChange={(open) => { if (!open && !document.querySelector('.swal2-container')) setSelectedBooking(null) }}>
          <DialogContent
            onPointerDownOutside={(e) => e.preventDefault()}
            onInteractOutside={(e) => e.preventDefault()}
            onFocusOutside={(e) => e.preventDefault()}
            className="sm:max-w-[min(96vw,1700px)] p-0 overflow-hidden border border-slate-200 rounded-2xl shadow-2xl bg-white h-[95vh] lg:h-[90vh] flex flex-col [&>button]:hidden"
          >
            <DialogHeader className="px-3 py-3 sm:p-5 bg-[#003366] text-white shrink-0 flex flex-row items-center justify-between gap-3 border-b border-blue-900">
              <DialogTitle className="text-sm sm:text-lg lg:text-xl font-bold font-sarabun tracking-tight flex-1 min-w-0 text-center leading-snug">
                แบบฟอร์มตรวจสอบและพิจารณาอนุมัติ (แบบ ๓)
              </DialogTitle>
              <DialogDescription className="hidden">รายละเอียดการตรวจสอบและอนุมัติคำขอใช้รถยนต์</DialogDescription>
              <button onClick={() => setSelectedBooking(null)} className="shrink-0 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 sm:px-3 sm:py-2 rounded-lg transition-all font-bold">
                <span className="text-sm hidden sm:inline">ปิด</span><X className="size-4" />
              </button>
            </DialogHeader>

            <div className="px-4 lg:px-6 pb-4 lg:pb-6 pt-4 overflow-hidden flex-1 bg-white flex flex-col min-h-0 rounded-b-2xl">
              {selectedBooking && (
                <ApprovalDialogContent
                  booking={selectedBooking}
                  vehicles={vehicles}
                  drivers={drivers}
                  onApprove={approveBooking}
                  onReject={rejectBooking}
                  userProfile={user}
                  defaultSignature={approverDefaultSig}
                  onClose={() => setSelectedBooking(null)}
                  isReadOnly={activeTab === 'processed'}
                />
              )}
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </>
  )
}

ApprovalsPage.layout = (page) => (
  <SidebarProvider>
    <div className="font-sarabun text-black min-h-screen flex w-full relative bg-[#f4f6f8] pb-12">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);