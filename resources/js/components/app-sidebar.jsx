// resources/js/components/app-sidebar.jsx
import { useState, useEffect, useRef } from "react"
import { Link, usePage, router } from '@inertiajs/react' 
import {
  LayoutDashboard, Car, CalendarCheck, ClipboardCheck, History, BookOpen,
  Wrench, BarChart3, Users, LogOut, CalendarDays, ClipboardList, HardDrive
} from "lucide-react"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import Swal from 'sweetalert2'

import { canAccessRoute, getRoleLabel, getRoleBadgeColor } from "@/lib/roles"

const mainNav = [
  { title: "แดชบอร์ด",        href: "/admin-dashboard", icon: LayoutDashboard },
  { title: "ปฏิทินการใช้รถ",  href: "/calendar",        icon: CalendarDays    },
  { title: "การจองรถ",        href: "/bookings",        icon: CalendarCheck   },
  { title: "ตรวจสอบคำขอ",     href: "/reviewer",        icon: ClipboardList   },
  { title: "อนุมัติคำขอ",      href: "/approvals",       icon: ClipboardCheck  },
  { title: "ประวัติการอนุมัติ", href: "/history",         icon: History         },
  { title: "จัดการยานพาหนะ",   href: "/vehicles",        icon: Car             },
  { title: "จัดการสมาชิก",     href: "/users",           icon: Users           },
  { title: "คนขับรถ",          href: "/drivers",         icon: Users           },
]

const recordNav = [
  { title: "สมุดบันทึกการใช้รถ", href: "/logbook",     icon: BookOpen   },
  { title: "ซ่อมบำรุง",        href: "/maintenance", icon: Wrench     },
  { title: "รายงาน",            href: "/reports",     icon: BarChart3  },
  { title: "จัดการพื้นที่จัดเก็บ", href: "/storage-cleanup", icon: HardDrive },
]

// 🌟 ฟังก์ชันจัดการ URL เพื่อให้รองรับ Subfolder ตลอดเวลา
const getAppUrl = (path) => {
  if (!path) return '';
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  // ถ้าเราใส่ hardcode แบบ /ict4car_booking/public/ ไว้แล้ว ให้ลบทิ้งให้หมดก่อนครอบใหม่
  const veryCleanPath = cleanPath.replace('/ict4car_booking/public', '');
  return assetUrl ? `${assetUrl}${veryCleanPath}` : veryCleanPath;
}

