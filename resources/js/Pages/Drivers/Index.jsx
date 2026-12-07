import { useState, useEffect, useCallback } from "react"
import { router } from '@inertiajs/react'
import { 
  Plus, Search, Pencil, Trash2, Loader2, 
  UserCheck, Users, Car, Info, Link as LinkIcon,
  UserCircle, CreditCard, Settings, AlertCircle, AlertTriangle, RefreshCw, Smartphone
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header" 
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import Swal from 'sweetalert2'

const statusMap = {
  available: { label: "ว่าง / พร้อมทำงาน", className: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  busy:      { label: "กำลังปฏิบัติงาน",   className: "bg-amber-50 text-amber-700 border-amber-200",    dot: "bg-amber-500"   },
  inactive:  { label: "หยุดงาน",           className: "bg-slate-50 text-slate-700 border-slate-200",    dot: "bg-slate-400"   },
}

const formatThaiDate = (dateString) => {
  if (!dateString) return "-";
  return new Intl.DateTimeFormat('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(dateString));
};

const checkExpiryStatus = (dateString) => {
  if (!dateString) return { status: 'none', label: '-', color: 'text-slate-500' };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((new Date(dateString) - today) / 86400000);
  if (diffDays < 0)  return { status: 'expired',       label: 'หมดอายุแล้ว',     color: 'text-rose-600',  bg: 'bg-rose-50',  border: 'border-rose-200',  icon: <AlertCircle className="size-3 mr-1" /> };
  if (diffDays <= 30) return { status: 'expiring_soon', label: `เหลือ ${diffDays} วัน`, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', icon: <AlertTriangle className="size-3 mr-1" /> };
  return { status: 'valid', label: '', color: 'text-slate-500', bg: '', icon: null };
};

// ── StatCard ──
function StatCard({ title, value, icon, color }) {
  const styles = {
    blue:    { bg: "bg-blue-50",    border: "border-blue-100"    },
    emerald: { bg: "bg-emerald-50", border: "border-emerald-100" },
    amber:   { bg: "bg-amber-50",   border: "border-amber-100"   },
  }
  return (
    <Card className={`border ${styles[color].border} shadow-sm bg-white rounded-xl text-black hover:scale-[1.02] transition-transform`}>
      <CardContent className="p-5 flex items-center gap-4">
        <div className={`p-3 rounded-lg ${styles[color].bg} shrink-0`}>{icon}</div>
        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest leading-none">{title}</p>
          <p className="text-3xl font-extrabold text-[#003366] mt-1.5 leading-none">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ── DriverForm ──
function DriverForm({ driver, users, driversList, onClose, onSave }) {
  const [form, setForm] = useState({
    name: driver?.name || "",
    phone: driver?.phone || "",
    license_number: driver?.license_number || "",
    license_type: driver?.license_type || "",
    license_expiry: driver?.license_expiry || "",
    status: driver?.status || "available",
    user_id: driver?.user_id ? String(driver.user_id) : "none"
  })
  const [isSaving, setIsSaving] = useState(false)

  const predefinedTypes = ["รถยนต์ส่วนบุคคล", "ท.1 (รถบรรทุก)", "ท.2 (รถโดยสารสาธารณะ)", "ท.3 (รถบัส/รถพ่วง)", "รถจักรยานยนต์"];
  const initialType = driver?.license_type || "";
  const isCustomInitial = initialType !== "" && !predefinedTypes.includes(initialType);
  
  const [licenseDropdown, setLicenseDropdown] = useState(isCustomInitial ? "อื่นๆ" : initialType);
  const [customLicense, setCustomLicense] = useState(isCustomInitial ? initialType : "");

  const handleLicenseDropdownChange = (v) => {
    setLicenseDropdown(v);
    if (v !== "อื่นๆ") {
      setForm({ ...form, license_type: v });
    } else {
      setForm({ ...form, license_type: customLicense });
    }
  };

  const handleCustomLicenseChange = (e) => {
    const val = e.target.value;
    setCustomLicense(val);
    setForm({ ...form, license_type: val });
  };

  const handlePhoneChange = (e) => {
    const onlyNums = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
    setForm({ ...form, phone: onlyNums });
  };

  const handleLicenseNumberChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, '').slice(0, 13);
    let formattedValue = '';
    
    if (rawValue.length > 0) formattedValue += rawValue.substring(0, 1);
    if (rawValue.length > 1) formattedValue += '-' + rawValue.substring(1, 5);
    if (rawValue.length > 5) formattedValue += '-' + rawValue.substring(5, 10);
    if (rawValue.length > 10) formattedValue += '-' + rawValue.substring(10, 12);
    if (rawValue.length > 12) formattedValue += '-' + rawValue.substring(12, 13);

    setForm({ ...form, license_number: formattedValue });
  };

  const availableUsers = users.filter((u) => {
    if (String(u.id) === form.user_id) return true; 
    const isAlreadyLinked = driversList.some((d) => String(d.user_id) === String(u.id));
    return !isAlreadyLinked; 
  });

  return (
    <div className="space-y-5 py-2 font-sarabun text-black overflow-y-auto max-h-[70vh] px-1">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-[#003366]">
          <UserCircle className="size-4" />
          <h3 className="font-bold text-sm">ข้อมูลบุคคล</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">ชื่อ-นามสกุล <span className="text-red-500">*</span></Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="เช่น นายสมชาย ใจดี" className="rounded-lg h-11 border-slate-300 text-black focus-visible:ring-[#003366]" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">เบอร์โทรศัพท์ (สูงสุด 10 หลัก)</Label>
            <Input value={form.phone} onChange={handlePhoneChange} placeholder="เช่น 0812345678" maxLength={10} className="rounded-lg h-11 border-slate-300 text-black font-mono tracking-wide focus-visible:ring-[#003366]" />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200" />

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-[#003366]">
          <CreditCard className="size-4" />
          <h3 className="font-bold text-sm">ข้อมูลใบขับขี่</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">เลขที่ใบขับขี่</Label>
            <Input value={form.license_number} onChange={handleLicenseNumberChange} placeholder="x-xxxx-xxxxx-xx-x" maxLength={17} className="rounded-lg h-11 border-slate-300 text-black font-mono tracking-wide focus-visible:ring-[#003366]" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">ประเภทใบขับขี่</Label>
            <Select value={licenseDropdown} onValueChange={handleLicenseDropdownChange}>
              <SelectTrigger className="rounded-lg h-11 border-slate-300 text-black font-bold focus:ring-[#003366]">
                <SelectValue placeholder="-- เลือกประเภท --" />
              </SelectTrigger>
              <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                <SelectItem value="รถยนต์ส่วนบุคคล">รถยนต์ส่วนบุคคล (เก๋ง/กระบะ)</SelectItem>
                <SelectItem value="ท.1 (รถบรรทุก)">ท.1 (รถบรรทุกส่วนบุคคล)</SelectItem>
                <SelectItem value="ท.2 (รถโดยสารสาธารณะ)">ท.2 (รถตู้/ป้ายเหลือง)</SelectItem>
                <SelectItem value="ท.3 (รถบัส/รถพ่วง)">ท.3 (รถบัส/รถพ่วง)</SelectItem>
                <SelectItem value="รถจักรยานยนต์">รถจักรยานยนต์</SelectItem>
                <SelectItem value="อื่นๆ">อื่นๆ (ระบุเอง)</SelectItem>
              </SelectContent>
            </Select>
            {licenseDropdown === "อื่นๆ" && (
              <Input value={customLicense} onChange={handleCustomLicenseChange} placeholder="โปรดระบุประเภทใบขับขี่..." className="rounded-lg h-11 text-black mt-2 border-slate-300 focus-visible:ring-[#003366] bg-slate-50" autoFocus />
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-600">วันหมดอายุ</Label>
            <Input type="date" value={form.license_expiry} onChange={(e) => setForm({ ...form, license_expiry: e.target.value })} className="rounded-lg h-11 border-slate-300 text-black focus-visible:ring-[#003366]" />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200" />

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-[#003366]">
          <Settings className="size-4" />
          <h3 className="font-bold text-sm">การใช้งานระบบ</h3>
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-bold text-slate-600">สถานะการทำงาน</Label>
          <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
            <SelectTrigger className="rounded-lg h-11 border-slate-300 text-black font-bold focus:ring-[#003366]"><SelectValue /></SelectTrigger>
            <SelectContent className="font-sarabun bg-white text-black border-slate-200">
              <SelectItem value="available">ว่าง / พร้อมทำงาน</SelectItem>
              <SelectItem value="busy">กำลังปฏิบัติงาน</SelectItem>
              <SelectItem value="inactive">หยุดงาน / ลางาน</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 space-y-3 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><Smartphone className="size-20" /></div>
          <div className="relative z-10">
            <Label className="text-sm font-bold text-[#003366] flex items-center gap-1.5 mb-2">
              <LinkIcon className="size-4" /> จับคู่บัญชีผู้ใช้งาน (กำหนดอีเมลเข้าสู่ระบบ)
            </Label>
            <div className="text-xs text-slate-600 leading-relaxed font-medium space-y-1.5">
              <p>
                โปรดเลือก <b>อีเมล</b> ที่พนักงานคนนี้ใช้สมัครสมาชิก ขั้นตอนนี้สำคัญมากเพราะจะช่วยให้ระบบจดจำตัวตนของพนักงานได้ โดยมีผลดังนี้:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700">
                <li>อนุญาตให้พนักงาน <b>ล็อกอินเข้าสู่ระบบ</b> ด้วยอีเมลที่เลือกได้</li>
                <li>ระบบจะส่งงานที่ได้รับอนุมัติไปแสดงที่หน้า <b>"สมุดบันทึกการใช้รถ"</b> ของพนักงานคนนี้โดยตรง</li>
                <li>เพื่อให้พนักงานสามารถกดเริ่มงาน, บันทึกเลขไมล์, และแนบใบเสร็จค่าน้ำมันได้</li>
              </ul>
            </div>
          </div>
          
          <div className="relative z-10">
            <Select value={form.user_id} onValueChange={(v) => setForm({ ...form, user_id: v })}>
              <SelectTrigger className={cn("rounded-lg h-11 bg-white border-blue-300 focus:ring-[#003366] font-bold text-sm", form.user_id === "none" ? "text-slate-500" : "text-[#003366]")}>
                <SelectValue placeholder="-- เลือกอีเมลผู้ใช้งาน --" />
              </SelectTrigger>
              <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                <SelectItem value="none" className="text-slate-500 font-bold">-- ไม่ผูกบัญชี --</SelectItem>
                {availableUsers.map(u => {
                  const deptText = u.department ? ` | แผนก: ${u.department}` : "";
                  return (
                    <SelectItem key={u.id} value={String(u.id)} className="font-bold">
                      {u.name || 'ไม่ระบุชื่อ'} 
                      <span className="text-slate-500 font-normal ml-1">
                        {deptText} ({u.email})
                      </span>
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
          
          {form.user_id === "none" && (
            <p className="text-[11px] font-bold text-rose-600 flex items-center gap-1 relative z-10">
              <AlertCircle className="size-3" /> หากไม่ผูกบัญชี พนักงานคนนี้จะไม่มีสิทธิ์ล็อกอินเข้าใช้งานระบบ
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
        <Button variant="outline" onClick={onClose} disabled={isSaving} className="rounded-lg border-slate-300 text-slate-600 hover:bg-slate-100 font-bold h-11 px-6">ยกเลิก</Button>
        <Button
          onClick={() => {
            if (!form.name) { Swal.fire({ icon: 'warning', title: 'กรุณากรอกชื่อ', confirmButtonColor: '#003366' }); return; }
            if (licenseDropdown === "อื่นๆ" && !customLicense.trim()) {
              Swal.fire({ icon: 'warning', title: 'กรุณาระบุประเภทใบขับขี่', confirmButtonColor: '#003366' }); return;
            }
            setIsSaving(true)
            onSave({ ...form, user_id: form.user_id === "none" ? null : form.user_id })
          }}
          disabled={isSaving}
          className="bg-[#003366] hover:bg-blue-900 text-white font-bold px-8 h-11 rounded-lg shadow-sm transition-transform hover:scale-[1.02]"
        >
          {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} บันทึกข้อมูล
        </Button>
      </div>
    </div>
  )
}

// ── DriverCard (Mobile) ──
function DriverCard({ driver, onEdit, onDelete }) {
  const status = statusMap[driver.status] || statusMap.inactive
  const expiry = checkExpiryStatus(driver.license_expiry)
  
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-start gap-3">
      <div className="shrink-0 size-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 mt-0.5 border border-slate-200">
        <UserCircle className="size-6" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-bold text-[#003366] text-sm">{driver.name}</p>
          {driver.user_id && (
            <span className="text-[10px] text-[#003366] font-bold bg-blue-50 px-1.5 py-0.5 rounded-md border border-blue-200 flex items-center gap-0.5">
              <LinkIcon className="size-2.5" /> ผูกบัญชีแล้ว
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-0.5 font-medium">{driver.phone || "ไม่ระบุเบอร์"}</p>

        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <Badge variant="outline" className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${status.className}`}>
            <span className={`size-1.5 rounded-full mr-1.5 ${status.dot}`} /> {status.label}
          </Badge>
          {expiry.status !== 'valid' && expiry.status !== 'none' && (
            <span className={`text-[10px] font-bold ${expiry.color} ${expiry.bg} ${expiry.border} border px-1.5 py-0.5 rounded-md flex items-center`}>
              {expiry.icon} {expiry.label}
            </span>
          )}
        </div>
        {driver.license_expiry && (
          <p className="text-[10px] text-slate-500 mt-1.5 font-mono font-medium">
            ใบขับขี่หมด: {formatThaiDate(driver.license_expiry)}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5 shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500 hover:text-[#003366] hover:bg-slate-100 border border-transparent hover:border-slate-300" onClick={() => onEdit(driver)}>
          <Pencil className="size-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200" onClick={() => onDelete(driver.id)}>
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

// ── Main Page ──
export default function DriversPage({ initialDrivers = [], users = [] }) {
  const [drivers, setDrivers] = useState(initialDrivers)
  const [search, setSearch] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDriver, setEditDriver] = useState(null)
  const [driverPrefill, setDriverPrefill] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => { setDrivers(initialDrivers); }, [initialDrivers]);

  // 🌟 ถ้ามาจากหน้าจัดการสมาชิกพร้อม ?link_email=... ให้เปิดฟอร์ม "เพิ่มคนขับใหม่"
  // แล้วกรอกชื่อ + ผูกอีเมลผู้ใช้ให้อัตโนมัติ 🌟
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkEmail = params.get('link_email');
    if (!linkEmail) return;

    const matchedUser = users.find(u => u.email === linkEmail);
    if (matchedUser) {
      const alreadyLinked = drivers.some(d => String(d.user_id) === String(matchedUser.id));
      if (alreadyLinked) {
        Swal.fire({ icon: 'info', title: 'ผูกบัญชีนี้ไว้แล้ว', text: `บัญชี ${matchedUser.email} ถูกผูกกับคนขับในระบบอยู่แล้ว`, confirmButtonColor: '#003366' });
      } else {
        setDriverPrefill({ name: matchedUser.name || "", user_id: String(matchedUser.id) });
        setDialogOpen(true);
      }
    } else {
      Swal.fire({ icon: 'warning', title: 'ไม่พบบัญชีผู้ใช้', text: `ไม่พบบัญชีอีเมล ${linkEmail} ในระบบ กรุณาเลือกผูกบัญชีเองในฟอร์ม`, confirmButtonColor: '#003366' });
    }

    // เคลียร์ query string ออกจาก URL กันเปิดซ้ำตอนรีเฟรชหน้า
    window.history.replaceState({}, '', window.location.pathname);
  }, []);

  const loadAllData = useCallback(() => {
    setLoading(true);
    // เปลี่ยนมาใช้ router.get ป้องกัน Error ตอนรีเฟรชข้อมูล
    router.get(route('drivers.index'), {}, { only: ['initialDrivers', 'users'], onFinish: () => setLoading(false) });
  }, []);

  // 🌟 จุดที่ 1: เปลี่ยนให้ใช้ POST พร้อม _method: 'put' สำหรับการอัปเดต 🌟
  const saveDriver = (data) => {
    if (editDriver) {
      router.post(route('drivers.update', editDriver.id), { ...data, _method: 'put' }, {
        onSuccess: () => {
          setDialogOpen(false); setEditDriver(null);
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: 'บันทึกข้อมูลเรียบร้อยแล้ว', timer: 1500, showConfirmButton: false });
        },
        onError: (errors) => Swal.fire({ icon: 'error', title: 'ข้อมูลไม่ถูกต้อง', text: Object.values(errors)[0] })
      });
    } else {
      router.post(route('drivers.store'), data, {
        onSuccess: () => {
          setDialogOpen(false);
          Swal.fire({ icon: 'success', title: 'สำเร็จ!', text: 'เพิ่มข้อมูลเรียบร้อยแล้ว', timer: 1500, showConfirmButton: false });
        },
        onError: (errors) => Swal.fire({ icon: 'error', title: 'ข้อมูลไม่ถูกต้อง', text: Object.values(errors)[0] })
      });
    }
  }

  // 🌟 จุดที่ 2: เปลี่ยนให้ใช้ POST พร้อม _method: 'delete' สำหรับการลบ 🌟
  const handleDelete = (id) => {
    Swal.fire({ title: 'ยืนยันการลบ?', text: "ต้องการลบข้อมูลคนขับรายนี้?", icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'ยืนยัน', cancelButtonText: 'ยกเลิก' })
    .then((result) => {
      if (result.isConfirmed) {
        router.post(route('drivers.destroy', id), { _method: 'delete' }, {
          onSuccess: () => Swal.fire({ icon: 'success', title: 'ลบข้อมูลสำเร็จ', timer: 1500, showConfirmButton: false })
        });
      }
    })
  }

  const filtered = drivers.filter(d => d.name?.toLowerCase().includes(search.toLowerCase()))
  const stats = { total: drivers.length, available: drivers.filter(d => d.status === "available").length, busy: drivers.filter(d => d.status === "busy").length }

  return (
    <div className="flex-1 flex flex-col min-w-0 relative z-10">
      
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="จัดการคนขับรถ" />
      </div>

      <div className="p-4 md:p-8 space-y-6 relative z-10 max-w-7xl mx-auto w-full">

        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">จัดการคนขับรถ</h1>
              <Button variant="outline" size="icon" onClick={loadAllData} disabled={loading} className="h-9 w-9 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#003366] transition-all shadow-sm">
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </Button>
            </div>
            <p className="text-slate-600 text-sm font-medium mt-1">รายชื่อและสถานะความพร้อมของพนักงานขับรถ</p>
          </div>

          <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) { setEditDriver(null); setDriverPrefill(null); } }}>
            <DialogTrigger asChild>
              <Button className="bg-[#003366] hover:bg-blue-900 shadow-sm h-11 px-5 text-white font-bold rounded-lg shrink-0 transition-transform hover:scale-[1.02]">
                <Plus className="mr-1.5 size-4" />
                <span className="hidden sm:inline">เพิ่มคนขับใหม่</span>
                <span className="sm:hidden">เพิ่ม</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl rounded-xl border border-slate-200 shadow-2xl bg-white text-black p-0 overflow-hidden [&>button]:hidden" onInteractOutside={(e) => { e.preventDefault(); }}>
              <DialogHeader className="p-5 bg-[#003366] text-white relative">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  {editDriver ? <Pencil className="size-5 text-blue-200" /> : <Plus className="size-5 text-blue-200" />}
                  {editDriver ? "แก้ไขข้อมูลคนขับ" : "ลงทะเบียนคนขับใหม่"}
                </DialogTitle>
                <DialogDescription className="hidden">แบบฟอร์มเพิ่มหรือแก้ไขข้อมูลคนขับรถ</DialogDescription>
              </DialogHeader>
              <div className="px-5 pb-5 pt-3 bg-[#f4f6f8]">
                {driverPrefill && !editDriver && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-700">
                    <LinkIcon className="size-3.5 shrink-0 mt-0.5" />
                    <span>ระบบกรอกชื่อและผูกอีเมลให้อัตโนมัติจากหน้าจัดการสมาชิก กรุณากรอกเบอร์โทร/ใบขับขี่ให้ครบก่อนบันทึก</span>
                  </div>
                )}
                <DriverForm driver={editDriver || driverPrefill} users={users} driversList={drivers} onClose={() => setDialogOpen(false)} onSave={saveDriver} />
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
          <div className="col-span-2 lg:col-span-1">
            <StatCard title="คนขับทั้งหมด" value={stats.total} icon={<Users className="size-5 text-blue-600" />} color="blue" />
          </div>
          <StatCard title="คนขับที่ว่าง" value={stats.available} icon={<UserCheck className="size-5 text-emerald-600" />} color="emerald" />
          <StatCard title="กำลังปฏิบัติงาน" value={stats.busy} icon={<Car className="size-5 text-amber-600" />} color="amber" />
        </div>

        <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white rounded-xl">
          <CardHeader className="bg-slate-50 border-b border-slate-200 py-4 px-5">
            <div className="relative max-w-md">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input placeholder="ค้นหาชื่อคนขับ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10 h-11 rounded-lg border-slate-300 shadow-sm bg-white text-black focus-visible:ring-[#003366]" />
            </div>
          </CardHeader>

          <div className="md:hidden p-3 space-y-3 bg-[#f4f6f8]/50">
            {filtered.length > 0 ? filtered.map(driver => (
              <DriverCard key={driver.id} driver={driver} onEdit={(d) => { setEditDriver(d); setDialogOpen(true); }} onDelete={handleDelete} />
            )) : (
              <div className="py-16 flex flex-col items-center text-slate-500 bg-white rounded-xl border border-slate-200">
                <div className="p-4 rounded-full bg-slate-50 mb-3"><Info className="size-8 text-slate-400" /></div>
                <p className="text-sm font-semibold">ไม่พบรายชื่อคนขับรถในระบบ</p>
              </div>
            )}
          </div>

          <CardContent className="hidden md:block overflow-x-auto p-0">
            <Table>
              <TableHeader className="bg-slate-100">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="pl-6 py-4 font-bold text-[#003366] text-[11px] uppercase tracking-widest">ชื่อ-นามสกุล</TableHead>
                  <TableHead className="py-4 text-center font-bold text-[#003366] text-[11px] uppercase tracking-widest">เบอร์โทร</TableHead>
                  <TableHead className="py-4 text-center font-bold text-[#003366] text-[11px] uppercase tracking-widest">เลขใบขับขี่</TableHead>
                  <TableHead className="py-4 text-center font-bold text-[#003366] text-[11px] uppercase tracking-widest">วันหมดอายุ</TableHead>
                  <TableHead className="py-4 text-center font-bold text-[#003366] text-[11px] uppercase tracking-widest">สถานะ</TableHead>
                  <TableHead className="py-4 pr-6 text-right font-bold text-[#003366] text-[11px] uppercase tracking-widest">จัดการ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length > 0 ? filtered.map(driver => {
                  const status = statusMap[driver.status] || statusMap.inactive
                  const expiry = checkExpiryStatus(driver.license_expiry)
                  return (
                    <TableRow key={driver.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200 text-black">
                      <TableCell className="pl-6 py-4">
                        <p className="font-bold text-slate-900">{driver.name}</p>
                        {driver.user_id && (
                          <p className="text-[10px] text-[#003366] font-bold flex items-center mt-1.5 bg-blue-50 w-fit px-2 py-0.5 rounded-md border border-blue-200">
                            <LinkIcon className="size-3 mr-1" /> ผูกบัญชีแล้ว
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-bold text-slate-600 text-sm">{driver.phone || "-"}</TableCell>
                      <TableCell className="text-center">
                        <p className="font-mono font-bold text-[#003366] text-xs">{driver.license_number || "-"}</p>
                        {driver.license_type && <p className="text-[10px] text-slate-500 mt-1 font-medium">{driver.license_type}</p>}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`font-bold text-xs ${expiry.color}`}>{formatThaiDate(driver.license_expiry)}</span>
                        {expiry.status !== 'valid' && expiry.status !== 'none' && (
                          <div className={`text-[9px] font-bold ${expiry.color} ${expiry.bg} px-1.5 py-0.5 rounded-md mt-1.5 flex items-center justify-center border ${expiry.border} mx-auto w-fit`}>
                            {expiry.icon} {expiry.label}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`px-2.5 py-0.5 rounded-md border ${status.className} font-bold text-[11px] shadow-sm`}>
                          <span className={`size-1.5 rounded-full mr-1.5 ${status.dot}`} /> {status.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-md text-slate-500 hover:text-[#003366] hover:bg-slate-100 border border-transparent hover:border-slate-300" onClick={() => { setEditDriver(driver); setDialogOpen(true); }}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-md text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200" onClick={() => handleDelete(driver.id)}>
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                }) : (
                  <TableRow><TableCell colSpan={6} className="h-48 text-center text-slate-500">
                    <div className="p-4 rounded-full bg-slate-50 border border-slate-200 w-fit mx-auto mb-3 shadow-sm"><Info className="size-8 text-slate-400" /></div>
                    <p className="font-bold text-slate-600">ไม่พบรายชื่อคนขับรถในระบบ</p>
                  </TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

DriversPage.layout = (page) => (
  <SidebarProvider>
    <div className="min-h-screen flex w-full font-sarabun text-black relative bg-[#f4f6f8] pb-12">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);