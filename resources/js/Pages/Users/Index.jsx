import { useState, useCallback, useEffect } from "react"
import { router } from "@inertiajs/react"
import { cn } from "@/lib/utils"
import { 
  Users, ShieldCheck, UserCog, Search, 
  Pencil, Loader2, FileSearch, UserCheck, 
  Info, CheckCircle2, UserCircle, Briefcase, RefreshCw, XCircle,
  PlusCircle, Mail, KeyRound, Trash2, Eye, EyeOff, Phone
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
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
import Swal from 'sweetalert2'

const getRoleLabel = (role) => {
  const roles = {
    admin: "ผู้ดูแลระบบ",
    reviewer: "ผู้ตรวจสอบ",
    approver: "ผู้อนุมัติ",
    driver: "พนักงานขับรถ",
    user: "ผู้ใช้ทั่วไป"
  };
  return roles[role] || role;
};

const getRoleBadgeColor = (role) => {
  const colors = {
    admin: "bg-red-50 text-red-600 border-red-200",
    reviewer: "bg-orange-50 text-orange-600 border-orange-200",
    approver: "bg-purple-50 text-purple-600 border-purple-200",
    driver: "bg-emerald-50 text-emerald-600 border-emerald-200",
    user: "bg-blue-50 text-blue-600 border-blue-200"
  };
  return colors[role] || "bg-slate-100 text-slate-600 border-slate-200";
};

const translateError = (errorMsg) => {
  if (!errorMsg) return "เกิดข้อผิดพลาดบางอย่าง กรุณาลองใหม่";
  const msg = errorMsg.toLowerCase();
  
  if (msg.includes("email has already been taken")) {
    return "อีเมลนี้มีในระบบแล้ว กรุณาใช้อีเมลอื่นครับ";
  }
  if (msg.includes("password must be at least")) {
    return "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษรครับ";
  }
  return errorMsg; 
};

function StatCard({ title, value, icon, color }) {
  const styles = {
    blue:    { bg: "bg-blue-50",    border: "border-blue-100"    },
    red:     { bg: "bg-red-50",     border: "border-red-100"     },
    orange:  { bg: "bg-orange-50",  border: "border-orange-100"  },
    purple:  { bg: "bg-purple-50",  border: "border-purple-100"  },
    emerald: { bg: "bg-emerald-50", border: "border-emerald-100" },
  }
  return (
    <Card className={`border ${styles[color].border} shadow-sm bg-white rounded-xl text-black hover:scale-[1.02] transition-transform`}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`p-3 rounded-lg ${styles[color].bg} shrink-0`}>
          {icon}
        </div>
        <div>
          <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider leading-none">{title}</p>
          <p className="text-3xl font-extrabold text-[#003366] mt-1 leading-none">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function UserCard({ user: u, onEdit, onDelete, currentUser }) {
  const isInactive = u.status === 'inactive';
  const isSelf = currentUser?.id === u.id; 

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-3">
      <div className="shrink-0 size-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
        <UserCircle className="size-6" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-slate-900 text-sm truncate">{u.name}</p>
        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
          <Badge variant="outline" className={`px-2 py-0 rounded-md border text-[10px] font-bold ${getRoleBadgeColor(u.role)}`}>
            {getRoleLabel(u.role)}
          </Badge>
          {isInactive ? (
            <Badge variant="outline" className="px-2 py-0 rounded-md border border-rose-200 bg-rose-50 text-rose-600 text-[10px] font-bold">
              ระงับ
            </Badge>
          ) : (
            <Badge variant="outline" className="px-2 py-0 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 text-[10px] font-bold">
              ปกติ
            </Badge>
          )}
          {u.department && (
            <span className="text-[10px] text-slate-500 font-medium">{u.department}</span>
          )}
        </div>
      </div>
      
      <div className="flex flex-col gap-1 shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-500 hover:text-[#003366] hover:bg-slate-100 border border-transparent hover:border-slate-300 transition-colors"
          onClick={() => onEdit({ ...u, status: u.status || 'active', role: u.role || 'user', department: u.department || '', phone: u.phone || '' })}>
          <Pencil className="size-4" />
        </Button>
        {!isSelf && (
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
            onClick={() => onDelete(u)}>
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}

export default function UsersManagementPage({ auth, initialUsers = [] }) {
  const { user } = auth;
  const [users, setUsers] = useState(initialUsers);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  
  const [editUser, setEditUser] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    department: "",
    role: "user",
    status: "active",
    phone: "" // 🌟 เพิ่ม state เบอร์โทร 🌟
  });

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  const loadAllData = useCallback(() => {
    setLoading(true);
    router.get(route('users.index'), {}, {
      only: ['initialUsers'],
      onFinish: () => setLoading(false)
    });
  }, []);

  const handleUpdateProfile = (formData) => {
    if (!formData.name || !formData.email) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'กรุณากรอกชื่อ และอีเมลให้ครบถ้วน', confirmButtonColor: '#003366' });
      return;
    }

    setIsSaving(true);
    const originalUser = users.find(u => u.id === formData.id);
    const justBecameDriver = formData.role === 'driver' && originalUser?.role !== 'driver';

    router.post(route('users.update', formData.id), { ...formData, _method: 'put' }, {
      preserveScroll: true,
      onSuccess: () => {
        setEditUser(null);
        if (justBecameDriver) {
          Swal.fire({
            icon: 'success',
            title: 'อัปเดตข้อมูลสำเร็จ',
            html: `แก้ไขข้อมูลของคุณ <b>${formData.name}</b> เรียบร้อยแล้ว<br/><br/>เนื่องจากเปลี่ยนบทบาทเป็น <b>พนักงานขับรถ</b> กรุณาไปกรอกข้อมูลคนขับ (ใบขับขี่) ที่หน้าจัดการคนขับให้ครบถ้วน เพื่อผูกบัญชีนี้ให้สมบูรณ์`,
            showCancelButton: true,
            confirmButtonText: 'ไปหน้าจัดการคนขับเลย',
            cancelButtonText: 'ไว้ทีหลัง',
            confirmButtonColor: '#003366',
            cancelButtonColor: '#94a3b8',
          }).then((result) => {
            if (result.isConfirmed) {
              router.visit(route('drivers.index', { link_email: formData.email }));
            }
          });
        } else {
          Swal.fire({ icon: 'success', title: 'อัปเดตข้อมูลสำเร็จ', text: `แก้ไขข้อมูลของคุณ ${formData.name} เรียบร้อยแล้ว`, timer: 1500, showConfirmButton: false });
        }
      },
      onError: (errors) => {
        const errorMsg = translateError(Object.values(errors)[0]);
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: errorMsg, confirmButtonColor: '#003366' });
      },
      onFinish: () => setIsSaving(false)
    });
  }

  const handleCreateUser = () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'กรุณากรอกชื่อ อีเมล และรหัสผ่านให้ครบถ้วน', confirmButtonColor: '#003366' });
      return;
    }

    setIsSaving(true);
    const isDriver = newUser.role === 'driver';
    const createdName = newUser.name;
    const createdEmail = newUser.email;

    router.post(route('users.store'), newUser, {
      preserveScroll: true,
      onSuccess: () => {
        setIsAddModalOpen(false);
        setShowNewPassword(false);
        setNewUser({ name: "", email: "", password: "", department: "", role: "user", status: "active", phone: "" });
        if (isDriver) {
          Swal.fire({
            icon: 'success',
            title: 'เพิ่มสมาชิกสำเร็จ!',
            html: `บัญชีผู้ใช้ <b>${createdName}</b> ถูกสร้างเรียบร้อยแล้ว<br/><br/>เนื่องจากตั้งบทบาทเป็น <b>พนักงานขับรถ</b> กรุณาไปกรอกข้อมูลคนขับ (ใบขับขี่) ที่หน้าจัดการคนขับให้ครบถ้วน เพื่อผูกบัญชีนี้ให้สมบูรณ์`,
            showCancelButton: true,
            confirmButtonText: 'ไปหน้าจัดการคนขับเลย',
            cancelButtonText: 'ไว้ทีหลัง',
            confirmButtonColor: '#003366',
            cancelButtonColor: '#94a3b8',
          }).then((result) => {
            if (result.isConfirmed) {
              router.visit(route('drivers.index', { link_email: createdEmail }));
            }
          });
        } else {
          Swal.fire({ icon: 'success', title: 'เพิ่มสมาชิกสำเร็จ!', text: `บัญชีผู้ใช้ ${createdName} ถูกสร้างเรียบร้อยแล้ว`, timer: 1500, showConfirmButton: false });
        }
      },
      onError: (errors) => {
        const errorMsg = translateError(Object.values(errors)[0]);
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: errorMsg, confirmButtonColor: '#003366' });
      },
      onFinish: () => setIsSaving(false)
    });
  }

  const handleDeleteUser = (userToDelete) => {
    if (user.id === userToDelete.id) {
      Swal.fire({ icon: 'error', title: 'ไม่อนุญาต', text: 'คุณไม่สามารถลบบัญชีของตัวเองที่กำลังใช้งานอยู่ได้' });
      return;
    }

    Swal.fire({
      title: 'ยืนยันการลบบัญชี?',
      text: `คุณกำลังจะลบบัญชีของ "${userToDelete.name}" การกระทำนี้ไม่สามารถย้อนกลับได้!`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'ใช่, ลบทิ้งเลย',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (result.isConfirmed) {
        router.post(route('users.destroy', userToDelete.id), { _method: 'delete' }, {
          preserveScroll: true,
          onSuccess: () => {
            Swal.fire({ icon: 'success', title: 'ลบสำเร็จ!', text: 'บัญชีผู้ใช้นี้ถูกลบออกจากระบบแล้ว', timer: 1500, showConfirmButton: false });
          },
          onError: (errors) => {
            const errorMsg = translateError(Object.values(errors)[0]);
            Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: errorMsg, confirmButtonColor: '#003366' });
          }
        });
      }
    });
  };

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  )

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === "admin").length,
    reviewers: users.filter(u => u.role === "reviewer").length,
    approvers: users.filter(u => u.role === "approver").length,
    drivers: users.filter(u => u.role === "driver").length,
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        .swal2-container {
          pointer-events: auto !important;
          z-index: 99999 !important;
        }
      `}} />

      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        
        <div className="relative z-10 border-b border-slate-200 bg-white">
          <PageHeader title="จัดการสมาชิกและสิทธิ์" />
        </div>

        <div className="p-4 md:p-8 relative z-10 overflow-y-auto h-full">

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#003366]">จัดการสมาชิกและสิทธิ์</h1>
                <Button variant="outline" size="icon" onClick={loadAllData} disabled={loading}
                  className="h-9 w-9 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
                  title="รีเฟรชข้อมูล"
                >
                  <RefreshCw className={cn("size-4", loading && "animate-spin")} />
                </Button>
              </div>
              <p className="text-slate-600 text-xs md:text-sm font-medium mt-1">ตรวจสอบรายชื่อและกำหนดบทบาทหน้าที่ของบุคลากรในระบบ</p>
            </div>

            <Button 
              onClick={() => setIsAddModalOpen(true)}
              className="h-11 px-5 rounded-lg bg-[#003366] hover:bg-blue-900 text-white font-bold shadow-sm transition-transform hover:scale-[1.02] w-full sm:w-auto"
            >
              <PlusCircle className="mr-2 size-4" /> เพิ่มสมาชิกใหม่
            </Button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 mb-6">
            <StatCard title="สมาชิกทั้งหมด"  value={stats.total}     icon={<Users className="size-5 text-blue-600" />}      color="blue"    />
            <StatCard title="ผู้ดูแลระบบ"    value={stats.admins}    icon={<ShieldCheck className="size-5 text-red-600" />}  color="red"     />
            <StatCard title="ผู้ตรวจสอบ"     value={stats.reviewers} icon={<FileSearch className="size-5 text-orange-600" />} color="orange"  />
            <StatCard title="ผู้อนุมัติ"      value={stats.approvers} icon={<UserCog className="size-5 text-purple-600" />}   color="purple"  />
            <StatCard title="พนักงานขับรถ"    value={stats.drivers}   icon={<UserCheck className="size-5 text-emerald-600" />} color="emerald" />
          </div>

          <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white rounded-xl">
            <div className="bg-slate-50 border-b border-slate-200 p-4">
              <div className="relative max-w-md">
                <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="ค้นหาด้วยชื่อ หรืออีเมล..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-11 h-11 rounded-lg border-slate-300 shadow-sm bg-white text-black focus-visible:ring-[#003366] transition-all w-full"
                />
              </div>
            </div>

            {/* แสดงผลแบบ Card สำหรับมือถือ */}
            <div className="md:hidden p-3 space-y-3 bg-[#f4f6f8]/50">
              {loading ? (
                <div className="py-16 flex flex-col items-center text-slate-500">
                  <Loader2 className="animate-spin mb-3 text-[#003366] size-8" />
                  <p className="text-sm font-semibold">กำลังโหลดข้อมูลสมาชิก...</p>
                </div>
              ) : filtered.length > 0 ? filtered.map(u => (
                <UserCard key={u.id} user={u} onEdit={setEditUser} onDelete={handleDeleteUser} currentUser={user} />
              )) : (
                <div className="py-16 flex flex-col items-center text-slate-500 bg-white rounded-xl border border-slate-200">
                  <div className="p-4 rounded-full bg-slate-50 mb-3"><Info className="size-8 text-slate-400" /></div>
                  <p className="text-sm font-semibold text-slate-500">ไม่พบข้อมูลสมาชิกที่ค้นหา</p>
                </div>
              )}
            </div>

            {/* แสดงผลแบบตารางสำหรับจอใหญ่ */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader className="bg-slate-100">
                  <TableRow className="border-b border-slate-200">
                    <TableHead className="pl-8 py-4 font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[200px]">ชื่อ-นามสกุล</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[200px]">อีเมล / เบอร์โทร</TableHead>
                    <TableHead className="py-4 font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[150px]">แผนก/ฝ่าย</TableHead>
                    <TableHead className="py-4 text-center font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[120px]">สถานะ</TableHead>
                    <TableHead className="py-4 text-center font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[120px]">สิทธิ์</TableHead>
                    <TableHead className="py-4 pr-8 text-right font-bold text-[#003366] uppercase text-[11px] tracking-widest min-w-[100px]">จัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-64 text-center">
                        <Loader2 className="animate-spin mx-auto mb-3 text-[#003366] size-8" />
                        <p className="text-slate-600 font-bold mt-2">กำลังโหลดข้อมูลสมาชิก...</p>
                      </TableCell>
                    </TableRow>
                  ) : filtered.length > 0 ? filtered.map(u => (
                    <TableRow key={u.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                      <TableCell className="pl-8 py-4 font-bold text-slate-800">{u.name}</TableCell>
                      <TableCell>
                        <p className="text-slate-700 text-sm font-medium">{u.email}</p>
                        {u.phone && <p className="text-slate-500 text-[11px] mt-0.5">{u.phone}</p>}
                      </TableCell>
                      <TableCell className="text-slate-600 font-medium">{u.department || "-"}</TableCell>
                      <TableCell className="text-center">
                        {u.status === 'inactive' ? (
                          <Badge variant="outline" className="px-2 py-0.5 rounded-md border border-rose-200 bg-rose-50 text-rose-600 font-bold text-[10px] shadow-sm whitespace-nowrap">
                            ระงับการใช้งาน
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 font-bold text-[10px] shadow-sm whitespace-nowrap">
                            <CheckCircle2 className="size-3 mr-1" /> ใช้งานปกติ
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className={`px-2 py-0.5 rounded-md border shadow-sm ${getRoleBadgeColor(u.role)} font-bold text-[10px] whitespace-nowrap`}>
                          {getRoleLabel(u.role)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right pr-8">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-500 hover:text-[#003366] hover:bg-slate-100 border border-transparent hover:border-slate-300 transition-all"
                            onClick={() => setEditUser({ ...u, status: u.status || 'active', role: u.role || 'user', department: u.department || '', phone: u.phone || '' })}>
                            <Pencil className="size-4" />
                          </Button>
                          
                          {user.id !== u.id && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all"
                              onClick={() => handleDeleteUser(u)}>
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-64 text-center text-slate-500">
                        <div className="p-4 rounded-full bg-slate-50 border border-slate-200 w-fit mx-auto mb-3 shadow-sm">
                          <Info className="size-8 text-slate-400" />
                        </div>
                        <p className="font-bold text-slate-600">ไม่พบข้อมูลสมาชิกที่ค้นหา</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>

        {/* 🌟 Modal เพิ่มสมาชิกใหม่ */}
        <Dialog open={isAddModalOpen} onOpenChange={(o) => { 
          if(!o) {
            setIsAddModalOpen(false);
            setShowNewPassword(false);
          }
        }}>
          <DialogContent 
            onPointerDownOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }} 
            onInteractOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }} 
            onFocusOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }}
            className="w-[95%] max-w-xl max-h-[90vh] md:max-h-auto rounded-xl border border-slate-200 bg-white text-black shadow-2xl p-0 overflow-hidden flex flex-col [&>button]:hidden"
          >
            <DialogHeader className="p-4 md:p-6 bg-emerald-700 text-white relative shrink-0">
              <DialogTitle className="text-lg md:text-xl font-bold flex items-center gap-2">
                <PlusCircle className="size-5 md:size-6 text-emerald-200" /> เพิ่มบัญชีผู้ใช้ใหม่
              </DialogTitle>
              <button onClick={() => { setIsAddModalOpen(false); setShowNewPassword(false); }} className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-2 md:px-3 py-1.5 rounded-lg transition-all font-bold">
                <span className="text-sm hidden sm:inline">ปิด</span><XCircle className="size-4" />
              </button>
            </DialogHeader>

            <div className="p-4 md:p-6 space-y-4 md:space-y-6 font-sarabun bg-[#f4f6f8] overflow-y-auto flex-1">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-emerald-700 mb-2 border-b border-slate-100 pb-2">
                  <UserCircle className="size-4" /><h3 className="font-bold text-sm">ข้อมูลล็อกอิน</h3>
                </div>
                
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-600">ชื่อ-นามสกุล <span className="text-rose-500">*</span></Label>
                  <Input 
                    value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} 
                    placeholder="ระบุชื่อจริงและนามสกุล" className="rounded-lg h-11 border-slate-300 bg-white w-full" 
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">อีเมล (ล็อกอิน) <span className="text-rose-500">*</span></Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input 
                        type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} 
                        placeholder="example@mail.com" className="pl-10 rounded-lg h-11 border-slate-300 bg-white w-full" 
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">รหัสผ่าน <span className="text-rose-500">*</span></Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input 
                        type={showNewPassword ? "text" : "password"} 
                        value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} 
                        placeholder="ตั้งรหัสผ่าน (ขั้นต่ำ 8 ตัว)" className="pl-10 pr-10 rounded-lg h-11 border-slate-300 bg-white font-sans w-full" 
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-emerald-700 mb-2 border-b border-slate-100 pb-2">
                  <Briefcase className="size-4" /><h3 className="font-bold text-sm">สิทธิ์และการจัดการ</h3>
                </div>

                {/* 🌟 เพิ่มช่องเบอร์โทรตรงนี้ 🌟 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">แผนก / ฝ่ายสังกัด</Label>
                    <Input
                      value={newUser.department} onChange={e => setNewUser({...newUser, department: e.target.value})}
                      placeholder="เช่น กองคลัง, ช่าง, การเงิน" className="rounded-lg h-11 border-slate-300 bg-white w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">เบอร์โทรศัพท์ (ถ้ามี)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        value={newUser.phone} 
                        onChange={e => {
                          const val = e.target.value.replace(/\D/g, "");
                          if(val.length <= 10) setNewUser({...newUser, phone: val})
                        }}
                        placeholder="08xxxxxxxx" className="pl-10 rounded-lg h-11 border-slate-300 bg-white w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">บทบาทหน้าที่ (Role)</Label>
                    <Select value={newUser.role} onValueChange={(v) => setNewUser({...newUser, role: v})}>
                      <SelectTrigger className="rounded-lg h-11 border-slate-300 bg-white text-black font-bold w-full">
                        <SelectValue placeholder="เลือกสิทธิ์" />
                      </SelectTrigger>
                      <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                        <SelectItem value="admin"    className="font-bold text-red-600">ผู้ดูแลระบบ (Admin)</SelectItem>
                        <SelectItem value="reviewer" className="font-bold text-orange-600">ผู้ตรวจสอบ (Reviewer)</SelectItem>
                        <SelectItem value="approver" className="font-bold text-purple-600">ผู้อนุมัติ (Approver)</SelectItem>
                        <SelectItem value="driver"   className="font-bold text-emerald-600">พนักงานขับรถ (Driver)</SelectItem>
                        <SelectItem value="user"     className="font-bold text-blue-600">ผู้ใช้งานทั่วไป (User)</SelectItem>
                      </SelectContent>
                    </Select>
                    {newUser.role === 'driver' && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-800">
                        <Info className="size-3.5 shrink-0 mt-0.5" />
                        <span>บันทึกแล้วต้องไปที่ <b>หน้าจัดการคนขับ</b> เพื่อกรอกข้อมูลใบขับขี่ และผูกข้อมูลคนขับให้บัญชีนี้ครบถ้วน</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">สถานะบัญชี</Label>
                    <Select value={newUser.status} onValueChange={(v) => setNewUser({...newUser, status: v})}>
                      <SelectTrigger className="rounded-lg h-11 border-slate-300 bg-white text-black font-bold w-full">
                        <SelectValue placeholder="เลือกสถานะ" />
                      </SelectTrigger>
                      <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                        <SelectItem value="active"   className="font-bold text-emerald-600">เปิดใช้งาน (Active)</SelectItem>
                        <SelectItem value="inactive" className="font-bold text-rose-600">ระงับการใช้งาน (Inactive)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-4 border-t border-slate-200 bg-[#f4f6f8] shrink-0">
              <Button variant="outline" className="flex-1 md:flex-none rounded-lg h-11 px-4 md:px-8 font-bold text-slate-600 bg-white border-slate-300 hover:bg-slate-50"
                onClick={() => { setIsAddModalOpen(false); setShowNewPassword(false); }} disabled={isSaving}>ยกเลิก</Button>
              <Button className="flex-1 md:flex-none rounded-lg h-11 px-4 md:px-10 bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md transition-transform hover:scale-[1.02]"
                onClick={handleCreateUser} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} <span className="truncate">ยืนยันเพิ่มบัญชี</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 🌟 Modal แก้ไขผู้ใช้ */}
        <Dialog open={!!editUser} onOpenChange={(o) => { if(!o) setEditUser(null); }}>
          <DialogContent 
            onPointerDownOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }} 
            onInteractOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }} 
            onFocusOutside={(e) => { if(e.target.closest('.swal2-container')) return; e.preventDefault(); }}
            className="w-[95%] max-w-xl max-h-[90vh] md:max-h-auto rounded-xl border border-slate-200 bg-white text-black shadow-2xl p-0 overflow-hidden flex flex-col [&>button]:hidden"
          >
            <DialogHeader className="p-4 md:p-6 bg-[#003366] text-white relative shrink-0">
              <DialogTitle className="text-lg md:text-xl font-bold flex items-center gap-2">
                <UserCog className="size-5 md:size-6 text-blue-200" /> แก้ไขข้อมูลและสิทธิ์
              </DialogTitle>
              <DialogDescription className="hidden">เปลี่ยนสิทธิ์การใช้งานและแก้ไขข้อมูลส่วนตัว</DialogDescription>
              <button
                onClick={() => setEditUser(null)}
                className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 px-2 md:px-3 py-1.5 rounded-lg transition-all font-bold"
              >
                <span className="text-sm hidden sm:inline">ปิด</span>
                <XCircle className="size-4" />
              </button>
            </DialogHeader>

            <div className="p-4 md:p-6 space-y-4 md:space-y-6 font-sarabun bg-[#f4f6f8] overflow-y-auto flex-1">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-[#003366] mb-2 border-b border-slate-100 pb-2">
                  <UserCircle className="size-4" />
                  <h3 className="font-bold text-sm">ข้อมูลบุคคลและบัญชี</h3>
                </div>
                
                {/* 🌟 ปลดล็อกให้แก้ไขชื่อและอีเมลได้ 🌟 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">ชื่อ-นามสกุล <span className="text-rose-500">*</span></Label>
                    <Input 
                      value={editUser?.name || ""} 
                      onChange={e => setEditUser({...editUser, name: e.target.value})} 
                      className="rounded-lg h-11 bg-white text-black border-slate-300 focus-visible:ring-[#003366] w-full" 
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">อีเมล (ล็อกอิน) <span className="text-rose-500">*</span></Label>
                    <Input 
                      type="email"
                      value={editUser?.email || ""} 
                      onChange={e => setEditUser({...editUser, email: e.target.value})} 
                      className="rounded-lg h-11 bg-white text-black border-slate-300 focus-visible:ring-[#003366] w-full" 
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5 mt-4 pt-4 border-t border-slate-100">
                  <Label className="text-xs font-bold text-slate-600">ตั้งรหัสผ่านใหม่ (กรณีลืมรหัสผ่าน)</Label>
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <Input 
                      type="text" 
                      placeholder="เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน" 
                      value={editUser?.new_password || ""}
                      onChange={e => setEditUser({...editUser, new_password: e.target.value})}
                      className="pl-10 rounded-lg h-11 border-slate-300 bg-white font-sans focus-visible:ring-[#003366] w-full" 
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                <div className="flex items-center gap-2 text-[#003366] mb-2 border-b border-slate-100 pb-2">
                  <Briefcase className="size-4" />
                  <h3 className="font-bold text-sm">สิทธิ์และการจัดการ</h3>
                </div>

                {/* 🌟 เพิ่มช่องเบอร์โทรตรงนี้ 🌟 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">แผนก / ฝ่ายสังกัด</Label>
                    <Input
                      value={editUser?.department || ""}
                      onChange={(e) => setEditUser({...editUser, department: e.target.value})}
                      placeholder="เช่น กองคลัง, ช่าง, การเงิน"
                      className="rounded-lg h-11 border-slate-300 bg-white text-black focus-visible:ring-[#003366] w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">เบอร์โทรศัพท์ (ถ้ามี)</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                      <Input
                        value={editUser?.phone || ""}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");
                          if(val.length <= 10) setEditUser({...editUser, phone: val})
                        }}
                        placeholder="08xxxxxxxx"
                        className="pl-10 rounded-lg h-11 border-slate-300 bg-white text-black focus-visible:ring-[#003366] w-full"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">บทบาทหน้าที่ (Role)</Label>
                    <Select value={editUser?.role || "user"} onValueChange={(v) => setEditUser({...editUser, role: v})}>
                      <SelectTrigger className="rounded-lg h-11 border-slate-300 bg-white text-black font-bold focus:ring-[#003366] w-full">
                        <SelectValue placeholder="เลือกสิทธิ์" />
                      </SelectTrigger>
                      <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                        <SelectItem value="admin"    className="font-bold text-red-600    focus:bg-red-50 py-2.5">ผู้ดูแลระบบ (Admin)</SelectItem>
                        <SelectItem value="reviewer" className="font-bold text-orange-600 focus:bg-orange-50 py-2.5">ผู้ตรวจสอบ (Reviewer)</SelectItem>
                        <SelectItem value="approver" className="font-bold text-purple-600 focus:bg-purple-50 py-2.5">ผู้อนุมัติ (Approver)</SelectItem>
                        <SelectItem value="driver"   className="font-bold text-emerald-600 focus:bg-emerald-50 py-2.5">พนักงานขับรถ (Driver)</SelectItem>
                        <SelectItem value="user"     className="font-bold text-blue-600   focus:bg-blue-50 py-2.5">ผู้ใช้งานทั่วไป (User)</SelectItem>
                      </SelectContent>
                    </Select>
                    {editUser?.role === 'driver' && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] leading-snug text-amber-800">
                        <Info className="size-3.5 shrink-0 mt-0.5" />
                        <span>บันทึกแล้วต้องไปที่ <b>หน้าจัดการคนขับ</b> เพื่อกรอกข้อมูลใบขับขี่ และผูกข้อมูลคนขับให้บัญชีนี้ครบถ้วน</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600">สถานะบัญชี</Label>
                    <Select value={editUser?.status || 'active'} onValueChange={(v) => setEditUser({...editUser, status: v})}>
                      <SelectTrigger className="rounded-lg h-11 border-slate-300 bg-white text-black font-bold focus:ring-[#003366] w-full">
                        <SelectValue placeholder="เลือกสถานะ" />
                      </SelectTrigger>
                      <SelectContent className="font-sarabun bg-white text-black border-slate-200">
                        <SelectItem value="active"   className="font-bold text-emerald-600 focus:bg-emerald-50 py-2.5">ใช้งานปกติ (Active)</SelectItem>
                        <SelectItem value="inactive" className="font-bold text-rose-600    focus:bg-rose-50 py-2.5">ระงับการใช้งาน (Inactive)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-start gap-2 bg-blue-50/80 p-3 rounded-lg border border-blue-200 mt-4">
                  <Info className="size-4 mt-0.5 shrink-0 text-[#003366]" />
                  <p className="text-[11px] md:text-xs leading-relaxed text-slate-700 font-medium">
                    การแก้ไขชื่อ อีเมล หรือเปลี่ยนสิทธิ์การใช้งาน จะมีผลกับผู้ใช้นี้ทันทีหลังจากกดบันทึกข้อมูล
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-4 border-t border-slate-200 bg-[#f4f6f8] shrink-0">
              <Button variant="outline" className="flex-1 md:flex-none rounded-lg h-11 px-4 md:px-8 font-bold text-slate-600 border-slate-300 hover:bg-slate-100 bg-white"
                onClick={() => setEditUser(null)} disabled={isSaving}>
                ยกเลิก
              </Button>
              <Button className="flex-1 md:flex-none rounded-lg h-11 px-4 md:px-10 bg-[#003366] hover:bg-blue-900 text-white font-bold shadow-md transition-transform hover:scale-[1.02]"
                onClick={() => handleUpdateProfile(editUser)} disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <span className="truncate">บันทึกข้อมูล</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </>
  )
}

UsersManagementPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);