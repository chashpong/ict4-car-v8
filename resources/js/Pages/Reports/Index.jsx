import { useState, useMemo, useRef, useEffect } from "react"
import { router, Link } from "@inertiajs/react"
import { cn } from "@/lib/utils"
import {
  FileText, FileSpreadsheet, Fuel, Route,
  Car, Calendar, Search, Droplet, Milestone,
  Loader2, RefreshCw, Printer, ChevronLeft, ChevronRight, ExternalLink
} from "lucide-react"
import {
  Bar, BarChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip, Cell
} from "recharts"
import * as XLSX from "xlsx-js-style" 
import Swal from "sweetalert2"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header" 
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"

/* ===================== UTIL ===================== */

function getVehiclePlate(vehicle) { return vehicle?.license_plate || "-" }
function getMonthLabel(dateString) {
  const date = new Date(dateString)
  if (isNaN(date)) return "-"
  return date.toLocaleDateString("th-TH", { month: "short", year: "2-digit" })
}

function formatDateThai(dateString) {
  if (!dateString) return "-"
  const date = new Date(dateString)
  if (isNaN(date)) return dateString
  return date.toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" })
}

const formatNumber = (num) =>
  Number(num).toLocaleString("th-TH", { maximumFractionDigits: 2 })

/* ===================== COMPONENT ===================== */

