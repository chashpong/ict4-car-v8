import { useState, useRef } from "react"
import { router } from '@inertiajs/react'
import { 
  Plus, Search, Pencil, Trash2, Loader2, 
  Car, Truck, Bus, Wrench, CheckCircle2, AlertCircle,
  Calendar as CalendarIcon, Info, RefreshCw, Upload, Image as ImageIcon,
  LayoutGrid, List, X
} from "lucide-react"

import { SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar" 
import { PageHeader } from "@/components/page-header" 
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import Swal from 'sweetalert2' 

const getTypeIcon = (type) => {
  switch (type) {
    case "กระบะ": return <Truck className="size-4" />;
    case "ตู้": return <Bus className="size-4" />; 
    default: return <Car className="size-4" />;
  }
}

// ฟังก์ชันแปลง Path รูปภาพให้รองรับ Subfolder
const getImageUrl = (url) => {
  if (!url) return null;
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
}

// 🌟 แก้ไข: ปรับปรุงเงื่อนไขการคำนวณสถานะรถให้แม่นยำขึ้น 🌟
const getComputedStatus = (vehicle, bookings = []) => {
  if (vehicle.status === 'maintenance') {
    return { id: 'maintenance', label: 'ซ่อมบำรุง', className: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
  }

  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  const activeBooking = bookings.find(b => {
    if (String(b.vehicle_id) !== String(vehicle.id)) return false;

    const bStart = b.start_date ? String(b.start_date).substring(0, 10) : '';
    const bEnd = b.end_date ? String(b.end_date).substring(0, 10) : bStart;
    const isWithinDateRange = !!bStart && today >= bStart && today <= bEnd;

    // รถกำลังเดินทางอยู่จริง: บล็อกเฉพาะช่วงวันที่ของการจองนั้นเท่านั้น (เหมือน approved)
    // 🌟 'interrupted' (แจ้งรถเสีย) ไม่ถูกนำมาพิจารณาตรงนี้เลย เพราะการจองนั้นแปลว่าทริปจบแล้ว/คืนรถแล้ว
    //    (backend ก็ไม่ query สถานะนี้มาด้วยอยู่แล้ว - ดู VehicleController::index())
    if (['in_progress', 'started'].includes(b.status)) {
      return isWithinDateRange;
    }

    // ถ้าอนุมัติแล้ว ให้เช็คว่าวันนี้อยู่ในช่วงวันเดินทางหรือไม่ (ตัดเวลาออกก่อนเทียบ)
    if (b.status === 'approved') {
      return isWithinDateRange;
    }

    return false;
  });

  if (vehicle.status === 'in-use' || activeBooking) {
    let timeText = '';
    if (activeBooking) {
      const bStart = activeBooking.start_date ? String(activeBooking.start_date).substring(0, 10) : '';
      const bEnd = activeBooking.end_date ? String(activeBooking.end_date).substring(0, 10) : bStart;
      
      if (today === bStart && today === bEnd) {
        timeText = ` (${activeBooking.start_time?.substring(0, 5)} - ${activeBooking.end_time?.substring(0, 5)} น.)`;
      } else {
        timeText = ' (ตลอดวัน)';
      }
    }

    // กำหนดข้อความป้ายกำกับตามสถานะจริง
    let labelStr = 'ติดภารกิจ';
    if (activeBooking && ['in_progress', 'started'].includes(activeBooking.status)) labelStr = 'กำลังเดินทาง';

    return { 
      id: 'in-use', 
      label: `${labelStr}${timeText}`, 
      className: 'bg-amber-50 text-amber-700 border-amber-200', 
      dot: 'bg-amber-500',
    };
  }

  return { 
    id: 'available', 
    label: 'ว่าง / พร้อมใช้', 
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200', 
    dot: 'bg-emerald-500' 
  };
};

function StatCard({ title, value, icon, color }) {
  const styles = {
    blue:    { bg: "bg-blue-50",    border: "border-blue-100"   },
    emerald: { bg: "bg-emerald-50", border: "border-emerald-100" },
    amber:   { bg: "bg-amber-50",   border: "border-amber-100"  },
    rose:    { bg: "bg-rose-50",    border: "border-rose-100"   },
  }
  return (
    <Card className={`border ${styles[color].border} shadow-sm bg-white rounded-xl text-black hover:scale-[1.02] transition-transform`}>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`p-3 rounded-lg ${styles[color].bg} shrink-0`}>
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest leading-none">{title}</p>
          <p className="text-3xl font-extrabold text-[#003366] mt-1.5 leading-none">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function VehicleGridCard({ vehicle, onEdit, onDelete }) {
  const status = vehicle.computedStatus; 
  
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col group transition-all hover:shadow-md hover:border-[#003366]/40">
      <div className="relative h-48 bg-slate-100 flex items-center justify-center border-b border-slate-200">
        {vehicle.image_url ? (
          <img src={getImageUrl(vehicle.image_url)} alt={vehicle.license_plate} className="w-full h-full object-cover" />
        ) : (
          <div className="flex flex-col items-center text-slate-400">
            <ImageIcon className="size-10 mb-2 opacity-50" />
            <span className="text-xs font-semibold">ไม่มีรูปภาพ</span>
          </div>
        )}
        
        <div className="absolute top-3 left-3">
          <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md border bg-white/95 backdrop-blur-sm ${status.className} font-bold text-[10px] shadow-sm`}>
            <span className={`size-1.5 rounded-full mr-1.5 ${status.dot}`} />
            {status.label}
          </Badge>
        </div>

        <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="secondary" size="icon" className="h-8 w-8 rounded-md bg-white shadow-sm text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-[#003366]" onClick={() => onEdit(vehicle)}>
            <Pencil className="size-3.5" />
          </Button>
          <Button variant="secondary" size="icon" className="h-8 w-8 rounded-md bg-white shadow-sm text-slate-500 border border-slate-200 hover:bg-rose-50 hover:text-rose-600" onClick={() => onDelete(vehicle.id)}>
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-1">
          <h3 className="font-extrabold text-[#003366] text-lg leading-tight">{vehicle.license_plate}</h3>
          <div className="p-1.5 rounded-md bg-slate-50 text-slate-500 border border-slate-200 shadow-sm" title={vehicle.type}>
            {getTypeIcon(vehicle.type)}
          </div>
        </div>
        <p className="text-sm text-slate-600 font-medium mb-4">
          {vehicle.brand} {vehicle.model} <span className="text-slate-400">({vehicle.year})</span>
        </p>
        
        <div className="mt-auto pt-3 border-t border-slate-100 flex justify-between items-center">
          <span className="text-xs text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
            <CalendarIcon className="size-3.5" /> เลขไมล์ล่าสุด
          </span>
          <div className="flex items-center gap-1">
            <span className="font-mono text-[#003366] font-bold text-sm bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
              {(vehicle.last_mileage || 0).toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-500 font-bold">กม.</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function VehicleForm({ vehicle, onClose, onSave }) {
  const [isSaving, setIsSaving] = useState(false)
  const [imageFile, setImageFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(getImageUrl(vehicle?.image_url) || "")
  const fileInputRef = useRef(null)

  const standardTypes = ["เก๋ง", "กระบะ", "อเนกประสงค์", "ตู้"];
  const [dropdownType, setDropdownType] = useState(
    standardTypes.includes(vehicle?.type) ? vehicle?.type : (vehicle?.type ? "อื่นๆ" : "เก๋ง")
  );

  const [formData, setFormData] = useState({
    license_plate: vehicle?.license_plate || "",
    brand: vehicle?.brand || "",
    model: vehicle?.model || "",
    year: vehicle?.year || "",
    type: vehicle?.type || "เก๋ง",
    status: vehicle?.status || "available",
    last_mileage: vehicle?.last_mileage || 0,
  })

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { 
        Swal.fire({ icon: 'warning', title: 'ไฟล์ขนาดใหญ่เกินไป', text: 'กรุณาอัปโหลดรูปภาพขนาดไม่เกิน 5MB', confirmButtonColor: '#003366' })
        return
      }
      setImageFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    }
  }

  const removeImage = () => {
    setImageFile(null)
    setPreviewUrl("")
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <div className="space-y-5 pt-2 font-sarabun text-black max-h-[70vh] overflow-y-auto px-1">
      
      <div className="flex flex-col items-center justify-center gap-3">
        <Label className="text-xs font-bold text-[#003366] self-start">ภาพถ่ายรถยนต์ (ไม่บังคับ)</Label>
        <div className="relative group w-full h-44 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-blue-50/50 transition-colors flex flex-col items-center justify-center overflow-hidden">
          {previewUrl ? (
            <>
              <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} className="rounded-lg h-9 text-xs font-bold text-slate-700 hover:text-[#003366]">
                  <Pencil className="size-3.5 mr-1.5" /> เปลี่ยนรูป
                </Button>
                <Button variant="destructive" size="sm" onClick={removeImage} className="rounded-lg h-9 text-xs font-bold bg-rose-600 hover:bg-rose-700">
                  <Trash2 className="size-3.5 mr-1.5" /> ลบ
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center cursor-pointer p-4 w-full h-full flex flex-col items-center justify-center" onClick={() => fileInputRef.current?.click()}>
              <div className="p-3 bg-white border border-slate-200 rounded-full shadow-sm mb-3 text-slate-400 group-hover:text-[#003366] transition-colors">
                <Upload className="size-5" />
              </div>
              <p className="text-sm font-bold text-slate-600">คลิกเพื่ออัปโหลดรูปภาพ</p>
              <p className="text-xs text-slate-400 mt-1 font-medium">รองรับ JPG, PNG (สูงสุด 5MB)</p>
            </div>
          )}
          <input type="file" ref={fileInputRef} onChange={handleImageChange} accept="image/*" className="hidden" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">ทะเบียนรถ <span className="text-rose-500">*</span></Label>
          <Input placeholder="เช่น พพ-9999" value={formData.license_plate}
            onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
            className="rounded-lg h-11 border-slate-300 focus-visible:ring-[#003366]" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">ยี่ห้อ</Label>
          <Input placeholder="เช่น Isuzu" value={formData.brand}
            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
            className="rounded-lg h-11 border-slate-300 focus-visible:ring-[#003366]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">รุ่น</Label>
          <Input placeholder="เช่น D-Max 2.2" value={formData.model}
            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            className="rounded-lg h-11 border-slate-300 focus-visible:ring-[#003366]" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">ปีจดทะเบียน</Label>
          <Input type="number" value={formData.year}
            onChange={(e) => setFormData({ ...formData, year: e.target.value })}
            className="rounded-lg h-11 border-slate-300 focus-visible:ring-[#003366]" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5 flex flex-col">
          <Label className="text-xs font-bold text-slate-600 mb-1.5">ประเภทรถ</Label>
          <Select 
            value={dropdownType} 
            onValueChange={(v) => {
              setDropdownType(v);
              if (v !== "อื่นๆ") {
                setFormData({ ...formData, type: v });
              } else {
                setFormData({ ...formData, type: "" }); 
              }
            }}
          >
            <SelectTrigger className="rounded-lg h-11 font-bold border-slate-300 focus:ring-[#003366]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="font-sarabun bg-white text-black border-slate-200">
              <SelectItem value="เก๋ง">รถเก๋ง</SelectItem>
              <SelectItem value="กระบะ">รถกระบะ</SelectItem>
              <SelectItem value="อเนกประสงค์">รถอเนกประสงค์ (SUV)</SelectItem>
              <SelectItem value="ตู้">รถตู้</SelectItem>
              <SelectItem value="อื่นๆ">อื่นๆ (ระบุเอง)</SelectItem>
            </SelectContent>
          </Select>

          {dropdownType === "อื่นๆ" && (
            <Input 
              placeholder="โปรดระบุประเภทรถ..." 
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="rounded-lg h-11 mt-2 border-slate-300 focus-visible:ring-[#003366] bg-blue-50/50" 
            />
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">เลขไมล์เริ่มต้น (กม.)</Label>
          <Input type="number" placeholder="เช่น 12500" value={formData.last_mileage}
            onChange={(e) => setFormData({ ...formData, last_mileage: e.target.value })}
            className="rounded-lg h-11 font-mono border-slate-300 focus-visible:ring-[#003366]" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs font-bold text-slate-600">สถานะปัจจุบัน (กำหนดด้วยตนเอง)</Label>
        <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
          <SelectTrigger className="rounded-lg h-11 font-bold border-slate-300 focus:ring-[#003366]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="font-sarabun bg-white text-black border-slate-200">
            <SelectItem value="available">ว่าง / พร้อมใช้งาน</SelectItem>
            <SelectItem value="in-use">บังคับให้กำลังใช้งาน (ข้ามคิวรถ)</SelectItem>
            <SelectItem value="maintenance">อยู่ระหว่างซ่อมบำรุง</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
        <Button variant="outline" onClick={onClose} disabled={isSaving} className="rounded-lg h-11 px-6 font-bold text-slate-600 border-slate-300 hover:bg-slate-100">
          ยกเลิก
        </Button>
        <Button 
          className="rounded-lg px-8 h-11 bg-[#003366] hover:bg-blue-900 text-white font-bold shadow-sm transition-transform hover:scale-[1.02]"
          onClick={async () => {
            if (!formData.license_plate) {
              Swal.fire({ icon: 'warning', title: 'กรุณากรอกทะเบียนรถ', confirmButtonColor: '#003366' });
              return;
            }
            if (dropdownType === "อื่นๆ" && !formData.type.trim()) {
              Swal.fire({ icon: 'warning', title: 'กรุณาระบุประเภทรถ', text: 'คุณเลือกอื่นๆ แต่ยังไม่ได้พิมพ์ระบุประเภทรถ', confirmButtonColor: '#003366' });
              return;
            }
            setIsSaving(true);
            await onSave(formData, imageFile);
            setIsSaving(false);
          }}
          disabled={isSaving}
        >
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {vehicle ? "บันทึกการเปลี่ยนแปลง" : "ลงทะเบียนรถ"}
        </Button>
      </div>
    </div>
  )
}

export default function VehiclesPage({ auth, initialVehicles, bookings = [] }) {
  const user = auth.user; 
  const vehicles = initialVehicles || [];

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editVehicle, setEditVehicle] = useState(undefined)
  const [viewMode, setViewMode] = useState("grid") 
  const [isRefreshing, setIsRefreshing] = useState(false)

  function saveVehicle(data, imageFile) {
    return new Promise((resolve) => {
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        formData.append(key, data[key]);
      });
      
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const requestOptions = {
        preserveState: true,
        onSuccess: () => {
          setDialogOpen(false);
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: 'บันทึกข้อมูลรถเรียบร้อย', timer: 1500, showConfirmButton: false });
        },
        onError: () => {
          Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: 'ไม่สามารถบันทึกข้อมูลได้', confirmButtonColor: '#003366' });
        },
        onFinish: () => resolve() 
      };

      if (editVehicle) {
        formData.append('_method', 'put'); 
        router.post(route('vehicles.update', editVehicle.id), formData, requestOptions);
      } else {
        router.post(route('vehicles.store'), formData, requestOptions);
      }
    });
  }

  async function deleteVehicle(id) {
    const result = await Swal.fire({
      title: 'ยืนยันการลบ?', text: "ต้องการลบรถคันนี้ออกจากระบบใช่หรือไม่?", icon: 'warning',
      showCancelButton: true, confirmButtonColor: '#ef4444', cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ยืนยัน', cancelButtonText: 'ยกเลิก',
    })
    
    if (result.isConfirmed) {
      router.post(route('vehicles.destroy', id), { _method: 'delete' }, {
        preserveState: true,
        onSuccess: () => {
          Swal.fire({ icon: 'success', title: 'ลบข้อมูลสำเร็จ', timer: 1500, showConfirmButton: false })
        }
      });
    }
  }

  const vehiclesWithStatus = vehicles.map(v => ({
    ...v,
    computedStatus: getComputedStatus(v, bookings)
  }));

  const filtered = vehiclesWithStatus.filter((v) => {
    const matchesSearch = v.license_plate?.toLowerCase().includes(search.toLowerCase()) ||
                          v.brand?.toLowerCase().includes(search.toLowerCase()) ||
                          v.model?.toLowerCase().includes(search.toLowerCase())
    return (statusFilter === "all" || v.computedStatus.id === statusFilter) && matchesSearch
  })

  const stats = {
    total: vehiclesWithStatus.length,
    available: vehiclesWithStatus.filter(v => v.computedStatus.id === "available").length,
    inUse: vehiclesWithStatus.filter(v => v.computedStatus.id === "in-use").length,
    maintenance: vehiclesWithStatus.filter(v => v.computedStatus.id === "maintenance").length,
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="จัดการข้อมูลรถยนต์" />
      </div>

      <div className="p-4 md:p-8 space-y-6 relative z-10 overflow-y-auto h-full max-w-7xl mx-auto w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">จัดการข้อมูลรถยนต์</h1>
              <Button 
                variant="outline" size="icon" 
                onClick={() => {
                  setIsRefreshing(true);
                  router.reload({ only: ['initialVehicles', 'bookings'], onFinish: () => setIsRefreshing(false) })
                }}
                className="h-9 w-9 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#003366] transition-all shadow-sm"
              >
                <RefreshCw className={cn("size-4", isRefreshing && "animate-spin")} />
              </Button>
            </div>
            <p className="text-slate-600 text-sm font-medium mt-1">บริหารจัดการและติดตามสถานะคิวงานรถยนต์ส่วนกลางแบบเรียลไทม์</p>
          </div>

          <Button 
            onClick={() => { setEditVehicle(undefined); setDialogOpen(true); }}
            className="bg-[#003366] hover:bg-blue-900 shadow-sm h-11 px-5 text-white font-bold rounded-lg shrink-0 transition-transform hover:scale-[1.02]"
          >
            <Plus className="mr-1.5 size-4" />
            <span className="hidden sm:inline">เพิ่มรถใหม่</span>
            <span className="sm:hidden">เพิ่ม</span>
          </Button>

          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditVehicle(undefined); }}>
            <DialogContent className="sm:max-w-[550px] rounded-xl border border-slate-200 bg-white text-black shadow-2xl p-0 overflow-hidden [&>button]:hidden">
              <DialogHeader className="p-5 bg-[#003366] text-white relative border-b border-blue-900">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  {editVehicle ? <Pencil className="size-4 text-blue-200" /> : <Plus className="size-4 text-blue-200" />}
                  {editVehicle ? "แก้ไขข้อมูลรถยนต์" : "ลงทะเบียนรถยนต์ใหม่"}
                </DialogTitle>
                <DialogDescription className="hidden">ฟอร์มแก้ไขหรือเพิ่มข้อมูลยานพาหนะ</DialogDescription>
                <button onClick={() => setDialogOpen(false)} className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-all font-bold">
                  <span className="text-sm hidden sm:inline">ปิด</span><X className="size-4" />
                </button>
              </DialogHeader>
              <div className="px-5 pb-5 pt-3 bg-[#f4f6f8]">
                <VehicleForm vehicle={editVehicle} onClose={() => setDialogOpen(false)} onSave={saveVehicle} />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <StatCard title="รถทั้งหมด"   value={stats.total}       icon={<Car className="size-5 text-blue-600" />}      color="blue"    />
          <StatCard title="ว่างพร้อมใช้" value={stats.available}   icon={<CheckCircle2 className="size-5 text-emerald-600" />} color="emerald" />
          <StatCard title="กำลัง/ติดภารกิจ" value={stats.inUse}       icon={<CalendarIcon className="size-5 text-amber-600" />}   color="amber"   />
          <StatCard title="ซ่อมบำรุง"   value={stats.maintenance} icon={<Wrench className="size-5 text-rose-600" />}      color="rose"    />
        </div>

        <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white rounded-xl">
          <div className="bg-slate-50 border-b border-slate-200 p-4">
            <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="ค้นหาทะเบียน, ยี่ห้อ, รุ่นรถ..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-10 h-11 rounded-lg border-slate-300 bg-white text-black shadow-sm focus-visible:ring-[#003366]"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[180px] h-11 rounded-lg border-slate-300 bg-white font-bold text-slate-700 shadow-sm focus:ring-[#003366]">
                    <SelectValue placeholder="กรองสถานะ" />
                  </SelectTrigger>
                  <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                    <SelectItem value="all">สถานะทั้งหมด</SelectItem>
                    <SelectItem value="available">ว่าง / พร้อมใช้งาน</SelectItem>
                    <SelectItem value="in-use">กำลัง/ติดภารกิจ</SelectItem>
                    <SelectItem value="maintenance">ซ่อมบำรุง</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg shrink-0 self-end lg:self-auto border border-slate-200 shadow-sm h-11">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("grid")}
                  className={cn("h-9 px-4 rounded-md text-sm font-bold transition-all", 
                    viewMode === "grid" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <LayoutGrid className="size-4 mr-2" /> การ์ด
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setViewMode("list")}
                  className={cn("h-9 px-4 rounded-md text-sm font-bold transition-all", 
                    viewMode === "list" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200"
                  )}
                >
                  <List className="size-4 mr-2" /> รายการ
                </Button>
              </div>
            </div>
          </div>

          <div className="p-4 bg-[#f4f6f8]/50 min-h-[400px]">
            {filtered.length > 0 ? (
              <>
                {(viewMode === "grid" || (typeof window !== 'undefined' && window.innerWidth < 640)) && (
                  <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4", viewMode === "list" ? "sm:hidden" : "")}>
                    {filtered.map(vehicle => (
                      <VehicleGridCard key={vehicle.id} vehicle={vehicle} onEdit={(v) => { setEditVehicle(v); setDialogOpen(true); }} onDelete={deleteVehicle} />
                    ))}
                  </div>
                )}

                <div className={cn("overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm", viewMode === "grid" ? "hidden" : "hidden sm:block")}>
                  <Table>
                    <TableHeader className="bg-slate-100">
                      <TableRow className="border-b border-slate-200">
                        <TableHead className="pl-6 py-4 font-bold uppercase text-[11px] tracking-widest text-[#003366]">รายละเอียดรถ</TableHead>
                        <TableHead className="py-4 font-bold uppercase text-[11px] tracking-widest text-center text-[#003366]">ประเภท</TableHead>
                        <TableHead className="py-4 font-bold uppercase text-[11px] tracking-widest text-[#003366] text-center">สถานะวันนี้</TableHead>
                        <TableHead className="py-4 font-bold uppercase text-[11px] tracking-widest text-center text-[#003366]">เลขไมล์ล่าสุด</TableHead>
                        <TableHead className="text-right pr-6 py-4 font-bold uppercase text-[11px] tracking-widest text-[#003366]">จัดการ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((vehicle) => {
                        const status = vehicle.computedStatus; 
                        return (
                          <TableRow key={vehicle.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-4">
                                {vehicle.image_url ? (
                                  <img src={getImageUrl(vehicle.image_url)} alt={vehicle.license_plate} className="w-12 h-12 rounded-lg object-cover border border-slate-200 shadow-sm" />
                                ) : (
                                  <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                                    <ImageIcon className="size-5 opacity-60" />
                                  </div>
                                )}
                                <div className="flex flex-col">
                                  <span className="font-extrabold text-[#003366] text-base">{vehicle.license_plate}</span>
                                  <span className="text-xs text-slate-500 font-medium mt-0.5">{vehicle.brand} {vehicle.model} ({vehicle.year})</span>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex flex-col items-center gap-1">
                                <div className="p-2 rounded-md bg-slate-100 border border-slate-200 text-slate-600 shadow-sm">{getTypeIcon(vehicle.type)}</div>
                                <span className="text-[10px] text-slate-500 font-bold">{vehicle.type}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md border ${status.className} font-bold text-[11px] shadow-sm whitespace-nowrap`}>
                                <span className={`size-1.5 rounded-full mr-1.5 ${status.dot}`} />
                                {status.label}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-2">
                                <span className="font-mono text-[#003366] font-bold bg-blue-50 px-3 py-1 rounded-md border border-blue-100">
                                  {(vehicle.last_mileage || 0).toLocaleString()}
                                </span>
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">กม.</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right pr-6">
                              <div className="flex items-center justify-end gap-2">
                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-md text-slate-500 hover:text-[#003366] hover:bg-slate-100 border border-transparent hover:border-slate-300 transition-all"
                                  onClick={() => { setEditVehicle(vehicle); setDialogOpen(true); }}>
                                  <Pencil className="size-4" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all"
                                  onClick={() => deleteVehicle(vehicle.id)}>
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : (
              <div className="py-20 flex flex-col items-center text-slate-400 bg-white rounded-xl border border-slate-200 shadow-sm mt-4">
                <div className="p-4 rounded-full bg-slate-50 w-fit mx-auto mb-3 border border-slate-100">
                  <Info className="size-8 text-slate-300" />
                </div>
                <p className="font-bold text-slate-500 text-base">ไม่พบข้อมูลรถที่ค้นหา</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}

VehiclesPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative pb-12">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);