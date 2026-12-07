import { useState, useEffect } from 'react';
import { router, usePage } from '@inertiajs/react';
import { Save, UserCircle, Briefcase, Mail, KeyRound, Loader2 } from 'lucide-react';
import Swal from 'sweetalert2';

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function UpdateProfileInformation({ className = '' }) {
    const { auth, errors } = usePage().props;
    const user = auth.user;

    const [formData, setFormData] = useState({
        name: user.name || '',
        email: user.email || '',
        department: user.department || '',
        password: '', 
    });

    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        setFormData({
            name: user.name || '',
            email: user.email || '',
            department: user.department || '',
            password: '',
        });
    }, [user]);

    const submit = (e) => {
        e.preventDefault();

        if (!formData.name || !formData.email) {
            Swal.fire({ icon: 'warning', title: 'ข้อมูลไม่ครบ', text: 'กรุณากรอกชื่อและอีเมล', confirmButtonColor: '#003366' });
            return;
        }

        setIsSaving(true);

        // 🌟 1. เตรียมข้อมูลพื้นฐาน (ยังไม่รวมรหัสผ่าน)
        const payload = { 
            name: formData.name,
            email: formData.email,
            department: formData.department,
            _method: 'patch' 
        };

        // 🌟 2. ถ้ายูสเซอร์พิมพ์รหัสผ่านใหม่ ค่อยแนบไปกับข้อมูล (แก้ปัญหา Error min:8)
        if (formData.password && formData.password.trim() !== '') {
            payload.password = formData.password;
        }

        router.post(route('profile.update'), payload, {
            preserveScroll: true,
            onSuccess: () => {
                setFormData(prev => ({ ...prev, password: '' })); 
                Swal.fire({
                    icon: 'success',
                    title: 'บันทึกสำเร็จ!',
                    text: 'อัปเดตข้อมูลทั่วไปของคุณเรียบร้อยแล้ว',
                    timer: 1500,
                    showConfirmButton: false
                });
            },
            onError: (errs) => {
                const errorMsg = Object.values(errs)[0] || 'เกิดข้อผิดพลาด กรุณาลองใหม่';
                Swal.fire({
                    icon: 'error',
                    title: 'ไม่สามารถบันทึกได้',
                    text: errorMsg,
                    confirmButtonColor: '#003366'
                });
            },
            onFinish: () => setIsSaving(false)
        });
    };

    return (
        <section className={`font-sarabun text-slate-800 ${className}`}>
            <header className="border-b border-slate-100 pb-4 mb-6">
                <h2 className="text-lg font-bold text-[#003366] flex items-center gap-2">
                    แก้ไขข้อมูลทั่วไป
                </h2>
                <p className="mt-1 text-sm text-slate-500 font-medium">
                    อัปเดตข้อมูลบัญชี อีเมล และแผนกสังกัดของคุณ
                </p>
            </header>

            <form onSubmit={submit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="name" className="font-bold text-slate-700 flex items-center gap-1.5">
                            <UserCircle className="size-4 text-slate-400" /> ชื่อ-นามสกุล <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                            id="name"
                            className={`rounded-lg h-11 border-slate-300 shadow-sm focus-visible:ring-[#003366] text-black ${errors.name ? 'border-rose-500' : ''}`}
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                        {errors.name && <p className="text-rose-500 text-[11px] font-bold mt-1">{errors.name}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="department" className="font-bold text-slate-700 flex items-center gap-1.5">
                            <Briefcase className="size-4 text-slate-400" /> แผนก / ฝ่ายสังกัด
                        </Label>
                        <Input
                            id="department"
                            className={`rounded-lg h-11 border-slate-300 shadow-sm focus-visible:ring-[#003366] text-black ${errors.department ? 'border-rose-500' : ''}`}
                            value={formData.department}
                            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                            placeholder="เช่น กองคลัง, สำนักปลัด"
                        />
                        {errors.department && <p className="text-rose-500 text-[11px] font-bold mt-1">{errors.department}</p>}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="email" className="font-bold text-slate-700 flex items-center gap-1.5">
                            <Mail className="size-4 text-slate-400" /> อีเมล (Email) <span className="text-rose-500">*</span>
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            className={`rounded-lg h-11 border-slate-300 shadow-sm focus-visible:ring-[#003366] text-black ${errors.email ? 'border-rose-500' : ''}`}
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        />
                        {errors.email && <p className="text-rose-500 text-[11px] font-bold mt-1">{errors.email}</p>}
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="password" className="font-bold text-slate-700 flex items-center gap-1.5">
                            <KeyRound className="size-4 text-slate-400" /> เปลี่ยนรหัสผ่านใหม่ (ไม่บังคับ)
                        </Label>
                        <Input
                            id="password"
                            type="text"
                            placeholder="เว้นว่างไว้หากไม่ต้องการเปลี่ยนรหัสผ่าน"
                            className={`rounded-lg h-11 border-slate-300 shadow-sm font-sans focus-visible:ring-[#003366] text-black ${errors.password ? 'border-rose-500' : ''}`}
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        />
                        {errors.password && <p className="text-rose-500 text-[11px] font-bold mt-1">{errors.password}</p>}
                    </div>
                </div>

                <div className="flex pt-4 border-t border-slate-100">
                    <Button 
                        type="submit" 
                        disabled={isSaving} 
                        className="bg-[#003366] hover:bg-blue-900 rounded-lg px-8 h-11 shadow-sm font-bold transition-transform hover:scale-[1.02]"
                    >
                        {isSaving ? (
                            <><Loader2 className="size-4 mr-2 animate-spin" /> กำลังบันทึก...</>
                        ) : (
                            <><Save className="size-4 mr-2" /> บันทึกการเปลี่ยนแปลง</>
                        )}
                    </Button>
                </div>
            </form>
        </section>
    );
}