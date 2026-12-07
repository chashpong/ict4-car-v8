import { useState, useMemo } from "react"
import { router } from "@inertiajs/react"
import {
  HardDrive, Calendar, Search, Trash2, ImageIcon,
  AlertCircle, CheckCircle2, Loader2, Car, MapPin,
  CalendarIcon, Eye, X, ChevronLeft, ChevronRight
} from "lucide-react"
import Swal from "sweetalert2"
import { cn } from "@/lib/utils"

import { AppSidebar } from "@/components/app-sidebar"
import { SidebarProvider } from "@/components/ui/sidebar"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"

const formatThaiDate = (dateString) => {
  if (!dateString) return "-"
  return new Intl.DateTimeFormat('th-TH', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(dateString))
}

const statusLabel = {
  completed: { text: "เสร็จสิ้น", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  rejected: { text: "ถูกปฏิเสธ", cls: "bg-rose-50 text-rose-700 border-rose-200" },
}

// 🌟 แปลง "รหัสประเภทภาพ" จากฝั่ง backend เป็นข้อความไทย - ทำฝั่ง React ล้วนๆ
//    เพื่อไม่ให้ข้อความไทยต้องเดินทางผ่าน PHP/JSON แล้วเสี่ยงถูกแปลงเป็น HTML entity ผิดเพี้ยน 🌟
const imageTypeLabel = {
  mileage_start: "เลขไมล์ขาไป",
  mileage_end: "เลขไมล์ขากลับ",
  fuel_receipt: "ใบเสร็จน้ำมัน",
}
const getImageLabel = (img) => {
  const base = imageTypeLabel[img.type] || "ภาพประกอบ"
  return img.date ? `${base} (${img.date})` : base
}

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:image')) return url;
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanUrl = url.startsWith('/') ? url.substring(1) : url;
  return `${assetUrl}/${cleanUrl}`;
}

