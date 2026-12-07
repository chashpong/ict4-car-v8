import { useState, useMemo } from "react"
import { router, usePage } from "@inertiajs/react"
import { cn } from "@/lib/utils"
import { 
  ClipboardList, Hourglass, CheckCircle, Map, Flag, 
  Car, CheckCircle2, UserSquare2, History, Loader2, RefreshCw, AlertCircle, FileText, CalendarRange, Route 
} from "lucide-react"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, AreaChart, Area
} from "recharts"

// --- สีสำหรับกราฟและสถานะ ---
const STATUS_COLORS = {
  pending_review: "#d97706",   
  pending_approval: "#ca8a04", 
  approved: "#0284c7",         
  in_progress: "#7c3aed",      
  completed: "#059669",        
  rejected: "#dc2626",         
  interrupted: "#e11d48"       
}

const CAR_COLORS = {
  available: "#059669", 
  busy: "#d97706",      
  maintenance: "#dc2626"
}

const formatThaiDateTime = (dateString) => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('th-TH', { 
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
  }).format(date) + " น.";
};

export default function DashboardPage({ 
  initialBookings = [], 
  initialVehicles = [], 
  initialDrivers = [], 
  initialLogbooks = [] 
}) {
  const { auth } = usePage().props
  const [loading, setLoading] = useState(false)

  const handleRefresh = () => {
    setLoading(true)
    router.reload({
      only: ['initialBookings', 'initialVehicles', 'initialDrivers', 'initialLogbooks'],
      preserveScroll: true,
      onFinish: () => setLoading(false)
    })
  }

  // --- คำนวณสถิติและข้อมูลกราฟ ---
  const { stats, recentBookings, donutData, barData, lineData } = useMemo(() => {
    const realDistance = initialLogbooks.reduce((sum, item) => sum + Number(item.distance || 0), 0) || 0;

    const pendingCount = initialBookings.filter(b => b.status === "pending_review" || b.status === "pending_approval").length
    const approvedCount = initialBookings.filter(b => b.status === "approved").length
    const startedCount = initialBookings.filter(b => b.status === "in_progress").length
    const completedCount = initialBookings.filter(b => b.status === "completed").length
    const rejectedCount = initialBookings.filter(b => b.status === "rejected").length

    const computedStats = {
      totalBookings: initialBookings.length,
      pending: pendingCount,
      approved: approvedCount,
      started: startedCount,
      completed: completedCount,
      totalCars: initialVehicles.length,
      availableCars: initialVehicles.filter(v => v.status === "available").length,
      totalDrivers: initialDrivers.length,
      totalDistance: realDistance, 
    }

    const computedRecent = initialBookings.sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6)

    const computedDonut = [
      { name: "รอตรวจ/อนุมัติ", value: pendingCount, color: STATUS_COLORS.pending_review },
      { name: "อนุมัติ", value: approvedCount, color: STATUS_COLORS.approved },
      { name: "กำลังเดินทาง", value: startedCount, color: STATUS_COLORS.in_progress },
      { name: "ไม่อนุมัติ", value: rejectedCount, color: STATUS_COLORS.rejected },
    ].filter(item => item.value > 0)

    const computedBar = [
      { name: "พร้อมใช้งาน", count: initialVehicles.filter(v => v.status === "available").length, fill: CAR_COLORS.available },
      { name: "กำลังใช้งาน", count: initialVehicles.filter(v => v.status === "in-use").length, fill: CAR_COLORS.busy },
      { name: "ซ่อมบำรุง", count: initialVehicles.filter(v => v.status === "maintenance").length, fill: CAR_COLORS.maintenance },
    ]

    const trend = []
    for (let i = 4; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const localDate = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      const count = initialBookings.filter(b => (b.created_at || "").startsWith(localDate)).length;
      trend.push({ date: d.toLocaleDateString('th-TH', {day:'2-digit', month:'short'}), count })
    }

    return { stats: computedStats, recentBookings: computedRecent, donutData: computedDonut, barData: computedBar, lineData: trend }
  }, [initialBookings, initialVehicles, initialDrivers, initialLogbooks])

  return (
    <div className="flex-1 flex flex-col min-w-0 relative">
      
      <div className="relative z-10 border-b border-slate-200 bg-white">
        <PageHeader title="ภาพรวมระบบบริหารจัดการยานพาหนะ" />
      </div>

      <div className="p-4 md:p-8 space-y-6 relative z-10 max-w-[1600px] mx-auto w-full">
        
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#003366] drop-shadow-sm">แดชบอร์ดภาพรวมระบบ</h1>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleRefresh} 
                disabled={loading}
                className="h-8 w-8 rounded-md border-slate-300 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#003366] transition-all shadow-sm"
                title="รีเฟรชข้อมูล"
              >
                <RefreshCw className={cn("size-4", loading && "animate-spin")} />
              </Button>
            </div>
            <p className="text-slate-600 text-sm font-medium mt-1">ข้อมูลสถิติการขออนุญาตใช้ยานพาหนะส่วนกลาง</p>
          </div>
        </div>

        {/* --- 1. กริตการ์ดสรุปผล 8 ใบ --- */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-4">
          <MiniStatCard 
            icon={<ClipboardList className="size-5 text-blue-600" />} bg="bg-blue-50" borderColor="border-blue-200"
            value={stats.totalBookings} label="คำขอทั้งหมด (รายการ)" 
          />
          <MiniStatCard 
            icon={<Hourglass className="size-5 text-amber-600" />} bg="bg-amber-50" borderColor="border-amber-200"
            value={stats.pending} label="คิวรอดำเนินการ (รายการ)" 
          />
          <MiniStatCard icon={<CheckCircle className="size-5 text-sky-600" />} bg="bg-sky-50" borderColor="border-sky-200" value={stats.approved} label="อนุมัติแล้ว (รายการ)" />
          <MiniStatCard icon={<Map className="size-5 text-purple-600" />} bg="bg-purple-50" borderColor="border-purple-200" value={stats.started} label="กำลังเดินทาง (รายการ)" />
          <MiniStatCard icon={<Flag className="size-5 text-emerald-600" />} bg="bg-emerald-50" borderColor="border-emerald-200" value={stats.completed} label="เสร็จสิ้น (รายการ)" />
          
          <MiniStatCard icon={<Car className="size-5 text-teal-600" />} bg="bg-teal-50" borderColor="border-teal-200" value={stats.totalCars} label="รถยนต์ทั้งหมด (คัน)" />
          <MiniStatCard icon={<CheckCircle2 className="size-5 text-lime-600" />} bg="bg-lime-50" borderColor="border-lime-200" value={stats.availableCars} label="รถว่างพร้อมใช้งาน (คัน)" />
          <MiniStatCard icon={<UserSquare2 className="size-5 text-rose-600" />} bg="bg-rose-50" borderColor="border-rose-200" value={stats.totalDrivers} label="พนักงานขับรถ (ท่าน)" />
        </div>

        {/* --- 2. การ์ดไฮไลท์ --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border border-slate-200 bg-white shadow-sm overflow-hidden relative rounded-xl">
            <div className="absolute right-0 top-0 bottom-0 w-32 bg-emerald-50 opacity-50 transform skew-x-12 translate-x-10" />
            <CardContent className="p-6 md:p-8 flex items-center justify-between">
              <div>
                 <p className="font-bold text-slate-500 mb-1 uppercase text-[11px] tracking-wider">ระยะทางรวมทั้งหมด</p>
                 <h2 className="text-4xl font-extrabold text-[#003366] flex items-baseline gap-2">
                   {stats.totalDistance.toLocaleString()} <span className="text-base font-medium text-slate-500">กิโลเมตร</span>
                 </h2>
                 <p className="text-sm text-slate-600 mt-2 flex items-center gap-1"><History className="size-4"/> สถิติสะสมจากสมุดบันทึกการใช้รถ</p>
              </div>
              <div className="p-4 bg-emerald-100 rounded-full text-emerald-600 hidden sm:block">
                 <Route className="size-8" />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200 bg-white shadow-sm overflow-hidden relative rounded-xl">
            <div className="absolute right-0 top-0 bottom-0 w-32 bg-amber-50 opacity-50 transform skew-x-12 translate-x-10" />
            <CardContent className="p-6 md:p-8 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-500 mb-1 uppercase text-[11px] tracking-wider">คำขอที่ต้องดำเนินการ</p>
                <h2 className="text-4xl font-extrabold text-amber-600 flex items-baseline gap-2">
                  {stats.pending} <span className="text-base font-medium text-slate-500">รายการ</span>
                </h2>
                <p className="text-sm text-slate-600 mt-2 flex items-center gap-1"><AlertCircle className="size-4"/> คำขอที่รอการตรวจสอบและอนุมัติ</p>
              </div>
               <div className="p-4 bg-amber-100 rounded-full text-amber-600 hidden sm:block">
                 <ClipboardList className="size-8" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* --- 3. กราฟ 3 ส่วน --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="rounded-xl border border-slate-200 shadow-sm bg-white">
            <CardHeader className="bg-slate-50 border-b border-slate-200 py-4">
              <CardTitle className="text-base font-bold text-[#003366] flex items-center gap-2">
                สัดส่วนสถานะคำขอ
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-[200px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={donutData} innerRadius={60} outerRadius={85} paddingAngle={2} dataKey="value">
                      {donutData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-4">
                {donutData.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="size-3 rounded-sm" style={{ backgroundColor: item.color }} />
                      <span className="text-slate-700 font-medium">{item.name}</span>
                    </div>
                    <span className="font-bold text-[#003366]">{item.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-slate-200 shadow-sm bg-white">
            <CardHeader className="bg-slate-50 border-b border-slate-200 py-4">
              <CardTitle className="text-base font-bold text-[#003366] flex items-center gap-2">
                 สถานะยานพาหนะปัจจุบัน
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-[260px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 12, fontFamily: 'Sarabun' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 12, fontFamily: 'Sarabun' }} allowDecimals={false} />
                    <RechartsTooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
                      {barData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-xl border border-slate-200 shadow-sm bg-white">
            <CardHeader className="bg-slate-50 border-b border-slate-200 py-4">
              <CardTitle className="text-base font-bold text-[#003366] flex items-center gap-2">
                ปริมาณคำขอย้อนหลัง (5 วัน)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="h-[260px] w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#003366" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#003366" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 12, fontFamily: 'Sarabun' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "#475569", fontSize: 12, fontFamily: 'Sarabun' }} allowDecimals={false} />
                    <RechartsTooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Area type="monotone" dataKey="count" stroke="#003366" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" activeDot={{ r: 6, fill: "#003366" }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* --- 4. ตารางคำขอล่าสุด --- */}
        <Card className="border border-slate-200 shadow-sm overflow-hidden bg-white rounded-xl">
          <CardHeader className="bg-slate-50 border-b border-slate-200 py-4 px-6 flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="size-5 text-[#003366]" />
              <CardTitle className="text-lg font-bold text-[#003366]">รายการคำขอใช้รถยนต์ล่าสุด</CardTitle>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              className="h-8 text-xs font-bold" 
              onClick={() => {
                // 🌟 แก้ไข: ครอบด้วย window.assetUrl เพื่อป้องกัน 404 ใน Subfolder 🌟
                const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
                router.visit(assetUrl ? `${assetUrl}/bookings` : '/bookings');
              }}
            >
               ดูทั้งหมด
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-100">
                <TableRow className="border-b border-slate-200">
                  <TableHead className="pl-6 py-4 font-bold text-[#003366] text-[12px] uppercase tracking-widest">เลขที่คำขอ</TableHead>
                  <TableHead className="font-bold text-[#003366] text-[12px] uppercase tracking-widest py-4">ผู้ขอ / หน่วยงาน</TableHead>
                  <TableHead className="font-bold text-[#003366] text-[12px] uppercase tracking-widest py-4">ปลายทาง</TableHead>
                  <TableHead className="font-bold text-[#003366] text-[12px] uppercase tracking-widest py-4">กำหนดเดินทาง</TableHead>
                  <TableHead className="font-bold text-[#003366] text-[12px] uppercase tracking-widest py-4 text-center">สถานะ</TableHead>
                  <TableHead className="pr-6 font-bold text-[#003366] text-[12px] uppercase tracking-widest py-4 text-center">จัดการ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentBookings.length > 0 ? recentBookings.map((b) => (
                  <TableRow key={b.id} className="hover:bg-slate-50 transition-colors border-b border-slate-200">
                    <TableCell className="pl-6 font-mono text-xs font-bold text-slate-500">REQ-{String(b.id).padStart(4, '0')}</TableCell>
                    <TableCell>
                       <p className="font-bold text-slate-900">{b.user_name}</p>
                       <p className="text-[11px] text-slate-500">{b.department || '-'}</p>
                    </TableCell>
                    <TableCell className="text-slate-600 text-sm max-w-[200px] truncate">{b.destination || b.purpose}</TableCell>
                    <TableCell>
                       <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                        <CalendarRange className="size-3 text-slate-400" />
                        {formatThaiDateTime(b.start_date + "T" + b.start_time)}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge status={b.status} />
                    </TableCell>
                    <TableCell className="pr-6 text-center">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 text-xs font-bold text-[#003366] hover:bg-blue-50" 
                        onClick={() => {
                          const targetRoute = b.status === 'pending_review' 
                            ? '/reviewer' 
                            : (b.status === 'pending_approval' ? '/approvals' : '/history');
                          
                          const reqNumber = `REQ-${String(b.id).padStart(4, '0')}`;
                          
                          // 🌟 แก้ไข: ครอบ URL ทั้งหมดเพื่อกัน Error 404 ใน Subfolder 🌟
                          const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
                          const finalUrl = assetUrl ? `${assetUrl}${targetRoute}?search=${reqNumber}` : `${targetRoute}?search=${reqNumber}`;
                          
                          router.visit(finalUrl);
                        }}
                      >
                        รายละเอียด
                      </Button>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow><TableCell colSpan={6} className="h-32 text-center text-slate-400 font-medium">ไม่มีประวัติคำขอในระบบ</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}

// --- Components ย่อย ---
function MiniStatCard({ icon, bg, borderColor, value, label }) {
  return (
    <Card className={cn("rounded-xl shadow-sm hover:shadow-md transition-all bg-white border", borderColor)}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`shrink-0 size-10 rounded-lg flex items-center justify-center ${bg} shadow-sm border ${borderColor}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate">{label}</p>
          <p className="text-2xl font-extrabold text-[#003366] leading-none mt-0.5">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }) {
  const map = {
    pending_review: { label: "รอตรวจสอบ", cls: "bg-orange-100 text-orange-700 border-orange-200" },
    pending_approval: { label: "รอพิจารณา", cls: "bg-yellow-100 text-yellow-700 border-yellow-200" },
    approved: { label: "อนุมัติแล้ว", cls: "bg-blue-100 text-blue-700 border-blue-200" },
    in_progress: { label: "กำลังเดินทาง", cls: "bg-purple-100 text-purple-700 border-purple-200" },
    completed: { label: "เสร็จสิ้น", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    rejected: { label: "ไม่อนุมัติ", cls: "bg-rose-100 text-rose-700 border-rose-200" },
    interrupted: { label: "รถเสีย/ขัดข้อง", cls: "bg-red-100 text-red-700 border-red-200 animate-pulse" },
  }
  
  const info = map[status] || { label: status || "ไม่ทราบสถานะ", cls: "bg-slate-100 text-slate-700 border-slate-200" }
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold shadow-sm border ${info.cls}`}>
      {info.label}
    </span>
  )
}

DashboardPage.layout = (page) => (
  <SidebarProvider>
    <div className="flex min-h-screen w-full bg-[#f4f6f8] font-sarabun text-black relative">
      <AppSidebar />
      {page}
    </div>
  </SidebarProvider>
);