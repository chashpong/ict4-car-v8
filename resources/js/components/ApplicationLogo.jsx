export default function ApplicationLogo(props) {
    // ดึงค่า assetUrl มาใช้ (เช็ค typeof window เพื่อป้องกัน Error ตอน Render ฝั่งเซิร์ฟเวอร์)
    const assetUrl = typeof window !== 'undefined' && window.assetUrl ? window.assetUrl : '';

    return (
        <img 
            {...props} 
            src={`${assetUrl}/images/Thailand.png`} 
            alt="โลโก้ระบบ" 
        />
    );
}