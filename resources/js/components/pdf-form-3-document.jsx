import { useEffect, useState } from 'react';
import { PDFDocument, TextAlignment } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { AlertCircle, Download, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

const THAI_MONTHS = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

// ขนาดฟอนต์มาตรฐานเอกสารราชการ (ปรับเพิ่ม-ลดได้ตรงนี้ เช่น 16 หรือ 17)
const FORM_FONT_SIZE = 16;

// ช่องที่ให้จัดข้อความชิดซ้าย (ช่องที่เหลือจะจัดกึ่งกลางเส้นประอัตโนมัติ)
const LEFT_ALIGN_FIELDS = new Set(['dest', 'subj']);

const parseThaiDateParts = (dateStr) => {
  if (!dateStr) return { day: '', month: '', year: '' };
  try {
    const clean = String(dateStr).trim().substring(0, 10);
    const [y, m, d] = clean.includes('-') ? clean.split('-') : clean.split('/').reverse();
    const yearNum = parseInt(y, 10);
    const monthNum = parseInt(m, 10);
    const dayNum = parseInt(d, 10);
    if (isNaN(yearNum) || isNaN(monthNum) || isNaN(dayNum)) return { day: '', month: '', year: '' };
    const yearBE = yearNum < 2500 ? yearNum + 543 : yearNum;
    return {
      day: String(dayNum), // วันที่ 1-9 จะไม่มีเลข 0 ข้างหน้า
      month: THAI_MONTHS[monthNum - 1] || '',
      year: String(yearBE),
    };
  } catch {
    return { day: '', month: '', year: '' };
  }
};

// แปลงเวลาเป็นรูปแบบ "08.30" (แสดงผลในฟอนต์ราชการเป็น "๐๘.๓๐")
const formatThaiFormTime = (timeStr) => {
  if (!timeStr) return '';
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
  if (match) {
    return `${match[1].padStart(2, '0')}.${match[2]}`;
  }
  return String(timeStr).trim().substring(0, 5).replace(':', '.');
};

const getPublicBaseUrl = () => {
  if (typeof window === 'undefined') return '';
  if (window.assetUrl) return window.assetUrl.replace(/\/$/, '');

  const buildScript = document.querySelector('script[src*="/build/"]');
  if (buildScript?.src) {
    return buildScript.src.split('/build/')[0];
  }

  const pathname = window.location.pathname;
  const publicIdx = pathname.indexOf('/public');
  if (publicIdx !== -1) {
    return `${window.location.origin}${pathname.substring(0, publicIdx + 7)}`;
  }

  return window.location.origin;
};

const resolveAssetUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('data:') || path.startsWith('http')) return path;
  const base = getPublicBaseUrl();
  return `${base}/${path.replace(/^\//, '')}`;
};

async function fetchAssetBuffer(relativePath, label) {
  const primaryUrl = resolveAssetUrl(relativePath);
  const cacheBuster = `t=${Date.now()}`;
  const candidates = Array.from(
    new Set([
      `${primaryUrl}?${cacheBuster}`,
      `${window.location.origin}/ict4car_booking/public/${relativePath}?${cacheBuster}`,
      `${window.location.origin}/${relativePath}?${cacheBuster}`,
    ])
  );

  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('text/html')) {
          return await res.arrayBuffer();
        }
      }
    } catch {
      // ลอง Path ถัดไป
    }
  }

  throw new Error(`ไม่พบไฟล์ ${label} (ตรวจสอบที่ public/${relativePath})`);
}