function ClockWidget({ role }) {
  const [mounted, setMounted] = useState(false)
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    setMounted(true)
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const formattedTime = mounted ? time.toLocaleTimeString('th-TH', { hour12: false }) : "00:00:00"
  const formattedDate = mounted ? time.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : "-- -- ----"

  return (
    <div className="px-3 pt-2 pb-4 group-data-[collapsible=icon]:hidden">
      <div className="flex items-center justify-between rounded-2xl bg-slate-800/40 p-4 border border-white/5 shadow-inner backdrop-blur-sm">
        <div className="flex flex-col">
          <span className="font-mono text-2xl leading-none font-extrabold tracking-wider text-white drop-shadow-md">{formattedTime}</span>
          <span className="text-[13px] font-medium text-slate-400 mt-1.5">{formattedDate}</span>
        </div>
        <span className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold border whitespace-nowrap ${getRoleBadgeColor(role)}`}>
          {getRoleLabel(role)}
        </span>
      </div>
    </div>
  )
}

export function AppSidebar() {
  const { url } = usePage()
  
  const { auth, notificationCounts } = usePage().props
  const user = auth?.user
  const role = user?.role ?? "user"

  const pendingReviewCount = notificationCounts?.reviewer || 0;
  const pendingApprovalCount = notificationCounts?.approver || 0;
  const logbookCount = notificationCounts?.driver || 0;

  const scrollRef = useRef(null)

  useEffect(() => {
    const savedScroll = sessionStorage.getItem("sidebarScroll")
    if (savedScroll !== null) {
      const timer = setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = Number(savedScroll)
      }, 50); 
      return () => clearTimeout(timer);
    }
  }, [])

  const handleScroll = (e) => {
    sessionStorage.setItem("sidebarScroll", e.target.scrollTop)
  }

  // ใช้ href ปกติ (ไม่มี Subfolder) ในการตรวจสอบสิทธิ์
  const filteredMainNav = mainNav.filter((item) => {
    if (role === "admin" && item.href === "/admin-dashboard") return true;
    if (role !== "admin" && item.href === "/admin-dashboard") return false;
    if ((role === "user" || role === "driver") && item.href === "/approvals") return false;
    return canAccessRoute(role, item.href);
  });

  const filteredRecordNav = recordNav.filter((item) => {
    if (item.href === "/logs" && role !== "admin") return false;
    return canAccessRoute(role, item.href);
  });

  function handleLogout(e) {
    e.preventDefault();
    Swal.fire({
      title: 'ออกจากระบบ?', text: "คุณต้องการออกจากระบบใช่หรือไม่?", icon: 'question',
      showCancelButton: true, confirmButtonColor: '#3b82f6', cancelButtonColor: '#ef4444',
      confirmButtonText: 'ออกจากระบบ', cancelButtonText: 'ยกเลิก', reverseButtons: true,
      focusConfirm: false, returnFocus: false
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({ title: 'กำลังออกจากระบบ...', html: 'กรุณารอสักครู่', allowOutsideClick: false, showConfirmButton: false, didOpen: () => { Swal.showLoading(); } });
        router.post(route('logout'), {}, { onFinish: () => Swal.close() }); 
      }
    });
  }

  // 🌟 ฟังก์ชันตรวจสอบ Active Menu ที่รองรับ Subfolder
  const checkIsActive = (itemHref) => {
    const cleanUrl = url.replace('/ict4car_booking/public', '');
    return cleanUrl === itemHref || cleanUrl.startsWith(itemHref + '?');
  };

  // 🌟 หาสถานที่กดโลโก้แล้วจะไปตามสิทธิ์
  let homeLink = "/bookings";
  if (role === "admin") homeLink = "/admin-dashboard";
  else if (role === "approver") homeLink = "/approvals";
  else if (role === "driver") homeLink = "/logbook";

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `.swal2-container { pointer-events: auto !important; z-index: 99999 !important; }`}} />
      
      <Sidebar collapsible="icon" className="border-r-0">
        <SidebarHeader className="p-4">
          {/* 🌟 ครอบลิงก์ของโลโก้ด้วย getAppUrl 🌟 */}
          <Link href={getAppUrl(homeLink)} className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-transparent">
              {/* 🌟 ครอบ Path รูปภาพโลโก้ด้วย getAppUrl ด้วยเพื่อกันพลาด 🌟 */}
              <img src={getAppUrl('/images/Thailand.png')} alt="Logo" className="size-10 object-contain drop-shadow-md" />
            </div>
            <div className="flex flex-col group-data-[collapsible=icon]:hidden text-white">
              <span className="text-[15px] font-bold leading-tight tracking-wide drop-shadow-sm">ระบบยานพาหนะ</span>
              <span className="text-xs text-white/60 font-medium">Vehicle Management</span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent 
          ref={scrollRef} onScroll={handleScroll}
          className="overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-700/50 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-600/80 pr-1"
        >
          <ClockWidget role={role} />

          {filteredMainNav.length > 0 && (
            <SidebarGroup className="pt-0">
              <SidebarGroupLabel className="flex items-center text-white/40 text-[11px] font-bold uppercase tracking-widest mb-1 group-data-[collapsible=icon]:hidden">
                เมนูหลัก<div className="ml-3 h-[1px] flex-1 bg-white/10 rounded-full" />
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {filteredMainNav.map((item) => {
                    let badgeCount = 0;
                    let badgeColor = "bg-rose-500";

                    if (item.href === "/reviewer") {
                      badgeCount = pendingReviewCount;
                      badgeColor = "bg-orange-500"; 
                    } else if (item.href === "/approvals") {
                      badgeCount = pendingApprovalCount;
                      badgeColor = "bg-rose-500"; 
                    }

                    const showBadge = badgeCount > 0;
                    const isActive = checkIsActive(item.href);

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.title}
                          className="text-white/70 hover:text-white hover:bg-white/10 rounded-xl h-11 transition-all"
                        >
                          {/* 🌟 ครอบ href ด้วย getAppUrl() 🌟 */}
                          <Link href={getAppUrl(item.href)} preserveScroll={isActive} preserveState={isActive} className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <item.icon className="size-[18px] opacity-80" />
                              {showBadge && (
                                <span className={`absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full ${badgeColor} text-[9px] font-extrabold text-white shadow-md ring-1 ring-slate-900 group-data-[collapsible=icon]:flex hidden`}>
                                  {badgeCount > 9 ? "9+" : badgeCount}
                                </span>
                              )}
                            </div>
                            <span className="font-medium text-[14px] flex-1 group-data-[collapsible=icon]:hidden">
                              {item.title}
                            </span>
                            {showBadge && (
                              <span className={`ml-auto shrink-0 flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full ${badgeColor} text-[11px] font-extrabold text-white shadow-md group-data-[collapsible=icon]:hidden`}>
                                {badgeCount > 99 ? "99+" : badgeCount}
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {filteredRecordNav.length > 0 && (
            <SidebarGroup className="pt-2">
              <SidebarGroupLabel className="flex items-center text-white/40 text-[11px] font-bold uppercase tracking-widest mb-1 group-data-[collapsible=icon]:hidden">
                บันทึกและรายงาน<div className="ml-3 h-[1px] flex-1 bg-white/10 rounded-full" />
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {filteredRecordNav.map((item) => {
                    const isLogbook = item.href === "/logbook"
                    const showLogbookBadge = isLogbook && logbookCount > 0
                    const isActive = checkIsActive(item.href)

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.title}
                          className="text-white/70 hover:text-white hover:bg-white/10 rounded-xl h-11 transition-all"
                        >
                          {/* 🌟 ครอบ href ด้วย getAppUrl() 🌟 */}
                          <Link href={getAppUrl(item.href)} preserveScroll={isActive} preserveState={isActive} className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <item.icon className="size-[18px] opacity-80" />
                              {showLogbookBadge && (
                                <span className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full bg-blue-500 text-[9px] font-extrabold text-white shadow-md ring-1 ring-slate-900 group-data-[collapsible=icon]:flex hidden">
                                  {logbookCount > 9 ? "9+" : logbookCount}
                                </span>
                              )}
                            </div>
                            <span className="font-medium text-[14px] flex-1 group-data-[collapsible=icon]:hidden">{item.title}</span>
                            {showLogbookBadge && (
                              <span className="ml-auto shrink-0 flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-blue-500 text-[11px] font-extrabold text-white shadow-md group-data-[collapsible=icon]:hidden">
                                {logbookCount > 99 ? "99+" : logbookCount}
                              </span>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}
        </SidebarContent>

        <SidebarFooter className="p-4 flex flex-col gap-3 bg-transparent mt-auto group-data-[collapsible=icon]:hidden">
          <Link href={route('profile.edit')} className="w-full flex items-center gap-3 bg-slate-800/40 hover:bg-slate-800/80 p-3.5 rounded-2xl border border-white/5 backdrop-blur-sm transition-all text-left group cursor-pointer">
            <Avatar className="size-10 border border-white/10 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
              <AvatarFallback className="bg-amber-500 text-white text-lg font-bold uppercase">{user?.name?.[0] ?? "?"}</AvatarFallback>
            </Avatar>
            <div className="flex flex-1 flex-col overflow-hidden">
              <span className="text-[14px] font-bold text-white truncate group-hover:text-blue-300 transition-colors">{user?.name ?? "ไม่ทราบชื่อ"}</span>
              <span className="text-[11px] text-white/50 truncate font-medium mt-0.5 group-hover:hidden">{getRoleLabel(role)}</span>
              <span className="text-[11px] text-blue-300 truncate font-medium mt-0.5 hidden group-hover:block">แก้ไขโปรไฟล์</span>
            </div>
          </Link>
          <Button variant="outline" onClick={handleLogout} className="w-full bg-transparent border-white/10 text-white hover:bg-white/10 hover:text-white h-12 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 cursor-pointer">
            <LogOut className="size-4" /> ออกจากระบบ
          </Button>
        </SidebarFooter>

      </Sidebar>
    </>
  )
}