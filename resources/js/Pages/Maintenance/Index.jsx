import { useState, useEffect, useCallback, useMemo } from "react"
import { router, usePage } from "@inertiajs/react"
import { cn } from "@/lib/utils"
import { 
  Plus, Search, Wrench, CalendarClock, Camera, 
  Loader2, CheckCircle2, Pencil, RefreshCw, XCircle,
  LayoutGrid, List, FileImage, ChevronLeft, ChevronRight, CalendarDays, Trash2
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header" 
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import Swal from "sweetalert2"

const repairTypeOptions = [
  "เปลี่ยนถ่ายน้ำมันเครื่อง",
  "ซ่อมระบบเบรก",
  "เปลี่ยนยาง",
  "ตรวจเช็คระยะ",
  "ซ่อมแอร์",
  "แจ้งรถเสีย", 
  "อื่นๆ",
]

const getImageUrl = (url) => {
  if (!url) return null;
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
}

// 🌟 ฟังก์ชันแปลงวันที่ให้เป็นภาษาไทย 🌟
const formatThaiDate = (dateString) => {
  if (!dateString) return "-";
  try {
    const cleanStr = String(dateString).substring(0, 10);
    const [y, m, d] = cleanStr.split('-');
    if (!y || !m || !d) return cleanStr; 
    
    const dObj = new Date(`${y}-${m}-${d}`);
    if (isNaN(dObj.getTime())) return cleanStr;
    
    return new Intl.DateTimeFormat('th-TH', { day: '2-digit', month: 'short', year: 'numeric' }).format(dObj);
  } catch (e) {
    return String(dateString); 
  }
};

// 🌟 ฟังก์ชันแก้ปัญหาภาษาไทยกลายเป็นอักขระประหลาด (Decode HTML Entities) 🌟
const decodeHtmlEntity = (str) => {
  if (!str) return "-";
  const textArea = document.createElement("textarea");
  textArea.innerHTML = str;
  return textArea.value;
};

function AddMaintenanceForm({ record, onClose, onSave, vehicles, isSaving }) {
  const [formData, setFormData] = useState({
    id: null,
    vehicle_id: "",
    vehicle_plate: "",
    type: "",
    customType: "",
    date: "",
    cost: "",
    next_due: "",
    description: "",
    image: "", 
  })

  const isEditing = !!record;

  useEffect(() => {
    if (isEditing) {
      const decodedType = decodeHtmlEntity(record.type);
      const isOther = decodedType && !repairTypeOptions.includes(decodedType);
      
      setFormData({
        id: record.id,
        vehicle_id: record.vehicle_id ? String(record.vehicle_id) : "",
        vehicle_plate: record.vehicle_plate || "",
        type: isOther ? "other" : (decodedType || ""),
        customType: isOther ? decodedType : "",
        date: record.date || "",
        cost: record.cost !== null && record.cost !== undefined ? String(record.cost) : "",
        next_due: record.next_due || "",
        description: decodeHtmlEntity(record.description) || "",
        image: record.image || record.breakdown_image || "", 
      })
    } else {
      setFormData({
        id: null, vehicle_id: "", vehicle_plate: "", type: "", customType: "",
        date: "", cost: "", next_due: "", description: "", image: "",
      })
    }
  }, [record, isEditing])

  const handleSubmit = () => {
    const finalType = formData.type === "other" ? formData.customType.trim() : formData.type

    if (!formData.vehicle_id) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกรถ', 'warning')
    if (!finalType) return Swal.fire('แจ้งเตือน', 'กรุณาระบุประเภทการซ่อม', 'warning')
    if (!formData.date) return Swal.fire('แจ้งเตือน', 'กรุณาเลือกวันที่', 'warning')

    onSave({
      id: formData.id,
      vehicle_id: formData.vehicle_id,
      vehicle_plate: formData.vehicle_plate,
      type: finalType,
      date: formData.date,
      cost: Number(formData.cost || 0),
      next_due: formData.next_due || null,
      description: formData.description,
    })
  }

  return (
    <div className="flex flex-col gap-4 font-sarabun text-black px-6 pb-6 pt-4 max-h-[80vh] overflow-y-auto w-full">
      <div className="flex flex-col gap-2">
        <Label className="font-bold">เลือกรถ</Label>
        <Select
          value={formData.vehicle_id} 
          onValueChange={(value) => {
            const selectedVehicle = vehicles.find((v) => String(v.id) === String(value))
            setFormData({
              ...formData,
              vehicle_id: value,
              vehicle_plate: selectedVehicle?.license_plate || selectedVehicle?.licensePlate || "",
            })
          }}
          disabled={isEditing} 
        >
          <SelectTrigger className="rounded-lg h-11 bg-white text-black border-slate-300 focus:ring-[#003366]">
            <SelectValue placeholder={vehicles.length === 0 ? "กำลังโหลดรถ..." : "เลือกรถ"} />
          </SelectTrigger>
          <SelectContent className="font-sarabun max-h-[200px] bg-white text-black border-slate-200">
            {vehicles.length === 0 ? (
               <SelectItem value="empty" disabled>ไม่พบข้อมูลรถ</SelectItem>
            ) : (
              vehicles.map((v) => (
                <SelectItem key={v.id} value={String(v.id)}>
                  {(v.license_plate || v.licensePlate)} - {v.brand} {v.model}
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="font-bold">ประเภทการซ่อม</Label>
          <Select
            value={formData.type} 
            onValueChange={(value) =>
              setFormData({
                ...formData,
                type: value,
                customType: value === "other" ? formData.customType : "",
              })
            }
          >
            <SelectTrigger className="rounded-lg h-11 bg-white text-black border-slate-300 focus:ring-[#003366]">
              <SelectValue placeholder="เลือกประเภท" />
            </SelectTrigger>
            <SelectContent className="font-sarabun bg-white text-black border-slate-200">
              {repairTypeOptions.map((type, idx) => (
                <SelectItem key={idx} value={type === "อื่นๆ" ? "other" : type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {formData.type === "other" && (
            <Input
              className="mt-2 rounded-lg h-11 bg-white border-slate-300 focus:ring-[#003366]"
              placeholder="ระบุประเภทการซ่อม"
              value={formData.customType}
              onChange={(e) => setFormData({ ...formData, customType: e.target.value })}
            />
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label className="font-bold">วันที่</Label>
          <Input
            type="date"
            className="rounded-lg h-11 bg-white text-black border-slate-300 focus:ring-[#003366]"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
          <Label className="font-bold text-amber-600">ค่าใช้จ่าย (บาท)</Label>
          <Input
            type="number"
            placeholder="0"
            className="rounded-lg h-11 font-mono font-bold bg-white text-amber-600 focus-visible:ring-amber-500 border-slate-300"
            value={formData.cost}
            onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label className="font-bold text-slate-500">กำหนดครั้งถัดไป</Label>
          <Input
            type="date"
            className="rounded-lg h-11 bg-white text-slate-500 border-slate-300 focus:ring-[#003366]"
            value={formData.next_due}
            onChange={(e) => setFormData({ ...formData, next_due: e.target.value })}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="font-bold">รายละเอียด / อาการ</Label>
        <Textarea
          placeholder="รายละเอียดการซ่อมบำรุง หรือ อาการที่พบ"
          className="rounded-lg bg-white text-black border-slate-300 focus:ring-[#003366]"
          rows={3}
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        />
      </div>

      {(isEditing && formData.image) && (
        <div className="flex flex-col gap-2 mt-2">
          <Label className="font-bold text-rose-600 flex items-center gap-1.5">
            <Camera className="size-4" /> ภาพประกอบอาการเสีย (จากคนขับ)
          </Label>
          <div 
            className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-2 flex justify-center cursor-pointer hover:border-[#003366] transition-colors relative group animate-in fade-in"
            onClick={() => window.open(getImageUrl(formData.image), '_blank')}
            title="คลิกเพื่อดูรูปขนาดเต็ม"
          >
            <img 
              src={getImageUrl(formData.image)} 
              alt="ภาพรถเสีย" 
              className="max-h-48 object-contain rounded-lg"
            />
            <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
               <span className="text-white font-bold text-sm bg-black/60 px-4 py-2 rounded-full shadow-sm backdrop-blur-sm">
                 🔍 คลิกเพื่อดูรูปขนาดเต็ม
               </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 mt-auto sticky bottom-0 bg-[#f4f6f8] pb-2 z-10">
        <Button variant="outline" onClick={onClose} disabled={isSaving} className="rounded-lg h-11 px-6 font-bold text-slate-600 border-slate-300 hover:bg-slate-100">
          ยกเลิก
        </Button>
        <Button onClick={handleSubmit} disabled={isSaving} className="rounded-lg h-11 px-8 bg-[#003366] hover:bg-blue-900 text-white font-bold shadow-md">
          {isSaving ? <><Loader2 className="mr-2 size-4 animate-spin" /> กำลังบันทึก...</> : "บันทึกข้อมูล"}
        </Button>
      </div>
    </div>
  )
}

function MaintenanceGridCard({ record, vehicles, isLatestRepair, onEdit, onFinishRepair, onDelete, isAdmin }) {
  const currentVehicle = vehicles.find(v => String(v.id) === String(record.vehicle_id));
  const isStillRepairing = currentVehicle?.status === "maintenance";
  // 🌟 ลบได้เฉพาะ admin และต้อง "คืนรถแล้ว" เท่านั้น (ไม่ใช่รายการที่กำลังบล็อกรถอยู่ตอนนี้)
  const canDelete = isAdmin && !(isStillRepairing && isLatestRepair);

  return (
    <Card className="border border-slate-200 shadow-sm hover:shadow-md transition-all rounded-xl overflow-hidden bg-white flex flex-col relative group">
      <div className={cn("p-4 border-b flex justify-between items-start", record.type === 'แจ้งรถเสีย' ? 'bg-rose-50/50 border-rose-100' : 'bg-slate-50 border-slate-100')}>
        <div>
          <p className="font-bold text-[#003366] text-base">{record.vehicle_plate || "-"}</p>
          <Badge variant="outline" className={cn("mt-1.5 font-bold rounded-md px-2 py-0.5 shadow-sm text-[10px]", record.type === 'แจ้งรถเสีย' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-600 border-slate-200')}>
            {decodeHtmlEntity(record.type)}
          </Badge>
        </div>
        <p className={`font-extrabold font-mono text-lg ${Number(record.cost) > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
          {Number(record.cost || 0).toLocaleString()} <span className="text-xs">฿</span>
        </p>
      </div>
      
      <div className="p-4 flex-1 flex flex-col gap-3">
        {record.image && (
          <div 
            onClick={() => window.open(getImageUrl(record.image), '_blank')}
            className="w-full h-32 rounded-lg border border-slate-200 overflow-hidden cursor-pointer relative group/img bg-slate-100"
            title="ดูรูปขนาดเต็ม"
          >
            <img src={getImageUrl(record.image)} className="w-full h-full object-cover mix-blend-multiply" alt="ภาพซ่อมบำรุง" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-xs font-bold flex items-center gap-1 bg-black/50 px-2.5 py-1.5 rounded-full backdrop-blur-sm"><Camera className="size-3"/> ดูภาพเต็ม</span>
            </div>
          </div>
        )}
        
        <div className="grid grid-cols-2 gap-2 mt-1">
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-0.5">วันที่ซ่อม/แจ้งเสีย</p>
            <p className="text-xs font-bold text-slate-700">{formatThaiDate(record.date)}</p>
          </div>
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
            <p className="text-[9px] text-slate-500 font-bold uppercase mb-0.5">กำหนดครั้งถัดไป</p>
            <p className="text-xs font-bold text-[#003366]">{formatThaiDate(record.next_due)}</p>
          </div>
        </div>
        
        <div className="text-xs text-slate-600 line-clamp-2 mt-1">
          <span className="font-bold text-slate-700">รายละเอียด:</span> {decodeHtmlEntity(record.description)}
        </div>
      </div>

      <div className="p-3 bg-slate-50 border-t border-slate-100 flex gap-2 justify-end flex-wrap">
        <Button variant="outline" size="sm" onClick={() => onEdit(record)} className="h-9 px-3 rounded-lg text-slate-600 border-slate-300 hover:bg-slate-100 font-bold bg-white">
          <Pencil className="size-3.5 mr-1.5" /> แก้ไข/ใส่ยอด
        </Button>
        {isStillRepairing && isLatestRepair ? (
          <Button size="sm" onClick={() => onFinishRepair(record.vehicle_id, record.vehicle_plate)} className="h-9 px-3 rounded-lg border-emerald-500 bg-white text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 font-bold shadow-sm border">
            <CheckCircle2 className="size-3.5 mr-1.5" /> คืนรถ
          </Button>
        ) : (
          <Badge variant="outline" className="h-9 px-3 flex items-center justify-center rounded-lg border-slate-200 bg-slate-100 text-slate-400 font-bold shadow-none">
            คืนแล้ว
          </Badge>
        )}
        {canDelete && (
          <Button
            variant="outline"
            size="icon"
            onClick={() => onDelete(record)}
            className="h-9 w-9 rounded-lg text-rose-600 hover:bg-rose-50 hover:text-rose-700 border-slate-200 shadow-sm shrink-0"
            title="ลบรายการนี้"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>
    </Card>
  )
}

export default function MaintenancePage({ auth, initialRecords = [], initialVehicles = [] }) {
  const { user } = auth;
  const [maintenanceRecords, setMaintenanceRecords] = useState(initialRecords)
  const [vehicles, setVehicles] = useState(initialVehicles)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editRecord, setEditRecord] = useState(null) 
  
  const [viewMode, setViewMode] = useState("list") 
  
  const [search, setSearch] = useState("")
  const [filterMonth, setFilterMonth] = useState("")

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const loadAllData = useCallback(() => {
    setLoading(true);
    router.reload({
      only: ['initialRecords', 'initialVehicles'],
      onFinish: () => setLoading(false)
    });
  }, []);

  useEffect(() => {
    setMaintenanceRecords(initialRecords);
    setVehicles(initialVehicles);
  }, [initialRecords, initialVehicles]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterMonth]);

  if (!user || user.role !== "admin") {
    return (
      <div className="flex h-screen flex-col items-center justify-center text-center font-sarabun bg-[#f4f6f8]">
        <div className="rounded-full bg-red-100 p-6 mb-4">
          <Wrench className="size-12 text-red-600" />
        </div>
        <h1 className="text-2xl font-bold text-slate-800">ไม่มีสิทธิ์เข้าถึง</h1>
        <p className="text-slate-500 mt-2">หน้านี้สงวนไว้สำหรับผู้ดูแลระบบ (Admin) เท่านั้น</p>
      </div>
    )
  }

  const handleSaveMaintenance = (payload) => {
    setIsSaving(true);
    const isEditing = !!payload.id;

    if (isEditing) {
      router.post(route('maintenance.update', payload.id), { ...payload, _method: 'put' }, {
        preserveScroll: true,
        onSuccess: () => {
          setDialogOpen(false);
          setEditRecord(null);
          Swal.fire({ icon: 'success', title: 'อัปเดตสำเร็จ', timer: 1500, showConfirmButton: false });
        },
        onError: (err) => Swal.fire('เกิดข้อผิดพลาด', Object.values(err)[0], 'error'),
        onFinish: () => setIsSaving(false)
      });
    } else {
      router.post(route('maintenance.store'), payload, {
        preserveScroll: true,
        onSuccess: () => {
          setDialogOpen(false);
          setEditRecord(null);
          Swal.fire({ icon: 'success', title: 'บันทึกสำเร็จ', text: 'เพิ่มประวัติและเปลี่ยนสถานะรถเป็น "ซ่อมบำรุง" แล้ว', timer: 2000, showConfirmButton: false });
        },
        onError: (err) => Swal.fire('เกิดข้อผิดพลาด', Object.values(err)[0], 'error'),
        onFinish: () => setIsSaving(false)
      });
    }
  }

  const handleFinishRepair = (vehicleId, plate) => {
    Swal.fire({
      title: `นำรถ ${plate} กลับมาใช้งาน?`,
      text: "ระบบจะเปลี่ยนสถานะรถคันนี้กลับเป็น 'ว่าง/พร้อมใช้งาน'",
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#10b981',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ใช่, ซ่อมเสร็จแล้ว',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        router.post(route('vehicles.update', vehicleId), { status: 'available', _method: 'put' }, {
          preserveScroll: true,
          onSuccess: () => {
            Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: `เปลี่ยนสถานะรถ ${plate} เป็นว่างพร้อมใช้แล้ว`, timer: 2000, showConfirmButton: false });
          },
          onError: (err) => Swal.fire('เกิดข้อผิดพลาด', Object.values(err)[0], 'error')
        });
      }
    });
  }

  // 🌟 ใหม่: ลบรายการซ่อมบำรุง 🌟
  const handleDeleteRecord = (record) => {
    Swal.fire({
      title: 'ลบรายการนี้?',
      html: `ต้องการลบประวัติ "<b>${decodeHtmlEntity(record.type)}</b>" ของรถ <b>${record.vehicle_plate || '-'}</b> ใช่หรือไม่?<br/><span style="color:#dc2626;font-weight:bold;">การลบนี้ไม่สามารถกู้คืนได้</span>`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ยืนยันลบ',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        router.post(route('maintenance.destroy', record.id), { _method: 'delete' }, {
          preserveScroll: true,
          onSuccess: () => {
            Swal.fire({ icon: 'success', title: 'ลบรายการสำเร็จ', timer: 1500, showConfirmButton: false });
          },
          onError: () => {
            Swal.fire({ icon: 'error', title: 'ผิดพลาด', text: 'ไม่สามารถลบรายการได้ กรุณาลองใหม่อีกครั้ง', confirmButtonColor: '#003366' });
          }
        });
      }
    });
  }

  const latestRepairByVehicle = useMemo(() => {
    const map = {};
    maintenanceRecords.forEach(r => {
      if (!map[r.vehicle_id] || Number(r.id) > Number(map[r.vehicle_id].id)) {
        map[r.vehicle_id] = r;
      }
    });
    return map;
  }, [maintenanceRecords]);

  const filtered = useMemo(() => {
    const list = maintenanceRecords.filter((m) => {
      const plate = m.vehicle_plate || ""
      const type = decodeHtmlEntity(m.type) || ""
      const description = decodeHtmlEntity(m.description) || ""

      const matchesSearch = plate.toLowerCase().includes(search.toLowerCase()) ||
                            type.toLowerCase().includes(search.toLowerCase()) ||
                            description.toLowerCase().includes(search.toLowerCase());

      let matchesMonth = true;
      if (filterMonth !== "") {
        matchesMonth = m.date?.startsWith(filterMonth);
      }

      return matchesSearch && matchesMonth;
    });

    return list.sort((a, b) => Number(b.id) - Number(a.id));
  }, [maintenanceRecords, search, filterMonth])

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedRecords = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalCost = useMemo(() => {
    return maintenanceRecords.reduce((sum, m) => sum + Number(m.cost || 0), 0)
  }, [maintenanceRecords])

  const maintenanceVehicleCount = useMemo(() => {
    return vehicles.filter((v) => v.status === "maintenance").length
  }, [vehicles])

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="ระบบซ่อมบำรุง" />
      </div>

      <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-7xl mx-auto relative z-10 w-full">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold text-[#003366] tracking-tight drop-shadow-sm">ระบบซ่อมบำรุง</h1>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={loadAllData} 
                disabled={loading}
                className="h-8 w-8 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#003366] transition-all shadow-sm"
                title="รีเฟรชข้อมูล"
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </Button>
            </div>
            <p className="text-sm font-medium text-slate-600 mt-1 drop-shadow-sm">บันทึกประวัติ อัปเดตค่าใช้จ่าย และจัดการรถเสีย</p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if(!open) setEditRecord(null); }}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditRecord(null)} className="h-11 rounded-lg px-6 font-bold shadow-sm bg-[#003366] hover:bg-blue-900 text-white transition-all hover:scale-[1.02]">
                <Plus className="mr-2 size-4" />
                เพิ่มรายการซ่อม
              </Button>
            </DialogTrigger>

            <DialogContent className="w-[95vw] max-w-[560px] border border-slate-200 rounded-2xl shadow-2xl p-0 overflow-hidden bg-[#f4f6f8] text-black [&>button]:hidden flex flex-col max-h-[90vh]">
              <DialogHeader className="bg-[#003366] text-white p-6 pb-5 relative shrink-0">
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  {editRecord ? <Pencil className="size-5" /> : <Wrench className="size-5" />}
                  {editRecord ? "แก้ไขข้อมูลซ่อมบำรุง" : "บันทึกการซ่อมบำรุงใหม่"}
                </DialogTitle>
                <DialogDescription className="hidden">
                  ฟอร์มบันทึกรายละเอียดการซ่อมรถ
                </DialogDescription>
                <button
                  onClick={() => { setDialogOpen(false); setEditRecord(null); }}
                  className="absolute right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-all font-bold"
                >
                  <span className="text-sm hidden sm:inline">ปิด</span>
                  <XCircle className="size-4" />
                </button>
              </DialogHeader>

              <AddMaintenanceForm
                record={editRecord} 
                vehicles={vehicles}
                onClose={() => { setDialogOpen(false); setEditRecord(null); }}
                onSave={handleSaveMaintenance} 
                isSaving={isSaving}
              />
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card className="border border-slate-200 shadow-sm rounded-xl bg-white overflow-hidden">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <Wrench className="size-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">รายการซ่อมทั้งหมด</p>
                <p className="text-3xl font-extrabold text-[#003366] leading-none mt-1">
                  {maintenanceRecords.length} <span className="text-sm font-medium text-slate-500">รายการ</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm rounded-xl bg-white overflow-hidden">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <CalendarClock className="size-6" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">รถรอซ่อม</p>
                <p className="text-3xl font-extrabold text-[#003366] leading-none mt-1">
                  {maintenanceVehicleCount} <span className="text-sm font-medium text-slate-500">คัน</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 shadow-sm rounded-xl bg-white overflow-hidden">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="flex size-12 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                <span className="text-xl font-extrabold">฿</span>
              </div>
              <div>
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">ค่าใช้จ่ายรวม</p>
                <p className="text-3xl font-extrabold text-[#003366] leading-none mt-1">
                  {totalCost.toLocaleString()} <span className="text-sm font-medium text-slate-500">บาท</span>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 sm:max-w-[200px] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-11">
            <CalendarDays className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="month"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
              className="pl-11 h-full w-full border-none bg-transparent focus-visible:ring-0 text-black"
              title="เลือกเดือนที่ต้องการดูข้อมูล"
            />
          </div>

          <div className="relative flex-[2] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-11">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="ค้นหาทะเบียนรถ, อาการ, ประเภทการซ่อม..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 h-full w-full border-none bg-transparent focus-visible:ring-0 text-black placeholder:text-slate-400"
            />
          </div>

          <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-sm shrink-0 h-11">
            <Button variant="ghost" size="sm" onClick={() => setViewMode("grid")} className={cn("h-full px-4 rounded-lg text-sm font-bold transition-all", viewMode === "grid" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200")}>
              <LayoutGrid className="size-4 mr-2" /> การ์ด
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setViewMode("list")} className={cn("h-full px-4 rounded-lg text-sm font-bold transition-all", viewMode === "list" ? "bg-white text-[#003366] shadow-sm border border-slate-200" : "text-slate-500 hover:text-slate-700 hover:bg-slate-200")}>
              <List className="size-4 mr-2" /> รายการ
            </Button>
          </div>
        </div>

        <div className="mt-1">
          {loading ? (
            <div className="text-center text-slate-500 py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
              <Loader2 className="animate-spin mx-auto mb-3 text-[#003366] size-8" />
              <p className="font-bold">กำลังโหลดข้อมูล...</p>
            </div>
          ) : paginatedRecords.length === 0 ? (
            <div className="text-center text-slate-400 py-20 bg-white rounded-xl border border-slate-200 shadow-sm">
              ไม่พบประวัติซ่อมบำรุง {filterMonth !== "" && `สำหรับเดือนที่เลือก`}
            </div>
          ) : (
            <>
              {(viewMode === "grid" || (typeof window !== 'undefined' && window.innerWidth < 640)) && (
                <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-300", viewMode === "list" ? "sm:hidden" : "")}>
                  {paginatedRecords.map(record => {
                    const isLatestRepair = latestRepairByVehicle[record.vehicle_id]?.id === record.id;
                    return (
                      <MaintenanceGridCard 
                        key={record.id} 
                        record={record} 
                        vehicles={vehicles}
                        isLatestRepair={isLatestRepair}
                        onEdit={(r) => { setEditRecord(r); setDialogOpen(true); }} 
                        onFinishRepair={handleFinishRepair}
                        onDelete={handleDeleteRecord}
                        isAdmin={user?.role === 'admin'}
                      />
                    );
                  })}
                </div>
              )}

              <div className={cn("overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-sm animate-in fade-in duration-300", viewMode === "grid" ? "hidden" : "hidden sm:block")}>
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow className="border-b border-slate-200">
                      <TableHead className="pl-6 font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">รถ</TableHead>
                      <TableHead className="font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4 w-[200px]">ประเภทซ่อม/ปัญหา</TableHead>
                      <TableHead className="hidden sm:table-cell font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">วันที่</TableHead>
                      <TableHead className="hidden md:table-cell font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">ครั้งถัดไป</TableHead>
                      <TableHead className="font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">ค่าใช้จ่าย</TableHead>
                      <TableHead className="hidden lg:table-cell font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">รายละเอียด</TableHead>
                      <TableHead className="text-right pr-6 font-bold uppercase text-[11px] text-[#003366] tracking-wider py-4">จัดการ / สถานะ</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {paginatedRecords.map((record) => {
                      const currentVehicle = vehicles.find(v => String(v.id) === String(record.vehicle_id));
                      const isStillRepairing = currentVehicle?.status === "maintenance";
                      const isLatestRepair = latestRepairByVehicle[record.vehicle_id]?.id === record.id;

                      return (
                        <TableRow key={record.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                          <TableCell className="pl-6 font-bold text-slate-800 py-4 whitespace-nowrap">
                            {record.vehicle_plate || "-"}
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col items-start gap-1.5">
                              <Badge variant="outline" className={cn("font-bold rounded-md px-2 py-0.5 shadow-sm text-[11px]", record.type === 'แจ้งรถเสีย' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-600 border-slate-200')}>
                                {decodeHtmlEntity(record.type)}
                              </Badge>
                              {record.image && (
                                <button 
                                  onClick={() => window.open(getImageUrl(record.image), '_blank')}
                                  className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded transition-colors shadow-sm"
                                  title="ดูภาพประกอบอาการเสีย"
                                >
                                  <Camera className="size-3" /> มีภาพรถเสีย
                                </button>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="hidden sm:table-cell font-medium text-slate-600 whitespace-nowrap">
                            {formatThaiDate(record.date)}
                          </TableCell>

                          <TableCell className="hidden md:table-cell font-bold text-[#003366] whitespace-nowrap">
                            {formatThaiDate(record.next_due)}
                          </TableCell>

                          <TableCell className={`font-extrabold font-mono whitespace-nowrap ${Number(record.cost) > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                            {Number(record.cost || 0).toLocaleString()} <span className="text-[10px]">฿</span>
                          </TableCell>

                          <TableCell className="hidden max-w-[200px] xl:max-w-[300px] text-slate-500 text-sm lg:table-cell">
                            <span className="line-clamp-2" title={decodeHtmlEntity(record.description)}>{decodeHtmlEntity(record.description)}</span>
                          </TableCell>

                          <TableCell className="text-right pr-6 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-2">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                title="แก้ไขรายการ / ใส่ค่าใช้จ่าย"
                                className="size-8 rounded-md text-slate-500 hover:text-[#003366] hover:bg-slate-200"
                                onClick={() => {
                                  setEditRecord(record);
                                  setDialogOpen(true);
                                }}
                              >
                                <Pencil className="size-4" />
                              </Button>

                              {isStillRepairing && isLatestRepair ? (
                                <Button 
                                  size="sm" 
                                  variant="outline" 
                                  className="h-8 rounded-md border-emerald-500 text-emerald-600 hover:bg-emerald-50 font-bold bg-white shadow-sm"
                                  onClick={() => handleFinishRepair(record.vehicle_id, record.vehicle_plate)}
                                >
                                  <CheckCircle2 className="size-3.5 mr-1.5" /> คืนรถ
                                </Button>
                              ) : (
                                <Badge variant="outline" className="h-8 px-3 rounded-md border-slate-200 bg-slate-50 text-slate-400 font-bold shadow-none">
                                  คืนแล้ว
                                </Badge>
                              )}

                              {(user?.role === 'admin') && !(isStillRepairing && isLatestRepair) && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  title="ลบรายการนี้"
                                  className="size-8 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                  onClick={() => handleDeleteRecord(record)}
                                >
                                  <Trash2 className="size-4" />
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
                    แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{filtered.length}</span> รายการ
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
    </div>
  )
}

MaintenancePage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);