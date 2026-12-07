// resources/js/Pages/Profile/Edit.jsx
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { Head, usePage } from '@inertiajs/react';
import { UserCircle, ShieldCheck, CheckCircle2, UserCog, UserCheck, FileSearch } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

// ฟังก์ชันแปลง Role เป็นภาษาไทย (เหมือนในจัดการสมาชิก)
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

// ฟังก์ชันกำหนดสีให้ Role (เหมือนในจัดการสมาชิก)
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

// ฟังก์ชันกำหนดไอคอนตาม Role
const getRoleIcon = (role) => {
  switch (role) {
    case 'admin': return <ShieldCheck className="size-16 text-red-600" />;
    case 'reviewer': return <FileSearch className="size-16 text-orange-600" />;
    case 'approver': return <UserCog className="size-16 text-purple-600" />;
    case 'driver': return <UserCheck className="size-16 text-emerald-600" />;
    default: return <UserCircle className="size-16 text-blue-600" />;
  }
};

export default function Edit({ auth, mustVerifyEmail, status }) {
    const user = auth.user;

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <div className="flex items-center gap-2">
                    <UserCircle className="size-6 text-[#003366]" />
                    <h2 className="font-bold text-xl text-[#003366] leading-tight">
                        ข้อมูลโปรไฟล์ส่วนตัว
                    </h2>
                </div>
            }
        >
            <Head title="Profile" />

            <div className="py-12">
                <div className="max-w-4xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    
                    {/* 🌟 ส่วนที่เพิ่มใหม่: บัตรแสดงข้อมูลแบบย่อ 🌟 */}
                    <Card className="border border-slate-200 shadow-sm rounded-2xl overflow-hidden bg-white">
                        <CardContent className="p-6 md:p-8 flex flex-col sm:flex-row items-center sm:items-start gap-6">
                            <div className="shrink-0 p-4 rounded-full bg-slate-50 border border-slate-200 shadow-inner">
                                {getRoleIcon(user.role)}
                            </div>
                            <div className="flex-1 text-center sm:text-left space-y-3 w-full">
                                <div>
                                    <h3 className="text-2xl font-extrabold text-[#003366]">{user.name}</h3>
                                    <p className="text-slate-500 font-medium">{user.email}</p>
                                </div>
                                
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2 border-t border-slate-100">
                                    <Badge variant="outline" className={`px-3 py-1 text-xs font-bold border shadow-sm ${getRoleBadgeColor(user.role)}`}>
                                        {getRoleLabel(user.role)}
                                    </Badge>
                                    
                                    {user.status === 'inactive' ? (
                                        <Badge variant="outline" className="px-3 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold shadow-sm">
                                            ถูกระงับการใช้งาน
                                        </Badge>
                                    ) : (
                                        <Badge variant="outline" className="px-3 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 text-xs font-bold shadow-sm">
                                            <CheckCircle2 className="size-3.5 mr-1" /> สถานะปกติ
                                        </Badge>
                                    )}

                                    {user.department && (
                                        <span className="text-xs text-slate-500 font-medium bg-slate-100 px-3 py-1 rounded-md border border-slate-200">
                                            สังกัด: {user.department}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* แบบฟอร์มอัปเดตข้อมูล */}
                    <Card className="border border-slate-200 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-6 md:p-8">
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                                className="max-w-xl"
                            />
                        </CardContent>
                    </Card>

                    {/* เอาแบบฟอร์มเปลี่ยนรหัสผ่านออกไปแล้ว */}

                    {/* แบบฟอร์มลบบัญชี */}
                    <Card className="border border-rose-100 shadow-sm rounded-2xl bg-white">
                        <CardContent className="p-6 md:p-8">
                            <DeleteUserForm className="max-w-xl" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}