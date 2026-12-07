// resources/js/lib/roles.js

export const ROLE_MENU_ACCESS = {
  admin: ["/", "/vehicles", "/drivers", "/users", "/bookings", "/approvals", "/history", "/logbook", "/maintenance", "/reports", "/logs", "/audit-logs", "/calendar", "/reviewer","/storage-cleanup"],
  reviewer: ["/reviewer", "/calendar", "/reports"],
  approver: ["/approvals", "/history", "/reports", "/calendar"],
  driver: ["/logbook", "/calendar"],
  user: ["/bookings", "/calendar"],
};

export function canAccessRoute(role, route) {
  if (!role) return false;
  return ROLE_MENU_ACCESS[role]?.includes(route) ?? false;
}

export function getAccessibleRoutes(role) {
  return ROLE_MENU_ACCESS[role] ?? [];
}

export function getRoleLabel(role) {
  const labels = {
    admin: "ผู้ดูแลระบบ",
    reviewer: "ผู้ตรวจสอบ",
    approver: "ผู้อนุมัติ",
    driver: "พนักงานขับรถ",
    user: "ผู้ใช้ทั่วไป",
  };
  return labels[role] || "ไม่ระบุสิทธิ์";
}

export function getRoleBadgeColor(role) {
  const colors = {
    admin: "bg-rose-100 text-rose-700 border-rose-200",
    reviewer: "bg-orange-100 text-orange-700 border-orange-200",
    approver: "bg-purple-100 text-purple-700 border-purple-200",
    driver: "bg-amber-100 text-amber-700 border-amber-200",
    user: "bg-blue-100 text-blue-700 border-blue-200",
  };
  return colors[role] || "bg-slate-100 text-slate-700 border-slate-200";
}