// 🌟 ไดอะล็อกดูภาพประกอบของทริปที่เลือก ก่อนตัดสินใจลบ 🌟
function ImagePreviewDialog({ booking, onClose, onDeleteThis }) {
  const [fullImage, setFullImage] = useState(null)

  if (!booking) return null

  return (
    <Dialog open={!!booking} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden border border-slate-200 rounded-md shadow-2xl bg-white max-h-[90vh] flex flex-col [&>button]:hidden">
        <DialogHeader className="px-5 py-4 bg-[#003366] text-white shrink-0 flex flex-row items-center justify-between">
          <div className="text-left min-w-0">
            <DialogTitle className="text-base font-bold font-sarabun text-white flex items-center gap-2">
              <ImageIcon className="size-4 shrink-0" /> ภาพประกอบ REQ-{String(booking.id).padStart(4, '0')}
            </DialogTitle>
            <DialogDescription className="text-blue-100 text-xs mt-0.5">
              {booking.user_name} · {formatThaiDate(booking.start_date)}
              {booking.end_date && booking.end_date !== booking.start_date ? ` - ${formatThaiDate(booking.end_date)}` : ''}
            </DialogDescription>
          </div>
          <button onClick={onClose} className="shrink-0 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-md transition-all">
            <X className="size-4" />
          </button>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 bg-slate-50">
          {(!booking.images || booking.images.length === 0) ? (
            <div className="text-center py-10 text-slate-400">
              <ImageIcon className="size-8 mx-auto mb-2 text-slate-300" />
              ไม่มีภาพประกอบสำหรับทริปนี้
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {booking.images.map((img, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div
                    className="aspect-video rounded-md border border-slate-200 bg-white overflow-hidden cursor-pointer hover:opacity-90 hover:ring-2 hover:ring-[#003366]/30 transition-all shadow-sm"
                    onClick={() => setFullImage(getImageUrl(img.url))}
                  >
                    <img src={getImageUrl(img.url)} alt={getImageLabel(img)} className="w-full h-full object-cover" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-600 text-center">{getImageLabel(img)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-white flex justify-end gap-3 shrink-0">
          <Button variant="outline" onClick={onClose} className="h-10 rounded-md border-slate-300 text-slate-600 hover:bg-slate-50 font-bold">
            ปิดหน้าต่าง
          </Button>
          <Button onClick={() => onDeleteThis(booking)} className="h-10 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold">
            <Trash2 className="size-4 mr-2" /> ลบภาพของทริปนี้
          </Button>
        </div>
      </DialogContent>

      <Dialog open={!!fullImage} onOpenChange={(open) => !open && setFullImage(null)}>
        <DialogContent className="sm:max-w-2xl p-0 border-none bg-transparent shadow-none [&>button]:hidden">
          <div className="relative bg-black/90 p-2 rounded-md border border-white/20">
            <button onClick={() => setFullImage(null)} className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2 transition-colors z-50">
              <X className="size-5" />
            </button>
            {fullImage && <img src={fullImage} alt="ภาพเต็ม" className="w-full h-auto max-h-[80vh] object-contain rounded-md" />}
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}

export default function StorageIndex({ bookings = [] }) {
  const [beforeDate, setBeforeDate] = useState("")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState(new Set())
  const [loading, setLoading] = useState(false)
  const [previewBooking, setPreviewBooking] = useState(null)

  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 12

  // 🌟 กรองเฉพาะทริปที่สิ้นสุดก่อนวันที่กำหนด + ค้นหาชื่อ/ทะเบียน/ปลายทาง 🌟
  const filtered = useMemo(() => {
    return bookings.filter(b => {
      const matchesDate = !beforeDate || (b.end_date && b.end_date.slice(0, 10) <= beforeDate)
      const term = search.toLowerCase()
      const matchesSearch = !term ||
        b.user_name?.toLowerCase().includes(term) ||
        b.vehicle_plate?.toLowerCase().includes(term) ||
        b.destination?.toLowerCase().includes(term)
      return matchesDate && matchesSearch
    })
  }, [bookings, beforeDate, search])

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  const totalImagesSelected = useMemo(() => {
    return filtered.filter(b => selected.has(b.id)).reduce((s, b) => s + b.image_count, 0)
  }, [filtered, selected])

  const allFilteredSelected = filtered.length > 0 && filtered.every(b => selected.has(b.id))

  const toggleAll = () => {
    const next = new Set(selected)
    if (allFilteredSelected) {
      filtered.forEach(b => next.delete(b.id))
    } else {
      filtered.forEach(b => next.add(b.id))
    }
    setSelected(next)
  }

  const toggleOne = (id) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id); else next.add(id)
    setSelected(next)
  }

  const performDelete = async (bookingIds, imageTotal) => {
    const result = await Swal.fire({
      icon: 'warning',
      title: `ลบภาพประกอบ ${bookingIds.length} ทริป?`,
      html: `จะลบไฟล์รูปภาพทั้งหมด <b>${imageTotal} รูป</b> ออกจากระบบ<br/><br/>
             <span style="color:#dc2626;font-weight:bold;">การลบนี้ไม่สามารถกู้คืนได้</span><br/>
             (ข้อมูลตัวเลข เช่น เลขไมล์ ค่าน้ำมัน ระยะทาง จะยังอยู่ครบ ไม่หายไปด้วย)`,
      showCancelButton: true,
      confirmButtonText: 'ยืนยันลบภาพ',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      reverseButtons: true,
    })

    if (!result.isConfirmed) return

    setLoading(true)
    router.post(route('storage.destroy'), { booking_ids: bookingIds }, {
      preserveScroll: true,
      onSuccess: () => {
        setSelected(new Set())
        setPreviewBooking(null)
        Swal.fire({ icon: 'success', title: 'ลบภาพเรียบร้อย', timer: 1500, showConfirmButton: false })
      },
      onError: () => {
        Swal.fire({ icon: 'error', title: 'เกิดข้อผิดพลาด', text: 'ไม่สามารถลบภาพได้ โปรดลองอีกครั้ง', confirmButtonColor: '#003366' })
      },
      onFinish: () => setLoading(false)
    })
  }

  const handleDeleteSelected = () => performDelete(Array.from(selected), totalImagesSelected)
  const handleDeleteSingle = (booking) => performDelete([booking.id], booking.image_count)

  const totalCandidateImages = filtered.reduce((s, b) => s + b.image_count, 0)

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full font-sarabun text-black relative bg-[#f4f6f8]">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0 relative">
          <div className="relative z-10 border-b border-slate-200 bg-white">
            <PageHeader title="จัดการพื้นที่จัดเก็บ" />
          </div>

          <div className="flex flex-1 flex-col gap-6 p-4 md:p-8 max-w-6xl mx-auto w-full pb-28">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[#003366]">จัดการพื้นที่จัดเก็บ (Storage Cleanup)</h1>
              <p className="text-slate-500 text-sm mt-1">ลบเฉพาะไฟล์ภาพประกอบของทริปที่จบแล้ว เพื่อประหยัดพื้นที่จัดเก็บของระบบ</p>
            </div>

            <Card className="bg-white border border-slate-200 border-l-4 border-l-[#003366] shadow-sm rounded-md">
              <CardContent className="p-5 flex items-start gap-3">
                <HardDrive className="size-5 text-[#003366] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-[#003366] text-sm">ลบเฉพาะไฟล์รูปภาพเท่านั้น ข้อมูลตัวเลขไม่หายไปด้วย</h3>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                    ระบบจะลบเฉพาะ <b className="text-slate-700">ไฟล์รูปภาพ</b> (เลขไมล์ขาไป/ขากลับ, ใบเสร็จน้ำมัน) เท่านั้น
                    ข้อมูลตัวเลขและรายงานจะยังอยู่ครบถ้วนเหมือนเดิม ใช้ได้เฉพาะทริปที่มีสถานะ <b className="text-slate-700">"เสร็จสิ้น"</b> หรือ <b className="text-slate-700">"ถูกปฏิเสธ"</b> เท่านั้น
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border border-slate-200 shadow-sm rounded-md">
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600 flex items-center gap-1.5"><Calendar className="size-3.5" /> ลบภาพของทริปที่สิ้นสุดก่อนวันที่</Label>
                    <Input type="date" value={beforeDate} onChange={e => setBeforeDate(e.target.value)} className="h-10 rounded-md border-slate-300 focus-visible:ring-[#003366]" />
                  </div>
                  <div className="flex-[1.5] space-y-1.5">
                    <Label className="text-xs font-bold text-slate-600 flex items-center gap-1.5"><Search className="size-3.5" /> ค้นหา ชื่อ / ทะเบียนรถ / ปลายทาง</Label>
                    <Input placeholder="ค้นหา..." value={search} onChange={e => setSearch(e.target.value)} className="h-10 rounded-md border-slate-300 focus-visible:ring-[#003366]" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Card className="bg-white border border-slate-200 shadow-sm rounded-md">
                <CardContent className="p-4 text-center">
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">ทริปที่พบ</p>
                  <p className="text-2xl font-bold text-[#003366] mt-1">{filtered.length}</p>
                </CardContent>
              </Card>
              <Card className="bg-white border border-slate-200 shadow-sm rounded-md">
                <CardContent className="p-4 text-center">
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">รูปภาพทั้งหมด</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">{totalCandidateImages}</p>
                </CardContent>
              </Card>
              <Card className="bg-white border border-slate-200 shadow-sm rounded-md col-span-2 sm:col-span-1">
                <CardContent className="p-4 text-center">
                  <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">เลือกไว้ / จะลบ</p>
                  <p className="text-2xl font-bold text-rose-600 mt-1">{selected.size} <span className="text-sm text-slate-400 font-normal">({totalImagesSelected} รูป)</span></p>
                </CardContent>
              </Card>
            </div>

            <Card className="border border-slate-200 shadow-sm rounded-md bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50 border-b border-slate-200">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-10 pl-4">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleAll}
                          disabled={filtered.length === 0}
                          className="size-4 rounded border-slate-300 text-[#003366] focus:ring-[#003366] disabled:opacity-40 cursor-pointer"
                        />
                      </TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest">วันที่เดินทาง</TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest">ผู้ขอใช้รถ</TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest">ทะเบียนรถ</TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest">ปลายทาง</TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest text-center">สถานะ</TableHead>
                      <TableHead className="py-4 font-bold text-slate-600 text-[11px] uppercase tracking-widest text-center">จำนวนภาพ</TableHead>
                      <TableHead className="py-4 pr-6 text-right font-bold text-slate-600 text-[11px] uppercase tracking-widest">จัดการ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginated.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-16 text-slate-400">
                          <ImageIcon className="size-8 mx-auto mb-2 text-slate-300" />
                          ไม่พบทริปที่มีภาพให้ลบตามเงื่อนไขที่เลือก
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginated.map(b => (
                        <TableRow key={b.id} className={cn("hover:bg-slate-50/50 border-b border-slate-100 transition-colors", selected.has(b.id) && "bg-rose-50/40")}>
                          <TableCell className="pl-4">
                            <input
                              type="checkbox"
                              checked={selected.has(b.id)}
                              onChange={() => toggleOne(b.id)}
                              className="size-4 rounded border-slate-300 text-[#003366] focus:ring-[#003366] cursor-pointer"
                            />
                          </TableCell>
                          <TableCell className="text-xs font-medium text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <CalendarIcon className="size-3 text-slate-400" />
                              {b.start_date === b.end_date || !b.end_date
                                ? formatThaiDate(b.start_date)
                                : `${formatThaiDate(b.start_date)} - ${formatThaiDate(b.end_date)}`}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-bold text-slate-900">{b.user_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 text-[10px] font-bold font-mono">
                              <Car className="size-3 mr-1" /> {b.vehicle_plate}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="size-3.5 text-rose-500 shrink-0" /> {b.destination}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className={cn("text-[10px] font-bold", statusLabel[b.status]?.cls)}>
                              {statusLabel[b.status]?.text || b.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center font-bold text-amber-600 text-sm">{b.image_count}</TableCell>
                          <TableCell className="pr-6 text-right">
                            <Button
                              onClick={() => setPreviewBooking(b)}
                              variant="outline"
                              className="h-9 px-3 rounded-md text-xs font-bold text-[#003366] bg-white hover:bg-blue-50 border-slate-300 shadow-sm"
                            >
                              <Eye className="size-3.5 mr-1.5" /> ดูรูปภาพ
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>

            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 p-4 bg-white rounded-md border border-slate-200 shadow-sm">
                <span className="text-sm text-slate-600 font-medium">
                  แสดงรายการที่ <span className="font-bold text-[#003366]">{((currentPage - 1) * itemsPerPage) + 1}</span> ถึง <span className="font-bold text-[#003366]">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> จากทั้งหมด <span className="font-bold text-[#003366]">{filtered.length}</span> รายการ
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="h-9 px-3 rounded-md border-slate-300 text-slate-600 hover:bg-slate-50">
                    <ChevronLeft className="size-4 mr-1" /> ก่อนหน้า
                  </Button>
                  <div className="px-4 text-sm font-bold text-slate-700">หน้า {currentPage} / {totalPages}</div>
                  <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="h-9 px-3 rounded-md border-slate-300 text-slate-600 hover:bg-slate-50">
                    ถัดไป <ChevronRight className="size-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {selected.size > 0 && (
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-[0_-4px_10px_rgba(0,0,0,0.06)] p-4 flex flex-col sm:flex-row items-center justify-between gap-3 z-40">
              <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <AlertCircle className="size-4 text-rose-500" />
                เลือกแล้ว {selected.size} ทริป ({totalImagesSelected} รูป)
              </p>
              <Button disabled={loading} onClick={handleDeleteSelected} className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-md h-10 px-6 shadow-sm">
                {loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" />}
                ลบภาพที่เลือกทั้งหมด
              </Button>
            </div>
          )}
        </div>
      </div>

      <ImagePreviewDialog
        booking={previewBooking}
        onClose={() => setPreviewBooking(null)}
        onDeleteThis={handleDeleteSingle}
      />
    </SidebarProvider>
  )
}