export async function buildForm3PdfBlobUrl({
  booking = {},
  driverName = '',
  vehiclePlate = '',
  signatureImage = null,
  adminName = '',
  adminPosition = '',
  adminSignatureImage = null,
  userSignatureImage = null,
  approverName = '',
  approverPosition = '',
  startMileage = '',
  endMileage = '',
}) {
  const [pdfBytes, fontBytes] = await Promise.all([
    fetchAssetBuffer('templates/form3_acroform.pdf', 'เทมเพลต PDF'),
    fetchAssetBuffer('fonts/THSarabunNew.ttf', 'ฟอนต์ THSarabunNew.ttf'),
  ]);

  const pdfDoc = await PDFDocument.load(pdfBytes);
  pdfDoc.registerFontkit(fontkit);
  const thaiFont = await pdfDoc.embedFont(fontBytes);

  const form = pdfDoc.getForm();
  const page = pdfDoc.getPages()[0];

  const docDate = parseThaiDateParts(booking.created_at || new Date().toISOString());
  const startDate = parseThaiDateParts(booking.start_date);
  const endDate = parseThaiDateParts(booking.end_date);

  const uName = booking.user_name || '';
  const uPos = booking.position || booking.user_position || '';
  const isApproved = ['approved', 'completed', 'in_progress'].includes(booking.status);
  const isRejected = booking.status === 'rejected';

  const textValueMap = {
    doc_d: docDate.day,
    doc_m: docDate.month,
    doc_y: docDate.year,

    name: uName,
    pos: uPos,
    dest: booking.destination || '',
    subj: booking.purpose || '',
    num: booking.passengers ? String(booking.passengers) : '1',

    s_d: startDate.day,
    s_m: startDate.month,
    s_y: startDate.year,
    s_t: formatThaiFormTime(booking.start_time),

    e_d: endDate.day,
    e_m: endDate.month,
    e_y: endDate.year,
    e_t: formatThaiFormTime(booking.end_time),

    uname: uName,
    upos: uPos,

    car: vehiclePlate || booking.vehicles?.license_plate || '',
    drv: driverName || booking.driver_name || booking.drivers?.name || '',
    ms: String(startMileage || booking.start_mileage || booking.vehicles?.last_mileage || ''),
    me: String(endMileage || booking.end_mileage || ''),
    adm: adminName || booking.admin_name || '',
    apos: adminPosition || booking.admin_position || '',

    ok: isApproved ? '/' : '',
    no: isRejected ? '/' : '',
    app: approverName || booking.approver_name || '',
    ppos: approverPosition || booking.approver_position || '',
  };

  const signatureSourceMap = {
    usig: userSignatureImage || booking.user_signature || null,
    asig: adminSignatureImage || booking.admin_signature || null,
    psig: signatureImage || booking.approver_signature || null,
  };

  const signatureFieldsToDraw = [];

  for (const field of form.getFields()) {
    if (typeof field.getText !== 'function' || typeof field.setText !== 'function') continue;

    const fieldNameKey = (field.getName() || '').trim().toLowerCase();
    const fieldTextKey = (field.getText() || '').trim().toLowerCase();

    const matchedKey = Object.prototype.hasOwnProperty.call(textValueMap, fieldNameKey)
      ? fieldNameKey
      : Object.prototype.hasOwnProperty.call(textValueMap, fieldTextKey)
        ? fieldTextKey
        : null;

    const matchedSigKey = Object.prototype.hasOwnProperty.call(signatureSourceMap, fieldNameKey)
      ? fieldNameKey
      : Object.prototype.hasOwnProperty.call(signatureSourceMap, fieldTextKey)
        ? fieldTextKey
        : null;

    try {
      field.setMaxLength(undefined);
    } catch {
      // ข้ามหากฟิลด์ไม่ได้จำกัดความยาว
    }

    // ขยายความสูงกล่องขั้นต่ำเป็น 24pt โดยคงจุดกึ่งกลางเดิมไว้ เพื่อไม่ให้สระบน-ล่างโดนตัด
    try {
      const widgets = field.acroField.getWidgets();
      widgets.forEach((w) => {
        const r = w.getRectangle();
        if (r.height < 24) {
          const diff = 24 - r.height;
          w.setRectangle({
            x: r.x,
            y: r.y - diff / 2,
            width: r.width,
            height: 24,
          });
        }
      });
    } catch {
      // ข้ามหากปรับขนาดกล่องไม่ได้
    }

    // ตั้งขนาดตัวอักษร 16pt และจัดตำแหน่งกึ่งกลาง/ชิดซ้าย
    try {
      field.setFontSize(FORM_FONT_SIZE);
      if (matchedKey) {
        field.setAlignment(
          LEFT_ALIGN_FIELDS.has(matchedKey) ? TextAlignment.Left : TextAlignment.Center
        );
      }
    } catch {
      // ข้ามหากกำหนดฟอนต์หรือการจัดแนวไม่ได้
    }

    if (matchedKey !== null) {
      field.setText(textValueMap[matchedKey] ?? '');
    } else if (matchedSigKey !== null) {
      field.setText('');
      if (signatureSourceMap[matchedSigKey]) {
        signatureFieldsToDraw.push({
          field,
          imgSource: signatureSourceMap[matchedSigKey],
        });
      }
    }
  }

  form.updateFieldAppearances(thaiFont);

  for (const item of signatureFieldsToDraw) {
    try {
      const widgets = item.field.acroField.getWidgets();
      if (!widgets.length) continue;

      const rect = widgets[0].getRectangle();
      const fullImgUrl = resolveAssetUrl(item.imgSource);
      const imgBytes = await fetch(fullImgUrl).then((r) => r.arrayBuffer());
      const isPng = fullImgUrl.toLowerCase().includes('.png') || fullImgUrl.startsWith('data:image/png');
      const embeddedImg = isPng ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);

      const targetHeight = Math.max(rect.height, 34);
      const scaled = embeddedImg.scaleToFit(rect.width, targetHeight);
      page.drawImage(embeddedImg, {
        x: rect.x + (rect.width - scaled.width) / 2,
        y: rect.y + (rect.height - scaled.height) / 2,
        width: scaled.width,
        height: scaled.height,
      });
      form.removeField(item.field);
    } catch {
      // ข้ามหากโหลดรูปลายเซ็นไม่ได้
    }
  }

  form.flatten();

  const finalBytes = await pdfDoc.save();
  const blob = new Blob([finalBytes], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}

