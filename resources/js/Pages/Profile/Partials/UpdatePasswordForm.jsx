// resources/js/Pages/Profile/Partials/UpdatePasswordForm.jsx
import { useRef } from 'react';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';
import { Transition } from '@headlessui/react';
import { CheckCircle2 } from 'lucide-react';

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();

    const { data, setData, errors, post, reset, processing, recentlySuccessful } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword = (e) => {
        e.preventDefault();

        // 🌟 แก้ไข: เปลี่ยนมาใช้ post พร้อมแนบ _method: 'put' 🌟
        post(route('password.update', { _method: 'put' }), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current.focus();
                }
            },
        });
    };

    return (
        <section className={`font-sarabun ${className}`}>
            <header>
                <h2 className="text-lg font-bold text-[#003366]">เปลี่ยนรหัสผ่าน (Update Password)</h2>
                <p className="mt-1 text-sm text-slate-500">
                    ตั้งรหัสผ่านใหม่ที่ยาวและคาดเดายาก เพื่อความปลอดภัยของบัญชีคุณ
                </p>
            </header>

            <form onSubmit={updatePassword} className="mt-6 space-y-6">
                <div>
                    <InputLabel htmlFor="current_password" value="รหัสผ่านปัจจุบัน" className="font-bold text-slate-700" />
                    <TextInput
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        type="password"
                        className="mt-1.5 block w-full focus:border-[#003366] focus:ring-[#003366] rounded-xl"
                        autoComplete="current-password"
                    />
                    <InputError message={errors.current_password} className="mt-2 text-rose-500 font-bold" />
                </div>

                <div>
                    <InputLabel htmlFor="password" value="รหัสผ่านใหม่" className="font-bold text-slate-700" />
                    <TextInput
                        id="password"
                        ref={passwordInput}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        type="password"
                        className="mt-1.5 block w-full focus:border-[#003366] focus:ring-[#003366] rounded-xl"
                        autoComplete="new-password"
                    />
                    <InputError message={errors.password} className="mt-2 text-rose-500 font-bold" />
                </div>

                <div>
                    <InputLabel htmlFor="password_confirmation" value="ยืนยันรหัสผ่านใหม่" className="font-bold text-slate-700" />
                    <TextInput
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        type="password"
                        className="mt-1.5 block w-full focus:border-[#003366] focus:ring-[#003366] rounded-xl"
                        autoComplete="new-password"
                    />
                    <InputError message={errors.password_confirmation} className="mt-2 text-rose-500 font-bold" />
                </div>

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing} className="bg-slate-800 hover:bg-slate-900 rounded-xl px-6 py-2.5 shadow-sm">
                        เปลี่ยนรหัสผ่าน
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-emerald-600 font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="size-4"/> เปลี่ยนรหัสผ่านสำเร็จ
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}