export default function ReportsPage({ initialVehicles = [], initialLogbooks = [], initialFuelLogs = [] }) {
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const today    = new Date()
  const firstDay = `${today.getFullYear()}-01-01`
  const todayStr = today.toISOString().slice(0, 10)

  const [startDate, setStartDate] = useState(firstDay)
  const [endDate, setEndDate] = useState(todayStr)
  const [selectedVehicle, setSelectedVehicle] = useState("all")

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const pdfContentRef = useRef(null)

  const handleRefresh = () => {
    setLoading(true)
    router.get(route('reports.index'), {}, {
      only: ['initialVehicles', 'initialLogbooks', 'initialFuelLogs'],
      preserveState: true,
      preserveScroll: true,
      onFinish: () => setLoading(false)
    });
  }

  const setQuickFilter = (type) => {
    const now = new Date();
    let start, end;

    if (type === 'this_month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (type === 'last_month') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), 0);
    } else if (type === 'this_year') {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
    }

    if (start && end) {
      setStartDate(start.toISOString().slice(0, 10));
      setEndDate(end.toISOString().slice(0, 10));
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, selectedVehicle]);

  /* ===================== AGGREGATION ===================== */

  // 🌟 รวมยอดน้ำมันจากตารางใหม่ fuel_logs ตาม booking_id (แหล่งข้อมูลหลักหลังแยกตารางน้ำมันออกมา) 🌟
  const fuelByBooking = useMemo(() => {
    const map = {};
    initialFuelLogs.forEach(f => {
      const bid = f.booking_id;
      if (!bid) return;
      if (!map[bid]) map[bid] = { liter: 0, cost: 0 };
      map[bid].liter += Number(f.fuel_liter || 0);
      map[bid].cost += Number(f.fuel_cost || 0);
    });
    return map;
  }, [initialFuelLogs]);

  const aggregatedLogs = useMemo(() => {
    const groups = {};
    
    initialLogbooks.forEach(log => {
        const bid = log.booking_id ? `booking_${log.booking_id}` : `log_${log.id}`;
        if (!groups[bid]) {
            groups[bid] = {
                id: bid,
                booking_id: log.booking_id,
                vehicle_id: log.vehicle_id,
                logs: [],
                fuel_liter: 0,
                fuel_cost: 0,
            };
        }
        groups[bid].logs.push(log);
        // 🌟 legacy: บาง booking เก่าก่อนแยกตาราง fuel_logs ยังมีน้ำมันฝังอยู่ใน logbooks รายวัน 🌟
        groups[bid].fuel_liter += Number(log.fuel_liter || 0);
        groups[bid].fuel_cost += Number(log.fuel_cost || 0);
    });

    const combined = Object.values(groups).map(g => {
        g.logs.sort((a, b) => {
          const da = new Date(a.log_date || a.created_at || 0).getTime();
          const db = new Date(b.log_date || b.created_at || 0).getTime();
          return da - db;
        });
        
        const firstLog = g.logs[0];
        const lastLog = g.logs[g.logs.length - 1];

        g.start_date = firstLog.log_date || firstLog.created_at || "";
        g.end_date = lastLog.log_date || lastLog.created_at || "";
        
        g.start_mileage = Number(firstLog.start_mileage || 0);
        g.end_mileage = Number(lastLog.end_mileage || 0);
        
        const dist = g.end_mileage - g.start_mileage;
        g.distance = dist > 0 ? dist : 0; 

        // 🌟 บวกยอดน้ำมันจากตารางใหม่ fuel_logs เข้าไปด้วย (แหล่งข้อมูลหลักของทริปที่บันทึกหลังอัปเดตระบบ) 🌟
        if (g.booking_id && fuelByBooking[g.booking_id]) {
          g.fuel_liter += fuelByBooking[g.booking_id].liter;
          g.fuel_cost += fuelByBooking[g.booking_id].cost;
        }

        return g;
    });

    const filtered = combined.filter(g => {
        if (!g.start_date) return false;
        const d = g.start_date.slice(0, 10);
        const matchVehicle = selectedVehicle === "all" || String(g.vehicle_id) === String(selectedVehicle);
        
        return d >= startDate && d <= endDate && matchVehicle;
    });

    return filtered.sort((a, b) => {
        const dateA = new Date(a.start_date).getTime();
        const dateB = new Date(b.start_date).getTime();
        
        if (dateA !== dateB) {
            return dateB - dateA; 
        }
        
        return b.start_mileage - a.start_mileage;
    });

  }, [initialLogbooks, startDate, endDate, selectedVehicle]);

  /* ===================== PAGINATION FOR TABLE ===================== */
  const totalPages = Math.ceil(aggregatedLogs.length / itemsPerPage);
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return aggregatedLogs.slice(start, start + itemsPerPage);
  }, [aggregatedLogs, currentPage]);

  /* ===================== SUMMARY ===================== */

  const totalDistance   = aggregatedLogs.reduce((s, g) => s + g.distance,   0)
  const totalFuelCost   = aggregatedLogs.reduce((s, g) => s + g.fuel_cost,   0)
  const totalFuelLiters = aggregatedLogs.reduce((s, g) => s + g.fuel_liter, 0)

  /* ===================== CHART ===================== */

  const fuelChart = useMemo(() => {
    const grouped = {}
    aggregatedLogs.forEach((log) => {
      const d = log.start_date;
      if (!d) return
      const key = d.slice(0, 7)
      if (!grouped[key]) grouped[key] = { month: getMonthLabel(d), cost: 0 }
      grouped[key].cost += log.fuel_cost
    })
    return Object.values(grouped)
  }, [aggregatedLogs])

  /* ===================== EXPORT — PDF ===================== */

  async function exportPDF() {
    if (aggregatedLogs.length === 0) {
      Swal.fire({ icon: "warning", title: "ไม่มีข้อมูล", text: "ไม่พบข้อมูลในช่วงเวลาที่เลือก", confirmButtonColor: "#003366" })
      return
    }

    setExporting(true)
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ])

      const element = pdfContentRef.current
      if (!element) return

      element.style.display = "block"
      await new Promise((r) => setTimeout(r, 100))

      const styleOverride = document.createElement("style")
      styleOverride.id = "html2canvas-color-fix"
      styleOverride.textContent = `
        #pdf-export-root, #pdf-export-root * {
          --tw-prose-body: #1e293b !important;
          color-scheme: light !important;
        }
        #pdf-export-root { color: #1e293b !important; background-color: #ffffff !important; }
      `
      document.head.appendChild(styleOverride)

      element.id = "pdf-export-root"

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 1300,
        onclone: (clonedDoc) => {
          const sheets = Array.from(clonedDoc.styleSheets)
          sheets.forEach((sheet) => {
            try {
              const rules = Array.from(sheet.cssRules || [])
              rules.forEach((rule) => {
                if (rule.cssText && rule.cssText.includes("lab(")) {
                  try { sheet.deleteRule(Array.from(sheet.cssRules).indexOf(rule)) } catch (_) {}
                }
              })
            } catch (_) {}
          })

          const fallback = clonedDoc.createElement("style")
          fallback.textContent = `
            * {
              --color-background-primary: #ffffff;
              --color-background-secondary: #f8fafc;
              --color-text-primary: #0f172a;
              --color-text-secondary: #475569;
              --color-border-tertiary: #e2e8f0;
              color-scheme: light;
            }
          `
          clonedDoc.head.appendChild(fallback)
        },
      })

      element.removeAttribute("id")
      document.head.removeChild(styleOverride)
      element.style.display = "none"

      const imgData  = canvas.toDataURL("image/png")
      const doc      = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
      const pageW    = doc.internal.pageSize.getWidth()
      const pageH    = doc.internal.pageSize.getHeight()
      const margin   = 10
      const imgW     = pageW - margin * 2
      const imgH     = (canvas.height * imgW) / canvas.width

      let heightLeft = imgH
      let position   = margin

      doc.addImage(imgData, "PNG", margin, position, imgW, imgH)
      heightLeft -= pageH - margin * 2

      while (heightLeft > 0) {
        position = heightLeft - imgH + margin
        doc.addPage()
        doc.addImage(imgData, "PNG", margin, position, imgW, imgH)
        heightLeft -= pageH - margin * 2
      }

      doc.save(`Vehicle_Report_${startDate}_to_${endDate}.pdf`)
    } catch (err) {
      console.error("PDF export error:", err)
      Swal.fire({ icon: "error", title: "เกิดข้อผิดพลาด", text: "ไม่สามารถสร้าง PDF ได้ กรุณาลองใหม่", confirmButtonColor: "#003366" })
    } finally {
      setExporting(false)
    }
  }

  /* ===================== EXPORT — EXCEL ===================== */

  function exportExcel() {
    if (aggregatedLogs.length === 0) {
      Swal.fire({ icon: "warning", title: "ไม่มีข้อมูล", text: "ไม่พบข้อมูลในช่วงเวลาที่เลือก", confirmButtonColor: "#003366" })
      return
    }

    const vLabel = selectedVehicle === "all"
      ? "รถทุกคันในระบบ"
      : `ทะเบียนรถ: ${getVehiclePlate(initialVehicles.find((v) => String(v.id) === selectedVehicle))}`

    const wsData = [
      ["สรุปรายงานการใช้ยานพาหนะส่วนกลาง"],
      [`ข้อมูลตั้งแต่วันที่ ${formatDateThai(startDate)} ถึง ${formatDateThai(endDate)}`],
      [vLabel],
      [""],
      ["สรุปภาพรวม", "", "", ""],
      ["ระยะทางรวม (กม.)",   totalDistance,  "ปริมาณน้ำมัน (ลิตร)", totalFuelLiters],
      ["ค่าน้ำมันรวม (บาท)", totalFuelCost,  "จำนวนเที่ยวรถ",        aggregatedLogs.length],
      [""],
      ["ลำดับ", "วันที่", "ทะเบียนรถ", "เลขไมล์เริ่มต้น", "เลขไมล์สิ้นสุด", "ระยะทาง (กม.)", "ปริมาณน้ำมัน (ลิตร)", "ค่าน้ำมัน (บาท)"],
      ...aggregatedLogs.map((l, idx) => {
        const v = initialVehicles.find((x) => String(x.id) === String(l.vehicle_id))
        const dStart = formatDateThai(l.start_date);
        const dEnd = formatDateThai(l.end_date);
        const dateDisplay = (dStart !== dEnd && dEnd !== "-") ? `${dStart} - ${dEnd}` : dStart;

        return [
          idx + 1,
          dateDisplay,
          getVehiclePlate(v),
          Number(l.start_mileage || 0),
          Number(l.end_mileage   || 0),
          l.distance,
          l.fuel_liter,
          l.fuel_cost,
        ]
      }),
      ["รวมทั้งหมด", "", "", "", "", totalDistance, totalFuelLiters, totalFuelCost],
    ]

    const ws = XLSX.utils.aoa_to_sheet(wsData)
    
    ws["!cols"] = [
      { wch: 8 },  { wch: 22 }, { wch: 16 }, { wch: 16 },
      { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 18 },
    ]
    
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: 7 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: 3 } },
      { s: { r: 9 + aggregatedLogs.length, c: 0 }, e: { r: 9 + aggregatedLogs.length, c: 4 } },
    ]

    const borderAll = {
      top: { style: "thin", color: { rgb: "000000" } },
      bottom: { style: "thin", color: { rgb: "000000" } },
      left: { style: "thin", color: { rgb: "000000" } },
      right: { style: "thin", color: { rgb: "000000" } }
    }

    const headerStyle = {
      font: { name: "Sarabun", bold: true, color: { rgb: "FFFFFF" }, sz: 12 },
      fill: { fgColor: { rgb: "003366" } },
      alignment: { horizontal: "center", vertical: "center" },
      border: borderAll
    }

    const dataStyleCenter = { font: { name: "Sarabun", sz: 11 }, alignment: { horizontal: "center", vertical: "center" }, border: borderAll }
    const dataStyleRight = { font: { name: "Sarabun", sz: 11 }, alignment: { horizontal: "right", vertical: "center" }, border: borderAll }
    const summaryHeaderStyle = { font: { name: "Sarabun", bold: true, sz: 11 }, fill: { fgColor: { rgb: "E2E8F0" } }, border: borderAll }
    const summaryDataStyle = { font: { name: "Sarabun", bold: true, sz: 12 }, alignment: { horizontal: "right", vertical: "center" }, border: borderAll }

    for (let R = 0; R <= 9 + aggregatedLogs.length; ++R) {
      for (let C = 0; C < 8; ++C) {
        let cellAddress = XLSX.utils.encode_cell({ r: R, c: C });
        if (!ws[cellAddress]) ws[cellAddress] = { t: "s", v: "" };

        if (R === 0) ws[cellAddress].s = { font: { name: "Sarabun", bold: true, sz: 14 } }
        if (R === 1 || R === 2) ws[cellAddress].s = { font: { name: "Sarabun", sz: 12 } }
        
        if (R === 5 || R === 6) {
          if (C === 0 || C === 2) ws[cellAddress].s = summaryHeaderStyle
          if (C === 1 || C === 3) {
             ws[cellAddress].s = summaryDataStyle
             ws[cellAddress].z = '#,##0' 
          }
        }

        if (R === 8) ws[cellAddress].s = headerStyle

        if (R > 8 && R < 9 + aggregatedLogs.length) {
          if (C <= 2) ws[cellAddress].s = dataStyleCenter 
          else {
            ws[cellAddress].s = dataStyleRight 
            ws[cellAddress].z = '#,##0'
          }
        }

        if (R === 9 + aggregatedLogs.length) {
          if (C <= 4) ws[cellAddress].s = { font: { name: "Sarabun", bold: true }, alignment: { horizontal: "center", vertical: "center" }, border: borderAll, fill: { fgColor: { rgb: "F1F5F9" } } }
          else {
            ws[cellAddress].s = { font: { name: "Sarabun", bold: true }, alignment: { horizontal: "right", vertical: "center" }, border: borderAll, fill: { fgColor: { rgb: "F1F5F9" } } }
            ws[cellAddress].z = '#,##0'
          }
        }
      }
    }

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "รายงานการใช้รถ")
    XLSX.writeFile(wb, `Vehicle_Report_${startDate}_to_${endDate}.xlsx`)
  }

  /* ===================== PRINT ===================== */

  function handlePrintWebPage() { window.print() }

  /* ===================== UI ===================== */

  const vehicleLabel =
    selectedVehicle === "all"
      ? "รถทุกคันในระบบ"
      : getVehiclePlate(initialVehicles.find((v) => String(v.id) === selectedVehicle))

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      
      <div className="relative z-10 border-b border-slate-200 bg-white print:hidden">
        <PageHeader title="รายงานและสถิติ" />
      </div>

      <div className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6 w-full relative z-10 print:p-0 print:space-y-4">

        <style dangerouslySetInnerHTML={{__html: `
          @media print {
            @page { size: A4 landscape; margin: 12mm; }
          }
        `}} />

        <div className="hidden print:block text-center border-b border-slate-300 pb-4 mb-4 mt-8">
          <h1 className="text-2xl font-extrabold text-slate-900">สรุปรายงานการใช้ยานพาหนะส่วนกลาง</h1>
          <p className="text-sm text-slate-600 mt-1">
            ข้อมูลตั้งแต่วันที่ {formatDateThai(startDate)} ถึง {formatDateThai(endDate)}
          </p>
          {selectedVehicle !== "all" && (
            <p className="text-sm font-bold mt-1 text-[#003366]">ทะเบียนรถ: {vehicleLabel}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 print:hidden">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">รายงานและสถิติ</h1>
              <Button
                variant="outline" size="icon"
                onClick={handleRefresh} disabled={loading}
                className="h-9 w-9 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#003366] transition-all shadow-sm"
                title="รีเฟรชข้อมูล"
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </Button>
            </div>
            <p className="text-slate-600 text-sm font-medium mt-1">สรุปข้อมูลการใช้ยานพาหนะและรายงานค่าใช้จ่าย</p>
          </div>
        </div>

        {/* ── Filter bar ── */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-4 bg-white p-6 rounded-xl shadow-sm border border-slate-200 print:hidden">
          <div className="flex-1 w-full space-y-4">
            {/* 📌 ปุ่มเลือกช่วงเวลาด่วน */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-500 uppercase">ช่วงเวลาด่วน:</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setQuickFilter('this_month')} className="h-8 text-xs font-bold bg-slate-50 hover:bg-slate-100">เดือนนี้</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setQuickFilter('last_month')} className="h-8 text-xs font-bold bg-slate-50 hover:bg-slate-100">เดือนที่แล้ว</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setQuickFilter('this_year')} className="h-8 text-xs font-bold bg-slate-50 hover:bg-slate-100">ปีนี้</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">ตั้งแต่วันที่</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="pl-10 h-11 rounded-lg border-slate-300 focus-visible:ring-[#003366] bg-white text-black shadow-sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">ถึงวันที่</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="pl-10 h-11 rounded-lg border-slate-300 focus-visible:ring-[#003366] bg-white text-black shadow-sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-slate-500 text-[11px] font-bold uppercase tracking-wider">เลือกรถ</Label>
                <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                  <SelectTrigger className="h-11 rounded-lg font-bold border-slate-300 text-slate-700 bg-white shadow-sm focus:ring-[#003366]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="font-sarabun text-black bg-white border-slate-200">
                    <SelectItem value="all">รถทุกคันในระบบ</SelectItem>
                    {initialVehicles.map((v) => (
                      <SelectItem key={v.id} value={String(v.id)}>
                        {getVehiclePlate(v)} {v.brand ? `(${v.brand})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto pt-4 xl:pt-0">
            <Button onClick={handlePrintWebPage} variant="outline" className="flex-1 xl:flex-none border-slate-300 text-slate-700 hover:bg-slate-50 h-11 rounded-lg font-bold shadow-sm">
              <Printer className="mr-2 size-4" /> พิมพ์ (Print)
            </Button>
            <Button onClick={exportPDF} disabled={exporting} variant="outline" className="flex-1 xl:flex-none border-slate-300 text-rose-600 hover:bg-rose-50 h-11 rounded-lg font-bold shadow-sm">
              {exporting
                ? <><Loader2 className="mr-2 size-4 animate-spin" /> กำลังสร้าง PDF...</>
                : <><FileText className="mr-2 size-4" /> ออก PDF</>
              }
            </Button>
            <Button onClick={exportExcel} variant="outline" className="flex-1 xl:flex-none border-slate-300 text-emerald-600 hover:bg-emerald-50 h-11 rounded-lg font-bold shadow-sm">
              <FileSpreadsheet className="mr-2 size-4" /> ออก Excel
            </Button>
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-4">
          <Card className="border border-slate-200 shadow-sm bg-white text-slate-900 overflow-hidden relative rounded-xl print:shadow-none print:border-slate-300">
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 print:hidden"><Route className="size-32 text-blue-600" /></div>
            <CardContent className="p-6 relative z-10 print:p-4">
              <p className="text-slate-500 font-bold text-[11px] uppercase tracking-wider mb-1 print:text-slate-500">ระยะทางรวม</p>
              <h3 className="text-3xl font-extrabold tracking-tight text-[#003366] print:text-2xl print:text-black mt-1">
                {formatNumber(totalDistance)} <span className="text-sm font-medium text-slate-500">กม.</span>
              </h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm bg-white text-slate-900 overflow-hidden relative rounded-xl print:shadow-none print:border-slate-300">
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 print:hidden"><Fuel className="size-32 text-orange-500" /></div>
            <CardContent className="p-6 relative z-10 print:p-4">
              <p className="text-slate-500 font-bold text-[11px] uppercase tracking-wider mb-1 print:text-slate-500">ค่าน้ำมันรวม</p>
              <h3 className="text-3xl font-extrabold tracking-tight text-[#003366] print:text-2xl print:text-black mt-1">
                {formatNumber(totalFuelCost)} <span className="text-sm font-medium text-slate-500">บาท</span>
              </h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm bg-white text-slate-900 overflow-hidden relative rounded-xl print:shadow-none print:border-slate-300">
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 print:hidden"><Droplet className="size-32 text-emerald-500" /></div>
            <CardContent className="p-6 relative z-10 print:p-4">
              <p className="text-slate-500 font-bold text-[11px] uppercase tracking-wider mb-1 print:text-slate-500">ปริมาณน้ำมัน</p>
              <h3 className="text-3xl font-extrabold tracking-tight text-[#003366] print:text-2xl print:text-black mt-1">
                {formatNumber(totalFuelLiters)} <span className="text-sm font-medium text-slate-500">ลิตร</span>
              </h3>
            </CardContent>
          </Card>
          <Card className="border border-slate-200 shadow-sm bg-white text-slate-900 overflow-hidden relative rounded-xl print:shadow-none print:border-slate-300">
            <div className="absolute right-[-10px] bottom-[-10px] opacity-5 print:hidden"><Car className="size-32 text-indigo-500" /></div>
            <CardContent className="p-6 relative z-10 print:p-4">
              <p className="text-slate-500 font-bold text-[11px] uppercase tracking-wider mb-1 print:text-slate-500">จำนวนเที่ยวรถ</p>
              <h3 className="text-3xl font-extrabold tracking-tight text-[#003366] print:text-2xl print:text-black mt-1">
                {formatNumber(aggregatedLogs.length)} <span className="text-sm font-medium text-slate-500">เที่ยว</span>
              </h3>
            </CardContent>
          </Card>
        </div>

        {/* ── Chart ── */}
        <Card className="border border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white print:shadow-none print:border-none print:rounded-none">
          <CardHeader className="border-b border-slate-200 bg-slate-50 p-5 print:p-0 print:border-none print:bg-white print:mt-4">
            <CardTitle className="text-lg font-bold text-[#003366]">สถิติค่าน้ำมันรายเดือน</CardTitle>
            <CardDescription className="text-xs font-medium text-slate-500 print:hidden">กราฟแสดงแนวโน้มค่าใช้จ่ายน้ำมันตามช่วงเวลาที่เลือก</CardDescription>
          </CardHeader>
          <CardContent className="p-6 bg-white print:p-0 print:mt-2">
            {loading ? (
              <div className="h-[350px] flex flex-col items-center justify-center text-slate-400">
                <Loader2 className="size-8 animate-spin text-[#003366] mb-3" />
                <p className="font-bold">กำลังโหลดข้อมูล...</p>
              </div>
            ) : fuelChart.length > 0 ? (
              <div className="h-[350px] w-full print:h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fuelChart} margin={{ top: 20, right: 0, left: 0, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 13, fontWeight: 600, fontFamily: "Sarabun" }} dy={15} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 13, fontWeight: 600, fontFamily: "Sarabun" }} tickFormatter={(v) => `${formatNumber(v)} ฿`} dx={-10} />
                    <Tooltip
                      cursor={{ fill: "#f1f5f9" }}
                      contentStyle={{ borderRadius: "8px", border: "1px solid #cbd5e1", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)", fontWeight: "bold", fontFamily: "Sarabun" }}
                      formatter={(v) => [`${formatNumber(v)} บาท`, "ค่าน้ำมัน"]}
                    />
                    <Bar dataKey="cost" radius={[4, 4, 0, 0]} maxBarSize={50}>
                      {fuelChart.map((_, i) => <Cell key={i} fill="#003366" />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[350px] flex flex-col items-center justify-center text-slate-400">
                <div className="p-4 rounded-full bg-slate-50 mb-3 border border-slate-200"><Search className="size-8 text-slate-300" /></div>
                <p className="font-bold">ไม่พบข้อมูลในช่วงเวลาที่เลือก</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Table ── */}
        <Card className="border border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white print:shadow-none print:border-none print:rounded-none">
          <CardHeader className="border-b border-slate-200 bg-slate-50 p-5 print:p-0 print:border-none print:bg-white print:mt-6 flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-bold text-[#003366] flex items-center gap-2">
              <Milestone className="size-5 text-[#003366] print:hidden" /> รายละเอียดการเดินทาง (สมุดบันทึกการใช้รถ)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 bg-white print:mt-2">
            <div className="overflow-x-auto print:overflow-visible">
              <Table className="print:border-collapse print:border print:border-slate-800">
                <TableHeader className="bg-slate-100 print:bg-slate-100">
                  <TableRow className="border-b border-slate-200 print:border-slate-800">
                    <TableHead className="pl-6 py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest print:text-black print:border-r print:border-slate-800 print:p-3">วันที่</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-center print:text-black print:border-r print:border-slate-800 print:p-3">ทะเบียนรถ</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-center print:text-black print:border-r print:border-slate-800 print:p-3">เลขไมล์เริ่ม</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-center print:text-black print:border-r print:border-slate-800 print:p-3">เลขไมล์สิ้นสุด</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-right print:text-black print:border-r print:border-slate-800 print:p-3">ระยะทาง (กม.)</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-right print:text-black print:border-r print:border-slate-800 print:p-3">น้ำมัน (ลิตร)</TableHead>
                    <TableHead className="pr-6 py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-right print:text-black print:p-3">ค่าใช้จ่าย (บาท)</TableHead>
                    <TableHead className="pr-6 py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest text-center print:hidden w-[100px]">จัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-16 text-slate-500">
                        <Loader2 className="size-6 animate-spin mx-auto mb-2 text-[#003366]" />
                        <p className="font-medium">กำลังโหลดข้อมูล...</p>
                      </TableCell>
                    </TableRow>
                  ) : paginatedLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-16 text-slate-400 font-medium">ไม่พบข้อมูลการเดินทาง</TableCell>
                    </TableRow>
                  ) : (
                    paginatedLogs.map((log) => {
                      const v = initialVehicles.find((x) => String(x.id) === String(log.vehicle_id))
                      const dStart = formatDateThai(log.start_date);
                      const dEnd = formatDateThai(log.end_date);
                      const dateDisplay = (dStart !== dEnd && dEnd !== "-") ? `${dStart} - ${dEnd}` : dStart;

                      // 🌟 แก้ไขตรงลิงก์ "ดูเอกสาร" 🌟
                      // ถ้ารันบน Subfolder ให้ใช้ window.assetUrl หรือใช้ route() หากตั้งชื่อไว้
                      const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
                      const linkUrl = assetUrl ? `${assetUrl}/history?search=REQ-${String(log.booking_id).padStart(4, '0')}` : `/history?search=REQ-${String(log.booking_id).padStart(4, '0')}`;

                      return (
                        <TableRow key={log.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200 print:border-slate-800 text-black">
                          <TableCell className="pl-6 font-bold text-sm py-4 print:p-3 print:border-r print:border-slate-800">{dateDisplay}</TableCell>
                          <TableCell className="text-center print:p-3 print:border-r print:border-slate-800">
                            <Badge variant="outline" className="font-bold bg-slate-50 text-slate-700 border-slate-200 px-3 py-1 print:border-none print:p-0 shadow-sm text-sm">{getVehiclePlate(v)}</Badge>
                          </TableCell>
                          <TableCell className="text-center font-mono font-bold text-slate-500 text-sm print:p-3 print:border-r print:border-slate-800 print:text-black">{formatNumber(log.start_mileage || 0)}</TableCell>
                          <TableCell className="text-center font-mono font-bold text-slate-500 text-sm print:p-3 print:border-r print:border-slate-800 print:text-black">{formatNumber(log.end_mileage   || 0)}</TableCell>
                          <TableCell className="text-right font-bold text-[#003366] text-sm print:p-3 print:border-r print:border-slate-800">{formatNumber(log.distance)}</TableCell>
                          <TableCell className="text-right font-bold text-emerald-600 text-sm print:p-3 print:border-r print:border-slate-800 print:text-black">{formatNumber(log.fuel_liter)}</TableCell>
                          <TableCell className="text-right font-bold text-orange-600 text-sm print:p-3 print:text-black">{formatNumber(log.fuel_cost)}</TableCell>
                          
                          <TableCell className="pr-6 text-center print:hidden">
                            {log.booking_id ? (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                asChild
                                className="h-8 border-slate-300 text-slate-600 hover:text-[#003366] hover:bg-blue-50 shadow-sm px-3"
                              >
                                {/* 🌟 เรียกใช้ linkUrl ที่ผ่านการครอบตัวแปรแล้ว 🌟 */}
                                <a href={linkUrl}>
                                  ดูเอกสาร <ExternalLink className="size-3.5 ml-1.5" />
                                </a>
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400 font-medium">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* 📌 วิดเจ็ต Pagination สำหรับตาราง */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 bg-white border-t border-slate-200 print:hidden">
                <span className="text-sm text-slate-600 font-medium">
                  แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, aggregatedLogs.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{aggregatedLogs.length}</span> รายการ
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

          </CardContent>
        </Card>

      </div>

      {/* ── HIDDEN PDF TEMPLATE ── */}
      <div ref={pdfContentRef} style={{ display: "none" }}>
        <div style={{
          fontFamily: "'Sarabun', 'TH Sarabun New', 'Noto Sans Thai', sans-serif",
          width: "1050px",         
          backgroundColor: "#ffffff",
          color: "#000000",
          padding: "60px 72px",   
          boxSizing: "border-box",
        }}>

          <div style={{ textAlign: "center", marginBottom: "6px", lineHeight: "1.5" }}>
            <div style={{ fontSize: "18px", fontWeight: "700", color: "#000000" }}>
              รายงานสรุปการใช้ยานพาหนะส่วนกลาง
            </div>
            <div style={{ fontSize: "15px", color: "#000000", marginTop: "4px" }}>
              ประจำช่วง {formatDateThai(startDate)} ถึง {formatDateThai(endDate)}
            </div>
            {selectedVehicle !== "all" && (
              <div style={{ fontSize: "14px", color: "#000000", marginTop: "4px" }}>
                ยานพาหนะ: {vehicleLabel}
              </div>
            )}
          </div>

          <div style={{ borderTop: "2px solid #000000", borderBottom: "1px solid #000000", margin: "14px 0 0", height: "4px" }} />

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px", marginBottom: "24px" }}>
            <div style={{ fontSize: "13px", color: "#000000", textAlign: "right", lineHeight: 1.8 }}>
              <div>วันที่พิมพ์ : {formatDateThai(todayStr)}</div>
              <div>จำนวนเที่ยวรถ : {formatNumber(aggregatedLogs.length)} เที่ยว</div>
            </div>
          </div>

          <div style={{ marginBottom: "28px" }}>
            <div style={{
              fontSize: "14px", fontWeight: "700", color: "#000000",
              borderLeft: "4px solid #000000", paddingLeft: "10px",
              marginBottom: "12px", lineHeight: "1.4"
            }}>
              ๑. สรุปภาพรวม
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
              <tbody>
                <tr>
                  {[
                    { label: "ระยะทางรวมทั้งหมด",    value: formatNumber(totalDistance),        unit: "กิโลเมตร" },
                    { label: "ปริมาณน้ำมันที่ใช้",   value: formatNumber(totalFuelLiters),       unit: "ลิตร"     },
                    { label: "ค่าใช้จ่ายน้ำมันรวม",  value: formatNumber(totalFuelCost),         unit: "บาท"      },
                    { label: "จำนวนเที่ยวการเดินทาง", value: formatNumber(aggregatedLogs.length),  unit: "เที่ยว"   },
                  ].map((item, i) => (
                    <td key={i} style={{
                      border: "1px solid #000000",
                      padding: "12px 14px", 
                      width: "25%",
                      verticalAlign: "middle",
                      lineHeight: "1.4" 
                    }}>
                      <div style={{ fontSize: "12px", color: "#444444", marginBottom: "4px" }}>{item.label}</div>
                      <div style={{ fontSize: "18px", fontWeight: "700", color: "#000000" }}>
                        {item.value}
                        <span style={{ fontSize: "13px", fontWeight: "400", marginLeft: "4px" }}>{item.unit}</span>
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <div style={{
              fontSize: "14px", fontWeight: "700", color: "#000000",
              borderLeft: "4px solid #000000", paddingLeft: "10px",
              marginBottom: "12px", lineHeight: "1.4"
            }}>
              ๒. รายละเอียดการเดินทาง
            </div>

            <table style={{ width: "100%", tableLayout: "fixed", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ backgroundColor: "#1a1a1a" }}>
                  {[
                    { label: "ลำดับ",          align: "center", w: "6%"  },
                    { label: "วันที่",          align: "center", w: "12%" },
                    { label: "ทะเบียนรถ",       align: "center", w: "12%" },
                    { label: "เลขไมล์เริ่มต้น", align: "right",  w: "12%" },
                    { label: "เลขไมล์สิ้นสุด",  align: "right",  w: "12%" },
                    { label: "ระยะทาง (กม.)",  align: "right",  w: "12%" },
                    { label: "น้ำมัน (ลิตร)",   align: "right",  w: "10%" },
                    { label: "ค่าน้ำมัน (บาท)", align: "right",  w: "12%" },
                    { label: "หมายเหตุ",         align: "center", w: "12%" },
                  ].map((col, i) => (
                    <th key={i} style={{
                      border: "1px solid #000000",
                      padding: "16px 8px", 
                      color: "#ffffff",
                      fontWeight: "700",
                      fontSize: "13px",
                      textAlign: col.align,
                      width: col.w,
                      whiteSpace: "normal", 
                      lineHeight: "1.2", 
                    }}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {aggregatedLogs.map((log, idx) => {
                  const v = initialVehicles.find((x) => String(x.id) === String(log.vehicle_id))
                  const isEven = idx % 2 === 0
                  const tdBase = {
                    border: "1px solid #000000",
                    padding: "12px 8px", 
                    color: "#000000",
                    backgroundColor: isEven ? "#ffffff" : "#f5f5f5",
                    fontSize: "13px",
                    wordBreak: "break-word",
                    lineHeight: "1.2",
                  }
                  const dStart = formatDateThai(log.start_date);
                  const dEnd = formatDateThai(log.end_date);
                  const dateDisplay = (dStart !== dEnd && dEnd !== "-") ? `${dStart} - ${dEnd}` : dStart;

                  return (
                    <tr key={log.id}>
                      <td style={{ ...tdBase, textAlign: "center" }}>{idx + 1}</td>
                      <td style={{ ...tdBase, textAlign: "center" }}>{dateDisplay}</td>
                      <td style={{ ...tdBase, textAlign: "center", fontWeight: "700" }}>{getVehiclePlate(v)}</td>
                      <td style={{ ...tdBase, textAlign: "right" }}>{formatNumber(log.start_mileage || 0)}</td>
                      <td style={{ ...tdBase, textAlign: "right" }}>{formatNumber(log.end_mileage   || 0)}</td>
                      <td style={{ ...tdBase, textAlign: "right", fontWeight: "700" }}>{formatNumber(log.distance)}</td>
                      <td style={{ ...tdBase, textAlign: "right" }}>{formatNumber(log.fuel_liter)}</td>
                      <td style={{ ...tdBase, textAlign: "right", fontWeight: "700" }}>{formatNumber(log.fuel_cost)}</td>
                      <td style={{ ...tdBase, textAlign: "center" }}></td>
                    </tr>
                  )
                })}

                <tr style={{ backgroundColor: "#e8e8e8" }}>
                  <td colSpan={5} style={{ border: "1px solid #000000", padding: "12px 8px", textAlign: "center", fontWeight: "700", fontSize: "13px", color: "#000000", lineHeight: "1.2" }}>
                    รวมทั้งหมด
                  </td>
                  <td style={{ border: "1px solid #000000", padding: "12px 8px", textAlign: "right", fontWeight: "700", fontSize: "14px", color: "#000000", lineHeight: "1.2" }}>
                    {formatNumber(totalDistance)}
                  </td>
                  <td style={{ border: "1px solid #000000", padding: "12px 8px", textAlign: "right", fontWeight: "700", fontSize: "14px", color: "#000000", lineHeight: "1.2" }}>
                    {formatNumber(totalFuelLiters)}
                  </td>
                  <td style={{ border: "1px solid #000000", padding: "12px 8px", textAlign: "right", fontWeight: "700", fontSize: "14px", color: "#000000", lineHeight: "1.2" }}>
                    {formatNumber(totalFuelCost)}
                  </td>
                  <td style={{ border: "1px solid #000000" }} />
                </tr>
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "50px", gap: "0" }}>
            <div style={{ width: "280px", textAlign: "center", fontSize: "14px", color: "#000000", lineHeight: "1.5" }}>
              <div style={{ marginBottom: "50px" }}>ผู้จัดทำรายงาน</div>
              <div style={{ borderTop: "1px solid #000000", paddingTop: "8px" }}>
                <div>( ........................................... )</div>
                <div style={{ marginTop: "6px" }}>ตำแหน่ง .....................................</div>
                <div style={{ marginTop: "6px" }}>วันที่ {formatDateThai(todayStr)}</div>
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid #888888", marginTop: "36px", paddingTop: "10px" }}>
            <div style={{ fontSize: "11px", color: "#555555", lineHeight: "1.4" }}>
              * เอกสารนี้ออกโดยระบบบริหารจัดการยานพาหนะส่วนกลาง &nbsp;|&nbsp; พิมพ์เมื่อ {formatDateThai(todayStr)} &nbsp;|&nbsp; ข้อมูลตั้งแต่ {formatDateThai(startDate)} – {formatDateThai(endDate)}
            </div>
          </div>

        </div>
      </div>

    </div>
  )
}

ReportsPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative print:bg-white print:text-black">
      <AppSidebar className="print:hidden" />
      {page}
    </div>
  </SidebarProvider>
);