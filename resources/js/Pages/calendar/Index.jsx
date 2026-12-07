import React, { useState, useEffect, useMemo, useCallback } from "react"
import { router } from '@inertiajs/react'
import { cn } from "@/lib/utils"
import { 
  Calendar as CalendarIcon, ChevronLeft, ChevronRight, 
  Car, MapPin, Clock, RefreshCw, Loader2, Info, Filter,
  ShieldCheck, AlertTriangle
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header" 
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

const STATUS_CONFIG = {
  pending_review: { label: "รอตรวจสอบ", color: "bg-orange-100 text-orange-700 border-orange-200", dot: "bg-orange-500" },
  pending_approval: { label: "รอพิจารณา", color: "bg-yellow-100 text-yellow-700 border-yellow-200", dot: "bg-yellow-500" },
  approved: { label: "อนุมัติ", color: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  rejected: { label: "ไม่อนุมัติ", color: "bg-rose-100 text-rose-700 border-rose-200", dot: "bg-rose-500" },
  in_progress: { label: "กำลังเดินทาง", color: "bg-blue-100 text-blue-700 border-blue-200", dot: "bg-blue-500" },
  interrupted: { label: "รถเสีย/ฉุกเฉิน", color: "bg-rose-100 text-rose-700 border-rose-200 animate-pulse", dot: "bg-rose-500" },
  completed: { label: "เสร็จสิ้น", color: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-500" }
}

// ฟังก์ชันสำหรับแก้อาการแครช กรณีข้อมูลที่ส่งมาเป็น Paginate หรือ Object
const getSafeArray = (data) => Array.isArray(data) ? data : (data?.data || []);

export default function CalendarPage({ auth, initialBookings = [], initialVehicles = [] }) {
  const [currentDate, setCurrentDate] = useState(new Date())
  
  const [bookings, setBookings] = useState(getSafeArray(initialBookings))
  const [vehicles, setVehicles] = useState(getSafeArray(initialVehicles))
  
  const [selectedVehicle, setSelectedVehicle] = useState("all")
  const [isLoading, setIsLoading] = useState(false)
  const [selectedDayBookings, setSelectedDayBookings] = useState([])
  const [activeDayStr, setActiveDayStr] = useState(new Date().toISOString().slice(0, 10))

  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth()

  const loadCalendarData = useCallback(() => {
    setIsLoading(true);
    router.get(route('calendar'), {}, {
      only: ['initialBookings', 'initialVehicles'],
      preserveState: true, 
      preserveScroll: true, 
      onFinish: () => setIsLoading(false)
    });
  }, []);

  useEffect(() => {
    setBookings(getSafeArray(initialBookings));
    setVehicles(getSafeArray(initialVehicles));
  }, [initialBookings, initialVehicles]);

  const filteredBookings = useMemo(() => {
    const safeBookings = Array.isArray(bookings) ? bookings : []; 
    return safeBookings.filter(b => {
      // 🌟 ซ่อนคำขอที่ถูกปฏิเสธ (rejected) และรถเสียฉุกเฉิน (interrupted) ไม่ให้แสดงในปฏิทิน 🌟
      if (b?.status === "rejected" || b?.status === "interrupted") return false; 
      
      if (selectedVehicle !== "all" && String(b?.vehicle_id) !== String(selectedVehicle)) return false;
      return true;
    })
  }, [bookings, selectedVehicle])

  const updateActiveDayList = useCallback((dateStr, currentFilteredBookings) => {
    const dayJobs = currentFilteredBookings.filter(b => dateStr >= b?.start_date && dateStr <= b?.end_date);
    setSelectedDayBookings(dayJobs);
  }, []);

  useEffect(() => {
    updateActiveDayList(activeDayStr, filteredBookings);
  }, [activeDayStr, filteredBookings, updateActiveDayList]);

  const calendarGrid = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay()
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate()
    const grid = []
    
    for (let i = 0; i < firstDayOfMonth; i++) {
      grid.push({ isCurrentMonth: false, dateStr: null, dayNum: "" })
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      grid.push({ isCurrentMonth: true, dateStr, dayNum: day })
    }
    return grid
  }, [currentYear, currentMonth])

  const getBookingsForDate = (dateStr) => {
    if (!dateStr) return []
    return filteredBookings.filter(b => dateStr >= b?.start_date && dateStr <= b?.end_date)
  }

  const handleDayClick = (dateStr) => {
    if (!dateStr) return
    setActiveDayStr(dateStr)
  }

  const handlePrevMonth = () => setCurrentDate(new Date(currentYear, currentMonth - 1, 1))
  const handleNextMonth = () => setCurrentDate(new Date(currentYear, currentMonth + 1, 1))

  const monthNameThai = currentDate.toLocaleDateString("th-TH", { month: "long", year: "numeric" })

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="ปฏิทินตารางใช้รถยนต์ส่วนกลาง" />
      </div>

      <div className="p-4 md:p-8 relative z-10 overflow-y-auto h-full">
        
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6">
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <div className="bg-slate-100 p-2 rounded-lg text-slate-500"><Filter className="size-4" /></div>
            <div className="w-full sm:w-64">
              <Select value={selectedVehicle} onValueChange={setSelectedVehicle}>
                <SelectTrigger className="h-11 rounded-lg font-bold text-slate-700 bg-white border-slate-300 focus:ring-[#003366]">
                  <SelectValue placeholder="กรองตามทะเบียนรถ" />
                </SelectTrigger>
                <SelectContent className="font-sarabun text-black bg-white border-slate-200">
                  <SelectItem value="all">แสดงตารางรถทุกคันในระบบ</SelectItem>
                  {vehicles.map(v => (
                    <SelectItem key={v?.id} value={String(v?.id)}>
                      {v?.license_plate} {v?.brand ? `(${v.brand})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" size="icon" onClick={loadCalendarData} disabled={isLoading} className="h-11 w-11 rounded-lg bg-white shrink-0 border-slate-300 hover:text-[#003366] hover:bg-slate-50 transition-colors">
              <RefreshCw className={cn("size-4", isLoading && "animate-spin")} />
            </Button>
          </div>

          <div className="flex items-center gap-4 self-center lg:self-auto bg-slate-50 p-1 rounded-lg border border-slate-200">
            <Button variant="ghost" size="icon" onClick={handlePrevMonth} className="h-9 w-9 rounded-md hover:bg-white border border-transparent hover:border-slate-200 transition-all text-[#003366]">
              <ChevronLeft className="size-5" />
            </Button>
            <h2 className="text-lg font-extrabold text-[#003366] min-w-[160px] text-center">{monthNameThai}</h2>
            <Button variant="ghost" size="icon" onClick={handleNextMonth} className="h-9 w-9 rounded-md hover:bg-white border border-transparent hover:border-slate-200 transition-all text-[#003366]">
              <ChevronRight className="size-5" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          
          <Card className="border border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white xl:col-span-3">
            <CardContent className="p-4 md:p-6">
              <div className="grid grid-cols-7 text-center font-bold text-[11px] md:text-sm text-[#003366] uppercase tracking-widest mb-4 pb-3 border-b border-slate-200">
                <div className="text-rose-600">อา.</div>
                <div>จ.</div>
                <div>อ.</div>
                <div>พ.</div>
                <div>พฤ.</div>
                <div>ศ.</div>
                <div className="text-sky-600">ส.</div>
              </div>

              <div className="grid grid-cols-7 gap-2 md:gap-3">
                {calendarGrid.map((cell, idx) => {
                  const dayBookings = getBookingsForDate(cell.dateStr)
                  const isToday = cell.dateStr === new Date().toISOString().slice(0, 10)
                  const isSelected = cell.dateStr === activeDayStr

                  return (
                    <div
                      key={`day-${idx}`}
                      onClick={() => cell.dateStr && handleDayClick(cell.dateStr)}
                      className={cn(
                        "min-h-[90px] md:min-h-[120px] p-2 rounded-xl border transition-all flex flex-col group relative",
                        cell.isCurrentMonth 
                          ? "bg-white border-slate-200 cursor-pointer hover:border-[#003366]/50 hover:shadow-sm" 
                          : "bg-slate-50/50 border-transparent pointer-events-none text-slate-300",
                        isToday && "bg-blue-50/50 border-blue-200 ring-1 ring-blue-500/20",
                        isSelected && "border-[#003366] bg-blue-50 ring-1 ring-[#003366]/20 shadow-inner"
                      )}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className={cn(
                          "text-xs md:text-sm font-bold size-6 md:size-8 flex items-center justify-center rounded-lg transition-colors",
                          cell.isCurrentMonth ? "text-slate-700" : "text-slate-300",
                          isToday && "bg-[#003366] text-white shadow-md shadow-blue-200"
                        )}>
                          {cell.dayNum}
                        </span>
                        {dayBookings.length > 0 && cell.isCurrentMonth && (
                          <span className="hidden sm:inline-flex text-[10px] font-extrabold text-[#003366] bg-blue-100 px-2 py-0.5 rounded-md border border-blue-200">
                            {dayBookings.length}
                          </span>
                        )}
                      </div>

                      <div className="hidden md:flex flex-col gap-1.5 mt-1 overflow-hidden">
                        {cell.isCurrentMonth && dayBookings.slice(0, 2).map((b) => (
                          <div 
                            key={`job-${b?.id}`} 
                            className={cn(
                              "text-[10px] font-bold px-2 py-1 rounded-md truncate border flex items-center gap-1.5",
                              STATUS_CONFIG[b?.status]?.color || "bg-slate-100 text-slate-500 border-slate-200"
                            )}
                          >
                            <div className={cn("size-1.5 rounded-full shrink-0", STATUS_CONFIG[b?.status]?.dot)} />
                            {b?.vehicles?.license_plate || "รอจัดสรรรถ"}
                          </div>
                        ))}
                        {dayBookings.length > 2 && (
                          <p className="text-[10px] text-slate-500 text-center font-bold font-mono mt-0.5 bg-slate-50 rounded-md py-0.5 border border-slate-100">
                            +{dayBookings.length - 2} เพิ่มเติม
                          </p>
                        )}
                      </div>
                      
                      <div className="md:hidden flex justify-center gap-1 mt-auto">
                        {cell.isCurrentMonth && dayBookings.slice(0, 4).map((b) => (
                          <div key={`dot-${b?.id}`} className={cn("size-1.5 rounded-full", STATUS_CONFIG[b?.status]?.dot)} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white xl:col-span-1 flex flex-col h-max xl:h-full">
            <div className="bg-slate-50 border-b border-slate-200 p-5">
              <h3 className="text-base font-extrabold text-[#003366] flex items-center gap-2">
                <Info className="size-4 text-[#003366]" /> รายการเดินรถ
              </h3>
              <p className="font-bold text-slate-600 mt-1 flex items-center gap-2 text-sm">
                <CalendarIcon className="size-3.5" />
                {formatDateThai(activeDayStr)}
              </p>
            </div>
            
            <CardContent className="p-4 flex-1 overflow-y-auto max-h-[400px] xl:max-h-none space-y-3 custom-scrollbar bg-[#f4f6f8]/50">
              {isLoading ? (
                <div className="py-20 text-center text-slate-500">
                  <Loader2 className="animate-spin mx-auto mb-2 text-[#003366]" />
                  กำลังดึงข้อมูล...
                </div>
              ) : selectedDayBookings.length === 0 ? (
                <div className="py-24 text-center text-slate-400 animate-in fade-in duration-500">
                  <div className="bg-white p-4 rounded-full w-fit mx-auto mb-4 border border-slate-200 shadow-sm">
                    <Car className="size-10 text-slate-300" />
                  </div>
                  <p className="font-bold text-sm text-slate-500">รถว่างพร้อมใช้งาน</p>
                  <p className="text-xs mt-1">ยังไม่มีการทำรายการในวันนี้</p>
                </div>
              ) : (
                selectedDayBookings.map((b) => (
                  <div 
                    key={`detail-${b?.id}`} 
                    className="p-4 rounded-xl border border-slate-200 bg-white hover:border-[#003366]/40 hover:shadow-sm transition-all group animate-in slide-in-from-right-4 duration-300"
                  >
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <p className="font-extrabold text-[#003366] text-sm truncate">{b?.user_name}</p>
                      <Badge variant="outline" className={cn("text-[9px] px-2 py-0.5 rounded-md font-bold shrink-0", STATUS_CONFIG[b?.status]?.color)}>
                        {STATUS_CONFIG[b?.status]?.label}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 text-xs text-slate-600 font-medium">
                        <MapPin className="size-3.5 text-slate-400" />
                        <span className="truncate"><b>ปลายทาง:</b> {b?.destination}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-slate-600 font-medium">
                        <Car className="size-3.5 text-[#003366]" />
                        <span><b>รถที่ใช้:</b> <span className="font-bold text-[#003366] font-mono">{b?.vehicles?.license_plate || "รอการจัดสรร"}</span></span>
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-slate-600 font-medium">
                        <Clock className="size-3.5 text-slate-400" />
                        <span><b>เวลา:</b> {b?.start_time?.slice(0,5)} - {b?.end_time?.slice(0,5)} น.</span>
                      </div>
                    </div>
                    
                    {b?.start_date !== b?.end_date && (
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center gap-2 text-[10px] font-bold text-amber-600 bg-amber-50 p-2 rounded-md">
                        <AlertTriangle className="size-3 shrink-0" />
                        เดินทางหลายวัน ({formatDateThaiShort(b?.start_date)} - {formatDateThaiShort(b?.end_date)})
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  )
}

function formatDateThai(dateString) {
  if (!dateString) return "-"
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  return date.toLocaleDateString("th-TH", {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

function formatDateThaiShort(dateString) {
  if (!dateString) return "-"
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  return date.toLocaleDateString("th-TH", {
    day: '2-digit',
    month: 'short'
  })
}

CalendarPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);