// resources/js/Pages/Profile/Partials/DeleteUserForm.jsx
import { useRef, useState } from 'react';
import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';

export default function DeleteUserForm({ className = '' }) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef();

    const {
        data,
        setData,
        post,
        processing,
        reset,
        errors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser = (e) => {
        e.preventDefault();

        // 🌟 แก้ไข: เปลี่ยนมาใช้ post พร้อมแนบ _method: 'delete' 🌟
        post(route('profile.destroy', { _method: 'delete' }), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        reset();
    };

    return (
        <section className={`space-y-6 font-sarabun ${className}`}>
            <header>
                <h2 className="text-lg font-bold text-rose-600">ลบบัญชีผู้ใช้งาน (Delete Account)</h2>
                <p className="mt-1 text-sm text-slate-500">
                    เมื่อบัญชีของคุณถูกลบ ข้อมูลและทรัพยากรทั้งหมดจะถูกลบอย่างถาวร โปรดดาวน์โหลดข้อมูลหรือรายงานใดๆ ที่คุณต้องการเก็บไว้ก่อนที่จะดำเนินการ
                </p>
            </header>

            <DangerButton onClick={confirmUserDeletion} className="bg-rose-600 hover:bg-rose-700 rounded-xl px-6 py-2.5 shadow-sm">
                ลบบัญชีผู้ใช้งาน
            </DangerButton>

            <Modal show={confirmingUserDeletion} onClose={closeModal}>
                <form onSubmit={deleteUser} className="p-6 font-sarabun">
                    <h2 className="text-lg font-bold text-[#003366]">
                        คุณแน่ใจหรือไม่ว่าต้องการลบบัญชีนี้?
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        เมื่อบัญชีของคุณถูกลบ ข้อมูลทั้งหมดจะถูกลบอย่างถาวร โปรดกรอกรหัสผ่านของคุณเพื่อยืนยันการลบบัญชีอย่างถาวร
                    </p>

                    <div className="mt-6">
                        <InputLabel htmlFor="password" value="รหัสผ่าน" className="sr-only" />

                        <TextInput
                            id="password"
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="mt-1 block w-3/4 rounded-xl focus:border-[#003366] focus:ring-[#003366]"
                            isFocused
                            placeholder="กรอกรหัสผ่านของคุณ"
                        />

                        <InputError message={errors.password} className="mt-2 text-rose-500 font-bold" />
                    </div>

                    <div className="mt-6 flex justify-end">
                        <SecondaryButton onClick={closeModal} className="rounded-xl px-6">
                            ยกเลิก
                        </SecondaryButton>

                        <DangerButton className="ms-3 bg-rose-600 hover:bg-rose-700 rounded-xl px-6 shadow-sm" disabled={processing}>
                            ยืนยันการลบบัญชี
                        </DangerButton>
                    </div>
                </form>
            </Modal>
        </section>
    );
}