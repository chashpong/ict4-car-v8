import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { usePage, Link } from '@inertiajs/react' 
import { getRoleLabel, getRoleBadgeColor } from "@/lib/roles"
import { BookOpen } from "lucide-react" // 🌟 นำเข้าไอคอนหนังสือ
import { Button } from "@/components/ui/button" // 🌟 นำเข้า Button component

// 🌟 ฟังก์ชันดึง URL หน้าหลักให้รองรับ Subfolder
const getHomeUrl = (role) => {
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  
  // กำหนดลิงก์หน้าหลักตามสิทธิ์ (Role-based Home Link)
  let homeLink = "/bookings";
  if (role === "admin") homeLink = "/admin-dashboard";
  else if (role === "approver") homeLink = "/approvals";
  else if (role === "driver") homeLink = "/logbook";

  // รวมกับ assetUrl เพื่อให้รองรับ subfolder
  return assetUrl ? `${assetUrl}${homeLink}` : homeLink;
};

export function PageHeader({ title, breadcrumbs, children }) {
  const { auth } = usePage().props
  const user = auth?.user
  const role = user?.role ?? "user"

  // 🌟 เรียกใช้ฟังก์ชันที่สร้างไว้
  const homeLink = getHomeUrl(role);

  // 🌟 1. สร้าง Object จับคู่ Role กับลิงก์ไฟล์คู่มือ 🌟
  const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';
  const basePath = assetUrl ? `${assetUrl}/manuals` : '/manuals';

  const manualLinks = {
    admin: `${basePath}/admin.pdf`,
    reviewer: `${basePath}/reviewer.pdf`,
    approver: `${basePath}/approver.pdf`,
    driver: `${basePath}/driver.pdf`,
    user: `${basePath}/user.pdf`
  };

  // 🌟 2. ดึงลิงก์ตาม Role ปัจจุบัน 🌟
  const currentManualUrl = manualLinks[role] || manualLinks['user'];

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-card px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 !h-4" />
      <Breadcrumb className="flex-1">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={homeLink}>หน้าหลัก</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          
          {breadcrumbs?.map((crumb, i) => {
            // ถ้ารับค่า href มาจากข้างนอกก็อย่าลืมครอบด้วย assetUrl ด้วย
            const finalHref = crumb.href ? (assetUrl ? `${assetUrl}${crumb.href}` : crumb.href) : null;

            return (
              <span key={i} className="contents">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {finalHref ? (
                    <BreadcrumbLink asChild>
                      <Link href={finalHref}>{crumb.label}</Link>
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </span>
            )
          })}
          
          {!breadcrumbs && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{title}</BreadcrumbPage>
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
      
      <div className="flex items-center gap-3">
        {children}

        {/* 🌟 3. ปุ่มกดดูคู่มือการใช้งาน 🌟 */}
        <a 
          href={currentManualUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          title="คู่มือการใช้งานระบบ"
        >
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 gap-1.5 text-blue-600 border-blue-200 hover:bg-blue-50 font-sarabun hidden sm:flex shadow-sm bg-white"
          >
            <BookOpen className="size-4" />
            <span className="font-bold">คู่มือการใช้งาน</span>
          </Button>
          {/* สำหรับจอมือถือโชว์แค่ไอคอน */}
          <Button 
            variant="outline" 
            size="icon" 
            className="h-8 w-8 text-blue-600 border-blue-200 hover:bg-blue-50 font-sarabun sm:hidden shadow-sm flex bg-white"
          >
            <BookOpen className="size-4" />
          </Button>
        </a>

        <span
          className={`hidden items-center rounded-md border px-2.5 py-1 text-[11px] font-bold sm:inline-flex shadow-sm ${getRoleBadgeColor(role)}`}
        >
          {getRoleLabel(role)}
        </span>
      </div>
    </header>
  )
}