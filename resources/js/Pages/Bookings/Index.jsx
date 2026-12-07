"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { router, usePage } from '@inertiajs/react'
import {
  Car, Search, Eye, CalendarIcon, Trash2,
  MapPin, CheckCircle2, AlertCircle, Info, Loader2, Users, ClipboardList,
  FileText, Flag, XCircle, RefreshCw, Pencil, ClipboardCheck, X,
  LayoutGrid, List, Phone, ChevronLeft, ChevronRight, CalendarDays, ImageIcon, CopyPlus,
  Download, Sparkles, Bell, CalendarClock, ShieldCheck, History, Clock
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { format, isBefore, parse } from "date-fns"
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

const THAI_WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

const statusMap = {
  pending_review: { label: "รอตรวจสอบ", className: "bg-orange-100 text-orange-700 border-orange-200" },
  pending_approval: { label: "รอพิจารณา", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  approved: { label: "อนุมัติ", className: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  rejected: { label: "ไม่อนุมัติ", className: "bg-rose-100 text-rose-700 border-rose-200" },
  in_progress: { label: "กำลังเดินทาง", className: "bg-blue-100 text-blue-700 border-blue-200" },
  interrupted: { label: "รถเสีย/ฉุกเฉิน", className: "bg-rose-100 text-rose-700 border-rose-200 animate-pulse" },
  completed: { label: "เสร็จสิ้น", className: "bg-slate-100 text-slate-700 border-slate-200" }
}

const formatThaiDate = (dateString) => {
  if (!dateString) return "ไม่ได้ระบุ";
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

const formatThaiDateFull = (dateString) => {
  if (!dateString) return "";
  const clean = String(dateString).substring(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-').map(Number);
    const yearBE = y < 2500 ? y + 543 : y;
    return `${d} ${THAI_MONTHS_FULL[m - 1]} ${yearBE}`;
  }
  return dateString;
};

const formatThaiTime = (timeString) => {
  if (!timeString) return "ไม่ได้ระบุ";
  return `${timeString.substring(0, 5).replace(':', '.')} น.`;
};

// --- คอมโพเนนต์ปฏิทินเลือกวันที่แบบไทย (พ.ศ.) ---
function ThaiDatePicker({ value, onChange, min, placeholder = "เลือกวันที่", className }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const parsedValue = useMemo(() => {
    if (!value) return null;
    const clean = String(value).substring(0, 10);
    const [y, m, d] = clean.split('-').map(Number);
    if (!y || !m || !d) return null;
    return { year: y, month: m - 1, day: d };
  }, [value]);

  const now = new Date();
  const [viewYear, setViewYear] = useState(parsedValue?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsedValue?.month ?? now.getMonth());

  useEffect(() => {
    if (parsedValue) {
      setViewYear(parsedValue.year);
      setViewMonth(parsedValue.month);
    }
  }, [parsedValue]);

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

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();
  const todayStr = format(now, 'yyyy-MM-dd');

  const yearOptions = useMemo(() => {
    const baseYear = now.getFullYear();
    const list = [];
    for (let y = baseYear - 5; y <= baseYear + 5; y++) {
      list.push(y);
    }
    return list;
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (day) => {
    const selectedStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (min && selectedStr < min) return;
    onChange(selectedStr);
    setOpen(false);
  };

  const handleSelectToday = () => {
    if (min && todayStr < min) return;
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    onChange(format(t, 'yyyy-MM-dd'));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 hover:border-[#003366] focus:border-[#003366] focus:outline-none flex items-center justify-between text-sm font-medium text-slate-800 transition-colors",
          open && "border-[#003366] ring-2 ring-blue-100",
          className
        )}
      >
        <span className={cn(!value && "text-slate-400")}>
          {value ? formatThaiDateFull(value) : placeholder}
        </span>
        <CalendarIcon className="size-4 text-slate-500 shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-[290px] bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 z-50 font-sarabun">
          {/* ส่วนหัวเลือกเดือนและปี พ.ศ. */}
          <div className="flex items-center justify-between gap-1 mb-3">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              title="เดือนก่อนหน้า"
            >
              <ChevronLeft className="size-4" />
            </button>

            <div className="flex items-center gap-1 flex-1 justify-center">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-xs font-extrabold text-[#003366] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
              >
                {THAI_MONTHS_FULL.map((mName, idx) => (
                  <option key={idx} value={idx}>{mName}</option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-xs font-extrabold text-[#003366] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>พ.ศ. {y + 543}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              title="เดือนถัดไป"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* ชื่อวันในสัปดาห์ */}
          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {THAI_WEEKDAYS.map((dayName, idx) => (
              <div
                key={dayName}
                className={cn(
                  "text-[11px] font-extrabold py-1",
                  idx === 0 ? "text-rose-500" : "text-slate-500"
                )}
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* ตารางวันที่ */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`empty-${i}`} className="h-8" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const cellDateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = value === cellDateStr;
              const isToday = todayStr === cellDateStr;
              const isDisabled = Boolean(min && cellDateStr < min);

              return (
                <button
                  key={day}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleSelectDay(day)}
                  className={cn(
                    "h-8 w-8 mx-auto rounded-lg text-xs font-bold flex items-center justify-center transition-all",
                    isDisabled && "opacity-30 cursor-not-allowed text-slate-400",
                    !isDisabled && !isSelected && "hover:bg-blue-50 text-slate-700",
                    isToday && !isSelected && "border border-[#003366] text-[#003366]",
                    isSelected && "bg-[#003366] text-white shadow-sm"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          {/* ปุ่มด้านล่าง */}
          <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={handleSelectToday}
              disabled={Boolean(min && todayStr < min)}
              className="text-xs font-bold text-[#003366] hover:underline disabled:opacity-40"
            >
              วันนี้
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

// --- คอมโพเนนต์ตัวเลือกเวลาแบบไทย 24 ชั่วโมง (เช่น 08.30 น.) ---
function ThaiTimePicker({ value = "08:30", onChange, className }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const hourListRef = useRef(null);
  const minListRef = useRef(null);

  const [selectedHour, selectedMinute] = useMemo(() => {
    const clean = String(value || "08:30").trim();
    const parts = clean.split(':');
    return [
      (parts[0] || "08").padStart(2, '0'),
      (parts[1] || "30").substring(0, 2).padStart(2, '0'),
    ];
  }, [value]);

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

  useEffect(() => {
    if (!open) return;
    const hBtn = hourListRef.current?.querySelector(`[data-hour="${selectedHour}"]`);
    const mBtn = minListRef.current?.querySelector(`[data-minute="${selectedMinute}"]`);
    if (hBtn) hBtn.scrollIntoView({ block: 'center' });
    if (mBtn) mBtn.scrollIntoView({ block: 'center' });
  }, [open, selectedHour, selectedMinute]);

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0')), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')), []);
  const quickPresets = ["08:30", "09:00", "12:00", "13:00", "16:30"];

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 hover:border-[#003366] focus:border-[#003366] focus:outline-none flex items-center justify-between text-sm font-bold text-slate-800 transition-colors",
          open && "border-[#003366] ring-2 ring-blue-100",
          className
        )}
      >
        <span>{`${selectedHour}.${selectedMinute} น.`}</span>
        <Clock className="size-4 text-slate-500 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-[240px] bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50 font-sarabun">
          <div className="text-center pb-2 mb-2 border-b border-slate-100">
            <span className="text-xs font-extrabold text-[#003366]">
              เวลา {selectedHour}.{selectedMinute} น.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* คอลัมน์ชั่วโมง */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 text-center mb-1">ชั่วโมง</p>
              <div
                ref={hourListRef}
                className="h-44 overflow-y-auto border border-slate-100 rounded-xl p-1 space-y-0.5 custom-scrollbar"
              >
                {hours.map((h) => (
                  <button
                    key={h}
                    type="button"
                    data-hour={h}
                    onClick={() => onChange(`${h}:${selectedMinute}`)}
                    className={cn(
                      "w-full py-1.5 rounded-lg text-xs font-bold transition-colors",
                      selectedHour === h
                        ? "bg-[#003366] text-white"
                        : "text-slate-700 hover:bg-blue-50"
                    )}
                  >
                    {h} น.
                  </button>
                ))}
              </div>
            </div>

            {/* คอลัมน์นาที */}
            <div>
              <p className="text-[10px] font-bold text-slate-400 text-center mb-1">นาที</p>
              <div
                ref={minListRef}
                className="h-44 overflow-y-auto border border-slate-100 rounded-xl p-1 space-y-0.5 custom-scrollbar"
              >
                {minutes.map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-minute={m}
                    onClick={() => onChange(`${selectedHour}:${m}`)}
                    className={cn(
                      "w-full py-1.5 rounded-lg text-xs font-bold transition-colors",
                      selectedMinute === m
                        ? "bg-[#003366] text-white"
                        : "text-slate-700 hover:bg-blue-50"
                    )}
                  >
                    {m} นาที
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ช่วงเวลาด่วน */}
          <div className="pt-2.5 mt-2.5 border-t border-slate-100">
            <div className="flex flex-wrap gap-1 justify-center mb-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onChange(preset);
                    setOpen(false);
                  }}
                  className={cn(
                    "px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors",
                    value === preset
                      ? "bg-blue-100 text-[#003366] border-blue-300"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50"
                  )}
                >
                  {preset.replace(':', '.')}
                </button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              onClick={() => setOpen(false)}
              className="w-full h-8 rounded-lg bg-[#003366] hover:bg-blue-900 text-white text-xs font-bold"
            >
              ตกลง
            </Button>
          </div>
        </div>
      )}
    </div>
  );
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
          "w-full h-11 pl-10 pr-8 rounded-lg border border-slate-300 bg-white flex items-center text-sm cursor-pointer select-none",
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

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
}

const playNotificationSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ข้ามหากเบราว์เซอร์บล็อกเสียง
  }
};

// --- การ์ดมุมมอง Grid ---
function BookingGridCard({ booking, onViewTimeline, onViewDetail, onEdit, onDelete, onExtend, onDownloadPdf, isAdmin }) {
  const status = statusMap[booking.status] || statusMap.pending_review;
  const canExtend = ['approved', 'in_progress'].includes(booking.status) || (isAdmin && !['rejected'].includes(booking.status));

  return (
    <Card className="border border-slate-200 shadow-sm hover:shadow-md hover:border-[#003366]/30 transition-all duration-300 rounded-xl overflow-hidden flex flex-col bg-white">
      <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50">
        <div>
          <p className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-wider">REQ-{String(booking.id).padStart(4, '0')}</p>
          <h3 className="font-extrabold text-[#003366] text-base mt-1 line-clamp-1" title={booking.user_name}>{booking.user_name}</h3>
          <p className="text-[11px] text-slate-500 truncate mt-0.5 font-medium">{booking.department || "-"}</p>
        </div>
        <Badge className={cn("px-2.5 py-0.5 rounded-md text-[10px] font-bold border shadow-sm whitespace-nowrap", status.className)}>
          {status.label}
        </Badge>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-3 text-black">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-0.5">
            <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1"><CalendarIcon className="size-3" /> เริ่มเดินทาง</p>
            <p className="text-[11px] font-medium text-slate-700">{formatThaiDate(booking.start_date)}</p>
            <p className="text-[11px] text-[#003366] font-bold">{formatThaiTime(booking.start_time)}</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1"><Flag className="size-3" /> สิ้นสุด</p>
            <p className="text-[11px] font-medium text-slate-700">{formatThaiDate(booking.end_date)}</p>
            <p className="text-[11px] text-slate-600 font-bold">{formatThaiTime(booking.end_time)}</p>
          </div>
        </div>
        <div className="border-t border-slate-100 pt-3 space-y-1">
          <div className="flex items-start gap-1.5">
            <MapPin className="size-3.5 text-slate-400 mt-0.5 shrink-0" />
            <p className="text-[11px] font-medium text-slate-700 line-clamp-1 flex-1" title={booking.origin}>
              <span className="text-slate-400">จาก:</span> {booking.origin || "-"}
            </p>
          </div>
          <div className="flex items-start gap-1.5">
            <MapPin className="size-3.5 text-[#003366] mt-0.5 shrink-0" />
            <p className="text-[11px] font-bold text-slate-800 line-clamp-1 flex-1" title={booking.destination}>
              <span className="text-slate-400 font-medium">ถึง:</span> {booking.destination || "-"}
            </p>
          </div>
        </div>
      </div>

      <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center gap-1.5">
        <Button variant="outline" size="sm" onClick={() => onDownloadPdf(booking)} className="h-8 px-2.5 rounded-lg text-[11px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200" title="ดาวน์โหลดไฟล์ PDF">
          <Download className="size-3.5 mr-1" /> PDF
        </Button>

        <div className="flex gap-1">
          <Button variant="outline" size="sm" onClick={() => onViewTimeline(booking)} className="h-8 w-8 rounded-lg p-0 text-blue-600 hover:bg-blue-100 border-slate-200" title="ไทม์ไลน์สถานะ">
            <Eye className="size-3.5" />
          </Button>
          <Button variant="outline" size="sm" onClick={() => onViewDetail(booking)} className="h-8 w-8 rounded-lg p-0 text-slate-600 hover:bg-slate-200 border-slate-200" title="รายละเอียดและพรีวิว PDF">
            <ClipboardCheck className="size-3.5" />
          </Button>
          {canExtend && (
            <Button variant="outline" size="sm" onClick={() => onExtend(booking)} className="h-8 w-8 rounded-lg p-0 text-indigo-600 hover:bg-indigo-100 border-slate-200" title="ขยายเวลาจบภารกิจ">
              <CalendarClock className="size-3.5" />
            </Button>
          )}
          {(isAdmin || booking.status === 'pending_review') && (
            <Button variant="outline" size="sm" onClick={() => onEdit(booking)} className="h-8 w-8 rounded-lg p-0 text-amber-600 hover:bg-amber-100 border-slate-200" title="แก้ไขข้อมูล">
              <Pencil className="size-3.5" />
            </Button>
          )}
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => onDelete(booking.id)} className="h-8 w-8 rounded-lg p-0 text-rose-600 hover:bg-rose-100 border-slate-200" title="ลบข้อมูล">
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

// --- ฟอร์มการจองพร้อม Live Preview จาก PDF24 ---
function BookingForm({ onClose, onSave, vehicles = [], drivers = [], allBookings = [], initialData = null, defaultSignature = null }) {
  const pageProps = usePage().props;
  const currentUser = pageProps.auth?.user;
  const isAdmin = currentUser?.role === 'admin';
  const savedSignature = pageProps.savedSignature || currentUser?.signature || null;

  const fileInputRef = useRef(null);
  const todayDateStr = format(new Date(), 'yyyy-MM-dd');
  const effectiveSig = initialData?.user_signature || defaultSignature || savedSignature || null;

  const [formData, setFormData] = useState({
    user_name: currentUser?.name || "",
    position: "",
    department: currentUser?.department || "",
    start_date: todayDateStr,
    end_date: todayDateStr,
    start_time: "08:30",
    end_time: "16:30",
    destination: "",
    origin: "หน่วยงานต้นสังกัด",
    purpose: "",
    duty_details: "",
    passengers: 1,
    contact_phone: "",
    vehicle_id: "",
    driver_id: "",
    status: "pending_review",
    user_signature: effectiveSig
  })

  const [isSaving, setIsSaving] = useState(false)
  const [previewImage, setPreviewImage] = useState(null)

  const uniqueDestinations = useMemo(() => {
    const common = ["ศาลากลางจังหวัด", "ที่ว่าการอำเภอ", "โรงพยาบาลศูนย์", "สนามบิน", "กรุงเทพมหานคร", "นครราชสีมา", "ขอนแก่น", "บุรีรัมย์"];
    const history = allBookings.map(b => b.destination).filter(Boolean);
    return Array.from(new Set([...history, ...common]));
  }, [allBookings]);

  useEffect(() => {
    const currentSig = initialData?.user_signature || defaultSignature || savedSignature || null;
    if (initialData) {
      setFormData({
        ...initialData,
        start_date: initialData.start_date ? String(initialData.start_date).substring(0, 10) : todayDateStr,
        end_date: initialData.end_date ? String(initialData.end_date).substring(0, 10) : todayDateStr,
        start_time: initialData.start_time ? String(initialData.start_time).substring(0, 5) : "08:30",
        end_time: initialData.end_time ? String(initialData.end_time).substring(0, 5) : "16:30",
        vehicle_id: initialData.vehicle_id || "",
        driver_id: initialData.driver_id || "",
        status: initialData.status || "pending_review",
        user_signature: currentSig,
      });
    }
  }, [initialData, todayDateStr, defaultSignature, savedSignature]);

  const handlePhoneChange = (e) => {
    const onlyNumbers = e.target.value.replace(/\D/g, "");
    if (onlyNumbers.length <= 10) {
      setFormData({ ...formData, contact_phone: onlyNumbers });
    }
  };

  const handleStartDateChange = (newStartDate) => {
    setFormData(prev => ({
      ...prev,
      start_date: newStartDate,
      end_date: prev.end_date < newStartDate ? newStartDate : prev.end_date
    }));
  };

  const handleSignatureUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, user_signature: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const parseDateSafe = (dateStr, timeStr) => {
    if (!dateStr) return new Date();
    const clean = String(dateStr).substring(0, 10);
    const time = timeStr ? timeStr.substring(0, 5) : '00:00';
    const d = new Date(`${clean}T${time}:00`);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const getVehicleStatusForUser = (car) => {
    if (car.status === 'maintenance') return { isAvailable: false, reason: 'ซ่อมบำรุง' };
    if (car.seats && car.seats < formData.passengers) return { isAvailable: false, reason: `ที่นั่งไม่พอ (มี ${car.seats})` };
    if (!formData.start_date || !formData.start_time || !formData.end_date || !formData.end_time) return { isAvailable: true, reason: 'ว่าง' };

    const startReq = parseDateSafe(formData.start_date, formData.start_time);
    const endReq = parseDateSafe(formData.end_date, formData.end_time);

    const conflict = allBookings.find(b => {
      if (initialData && String(b.id) === String(initialData.id)) return false;
      if (!b.vehicle_id || String(b.vehicle_id) !== String(car.id)) return false;
      if (['rejected', 'completed', 'interrupted', 'pending_review'].includes(b.status)) return false;
      const bStart = parseDateSafe(b.start_date, b.start_time);
      const bEnd = parseDateSafe(b.end_date || b.start_date, b.end_time || '23:59');
      return (startReq < bEnd) && (bStart < endReq);
    });

    if (conflict) {
      const cStart = conflict.start_time?.substring(0, 5).replace(':', '.') || '';
      const cEnd = conflict.end_time?.substring(0, 5).replace(':', '.') || '';
      return { isAvailable: false, reason: `ติดคิว (${cStart}-${cEnd} น.)` };
    }
    return { isAvailable: true, reason: 'ว่าง' };
  };

  const getDriverStatusForUser = (driver) => {
    if (!driver || !driver.id) return { isAvailable: true, reason: 'ว่าง' };
    if (!formData.start_date || !formData.start_time || !formData.end_date || !formData.end_time) return { isAvailable: true, reason: 'ว่าง' };

    const startReq = parseDateSafe(formData.start_date, formData.start_time);
    const endReq = parseDateSafe(formData.end_date, formData.end_time);

    const conflict = allBookings.find(b => {
      if (initialData && String(b.id) === String(initialData.id)) return false;
      if (!b.driver_id || String(b.driver_id) !== String(driver.id)) return false;
      if (['rejected', 'completed', 'interrupted', 'pending_review'].includes(b.status)) return false;
      const bStart = parseDateSafe(b.start_date, b.start_time);
      const bEnd = parseDateSafe(b.end_date || b.start_date, b.end_time || '23:59');
      return (startReq < bEnd) && (bStart < endReq);
    });

    if (conflict) {
      const cStart = conflict.start_time?.substring(0, 5).replace(':', '.') || '';
      const cEnd = conflict.end_time?.substring(0, 5).replace(':', '.') || '';
      return { isAvailable: false, reason: `ติดคิว (${cStart}-${cEnd} น.)` };
    }
    return { isAvailable: true, reason: 'ว่าง' };
  };

  const isRetroactiveBooking = Boolean(formData.start_date && formData.start_date < todayDateStr);

  const isFormIncomplete = Boolean(
    !formData.user_name?.trim() ||
    !formData.position?.trim() ||
    !formData.department?.trim() ||
    !formData.purpose?.trim() ||
    !formData.duty_details?.trim() ||
    !formData.origin?.trim() ||
    !formData.destination?.trim() ||
    !formData.start_date ||
    !formData.start_time ||
    !formData.end_date ||
    !formData.end_time ||
    !formData.passengers ||
    !formData.contact_phone?.trim() ||
    formData.contact_phone.length < 9
  );

  const handleSave = () => {
    if (isFormIncomplete) {
      Swal.fire({ icon: 'warning', title: 'กรุณากรอกข้อมูลให้ครบ', text: 'กรุณาระบุข้อมูลที่จำเป็นให้ครบทุกช่อง' });
      return;
    }

    const startDateTime = parse(`${formData.start_date} ${formData.start_time}`, 'yyyy-MM-dd HH:mm', new Date());
    const endDateTime = parse(`${formData.end_date} ${formData.end_time}`, 'yyyy-MM-dd HH:mm', new Date());

    if (isBefore(endDateTime, startDateTime)) {
      Swal.fire({ icon: 'warning', title: 'วัน-เวลาไม่ถูกต้อง', text: 'วัน-เวลาที่สิ้นสุด ต้องอยู่หลังวัน-เวลาเริ่มต้นเดินทาง' });
      return;
    }

    setIsSaving(true);
    setTimeout(async () => {
      try {
        const payload = { ...formData };
        delete payload.vehicles;
        delete payload.drivers;
        await onSave(payload);
      } finally {
        setIsSaving(false);
      }
    }, 50);
  };

  const selectedVehicle = vehicles.find(v => String(v.id) === String(formData.vehicle_id));
  const selectedDriver = drivers.find(d => String(d.id) === String(formData.driver_id));

  return (
    <div className="flex flex-col py-4 font-sarabun text-slate-800 max-h-[82vh]">
      <div className="flex-1 overflow-y-auto pr-2 pb-4 space-y-6 custom-scrollbar lg:overflow-visible">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:h-[70vh] gap-6">

          {/* คอลัมน์ซ้าย: ฟอร์มกรอกข้อมูล */}
          <div className="lg:col-span-5 space-y-5 lg:border-r lg:pr-6 border-slate-200 lg:overflow-y-auto lg:min-h-0 custom-scrollbar">

            {isAdmin && initialData && initialData.id && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-amber-800 flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-amber-600" /> โหมดแอดมินแก้ไขรายการ (REQ-{String(initialData.id).padStart(4, '0')})
                  </span>
                  <Badge className="bg-amber-200/80 text-amber-900 border-amber-300 text-[10px]">สิทธิ์ผู้ดูแลระบบ</Badge>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-amber-900">สถานะคำขอ</Label>
                  <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                    <SelectTrigger className="h-10 rounded-lg bg-white border-amber-300 font-bold text-slate-800">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white font-sarabun">
                      <SelectItem value="pending_review">รอตรวจสอบ</SelectItem>
                      <SelectItem value="pending_approval">รอพิจารณา</SelectItem>
                      <SelectItem value="approved">อนุมัติแล้ว</SelectItem>
                      <SelectItem value="in_progress">กำลังเดินทาง</SelectItem>
                      <SelectItem value="completed">เสร็จสิ้นภารกิจ</SelectItem>
                      <SelectItem value="rejected">ไม่อนุมัติ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 uppercase ml-1">ผู้ขอใช้รถ <span className="text-rose-500">*</span></Label>
                <Input value={formData.user_name} onChange={(e) => setFormData({ ...formData, user_name: e.target.value })} placeholder="ชื่อ-นามสกุล" className="h-11 rounded-xl bg-white border-slate-300" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 uppercase ml-1">ตำแหน่ง <span className="text-rose-500">*</span></Label>
                <Input list="position-options" value={formData.position} onChange={(e) => setFormData({ ...formData, position: e.target.value })} placeholder="พิมพ์หรือเลือกตำแหน่ง..." className="h-11 rounded-xl bg-white border-slate-300" autoComplete="off" />
                <datalist id="position-options">
                  <option value="ผู้อำนวยการ" />
                  <option value="รองผู้อำนวยการ" />
                  <option value="หัวหน้าฝ่าย" />
                  <option value="หัวหน้างาน" />
                  <option value="พนักงานราชการ" />
                  <option value="พนักงานจ้างเหมา" />
                </datalist>
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600 uppercase ml-1">สังกัดหน่วยงาน <span className="text-rose-500">*</span></Label>
              <Input value={formData.department} onChange={(e) => setFormData({ ...formData, department: e.target.value })} placeholder="กอง/ฝ่าย" className="h-11 rounded-xl bg-white border-slate-300" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600 uppercase ml-1">วัตถุประสงค์การใช้รถ <span className="text-rose-500">*</span></Label>
              <Input value={formData.purpose} onChange={(e) => setFormData({ ...formData, purpose: e.target.value })} placeholder="เช่น ไปราชการเรื่อง..." className="h-11 rounded-xl bg-white border-slate-300" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-600 uppercase ml-1">รายละเอียดภารกิจ <span className="text-rose-500">*</span></Label>
              <Textarea rows={2} value={formData.duty_details} onChange={(e) => setFormData({ ...formData, duty_details: e.target.value })} placeholder="รายละเอียดเพิ่มเติมของภารกิจ..." className="rounded-xl resize-none bg-white border-slate-300" />
            </div>

            {/* วันที่และเวลาเริ่มเดินทาง (รูปแบบไทย) */}
            <div className="space-y-2">
              {isRetroactiveBooking && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  <History className="size-4 text-amber-600 shrink-0" />
                  <span>กำลังบันทึกข้อมูลการจองรถย้อนหลัง ({formatThaiDate(formData.start_date)})</span>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-600 ml-1">วันที่เริ่มเดินทาง <span className="text-rose-500">*</span></Label>
                  <ThaiDatePicker
                    value={formData.start_date}
                    onChange={handleStartDateChange}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-slate-600 ml-1">เวลาเริ่ม <span className="text-rose-500">*</span></Label>
                  <ThaiTimePicker
                    value={formData.start_time}
                    onChange={(val) => setFormData({ ...formData, start_time: val })}
                  />
                </div>
              </div>
            </div>

            {/* วันที่และเวลาสิ้นสุด (รูปแบบไทย) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 ml-1">วันที่สิ้นสุด <span className="text-rose-500">*</span></Label>
                <ThaiDatePicker
                  min={formData.start_date}
                  value={formData.end_date}
                  onChange={(val) => setFormData({ ...formData, end_date: val })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 ml-1">เวลาสิ้นสุด <span className="text-rose-500">*</span></Label>
                <ThaiTimePicker
                  value={formData.end_time}
                  onChange={(val) => setFormData({ ...formData, end_time: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-b pb-4 border-dashed border-slate-200">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 ml-1">สถานที่ต้นทาง <span className="text-rose-500">*</span></Label>
                <Input value={formData.origin} onChange={(e) => setFormData({ ...formData, origin: e.target.value })} className="h-11 rounded-xl bg-white border-slate-300" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 ml-1">สถานที่ปลายทาง <span className="text-rose-500">*</span></Label>
                <Input list="destination-options" value={formData.destination} onChange={(e) => setFormData({ ...formData, destination: e.target.value })} className="h-11 rounded-xl bg-white border-slate-300" placeholder="พิมพ์หรือเลือก..." autoComplete="off" />
                <datalist id="destination-options">
                  {uniqueDestinations.map((dest, idx) => <option key={idx} value={dest} />)}
                </datalist>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 uppercase ml-1">จำนวนผู้เดินทาง (คน) <span className="text-rose-500">*</span></Label>
                <Input type="number" min={1} value={formData.passengers} onChange={(e) => setFormData({ ...formData, passengers: Number(e.target.value) })} className="h-11 rounded-xl bg-white border-slate-300" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold text-slate-600 uppercase ml-1">เบอร์โทรศัพท์ <span className="text-rose-500">*</span></Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3.5 size-4 text-slate-400" />
                  <Input type="text" inputMode="numeric" value={formData.contact_phone} onChange={handlePhoneChange} placeholder="ตัวเลข 9-10 หลัก" className="pl-10 h-11 rounded-xl bg-white border-slate-300" />
                </div>
              </div>
            </div>

            {/* ลายเซ็นผู้ขอใช้รถ */}
            <div className="space-y-2 pt-4 border-t border-slate-200">
              <Label className="text-sm font-bold text-[#003366] uppercase ml-1 flex items-center gap-2">
                <Pencil className="size-4" /> ลายเซ็นผู้ขอใช้รถ <span className="text-[10px] font-normal text-slate-500">(ไม่บังคับ)</span>
              </Label>
              <input type="file" ref={fileInputRef} accept="image/*" onChange={handleSignatureUpload} className="hidden" />

              {formData.user_signature ? (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div className="h-14 w-28 bg-white rounded-lg border border-slate-200 p-1 flex items-center justify-center shrink-0">
                    <img src={getImageUrl(formData.user_signature)} alt="Signature" className="max-h-full max-w-full object-contain mix-blend-multiply" />
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} className="text-[#003366] font-bold h-8 text-xs">เปลี่ยน</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setFormData(prev => ({ ...prev, user_signature: null }))} className="text-rose-600 font-bold h-8 text-xs">ลบ</Button>
                  </div>
                </div>
              ) : (
                <div onClick={() => fileInputRef.current?.click()} className="p-4 border-2 border-dashed border-slate-300 hover:border-[#003366] rounded-xl text-center cursor-pointer bg-white">
                  <p className="text-xs font-bold text-slate-700">คลิกเพื่ออัปโหลดรูปลายเซ็น (PNG, JPG)</p>
                </div>
              )}
            </div>

            {/* เลือกรถยนต์ + คนขับ */}
            <div className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <Label className="font-bold flex items-center gap-2 text-slate-800"><Car className="size-4 text-[#003366]" /> เลือกรถยนต์</Label>
                <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold">
                  ว่าง {vehicles.filter(c => getVehicleStatusForUser(c).isAvailable).length}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                {vehicles.map((car) => {
                  const { isAvailable, reason } = getVehicleStatusForUser(car);
                  const isSelected = String(formData.vehicle_id) === String(car.id);
                  const canSelect = isAvailable || isAdmin;

                  return (
                    <div
                      key={car.id}
                      onClick={() => canSelect && setFormData(prev => ({ ...prev, vehicle_id: String(prev.vehicle_id) === String(car.id) ? "" : car.id }))}
                      className={cn(
                        "p-3 rounded-xl border-2 transition-all flex flex-col gap-2",
                        canSelect ? "cursor-pointer" : "cursor-not-allowed bg-rose-50/50 opacity-80",
                        isSelected ? "border-[#003366] bg-blue-50" : "border-slate-200 bg-white"
                      )}
                    >
                      <div className="w-full h-20 bg-slate-100 rounded-lg overflow-hidden border border-slate-200" onClick={(e) => { e.stopPropagation(); if (car.image_url) setPreviewImage(getImageUrl(car.image_url)); }}>
                        {car.image_url ? (
                          <img src={getImageUrl(car.image_url)} className="w-full h-full object-cover" alt={car.license_plate} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-[10px]">ไม่มีรูปภาพ</div>
                        )}
                      </div>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-extrabold text-xs text-slate-900">{car.license_plate}</p>
                          <p className="text-[10px] text-slate-500">{car.brand} {car.model}</p>
                        </div>
                        <Badge className={cn("text-[9px]", isSelected ? "bg-[#003366] text-white" : isAvailable ? "bg-emerald-500 text-white" : "bg-rose-500 text-white")}>
                          {isSelected ? "เลือกแล้ว" : isAvailable ? "ว่าง" : reason}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                <Label className="font-bold flex items-center gap-2 text-slate-800"><Users className="size-4 text-[#003366]" /> เลือกพนักงานขับรถ</Label>
                <Select value={formData.driver_id?.toString() || "none"} onValueChange={(v) => setFormData({ ...formData, driver_id: v === "none" ? "" : v })}>
                  <SelectTrigger className="h-11 rounded-xl bg-white border-slate-300 font-bold text-slate-700">
                    <SelectValue placeholder="-- ไม่ระบุ / ให้เจ้าหน้าที่จัดสรรให้ --" />
                  </SelectTrigger>
                  <SelectContent className="bg-white font-sarabun">
                    <SelectItem value="none">-- ไม่ระบุ / ให้เจ้าหน้าที่จัดสรรให้ --</SelectItem>
                    {drivers.map((driver) => {
                      const { isAvailable, reason } = getDriverStatusForUser(driver);
                      return (
                        <SelectItem key={driver.id} value={driver.id.toString()} disabled={!isAvailable && !isAdmin}>
                          {driver.name} {!isAvailable ? `(${reason})` : ''}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* คอลัมน์ขวา: Live Preview PDF24 */}
          <div className="lg:col-span-7 space-y-3 lg:overflow-y-auto lg:min-h-0 custom-scrollbar">
            <div className="flex items-center justify-between bg-blue-50/70 p-3 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-[#003366]" />
                <div>
                  <h4 className="font-extrabold text-[#003366] text-sm">ตัวอย่างแบบฟอร์ม ๓ (PDF24 Live Preview)</h4>
                  <p className="text-[10px] text-slate-500">อัปเดตข้อมูลและลายเซ็นลงบนไฟล์ PDF อัตโนมัติ</p>
                </div>
              </div>
              <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-[10px] font-bold">อัปเดตสด</Badge>
            </div>

            <PdfForm3Document
              booking={formData}
              driverName={selectedDriver?.name || ''}
              vehiclePlate={selectedVehicle?.license_plate || ''}
              userSignatureImage={formData.user_signature}
              adminName={formData.admin_name || ''}
              adminPosition={formData.admin_position || ''}
              adminSignatureImage={formData.admin_signature || null}
              approverName={formData.approver_name || ''}
              approverPosition={formData.approver_position || ''}
              signatureImage={formData.approver_signature || null}
              startMileage={formData.start_mileage || selectedVehicle?.last_mileage || ''}
              endMileage={formData.end_mileage || ''}
              showDownloadButton={false}
            />
          </div>

        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-slate-200 mt-2 shrink-0">
        <Button variant="outline" onClick={onClose} disabled={isSaving} className="w-full sm:w-auto px-10 h-11 rounded-xl font-bold">ยกเลิก</Button>
        <Button onClick={handleSave} disabled={isFormIncomplete || isSaving} className="w-full sm:w-auto bg-[#003366] hover:bg-blue-900 px-12 h-11 rounded-xl font-bold text-white">
          {isSaving ? <><Loader2 className="mr-2 size-4 animate-spin" /> กำลังบันทึก...</> : (initialData && initialData.id ? "บันทึกการแก้ไข" : "ส่งคำขอจองรถยนต์")}
        </Button>
      </div>

      <Dialog open={!!previewImage} onOpenChange={(open) => !open && setPreviewImage(null)}>
        <DialogContent className="sm:max-w-2xl p-0 border-none bg-transparent shadow-none [&>button]:hidden">
          <div className="relative bg-black/90 p-2 rounded-xl">
            <button onClick={() => setPreviewImage(null)} className="absolute top-4 right-4 bg-white/10 text-white rounded-full p-2 z-50"><X className="size-5" /></button>
            {previewImage && <img src={previewImage} alt="Preview" className="w-full h-auto max-h-[80vh] object-contain rounded-lg" />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// --- หน้าต่างขยายเวลาในการจบภารกิจ ---
function ExtendMissionDialog({ booking, onClose, onConfirmExtend, allBookings = [] }) {
  if (!booking) return null;

  const initialEndDate = booking.end_date ? String(booking.end_date).substring(0, 10) : format(new Date(), 'yyyy-MM-dd');
  const initialEndTime = booking.end_time ? String(booking.end_time).substring(0, 5) : "16:30";

  const [newEndDate, setNewEndDate] = useState(initialEndDate);
  const [newEndTime, setNewEndTime] = useState(initialEndTime);
  const [extendReason, setExtendReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const conflictBooking = useMemo(() => {
    if (!booking.vehicle_id || !newEndDate || !newEndTime) return null;
    const oldEnd = new Date(`${initialEndDate}T${initialEndTime}:00`);
    const nextEnd = new Date(`${newEndDate}T${newEndTime}:00`);
    if (isNaN(nextEnd.getTime())) return null;

    return allBookings.find(b => {
      if (String(b.id) === String(booking.id)) return false;
      if (String(b.vehicle_id) !== String(booking.vehicle_id)) return false;
      if (['rejected', 'completed', 'interrupted', 'pending_review'].includes(b.status)) return false;
      const bStart = new Date(`${String(b.start_date).substring(0, 10)}T${String(b.start_time || '00:00').substring(0, 5)}:00`);
      return bStart >= oldEnd && bStart < nextEnd;
    });
  }, [booking, newEndDate, newEndTime, initialEndDate, initialEndTime, allBookings]);

  const handleSubmit = async () => {
    const startDT = parse(`${String(booking.start_date).substring(0, 10)} ${String(booking.start_time || '00:00').substring(0, 5)}`, 'yyyy-MM-dd HH:mm', new Date());
    const newEndDT = parse(`${newEndDate} ${newEndTime}`, 'yyyy-MM-dd HH:mm', new Date());

    if (isBefore(newEndDT, startDT)) {
      Swal.fire({ icon: 'warning', title: 'วัน-เวลาไม่ถูกต้อง', text: 'เวลาสิ้นสุดใหม่ต้องอยู่หลังเวลาเริ่มเดินทาง' });
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmExtend(booking, { end_date: newEndDate, end_time: newEndTime, extend_reason: extendReason.trim() });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="font-sarabun text-black flex flex-col bg-white rounded-2xl overflow-hidden border border-slate-200">
      <div className="bg-indigo-900 p-6 text-white relative">
        <p className="text-xs text-indigo-200 font-bold uppercase mb-1">รหัสคำขอ REQ-{String(booking.id).padStart(4, '0')}</p>
        <h3 className="text-xl font-extrabold flex items-center gap-2"><CalendarClock className="size-5" /> ขยายเวลาในการจบภารกิจ</h3>
        <button onClick={onClose} className="absolute right-5 top-5 text-white/80 hover:text-white bg-white/10 p-2 rounded-xl"><X className="size-4" /></button>
      </div>

      <div className="p-6 space-y-5 bg-[#f4f6f8]">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">ผู้ขอใช้รถ:</span><span className="font-bold">{booking.user_name}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">สถานที่:</span><span className="font-bold">{booking.destination}</span></div>
          <div className="flex justify-between pt-2 border-t border-dashed border-slate-200">
            <span className="text-slate-500">กำหนดสิ้นสุดเดิม:</span>
            <span className="font-bold text-rose-600">{formatThaiDate(booking.end_date)} เวลา {formatThaiTime(booking.end_time)}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs font-bold">วันที่สิ้นสุดใหม่ *</Label>
              <ThaiDatePicker
                min={String(booking.start_date).substring(0, 10)}
                value={newEndDate}
                onChange={setNewEndDate}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-bold">เวลาสิ้นสุดใหม่ *</Label>
              <ThaiTimePicker
                value={newEndTime}
                onChange={setNewEndTime}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-bold">เหตุผลการขยายเวลา</Label>
            <Textarea rows={2} value={extendReason} onChange={(e) => setExtendReason(e.target.value)} placeholder="เช่น ภารกิจยังไม่แล้วเสร็จ..." className="rounded-xl resize-none" />
          </div>

          {conflictBooking && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-bold flex items-start gap-2">
              <AlertCircle className="size-4 text-amber-600 shrink-0 mt-0.5" />
              <span>เวลาที่ขยายอาจชนกับคำขอ REQ-{String(conflictBooking.id).padStart(4, '0')} ({conflictBooking.user_name})</span>
            </div>
          )}
        </div>
      </div>

      <div className="p-4 bg-white border-t border-slate-200 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={isSubmitting} className="rounded-xl px-6 font-bold">ยกเลิก</Button>
        <Button onClick={handleSubmit} disabled={isSubmitting} className="rounded-xl px-6 font-bold bg-indigo-700 hover:bg-indigo-800 text-white">
          {isSubmitting ? "กำลังบันทึก..." : "ยืนยันขยายเวลา"}
        </Button>
      </div>
    </div>
  );
}

// --- หน้าต่าง Timeline สถานะ ---
function BookingTimelineDialog({ booking, onClose, onRebook, onExtend, allBookings = [], isAdmin = false }) {
  if (!booking) return null;

  const isRebooked = useMemo(() => allBookings.some(b =>
    b.id > booking.id && b.user_name === booking.user_name && b.destination === booking.destination && b.start_date === booking.start_date
  ), [booking, allBookings]);

  const canExtend = ['approved', 'in_progress'].includes(booking.status) || (isAdmin && !['rejected'].includes(booking.status));

  const getStepStatus = (stepName) => {
    const status = booking.status;
    const flow = ['pending_review', 'pending_approval', 'approved', 'in_progress', 'completed'];
    if (status === 'rejected') {
      if (!booking.vehicle_id) return stepName === 'pending_review' ? 'completed' : stepName === 'pending_approval' ? 'rejected' : 'pending';
      return (stepName === 'pending_review' || stepName === 'pending_approval') ? 'completed' : stepName === 'approved' ? 'rejected' : 'pending';
    }
    let currentIndex = status === 'interrupted' ? flow.indexOf('in_progress') : flow.indexOf(status);
    const stepIndex = flow.indexOf(stepName);
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return status === 'completed' ? 'completed' : status === 'interrupted' ? 'interrupted' : 'current';
    return 'pending';
  };

  const steps = [
    { id: 'pending_review', title: '1. ส่งคำขอจองรถ', desc: 'อยู่ระหว่างรอเจ้าหน้าที่ตรวจสอบ', icon: <FileText className="size-5" /> },
    { id: 'pending_approval', title: '2. ตรวจสอบ & จัดสรรรถ', desc: 'เจ้าหน้าที่พิจารณาและจัดสรรรถ', icon: <ClipboardList className="size-5" /> },
    { id: 'approved', title: '3. พิจารณาอนุมัติ', desc: 'ผู้มีอำนาจพิจารณาอนุมัติการเดินทาง', icon: <CheckCircle2 className="size-5" /> },
    { id: 'in_progress', title: '4. กำลังเดินทาง', desc: 'พนักงานขับรถเริ่มการเดินทางแล้ว', icon: <Car className="size-5" /> },
    { id: 'completed', title: '5. เสร็จสิ้นภารกิจ', desc: 'สิ้นสุดภารกิจเรียบร้อยแล้ว', icon: <Flag className="size-5" /> },
  ];

  return (
    <div className="font-sarabun text-black flex flex-col h-full w-full bg-white overflow-hidden rounded-2xl border border-slate-200">
      <div className="bg-[#003366] p-6 text-white shrink-0 flex justify-between items-start">
        <div>
          <p className="text-xs text-blue-200 font-bold uppercase mb-1">รหัสคำขอ REQ-{String(booking.id).padStart(4, '0')}</p>
          <h3 className="text-xl font-extrabold">{booking.destination}</h3>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge className={cn("px-3 py-1 rounded-md text-xs font-bold border", statusMap[booking.status]?.className)}>
            {statusMap[booking.status]?.label}
          </Badge>
          {canExtend && (
            <Button size="sm" onClick={() => { onClose(); onExtend(booking); }} className="bg-indigo-500 hover:bg-indigo-600 text-white font-bold">
              <CalendarClock className="size-4 mr-1.5" /> ขยายเวลาจบภารกิจ
            </Button>
          )}
          {(booking.status === 'interrupted' || booking.status === 'rejected') && !isRebooked && (
            <Button size="sm" onClick={() => onRebook(booking)} className="bg-white hover:bg-slate-100 text-[#003366] font-bold">
              <CopyPlus className="size-4 mr-1.5" /> ยื่นคำขอใช้รถใหม่
            </Button>
          )}
        </div>
      </div>

      <div className="p-6 flex-1 overflow-y-auto space-y-4 bg-[#f4f6f8]">
        {steps.map((step) => {
          const st = getStepStatus(step.id);
          return (
            <div key={step.id} className={cn("p-4 rounded-xl border bg-white flex items-center gap-4", st === 'current' && "border-[#003366] ring-2 ring-blue-100")}>
              <div className={cn("w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                st === 'completed' ? "bg-emerald-500 text-white" : st === 'current' ? "bg-[#003366] text-white" : st === 'rejected' ? "bg-rose-500 text-white" : "bg-slate-200 text-slate-500"
              )}>
                {step.icon}
              </div>
              <div>
                <h5 className="font-extrabold text-sm text-slate-800">{step.title}</h5>
                <p className="text-xs text-slate-500">{step.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 bg-white border-t border-slate-200 flex justify-end">
        <Button onClick={onClose} variant="outline" className="rounded-xl px-8 font-bold">ปิดหน้าต่าง</Button>
      </div>
    </div>
  );
}

// --- หน้าต่างรายละเอียดคำขอ + พรีวิว/ดาวน์โหลด PDF24 ---
function BookingDetailDialog({ booking, onClose, onDownloadPdf, onExtend, isAdmin = false }) {
  if (!booking) return null;

  const canExtend = ['approved', 'in_progress'].includes(booking.status) || (isAdmin && !['rejected'].includes(booking.status));

  return (
    <div className="font-sarabun text-black flex flex-col max-h-[90vh] bg-white rounded-2xl overflow-hidden border border-slate-200">
      <div className="bg-[#003366] p-6 text-white shrink-0 relative flex items-center justify-between">
        <div>
          <p className="text-xs text-blue-200 font-bold uppercase mb-1">รหัสคำขอ REQ-{String(booking.id).padStart(4, '0')}</p>
          <h3 className="text-xl font-extrabold flex items-center gap-2"><ClipboardCheck className="size-5" /> เอกสารแบบฟอร์ม ๓ (PDF)</h3>
        </div>
        <button onClick={onClose} className="text-white/80 hover:text-white bg-white/10 p-2 rounded-xl"><X className="size-4" /></button>
      </div>

      <div className="p-6 flex-1 overflow-y-auto bg-[#f4f6f8]">
        <PdfForm3Document
          booking={booking}
          vehiclePlate={booking.vehicles?.license_plate || ''}
          driverName={booking.driver_name || booking.drivers?.name || ''}
          startMileage={booking.start_mileage || booking.vehicles?.last_mileage || ''}
          endMileage={booking.end_mileage || ''}
          showDownloadButton={false}
        />
      </div>

      <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <Button type="button" onClick={() => onDownloadPdf(booking)} className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl h-10 px-5 shadow-sm">
          <Download className="size-4 mr-1.5" /> ดาวน์โหลดไฟล์ PDF (.pdf)
        </Button>

        <div className="flex gap-2">
          {canExtend && (
            <Button type="button" variant="outline" onClick={() => { onClose(); onExtend(booking); }} className="border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-bold rounded-xl h-10 px-4">
              <CalendarClock className="size-4 mr-1.5" /> ขยายเวลา
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl h-10 px-5 font-bold">ปิด</Button>
        </div>
      </div>
    </div>
  );
}

// ================= หน้าหลัก (BookingsPage) =================
export default function BookingsPage({ auth, initialBookings = [], initialVehicles = [], initialDrivers = [], savedSignature = null }) {
  const pageProps = usePage().props;
  const user = auth?.user || pageProps?.auth?.user;
  const isAdmin = user?.role === 'admin';
  const userSignature = savedSignature || pageProps?.savedSignature || user?.signature || null;

  const [bookings, setBookings] = useState(initialBookings)
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [drivers, setDrivers] = useState(initialDrivers)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [filterMonth, setFilterMonth] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  const [viewMode, setViewMode] = useState("list")
  const [createOpen, setCreateOpen] = useState(false)
  const [editingBooking, setEditingBooking] = useState(null)
  const [viewBooking, setViewBooking] = useState(null)
  const [detailBooking, setDetailBooking] = useState(null)
  const [extendBooking, setExtendBooking] = useState(null)

  // ระบบแจ้งเตือนหน้าเว็บเมื่อมีการจองรถ
  const [notifications, setNotifications] = useState([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [liveAlertBanner, setLiveAlertBanner] = useState(null)
  const knownBookingIdsRef = useRef(null)

  const pushWebNotification = useCallback((bookingItem, customTitle = "มีการจองรถใหม่ในระบบ") => {
    const newNotif = {
      id: `${bookingItem.id || Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: customTitle,
      message: `${bookingItem.user_name} ขอใช้รถไป ${bookingItem.destination} (${formatThaiDate(bookingItem.start_date)} ${formatThaiTime(bookingItem.start_time)})`,
      time: format(new Date(), 'HH.mm น.'),
      read: false,
      booking: bookingItem,
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 20));
    setLiveAlertBanner(newNotif);
    playNotificationSound();
  }, []);

  useEffect(() => {
    if (!liveAlertBanner) return;
    const t = setTimeout(() => setLiveAlertBanner(null), 8000);
    return () => clearTimeout(t);
  }, [liveAlertBanner]);

  useEffect(() => {
    setBookings(initialBookings);
    setVehicles(initialVehicles);
    setDrivers(initialDrivers);

    if (!Array.isArray(initialBookings)) return;
    const currentIds = new Set(initialBookings.map(b => b.id));

    if (knownBookingIdsRef.current === null) {
      knownBookingIdsRef.current = currentIds;
      return;
    }

    const newlyAdded = initialBookings.filter(b => !knownBookingIdsRef.current.has(b.id));
    newlyAdded.forEach(nb => {
      if (isAdmin || nb.user_id === user?.id) {
        pushWebNotification(nb, `มีคำขอจองรถใหม่ (REQ-${String(nb.id).padStart(4, '0')})`);
      }
    });
    knownBookingIdsRef.current = currentIds;
  }, [initialBookings, initialVehicles, initialDrivers, isAdmin, user?.id, pushWebNotification]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        router.reload({ only: ['initialBookings', 'initialVehicles', 'initialDrivers'], preserveState: true, preserveScroll: true });
      }
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadData = useCallback(() => {
    router.reload({ only: ['initialBookings', 'initialVehicles', 'initialDrivers', 'savedSignature'] });
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, filterMonth]);

  const handleOpenCreate = () => { setEditingBooking(null); setCreateOpen(true); }
  const handleOpenEdit = (booking) => { setEditingBooking(booking); setCreateOpen(true); }

  const handleRebook = (oldBooking) => {
    setViewBooking(null);
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setEditingBooking({
      ...oldBooking,
      id: undefined,
      status: 'pending_review',
      vehicle_id: null,
      driver_id: null,
      reject_reason: null,
      start_date: todayStr,
      end_date: todayStr,
    });
    setCreateOpen(true);
  }

  async function saveBooking(data) {
    return new Promise((resolve) => {
      const isEditing = !!data.id;
      const payload = {
        ...data,
        status: (isEditing && isAdmin) ? (data.status || 'pending_review') : 'pending_review'
      };

      const options = {
        preserveState: true,
        onSuccess: () => {
          setCreateOpen(false);
          setEditingBooking(null);
          if (!isEditing) pushWebNotification(payload, "ส่งคำขอจองรถสำเร็จ");
          Swal.fire({ icon: 'success', title: isEditing ? 'บันทึกการแก้ไขสำเร็จ' : 'ส่งคำขอจองรถสำเร็จ', timer: 1600, showConfirmButton: false });
        },
        onFinish: () => resolve()
      };

      if (isEditing) {
        router.post(route('bookings.update', payload.id), { ...payload, _method: 'put' }, options);
      } else {
        router.post(route('bookings.store'), payload, options);
      }
    });
  }

  async function handleConfirmExtend(booking, { end_date, end_time, extend_reason }) {
    return new Promise((resolve) => {
      const formattedEndTime = end_time ? end_time.substring(0, 5).replace(':', '.') : '';
      const extendNote = extend_reason
        ? `\n[ขยายเวลาถึง ${formatThaiDate(end_date)} ${formattedEndTime} น. : ${extend_reason}]`
        : `\n[ขยายเวลาถึง ${formatThaiDate(end_date)} ${formattedEndTime} น.]`;

      const payload = {
        ...booking,
        start_date: String(booking.start_date).substring(0, 10),
        end_date,
        end_time,
        duty_details: `${booking.duty_details || ''}${extendNote}`.trim(),
        _method: 'put',
      };
      delete payload.vehicles;
      delete payload.drivers;

      router.post(route('bookings.update', booking.id), payload, {
        preserveState: true,
        onSuccess: () => {
          setExtendBooking(null);
          Swal.fire({ icon: 'success', title: 'ขยายเวลาภารกิจสำเร็จ', timer: 1600, showConfirmButton: false });
        },
        onFinish: () => resolve(),
      });
    });
  }

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: 'ยกเลิกคำขอ?',
      text: "คุณต้องการยกเลิกและลบคำขอจองรถนี้ใช่หรือไม่?",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'ยืนยัน',
      cancelButtonText: 'ปิดหน้าต่าง'
    });

    if (result.isConfirmed) {
      router.post(route('bookings.destroy', id), { _method: 'delete' }, {
        preserveState: true,
        onSuccess: () => Swal.fire({ icon: 'success', title: 'ลบสำเร็จ', timer: 1500, showConfirmButton: false })
      });
    }
  };

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  const filtered = bookings.filter((b) => {
    if (!isAdmin && b.user_id !== user?.id) return false;
    const term = search.toLowerCase();
    const matchesSearch = b.user_name?.toLowerCase().includes(term) || b.destination?.toLowerCase().includes(term);
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    const matchesMonth = filterMonth === "" || b.start_date?.startsWith(filterMonth);
    return matchesSearch && matchesStatus && matchesMonth;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedBookings = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="การจองรถส่วนกลาง" />
      </div>

      {/* แถบแจ้งเตือนลอยบนหน้าเว็บ */}
      {liveAlertBanner && (
        <div className="fixed top-5 right-5 z-50 max-w-md w-[calc(100vw-2.5rem)] bg-[#003366] text-white p-4 rounded-2xl shadow-2xl border border-blue-400/30 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-400 text-[#003366] shrink-0"><Bell className="size-5 animate-bounce" /></div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="font-extrabold text-sm text-amber-300">{liveAlertBanner.title}</p>
              <span className="text-[10px] text-blue-200">{liveAlertBanner.time}</span>
            </div>
            <p className="text-xs text-white/95 mt-1">{liveAlertBanner.message}</p>
          </div>
          <button type="button" onClick={() => setLiveAlertBanner(null)} className="text-white/70 hover:text-white p-1"><X className="size-4" /></button>
        </div>
      )}

      <div className="p-4 md:p-8 relative z-10 overflow-y-auto h-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#003366]">ยื่นคำขออนุญาตใช้รถยนต์ส่วนกลาง</h1>
            <p className="text-slate-600 text-sm font-medium">ระบบบริหารจัดการยานพาหนะอิเล็กทรอนิกส์ (PDF24 แบบฟอร์ม ๓)</p>
          </div>

          <div className="relative self-start sm:self-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setNotifOpen(prev => !prev);
                setNotifications(prev => prev.map(n => ({ ...n, read: true })));
              }}
              className="h-11 px-4 rounded-xl bg-white border-slate-300 hover:bg-blue-50 text-[#003366] font-bold shadow-sm flex items-center gap-2"
            >
              <Bell className={cn("size-4", unreadNotifCount > 0 && "text-amber-600 animate-bounce")} />
              <span>แจ้งเตือนการจองรถ</span>
              {unreadNotifCount > 0 && <Badge className="bg-rose-600 text-white border-none px-2 py-0.5 text-[10px]">{unreadNotifCount} ใหม่</Badge>}
            </Button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-40 overflow-hidden">
                <div className="p-3.5 bg-[#003366] text-white flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-2"><Bell className="size-4" /> การแจ้งเตือนหน้าเว็บ</span>
                  <button type="button" onClick={() => setNotifOpen(false)}><X className="size-4" /></button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">ยังไม่มีการแจ้งเตือนใหม่</div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} onClick={() => { if (n.booking?.id) setDetailBooking(n.booking); setNotifOpen(false); }} className="p-3.5 hover:bg-blue-50/60 cursor-pointer">
                        <div className="flex justify-between"><span className="text-xs font-extrabold text-[#003366]">{n.title}</span><span className="text-[10px] text-slate-400">{n.time}</span></div>
                        <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between mb-6 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3 flex-1 lg:max-w-5xl">
            <div className="relative flex-[1.5]">
              <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input placeholder="ค้นหาชื่อผู้จอง หรือ สถานที่ปลายทาง..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-11 h-11 rounded-lg border-slate-300 bg-white" />
            </div>

            <div className="flex-1">
              <ThaiMonthPicker value={filterMonth} onChange={setFilterMonth} />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="flex-1 h-11 rounded-lg border-slate-300 bg-white font-bold">
                <SelectValue placeholder="ทุกสถานะ" />
              </SelectTrigger>
              <SelectContent className="bg-white font-sarabun">
                <SelectItem value="all">สถานะทั้งหมด</SelectItem>
                <SelectItem value="pending_review">รอตรวจสอบ</SelectItem>
                <SelectItem value="pending_approval">รอพิจารณา</SelectItem>
                <SelectItem value="approved">อนุมัติแล้ว</SelectItem>
                <SelectItem value="rejected">ไม่อนุมัติ</SelectItem>
                <SelectItem value="in_progress">กำลังเดินทาง</SelectItem>
                <SelectItem value="completed">เสร็จสิ้นภารกิจ</SelectItem>
              </SelectContent>
            </Select>

            <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg shrink-0 h-11">
              <Button variant="ghost" size="sm" onClick={() => setViewMode("grid")} className={cn("h-9 px-4 rounded-md text-sm font-bold", viewMode === "grid" ? "bg-white text-[#003366] shadow-sm" : "text-slate-500")}>
                <LayoutGrid className="size-4 mr-2" /> การ์ด
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setViewMode("list")} className={cn("h-9 px-4 rounded-md text-sm font-bold", viewMode === "list" ? "bg-white text-[#003366] shadow-sm" : "text-slate-500")}>
                <List className="size-4 mr-2" /> รายการ
              </Button>
            </div>

            <Button variant="outline" size="icon" onClick={loadData} className="h-11 w-11 rounded-lg bg-white border-slate-300 shrink-0 hidden sm:flex" title="โหลดข้อมูลใหม่">
              <RefreshCw className="size-4" />
            </Button>
          </div>

          <Dialog open={createOpen} onOpenChange={(open) => { setCreateOpen(open); if (!open) setEditingBooking(null); }}>
            <DialogTrigger asChild>
              <Button onClick={handleOpenCreate} className="bg-[#003366] hover:bg-blue-900 text-white font-bold h-11 px-6 rounded-lg shadow-sm whitespace-nowrap">
                <Car className="mr-2 size-4" /> ยื่นคำขอใช้รถใหม่
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[min(96vw,1700px)] p-0 rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xl text-black [&>button]:hidden" onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
              <DialogHeader className="bg-[#003366] p-6 text-white relative">
                <DialogTitle className="text-xl font-bold">{editingBooking && editingBooking.id ? 'แก้ไขแบบฟอร์มขออนุญาตใช้รถส่วนกลาง' : 'แบบฟอร์มขออนุญาตใช้รถส่วนกลาง (แบบ ๓)'}</DialogTitle>
                <DialogDescription className="hidden">แบบฟอร์มบันทึกข้อมูล</DialogDescription>
                <button onClick={() => { setCreateOpen(false); setEditingBooking(null); }} className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 px-3 py-1.5 rounded-lg font-bold">
                  <span className="text-sm hidden sm:inline">ปิด</span>
                  <XCircle className="size-4" />
                </button>
              </DialogHeader>
              <div className="px-6 lg:px-8 pb-4 pt-4 bg-[#f4f6f8]">
                <BookingForm onClose={() => { setCreateOpen(false); setEditingBooking(null); }} onSave={saveBooking} vehicles={vehicles} drivers={drivers} allBookings={bookings} initialData={editingBooking} defaultSignature={userSignature} />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div>
          {paginatedBookings.length === 0 ? (
            <div className="py-24 text-center bg-white rounded-xl border border-slate-200 text-slate-500 font-medium">ไม่พบข้อมูลประวัติการทำรายการ</div>
          ) : (
            <>
              {(viewMode === "grid" || (typeof window !== 'undefined' && window.innerWidth < 640)) && (
                <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4", viewMode === "list" ? "sm:hidden" : "")}>
                  {paginatedBookings.map(b => (
                    <BookingGridCard
                      key={b.id}
                      booking={b}
                      onViewTimeline={setViewBooking}
                      onViewDetail={setDetailBooking}
                      onEdit={handleOpenEdit}
                      onDelete={handleDelete}
                      onExtend={setExtendBooking}
                      onDownloadPdf={(item) => downloadForm3Pdf(item, vehicles, drivers)}
                      isAdmin={isAdmin}
                    />
                  ))}
                </div>
              )}

              <div className={cn("overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-sm", viewMode === "grid" ? "hidden" : "hidden sm:block")}>
                <Table>
                  <TableHeader className="bg-slate-100 border-b border-slate-200">
                    <TableRow>
                      <TableHead className="pl-6 py-4 font-bold text-[#003366] text-[11px]">เลขที่คำขอ</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px]">ชื่อผู้จอง</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px]">หน่วยงาน</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px]">เวลาเริ่ม</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px]">เวลาสิ้นสุด</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px] text-center">สถานะ</TableHead>
                      <TableHead className="font-bold text-[#003366] text-[11px] text-center">เอกสาร PDF</TableHead>
                      <TableHead className="pr-6 text-right font-bold text-[#003366] text-[11px]">การจัดการ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedBookings.map((b) => {
                      const canExtend = ['approved', 'in_progress'].includes(b.status) || (isAdmin && !['rejected'].includes(b.status));
                      return (
                        <TableRow key={b.id} className="hover:bg-blue-50/50 border-b border-slate-100">
                          <TableCell className="pl-6 font-mono text-xs font-bold text-slate-500">REQ-{String(b.id).padStart(4, '0')}</TableCell>
                          <TableCell>
                            <p className="font-bold text-slate-900">{b.user_name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{b.destination}</p>
                          </TableCell>
                          <TableCell className="max-w-[120px]"><p className="text-[11px] text-slate-600 truncate font-medium">{b.department || "-"}</p></TableCell>
                          <TableCell>
                            <p className="text-[11px] font-medium text-slate-700">{formatThaiDate(b.start_date)}</p>
                            <p className="text-[10px] text-[#003366] font-bold">{formatThaiTime(b.start_time)}</p>
                          </TableCell>
                          <TableCell>
                            <p className="text-[11px] font-medium text-slate-700">{formatThaiDate(b.end_date)}</p>
                            <p className="text-[10px] text-slate-500 font-bold">{formatThaiTime(b.end_time)}</p>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <Badge className={cn("px-2.5 py-0.5 rounded-md text-[9px] font-bold border", statusMap[b.status]?.className)}>
                                {statusMap[b.status]?.label}
                              </Badge>
                              <Button variant="ghost" size="icon" onClick={() => setViewBooking(b)} className="text-[#003366] hover:bg-blue-100 h-6 w-6" title="ดูไทม์ไลน์สถานะ">
                                <Eye className="size-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button type="button" variant="outline" size="sm" onClick={() => downloadForm3Pdf(b, vehicles, drivers)} className="h-7 px-3 rounded-md text-[11px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 border-rose-200">
                              <Download className="size-3 mr-1" /> ดาวน์โหลด PDF
                            </Button>
                          </TableCell>
                          <TableCell className="pr-6 text-right">
                            <div className="flex justify-end gap-1">
                              {canExtend && (
                                <Button variant="ghost" size="icon" onClick={() => setExtendBooking(b)} className="text-indigo-600 hover:bg-indigo-50 h-8 w-8" title="ขยายเวลาในการจบภารกิจ">
                                  <CalendarClock className="size-4" />
                                </Button>
                              )}
                              {(isAdmin || b.status === 'pending_review') && (
                                <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(b)} className="text-amber-600 hover:bg-amber-50 h-8 w-8" title="แก้ไขข้อมูล">
                                  <Pencil className="size-4" />
                                </Button>
                              )}
                              <Button variant="ghost" size="icon" onClick={() => setDetailBooking(b)} className="text-slate-600 hover:bg-slate-100 h-8 w-8" title="ดูเอกสาร PDF">
                                <ClipboardCheck className="size-4" />
                              </Button>
                              {isAdmin && (
                                <Button variant="ghost" size="icon" onClick={() => handleDelete(b.id)} className="text-rose-600 hover:bg-rose-50 h-8 w-8" title="ลบข้อมูล">
                                  <Trash2 className="size-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-sm text-slate-600">
                    แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{filtered.length}</span> รายการ
                  </span>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="h-9 px-3 rounded-lg">
                      <ChevronLeft className="size-4 mr-1" /> ก่อนหน้า
                    </Button>
                    <div className="px-4 text-sm font-bold">หน้า {currentPage} / {totalPages}</div>
                    <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="h-9 px-3 rounded-lg">
                      ถัดไป <ChevronRight className="size-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <Dialog open={!!viewBooking} onOpenChange={(open) => !open && setViewBooking(null)}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border-none bg-transparent shadow-2xl p-0 overflow-hidden [&>button]:hidden">
            <DialogHeader className="hidden"><DialogTitle>สถานะคำขอ</DialogTitle><DialogDescription>ไทม์ไลน์</DialogDescription></DialogHeader>
            <BookingTimelineDialog booking={viewBooking} onClose={() => setViewBooking(null)} onRebook={handleRebook} onExtend={setExtendBooking} allBookings={bookings} isAdmin={isAdmin} />
          </DialogContent>
        </Dialog>

        <Dialog open={!!detailBooking} onOpenChange={(open) => !open && setDetailBooking(null)}>
          <DialogContent className="sm:max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border-none bg-transparent shadow-2xl p-0 overflow-hidden [&>button]:hidden">
            <DialogHeader className="hidden"><DialogTitle>เอกสาร PDF</DialogTitle><DialogDescription>พรีวิวเอกสาร</DialogDescription></DialogHeader>
            <BookingDetailDialog booking={detailBooking} onClose={() => setDetailBooking(null)} onDownloadPdf={(item) => downloadForm3Pdf(item, vehicles, drivers)} onExtend={setExtendBooking} isAdmin={isAdmin} />
          </DialogContent>
        </Dialog>

        <Dialog open={!!extendBooking} onOpenChange={(open) => !open && setExtendBooking(null)}>
          <DialogContent className="sm:max-w-lg rounded-2xl border-none bg-transparent shadow-2xl p-0 overflow-hidden [&>button]:hidden">
            <DialogHeader className="hidden"><DialogTitle>ขยายเวลา</DialogTitle><DialogDescription>ขยายเวลาจบภารกิจ</DialogDescription></DialogHeader>
            <ExtendMissionDialog booking={extendBooking} onClose={() => setExtendBooking(null)} onConfirmExtend={handleConfirmExtend} allBookings={bookings} />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

BookingsPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);