export async function downloadForm3Pdf(booking, vehicles = [], drivers = []) {
  const carObj = booking.vehicles || vehicles.find((v) => String(v.id) === String(booking.vehicle_id));
  const drvObj = booking.drivers || drivers.find((d) => String(d.id) === String(booking.driver_id));

  const url = await buildForm3PdfBlobUrl({
    booking,
    vehiclePlate: carObj?.license_plate || '',
    driverName: drvObj?.name || booking.driver_name || '',
    startMileage: booking.start_mileage || carObj?.last_mileage || '',
  });

  const link = document.createElement('a');
  link.href = url;
  const reqCode = booking?.id ? `REQ-${String(booking.id).padStart(4, '0')}` : 'Form3';
  link.download = `ใบขออนุญาตใช้รถ_${reqCode}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function PdfForm3Document(props) {
  const { booking, showDownloadButton = false } = props;
  const [pdfUrl, setPdfUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    let currentBlobUrl = null;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setErrorMsg(null);
        currentBlobUrl = await buildForm3PdfBlobUrl(props);
        if (active) {
          setPdfUrl(currentBlobUrl);
          setLoading(false);
        }
      } catch (err) {
        console.error('PDF Render Error:', err);
        if (active) {
          setErrorMsg(err?.message || 'ไม่สามารถโหลดเอกสาร PDF ได้');
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
    };
  }, [
    retryKey,
    props.booking,
    props.driverName,
    props.vehiclePlate,
    props.signatureImage,
    props.adminName,
    props.adminPosition,
    props.adminSignatureImage,
    props.userSignatureImage,
    props.approverName,
    props.approverPosition,
    props.startMileage,
    props.endMileage,
  ]);

  const handleDownload = () => {
    if (!pdfUrl) return;
    const link = document.createElement('a');
    link.href = pdfUrl;
    const reqCode = booking?.id ? `REQ-${String(booking.id).padStart(4, '0')}` : 'Form3';
    link.download = `ใบขออนุญาตใช้รถ_${reqCode}.pdf`;
    link.click();
  };

  return (
    <div className="flex flex-col w-full h-full">
      {showDownloadButton && (
        <div className="flex justify-end mb-3">
          <Button
            type="button"
            onClick={handleDownload}
            disabled={!pdfUrl || loading}
            className="bg-[#003366] hover:bg-blue-800 text-white font-bold shadow-sm rounded-lg h-9"
          >
            <Download className="size-4 mr-2" /> ดาวน์โหลดไฟล์ PDF
          </Button>
        </div>
      )}

      <div className="relative w-full h-full min-h-[750px] bg-slate-100 rounded-md border border-slate-200 overflow-hidden flex items-center justify-center">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 text-sm font-bold text-[#003366]">
              <Loader2 className="size-5 animate-spin" /> กำลังสร้างเอกสาร PDF...
            </div>
          </div>
        )}

        {errorMsg && !loading && (
          <div className="p-6 max-w-md text-center space-y-3 bg-white rounded-xl border border-rose-200 shadow-sm m-4">
            <AlertCircle className="size-10 text-rose-500 mx-auto" />
            <h4 className="font-extrabold text-rose-700 text-sm">แสดงเอกสารไม่สำเร็จ</h4>
            <p className="text-xs text-slate-600 leading-relaxed">{errorMsg}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-2 font-bold"
            >
              <RefreshCw className="size-3.5 mr-1.5" /> ลองโหลดใหม่
            </Button>
          </div>
        )}

        {pdfUrl && !errorMsg && (
          <iframe
            key={pdfUrl}
            src={`${pdfUrl}#toolbar=0&navpanes=0`}
            className="w-full h-full min-h-[750px] border-0"
            title="แบบฟอร์มขออนุญาตใช้รถส่วนกลาง (PDF)"
          />
        )}
      </div>
    </div>
  );
}