import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { router } from '@inertiajs/react'
import { 
  Search, FileImage, MapPin, Camera, Play, 
  Square, CheckCircle2, AlertCircle, Loader2,
  Calendar as CalendarIcon, Clock, Fuel, Save, ChevronRight, Navigation,
  Car, UserCheck, RefreshCw, Lock, Receipt, Eye, Plus, X
} from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { cn } from "@/lib/utils" 
import Swal from "sweetalert2" 

// 🌟 Failsafe: สำหรับวันที่ 🌟
function formatThaiDate(dateStr) {
  if (!dateStr) return "-";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
  } catch(e) { return String(dateStr); }
}

function formatTime(time) {
  if (!time) return "--:--"
  return time.slice(0, 5)
}

// 🌟 Failsafe: สำหรับรูปภาพ 🌟
const getImageUrl = (url) => {
  if (!url) return null;
  if (typeof url !== 'string') {
    try {
      if (url instanceof File || url instanceof Blob) return URL.createObjectURL(url);
    } catch(e) { return null; }
    return null;
  }
  if (url.startsWith('data:image')) return url;
  if (url.startsWith('http')) return url;
  
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
}

function FileUploadButton({ label, onUpload, url, icon = <Camera className="size-4" />, loading = false }) {
  const displayUrl = getImageUrl(url); 
  const [internalLoading, setInternalLoading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFileChange = (e) => {
    if (e.target.files?.[0]) {
      const file = e.target.files[0];
      setInternalLoading(true);
      setProgress(0);

      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      const reader = new FileReader();
      reader.onloadend = () => {
        clearInterval(interval);
        setProgress(100);
        
        setTimeout(() => {
          onUpload(file, reader.result);
          setInternalLoading(false);
        }, 300);
      };
      reader.readAsDataURL(file);
    }
  };

  const isUploading = loading || internalLoading;

  return (
    <div className="space-y-2">
      <Button
        variant={url ? "outline" : "secondary"}
        className={`w-full gap-2 h-10 rounded-md border-dashed transition-all font-semibold relative overflow-hidden ${
          url ? "border-emerald-500 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-300"
        }`}
        asChild
        disabled={isUploading}
      >
        <label className="cursor-pointer">
          {isUploading && (
            <div 
              className="absolute left-0 top-0 bottom-0 bg-blue-100/50 transition-all duration-200" 
              style={{ width: `${progress}%` }}
            />
          )}
          
          <div className="flex items-center gap-2 relative z-10">
            {isUploading ? <Loader2 className="size-4 animate-spin text-blue-600" /> : (url ? <CheckCircle2 className="size-4" /> : icon)}
            <span className="text-sm">
               {isUploading ? `กำลังอัปโหลด... ${progress}%` : (url ? "แนบไฟล์สำเร็จ (คลิกเพื่อเปลี่ยน)" : label)}
            </span>
          </div>
          
          <input
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleFileChange}
          />
        </label>
      </Button>
      {displayUrl && !isUploading && (
        <div className="relative group rounded-md overflow-hidden border border-slate-300 aspect-video shadow-sm bg-slate-100 flex items-center justify-center animate-in fade-in zoom-in duration-300">
          <img src={displayUrl} className="w-full h-full object-contain mix-blend-multiply" alt="Preview" />
          <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
            <p className="text-white text-xs font-bold flex items-center gap-1">
              <Camera className="size-3"/> คลิกเพื่อเปลี่ยนรูป
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

function FuelPopupForm({ tripDates, onSaveFuel }) {
  const [isOpen, setIsOpen] = useState(false)
  const [logDate, setLogDate] = useState("")
  const [fuelLiter, setFuelLiter] = useState("")
  const [fuelCost, setFuelCost] = useState("")
  const [receiptUrl, setReceiptUrl] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setLogDate(tripDates[0] || "");
      setFuelLiter("");
      setFuelCost("");
      setReceiptUrl(null);
    }
  }, [isOpen, tripDates])

  const handleSave = () => {
    if (!logDate || !fuelLiter || !fuelCost || !receiptUrl) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบถ้วน', text: 'กรุณาระบุวันที่ ปริมาณ ยอดชำระ และแนบใบเสร็จให้ครบถ้วน' })
      return
    }
    onSaveFuel({ log_date: logDate, fuel_liter: fuelLiter, fuel_cost: fuelCost, receipt_image: receiptUrl })
    setIsOpen(false)
    Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ', text: 'บันทึกข้อมูลการเติมน้ำมันลงระบบเรียบร้อย', timer: 1500, showConfirmButton: false })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 border-slate-300 font-semibold h-9 rounded-md shadow-sm">
          <Plus className="mr-1.5 size-4" /> บันทึกค่าใช้จ่ายน้ำมัน
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-xl p-0 overflow-hidden border border-slate-200 font-sarabun bg-white text-slate-900 shadow-xl">
        <DialogHeader className="bg-slate-100 border-b border-slate-200 p-4">
          <DialogTitle className="text-lg font-bold flex items-center gap-2 text-[#003366]">
            <Fuel className="size-5" /> บันทึกการเติมน้ำมันเชื้อเพลิง
          </DialogTitle>
          <DialogDescription className="text-slate-500 font-medium">โปรดระบุวันที่ รายละเอียด และแนบหลักฐาน</DialogDescription>
        </DialogHeader>
        
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">วันที่เติมน้ำมัน <span className="text-rose-500">*</span></Label>
            <Select value={logDate} onValueChange={setLogDate}>
              <SelectTrigger className="h-10 rounded-md border-slate-300 font-bold text-[#003366] bg-white">
                <SelectValue placeholder="เลือกวันที่เติมน้ำมัน" />
              </SelectTrigger>
              <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                {tripDates.map(date => (
                  <SelectItem key={date} value={date}>{formatThaiDate(date)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-600">ปริมาณ (ลิตร) <span className="text-rose-500">*</span></Label>
              <Input type="number" placeholder="0.00" value={fuelLiter} onChange={e => setFuelLiter(e.target.value)} className="h-10 rounded-md border-slate-300 bg-white" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-slate-600">ยอดชำระ (บาท) <span className="text-rose-500">*</span></Label>
              <Input type="number" placeholder="0.00" value={fuelCost} onChange={e => setFuelCost(e.target.value)} className="h-10 rounded-md border-slate-300 font-bold text-[#003366] bg-white" />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">หลักฐานใบเสร็จ <span className="text-rose-500">*</span></Label>
            <FileUploadButton
              label="แนบรูปภาพใบเสร็จ"
              icon={<Receipt className="size-4" />}
              url={receiptUrl}
              onUpload={(file, url) => setReceiptUrl(url)}
            />
          </div>

          <Button className="w-full h-10 rounded-md font-bold bg-[#003366] hover:bg-blue-800 text-white mt-2 shadow-sm transition-transform hover:scale-[1.02]" onClick={handleSave}>
            <Save className="size-4 mr-2" /> บันทึกข้อมูล
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DriverTodayJobs({ bookings, startTrip, isLoading, onRefresh }) {
  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="px-1 pt-1 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#003366] flex items-center gap-2">
            <CalendarIcon className="size-5" /> รายการภารกิจที่ได้รับมอบหมาย
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">รายการเดินทางที่ได้รับการอนุมัติและรอการดำเนินการจากพนักงานขับรถ</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading} className="h-9 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 shadow-sm">
          <RefreshCw className={cn("size-4 mr-2", isLoading && "animate-spin")} /> โหลดข้อมูลใหม่
        </Button>
      </div>

      {isLoading ? (
        <Card className="border border-slate-200 bg-white shadow-sm rounded-md h-56 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="size-7 animate-spin text-[#003366] mb-3" />
          <p className="font-semibold text-sm">กำลังโหลดข้อมูลระบบ...</p>
        </Card>
      ) : bookings.length === 0 ? (
        <Card className="border border-slate-200 bg-white shadow-sm rounded-md">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="bg-slate-50 rounded-full p-4 mb-4 border border-slate-200"><CheckCircle2 className="size-8 text-slate-400" /></div>
            <p className="text-slate-700 font-bold text-lg">ไม่มีภารกิจค้างดำเนินการ</p>
            <p className="text-slate-500 text-sm mt-1">ขณะนี้ยังไม่มีรายการขอใช้รถที่รอการดำเนินการจากคุณ</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const isStarted = booking.status === 'in_progress' || booking.status === 'started' || (booking.logbooks && booking.logbooks.length > 0);

            return (
              <Card key={booking.id} className={cn("overflow-hidden border bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow", isStarted ? "border-blue-300" : "border-slate-200")}>
                <CardHeader className={cn("pb-3 border-b px-5 pt-4", isStarted ? "bg-blue-50/50 border-blue-100" : "bg-slate-50 border-slate-200")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <CardTitle className="text-base font-bold text-slate-800 leading-tight line-clamp-1" title={booking.user_name}>{booking.user_name}</CardTitle>
                      <CardDescription className="font-medium text-[#003366] text-xs line-clamp-1" title={booking.department}>{booking.department}</CardDescription>
                    </div>
                    <Badge className={cn("font-bold shadow-sm rounded px-2.5 py-0.5 text-[11px] shrink-0 border",
                      isStarted 
                        ? "bg-blue-100 text-blue-700 border-blue-200" 
                        : "bg-emerald-100 text-emerald-700 border-emerald-200"
                    )}>
                      {isStarted ? "กำลังเดินทาง" : "อนุมัติเรียบร้อย"}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-5 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-slate-100 border border-slate-200 p-2 rounded-md shrink-0"><Navigation className="size-4 text-slate-600" /></div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none mb-1">สถานที่ปลายทาง</p>
                      <p className="font-bold text-slate-900 text-sm line-clamp-1" title={booking.destination}>{booking.destination}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">วันเริ่มเดินทาง</p>
                      <p className="font-bold text-slate-900 text-sm">{formatThaiDate(booking.start_date)}</p>
                      <p className="flex items-center gap-1 text-xs font-semibold text-[#003366] mt-0.5"><Clock className="size-3" /> {formatTime(booking.start_time)}</p>
                    </div>
                    <div className="bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">วันสิ้นสุด</p>
                      <p className="font-bold text-slate-900 text-sm">{formatThaiDate(booking.end_date)}</p>
                      <p className="flex items-center gap-1 text-xs font-semibold text-rose-600 mt-0.5"><Clock className="size-3" /> {formatTime(booking.end_time)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200 mt-1">
                    <div className="text-xs font-medium text-slate-600 space-y-1">
                      <p className="flex items-center gap-1.5"><Car className="size-3.5 text-slate-400"/><span className="font-bold text-slate-900">{booking.vehicles?.license_plate || "ไม่ระบุทะเบียน"}</span></p>
                    </div>
                    <Button 
                      className={cn("rounded-lg px-5 h-9 font-bold shadow-sm text-xs text-white transition-all hover:scale-[1.02]",
                        isStarted ? "bg-blue-600 hover:bg-blue-700" : "bg-[#003366] hover:bg-blue-800"
                      )} 
                      onClick={() => startTrip(booking)}
                    >
                      <Play className="mr-1.5 size-3.5 fill-current" /> 
                      {isStarted ? "ดำเนินการต่อ" : "เริ่มเดินทาง"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

function TripRecordForm({ booking, onRefresh, onBackToToday }) { 
  const [isStarted, setIsStarted] = useState(false)
  
  const [tripLog, setTripLog] = useState({
    start_mileage: "",
    mileage_start_image: null,
    end_mileage: "",
    mileage_end_image: null,
    status: "normal",
    note: "",
    breakdown_image: null
  });

  const [fuelRecords, setFuelRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false) 
  const [uploadProgress, setUploadProgress] = useState(0) 

  const [previewReceipt, setPreviewReceipt] = useState(null)

  const tripDates = useMemo(() => {
    if (!booking) return [];
    let dates = [];
    try {
      let current = new Date(`${String(booking.start_date).substring(0, 10)}T00:00:00`);
      const end = new Date(`${String(booking.end_date || booking.start_date).substring(0, 10)}T00:00:00`);
      while (current <= end) {
        const yyyy = current.getFullYear();
        const mm = String(current.getMonth() + 1).padStart(2, '0');
        const dd = String(current.getDate()).padStart(2, '0');
        dates.push(`${yyyy}-${mm}-${dd}`);
        current.setDate(current.getDate() + 1);
      }
    } catch(e) { dates = [booking.start_date]; }
    return dates;
  }, [booking]);

  useEffect(() => {
    if (!booking) return;

    const safeLogs = Array.isArray(booking.logbooks) ? booking.logbooks : [];
    let tempFuels = [];

    // เดิม: เผื่อโครงสร้างข้อมูลแบบเก่าที่แนบ fuel_cost/fuels มากับ logbook โดยตรง
    safeLogs.forEach(log => {
      if (log?.fuel_cost || log?.receipt_image) {
        tempFuels.push({
          id: log.id || Date.now() + Math.random(),
          log_date: log.log_date,
          fuel_liter: log.fuel_liter,
          fuel_cost: log.fuel_cost,
          receipt_image: log.receipt_image
        });
      }
      if (log?.fuels && Array.isArray(log.fuels)) {
        log.fuels.forEach(f => tempFuels.push({ ...f, id: f.id || Date.now() + Math.random() }));
      }
    });

    // 🌟 เพิ่ม: โหลดรายการน้ำมันที่เคยบันทึกจริงจากตาราง fuel_logs (ผ่าน relation fuelLogs)
    //    เพื่อให้ตอนกด "ดำเนินการต่อ" กับทริปที่เคยบันทึกร่างไว้แล้ว เห็นรายการเดิมครบ
    //    ไม่ต้องกรอกซ้ำ และไม่ทำให้ fuel_records ที่จะส่งกลับไปทับข้อมูลเดิมหายไป
    const persistedFuels = booking?.fuelLogs || booking?.fuel_logs || [];
    if (Array.isArray(persistedFuels)) {
      persistedFuels.forEach(f => {
        if (!tempFuels.find(existing => String(existing.id) === String(f.id))) {
          tempFuels.push({
            id: f.id,
            log_date: f.log_date,
            fuel_liter: f.fuel_liter,
            fuel_cost: f.fuel_cost,
            receipt_image: f.receipt_image
          });
        }
      });
    }

    let firstLog = {};
    for (let i = 0; i < safeLogs.length; i++) {
      if (safeLogs[i]?.start_mileage) { firstLog = safeLogs[i]; break; }
    }

    let lastLog = {};
    for (let i = safeLogs.length - 1; i >= 0; i--) {
      if (safeLogs[i]?.end_mileage) { lastLog = safeLogs[i]; break; }
    }

    const bLog = safeLogs.find(l => l?.status === 'interrupted' || l?.status === 'breakdown') || {};

    setTripLog({
      start_mileage: firstLog.start_mileage || booking.vehicles?.last_mileage || "",
      mileage_start_image: firstLog.mileage_start_image || null,
      end_mileage: lastLog.end_mileage || "",
      mileage_end_image: lastLog.mileage_end_image || null,
      status: bLog.status ? "breakdown" : "normal",
      note: bLog.note || "",
      breakdown_image: bLog.breakdown_image || null
    });

    setFuelRecords(tempFuels);
    setIsStarted(true);
  }, [booking])

  const saveFuelDataOnly = (fuelData) => {
    const newFuel = { id: Date.now(), ...fuelData };
    setFuelRecords([...fuelRecords, newFuel])
  }

  const buildDaysPayload = () => {
    return tripDates.map((date, i) => {
        const isFirst = i === 0;
        const isLast = i === tripDates.length - 1;
        const fuelsForDate = fuelRecords.filter(f => f.log_date === date);

        return {
            date: date,
            start_mileage: isFirst ? tripLog.start_mileage : "",
            end_mileage: isLast ? tripLog.end_mileage : "",
            mileage_start_image: isFirst ? tripLog.mileage_start_image : null,
            mileage_end_image: isLast ? tripLog.mileage_end_image : null,
            status: tripLog.status === 'breakdown' ? 'interrupted' : 'normal',
            note: tripLog.status === 'breakdown' ? tripLog.note : "",
            breakdown_image: tripLog.status === 'breakdown' ? tripLog.breakdown_image : null,
            fuel_liter: fuelsForDate[0]?.fuel_liter || null,
            fuel_cost: fuelsForDate[0]?.fuel_cost || null,
            receipt_image: fuelsForDate[0]?.receipt_image || null,
            fuels: fuelsForDate
        }
    });
  }

  // 🌟 ยกเลิกการบังคับใส่ภาพตอนบันทึกร่างข้อมูล 🌟
  const handlePartialSave = async () => {
    if (tripLog.status === "breakdown") {
      const confirm = await Swal.fire({
        title: 'แจ้งรถเสียและส่งรายงาน?',
        text: 'ระบบจะแจ้งสถานะ "เกิดเหตุขัดข้อง" ให้แอดมินทราบทันที ยืนยันหรือไม่?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ยืนยันและส่งรายงาน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#e11d48'
      });
      if (!confirm.isConfirmed) return;

      if (!tripLog.note?.trim()) {
        Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'กรุณาระบุรายละเอียดเหตุขัดข้อง' });
        return;
      }
    } else {
      if (!tripLog.start_mileage) {
        Swal.fire({ icon: 'warning', title: 'ข้อมูลขาไปไม่ครบ', text: 'กรุณาระบุเลขไมล์ขาไปก่อนบันทึก', confirmButtonColor: '#003366' })
        return
      }
      if (tripLog.end_mileage && Number(tripLog.end_mileage) < Number(tripLog.start_mileage)) {
        Swal.fire({ icon: 'warning', title: 'ข้อมูลไมล์ไม่ถูกต้อง', text: 'เลขไมล์ขากลับ ต้องมากกว่าเลขไมล์ขาไป', confirmButtonColor: '#003366' })
        return
      }
    }

    setLoading(true);
    
    router.post(route('logbook.update', booking.id), {
        _method: 'put', 
        status: tripLog.status === "breakdown" ? 'interrupted' : 'in_progress', 
        days: buildDaysPayload(),
        // 🌟 ส่งรายการน้ำมันทั้งหมดไปด้วย เพราะ backend อ่านจาก fuel_records โดยตรง
        //    (ไม่ได้ประกอบจาก days[].fuels ให้อัตโนมัติ) ถ้าไม่ส่งตรงนี้ ข้อมูลน้ำมันจะไม่ถูกบันทึกลง fuel_logs เลย
        fuel_records: fuelRecords
    }, {
        preserveScroll: true,
        onSuccess: () => {
            setLoading(false);
            Swal.fire({ 
              icon: 'success', 
              title: tripLog.status === "breakdown" ? 'แจ้งรถเสียสำเร็จ' : 'บันทึกข้อมูลเรียบร้อย', 
              timer: 1500, 
              showConfirmButton: false 
            });
            if(tripLog.status === "breakdown") onBackToToday();
            onRefresh(); 
        },
        onError: () => {
            setLoading(false);
            Swal.fire({ title: 'เกิดข้อผิดพลาด', text: 'ไม่สามารถบันทึกข้อมูลได้', icon: 'error' });
        }
    });
  }

  // 🌟 ยกเลิกการบังคับใส่ภาพตอนส่งรายงานจริง 🌟
  const finishTrip = async () => {
    if (!tripLog.start_mileage || !tripLog.end_mileage) {
        Swal.fire({ icon: 'warning', title: 'บันทึกไม่ครบถ้วน', text: 'กรุณาระบุเลขไมล์หน้าปัดขาไปและขากลับให้ครบถ้วนก่อนส่งรายงาน', confirmButtonColor: '#003366' })
        return;
    }

    if (Number(tripLog.end_mileage) < Number(tripLog.start_mileage)) {
        Swal.fire({ icon: 'warning', title: 'ข้อมูลไมล์ไม่ถูกต้อง', text: `เลขไมล์ขากลับต้องไม่น้อยกว่าขาไป โปรดแก้ไข`, confirmButtonColor: '#003366' })
        return;
    }

    if (fuelRecords.length === 0) {
        const choice = await Swal.fire({
            icon: 'warning',
            title: 'ยังไม่ได้บันทึกค่าน้ำมัน',
            html: `ยังไม่มีการบันทึกค่าใช้จ่ายน้ำมันเลยตลอดการเดินทางนี้<br/><br/>
                  หากเลือก <b>"ส่งเลย"</b> ระบบจะส่งรายงานทันทีโดยไม่มีข้อมูลน้ำมัน และ
                  <span style="color:#dc2626;font-weight:bold;">จะไม่สามารถย้อนกลับมาแก้ไขได้อีก</span>`,
            showDenyButton: true,
            showCancelButton: true,
            confirmButtonText: 'กรอกข้อมูลให้ครบก่อน',
            denyButtonText: 'ส่งเลย',
            cancelButtonText: 'ยกเลิก',
            confirmButtonColor: '#003366',
            denyButtonColor: '#dc2626',
            cancelButtonColor: '#94a3b8',
            reverseButtons: true,
        });

        if (!choice.isDenied) return;
    }

    setIsGeneratingPdf(true); 
    setUploadProgress(10);

    try {
        const formData = new FormData();
        formData.append('status', 'completed');
        formData.append('_method', 'put'); 
        formData.append('days', JSON.stringify(buildDaysPayload())); 
        // 🌟 ส่งรายการน้ำมันทั้งหมดไปด้วย (สำคัญ: ถ้าไม่ส่ง backend จะไม่บันทึกลงตาราง fuel_logs เลย)
        formData.append('fuel_records', JSON.stringify(fuelRecords));
        
        const fakeUploadInterval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev >= 90) {
              clearInterval(fakeUploadInterval);
              return 90;
            }
            return prev + 10;
          });
        }, 100);

        router.post(route('logbook.update', booking.id), formData, {
            preserveScroll: true,
            onSuccess: () => {
                clearInterval(fakeUploadInterval);
                setUploadProgress(100);
                setTimeout(() => {
                  setIsGeneratingPdf(false);
                  setUploadProgress(0);
                  Swal.fire({ title: 'ดำเนินการสำเร็จ', text: 'ส่งรายงานการใช้รถเรียบร้อยแล้ว', icon: 'success', confirmButtonColor: '#003366' });
                  onBackToToday();
                  onRefresh(); 
                }, 500); 
            },
            onError: (errors) => {
                clearInterval(fakeUploadInterval);
                console.log(errors); 
                setIsGeneratingPdf(false);
                setUploadProgress(0);
                Swal.fire({ title: 'ส่งรายงานไม่สำเร็จ', text: 'กรุณาลองใหม่อีกครั้ง หรือติดต่อผู้ดูแลระบบ', icon: 'error', confirmButtonColor: '#003366' });
            }
        });
    } catch (error) {
        console.error("Critical error in finishTrip:", error);
        setIsGeneratingPdf(false);
        setUploadProgress(0);
        Swal.fire({ title: 'ระบบขัดข้อง', text: 'ไม่สามารถดำเนินการได้ในขณะนี้', icon: 'error', confirmButtonColor: '#003366' });
    }
  }

  const isInvalidEndMileage = tripLog.end_mileage && Number(tripLog.end_mileage) < Number(tripLog.start_mileage);
  const dateRangeStr = booking.start_date === booking.end_date 
    ? formatThaiDate(booking.start_date) 
    : `${formatThaiDate(booking.start_date)} - ${formatThaiDate(booking.end_date)}`;

  return (
    <div className="flex flex-col gap-5 pb-28 animate-in fade-in slide-in-from-right-4 duration-500">
      
      <Card className="bg-white border border-slate-200 border-l-4 border-l-[#003366] shadow-sm rounded-xl text-slate-900 overflow-hidden">
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row justify-between gap-5 items-start sm:items-center">
            <div className="space-y-1.5 min-w-0 flex-1">
              <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-200 text-[10px] rounded px-2 font-bold shadow-sm">กำลังดำเนินการ</Badge>
              <h3 className="text-xl font-extrabold text-[#003366] line-clamp-1" title={booking?.destination}>{booking?.destination}</h3>
              <p className="text-sm text-slate-600 flex items-center gap-2 flex-wrap font-medium">
                <span className="flex items-center gap-1.5 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                  <Car className="size-3.5 text-[#003366]" /> ทะเบียนรถ: <span className="font-bold text-slate-900">{booking?.vehicles?.license_plate}</span>
                </span>
                <span className="text-slate-300 hidden sm:inline">|</span> 
                <span className="truncate" title={booking?.user_name}>ผู้ขอใช้รถ: <span className="font-bold text-slate-800">{booking?.user_name}</span></span>
              </p>
            </div>
            <div className="bg-slate-50 px-4 py-3 rounded-xl border border-slate-200 flex items-center gap-4 self-stretch sm:self-auto shrink-0 shadow-inner">
              <div className="text-center min-w-[3rem]">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">จำนวนวัน</p>
                <p className="font-extrabold text-lg text-[#003366]">{tripDates.length}</p>
              </div>
              <div className="w-px h-8 bg-slate-300" />
              <div className="text-center">
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">สถานะ</p>
                <p className="font-bold text-emerald-600 text-xs flex items-center gap-1 mt-1"><CheckCircle2 className="size-3.5"/> ดำเนินการ</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {isStarted && (
          <div className="flex-1 min-w-0 pb-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <h4 className="text-base font-bold text-slate-800 flex items-center gap-2">
                รอบการเดินทาง:
                <span className="text-[#003366] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200 text-sm shadow-sm">
                  {dateRangeStr}
                </span>
              </h4>
              <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-lg border border-slate-300 self-start shadow-sm hover:border-[#003366]/50 transition-colors">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5"><AlertCircle className="size-3.5"/> สภาพรถ:</span>
                <Select value={tripLog.status} onValueChange={(val) => setTripLog({...tripLog, status: val})}>
                  <SelectTrigger className="w-auto min-w-[140px] h-8 border-none bg-transparent text-slate-900 font-bold focus:ring-0 text-xs p-0 px-1 shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="font-sarabun rounded-lg border-slate-200 bg-white">
                    <SelectItem value="normal" className="font-bold text-emerald-600 focus:text-emerald-700">ปกติพร้อมใช้งาน</SelectItem>
                    <SelectItem value="breakdown" className="font-bold text-rose-600 focus:text-rose-700">แจ้งรถขัดข้อง/เสีย</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card className={cn("border rounded-xl shadow-sm overflow-hidden transition-colors duration-300", tripLog.status === 'breakdown' ? "bg-rose-50/30 border-rose-200" : "bg-white border-slate-200")}>
              <CardContent className="p-5 space-y-5">
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <div className="flex items-center justify-center gap-2 text-sm font-bold text-[#003366] border-b border-slate-200 pb-3 mb-1">
                      <Play className="size-4 fill-current text-blue-500" /> บันทึกก่อนออกเดินทาง (ขาไป)
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-slate-600 mb-1.5 block">เลขไมล์หน้าปัด</Label>
                      <div className="relative">
                        <Input type="number" placeholder="ระบบจะดึงมาอัตโนมัติ"
                          className="h-11 text-sm font-mono font-bold bg-slate-200/50 border-slate-300 rounded-lg pl-10 pr-3 text-slate-500 cursor-not-allowed focus-visible:ring-0 shadow-inner"
                          value={tripLog.start_mileage ?? ""}
                          readOnly
                        />
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      </div>
                    </div>
                    <FileUploadButton
                      label="แนบรูปหน้าปัด (ก่อนเดินทาง)"
                      url={tripLog.mileage_start_image}
                      onUpload={(file, url) => setTripLog({...tripLog, mileage_start_image: url})}
                    />
                  </div>

                  <div className={cn("space-y-3 p-4 rounded-xl border transition-colors", tripLog.status === 'breakdown' ? "bg-rose-50 border-rose-200" : "bg-slate-50 border-slate-100")}>
                    <div className={cn("flex items-center justify-center gap-2 text-sm font-bold border-b pb-3 mb-1", tripLog.status === 'breakdown' ? "text-rose-700 border-rose-200" : "text-emerald-700 border-slate-200")}>
                      <Square className={cn("size-4 fill-current", tripLog.status === 'breakdown' ? "text-rose-500" : "text-emerald-500")} /> 
                      {tripLog.status === 'breakdown' ? "เลขไมล์ขณะเกิดเหตุ (ขัดข้อง)" : "บันทึกเมื่อถึงที่หมาย (ขากลับ)"}
                    </div>
                    <div>
                      <Label className="text-xs font-bold text-slate-600 mb-1.5 block">เลขไมล์หน้าปัด</Label>
                      <Input type="number" placeholder="ระบุเลขไมล์"
                        className={cn(
                          "h-11 text-sm font-mono font-bold border-slate-300 rounded-lg px-4 shadow-inner transition-colors",
                          isInvalidEndMileage ? "border-rose-500 bg-rose-50 text-rose-700 focus-visible:ring-rose-500" : "bg-white text-slate-900 focus-visible:ring-[#003366]"
                        )}
                        value={tripLog.end_mileage ?? ""}
                        min={tripLog.start_mileage}
                        onChange={(e) => setTripLog({...tripLog, end_mileage: e.target.value})}
                      />
                      {isInvalidEndMileage && (
                        <p className="text-[11px] text-rose-600 font-bold mt-1.5 flex items-center gap-1 bg-rose-50 p-1.5 rounded-md border border-rose-100">
                          <AlertCircle className="size-3.5 shrink-0" /> ต้องไม่น้อยกว่าค่าเริ่มต้น ({tripLog.start_mileage})
                        </p>
                      )}
                    </div>
                    <FileUploadButton
                      label="แนบรูปหน้าปัด (หลังเดินทาง/เกิดเหตุ)"
                      url={tripLog.mileage_end_image}
                      onUpload={(file, url) => setTripLog({...tripLog, mileage_end_image: url})}
                    />
                  </div>
                </div>

                {tripLog.status === "breakdown" && (
                  <div className="bg-rose-50 p-5 rounded-xl border-2 border-rose-200 space-y-4 mt-4 animate-in fade-in slide-in-from-top-4 duration-300 shadow-sm">
                    <div className="flex items-center gap-2 text-rose-700 font-bold text-base border-b border-rose-200 pb-2"><AlertCircle className="size-5" /> แจ้งรายงานรถยนต์ขัดข้อง</div>
                    <div>
                      <Label className="text-xs font-bold text-rose-800 mb-1.5 block">รายละเอียดความขัดข้อง / อาการที่พบ <span className="text-rose-500">*</span></Label>
                      <Input placeholder="เช่น ยางรั่ว, เครื่องยนต์ดับ, แอร์ไม่เย็น..." value={tripLog.note ?? ""}
                        onChange={(e) => setTripLog({...tripLog, note: e.target.value})}
                        className="h-11 bg-white rounded-lg border-rose-300 focus-visible:ring-rose-500 text-slate-900 text-sm shadow-inner"
                      />
                    </div>
                    <div>
                        <Label className="text-xs font-bold text-rose-800 mb-1.5 block">แนบภาพประกอบความเสียหาย (ถ้ามี)</Label>
                        <FileUploadButton label="แนบรูปภาพจุดที่ขัดข้อง/เสียหาย" url={tripLog.breakdown_image}
                        onUpload={(file, url) => setTripLog({...tripLog, breakdown_image: url})}
                        />
                    </div>
                  </div>
                )}

                <Separator className="bg-slate-200 my-2" />

                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#003366]">
                      <Fuel className="size-4" /> ภาพประกอบใบเสร็จน้ำมัน ({fuelRecords.length} รายการ)
                    </div>
                    <FuelPopupForm tripDates={tripDates} onSaveFuel={saveFuelDataOnly} />
                  </div>

                  {fuelRecords.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-2">
                      {fuelRecords.map((fuel, idx) => (
                        <div key={fuel.id || idx} className="space-y-1.5 bg-white p-2 rounded-xl border border-slate-200 shadow-sm relative group transition-all hover:border-blue-200 hover:shadow-md">
                          {fuel.receipt_image ? (
                            <div className="relative rounded-lg overflow-hidden border border-slate-100 h-28 cursor-pointer bg-slate-50" onClick={() => setPreviewReceipt(getImageUrl(fuel.receipt_image))}>
                              <img src={getImageUrl(fuel.receipt_image)} alt="Receipt" className="w-full h-full object-cover mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <span className="text-white text-[10px] font-bold bg-black/60 px-2 py-1 rounded-full flex items-center gap-1 backdrop-blur-sm"><Eye className="size-3"/> ดูรูป</span>
                              </div>
                            </div>
                          ) : (
                            <div className="w-full h-28 bg-slate-50 border border-dashed border-slate-300 rounded-lg flex items-center justify-center text-xs text-slate-400">ไม่มีรูปภาพ</div>
                          )}
                          <div className="text-center pt-1 px-1">
                            <p className="text-[11px] font-extrabold text-[#003366] bg-blue-50 py-0.5 rounded-md mb-1">{formatThaiDate(fuel.log_date)}</p>
                            <div className="flex justify-between items-center text-[10px] font-bold text-slate-600 px-1">
                              <span>{fuel.fuel_liter || '-'} ลิตร</span>
                              <span className="text-amber-600">{fuel.fuel_cost || '-'} ฿</span>
                            </div>
                          </div>
                          
                          <button 
                            onClick={() => {
                              Swal.fire({
                                title: 'ลบรายการนี้?',
                                text: "ต้องการลบข้อมูลค่าน้ำมันรายการนี้ใช่หรือไม่?",
                                icon: 'warning',
                                showCancelButton: true,
                                confirmButtonColor: '#ef4444',
                                confirmButtonText: 'ลบทิ้ง',
                                cancelButtonText: 'ยกเลิก'
                              }).then((result) => {
                                if (result.isConfirmed) {
                                  setFuelRecords(fuelRecords.filter(f => f.id !== fuel.id));
                                }
                              });
                            }}
                            className="absolute -top-2 -right-2 bg-white text-rose-500 hover:text-white hover:bg-rose-500 rounded-full p-1 shadow-sm border border-slate-200 opacity-0 group-hover:opacity-100 transition-all z-10"
                            title="ลบรายการ"
                          >
                            <X className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-white rounded-lg border border-dashed border-slate-300">
                      <Fuel className="size-8 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm text-slate-500 font-bold">ไม่มีการเบิกจ่ายน้ำมัน</p>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">ในทริปนี้ยังไม่มีการบันทึกใบเสร็จค่าน้ำมัน</p>
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button 
                    disabled={loading} 
                    className={cn("font-bold rounded-lg h-11 px-8 shadow-sm w-full sm:w-auto text-sm transition-all hover:scale-[1.02]", 
                        tripLog.status === "breakdown" ? "bg-rose-600 hover:bg-rose-700 text-white" : "bg-white border-2 border-slate-200 hover:border-[#003366] hover:bg-slate-50 text-[#003366]")} 
                    onClick={handlePartialSave}
                  >
                    {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : (tripLog.status === "breakdown" ? <AlertCircle className="mr-2 size-4" /> : <Save className="mr-2 size-4" />)} 
                    {tripLog.status === "breakdown" ? "แจ้งรถเสียให้แอดมิน" : "บันทึกร่างข้อมูล (Save Draft)"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-slate-200 z-50 md:relative md:bg-transparent md:border-none md:p-0 md:mt-2 flex flex-col sm:flex-row justify-end gap-3 shadow-[0_-4px_10px_-1px_rgba(0,0,0,0.1)] md:shadow-none">
        <Button variant="outline" onClick={onBackToToday} className="w-full sm:w-auto h-12 sm:h-11 px-6 text-sm font-bold rounded-xl bg-white border-slate-300 text-slate-600 hover:bg-slate-100 transition-colors">
          ย้อนกลับ
        </Button>
        {tripLog.status !== 'breakdown' && (
          <Button 
            className="w-full sm:w-auto h-12 sm:h-11 px-8 text-sm font-bold shadow-md rounded-xl bg-[#003366] hover:bg-blue-800 text-white relative overflow-hidden transition-transform hover:scale-[1.02]" 
            onClick={finishTrip} 
            disabled={isGeneratingPdf}
          >
            {isGeneratingPdf && uploadProgress > 0 && (
              <div 
                className="absolute left-0 top-0 bottom-0 bg-blue-500/50 transition-all duration-300 ease-out" 
                style={{ width: `${uploadProgress}%` }}
              />
            )}
            
            <span className="relative z-10 flex items-center justify-center">
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" /> 
                  {uploadProgress > 0 ? `กำลังส่งข้อมูล... ${uploadProgress}%` : `กำลังตรวจสอบข้อมูล...`}
                </>
              ) : (
                <>ส่งรายงานให้ผู้ดูแลระบบ <ChevronRight className="ml-1.5 size-4" /></>
              )}
            </span>
          </Button>
        )}
      </div>
      
      <Dialog open={!!previewReceipt} onOpenChange={(open) => !open && setPreviewReceipt(null)}>
        <DialogContent className="sm:max-w-2xl p-0 border-none bg-transparent shadow-none [&>button]:hidden">
          <div className="relative bg-black/90 p-2 rounded-xl border border-white/20">
            <button 
              onClick={() => setPreviewReceipt(null)} 
              className="absolute top-4 right-4 bg-black/50 hover:bg-black text-white rounded-full p-2 transition-colors z-50 border border-white/20"
            >
              <X className="size-5" />
            </button>
            <div className="w-full flex justify-center items-center overflow-hidden min-h-[300px]">
              {previewReceipt && (
                <img 
                  src={previewReceipt} 
                  alt="ใบเสร็จค่าน้ำมัน" 
                  className="w-full h-auto max-h-[80vh] object-contain rounded-lg" 
                />
              )}
            </div>
            <div className="absolute bottom-4 left-0 w-full text-center">
              <span className="bg-black/70 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-md">รูปภาพใบเสร็จ</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ================= ฟังก์ชันหลักของหน้าเว็บ =================
export default function LogbookPage({ bookings = [] }) {
  const [activeTab, setActiveTab] = useState("today")
  const [selectedBooking, setSelectedBooking] = useState(null)
  
  function startTrip(booking) {
    if (booking.status === 'approved') {
      Swal.fire({
        title: 'เริ่มการเดินทาง?',
        text: "ระบบจะเปลี่ยนสถานะการจองเป็น 'กำลังเดินทาง' และแจ้งให้ผู้ขอทราบ",
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#003366',
        cancelButtonColor: '#94a3b8',
        confirmButtonText: 'ยืนยันเริ่มเดินทาง',
        cancelButtonText: 'ยกเลิก'
      }).then((result) => {
        if (result.isConfirmed) {
          router.post(route('logbook.update', booking.id), {
            _method: 'put',
            action: 'start_trip', 
            status: 'in_progress'
          }, {
            preserveScroll: true,
            onSuccess: () => {
              Swal.fire({ icon: 'success', title: 'เดินทางปลอดภัย!', timer: 1500, showConfirmButton: false });
              setSelectedBooking({ ...booking, status: 'in_progress' });
              setActiveTab("record");
              setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50);
            }
          });
        }
      });
    } else {
      setSelectedBooking(booking)
      setActiveTab("record")
      setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50)
    }
  }

  function handleBackToToday() {
    setSelectedBooking(null)
    setActiveTab("today")
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 relative">
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="สมุดบันทึกการใช้รถ" />
      </div>

      <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-5xl mx-auto w-full relative z-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">สมุดบันทึกการใช้รถ (Logbook)</h1>
          <p className="text-slate-600 text-sm mt-1 font-medium">ลงบันทึกเลขไมล์รถยนต์รายวัน ภาพถ่ายประกอบ และรายการเบิกจ่ายน้ำมันเชื้อเพลิง</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-sm inline-flex mb-6 w-full sm:w-auto">
            <TabsList className="grid w-full sm:min-w-[350px] grid-cols-2 bg-transparent h-10 gap-1">
              <TabsTrigger value="today" className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:text-[#003366] data-[state=active]:shadow-sm text-slate-500 text-xs sm:text-sm transition-all">
                รายการที่ได้รับมอบหมาย
              </TabsTrigger>
              <TabsTrigger value="record" disabled={!selectedBooking} className="rounded-lg font-bold data-[state=active]:bg-white data-[state=active]:text-[#003366] data-[state=active]:shadow-sm text-slate-500 disabled:opacity-40 text-xs sm:text-sm transition-all">
                แบบฟอร์มบันทึกปัจจุบัน
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="today" className="mt-0 outline-none min-h-[500px]" tabIndex={-1}>
            <DriverTodayJobs
              bookings={bookings}
              startTrip={startTrip}
              isLoading={false}
              onRefresh={() => router.reload({ preserveScroll: true })} 
            />
          </TabsContent>

          <TabsContent value="record" className="mt-0 outline-none min-h-[500px]" tabIndex={-1}>
            {selectedBooking ? (
              <TripRecordForm 
                key={selectedBooking.id}
                booking={selectedBooking} 
                onRefresh={() => router.reload({ only: ['bookings'], preserveScroll: true })} 
                onBackToToday={handleBackToToday} 
              />
            ) : (
              <Card className="border border-slate-200 bg-white rounded-xl mt-2 shadow-sm">
                <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="bg-slate-50 border border-slate-200 rounded-full p-5 mb-5 shadow-inner"><FileImage className="size-12 text-slate-400" /></div>
                  <p className="text-slate-800 font-extrabold text-xl">ยังไม่ได้เลือกรายการ</p>
                  <p className="text-slate-500 text-sm mt-1.5 font-medium">โปรดเลือกภารกิจจากหน้า "รายการที่ได้รับมอบหมาย" <br className="sm:hidden"/>เพื่อเริ่มทำการบันทึกข้อมูล</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

LogbookPage.layout = (page) => (
  <SidebarProvider>
    <div className="min-h-screen relative font-sarabun text-slate-900 bg-[#f4f6f8] w-full flex pb-12 sm:pb-0">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);