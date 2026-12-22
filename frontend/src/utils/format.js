const moneyFmt = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export const formatMoney = (value) => moneyFmt.format(Number(value) || 0);

export const formatCompactMoney = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(abs >= 10_000_000_000 ? 0 : 1).replace('.', ',')}tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 || abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',')}tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${abs}`;
};

export const formatDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

export const formatDateTime = (iso) => {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatMonthLabel = (ym) => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  return `T${Number(m)}/${y.slice(2)}`;
};

export const formatMonthFull = (ym) => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  return `Tháng ${Number(m)}/${y}`;
};

// Múi giờ Việt Nam (UTC+7, không có giờ mùa hè)
const vnIso = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString();
export const today = () => vnIso().slice(0, 10);
export const currentMonth = () => vnIso().slice(0, 7);

export const shiftMonth = (ym, delta) => {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
};

export const getErrorMessage = (err) => {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.response?.status === 401) return 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
  if (err?.code === 'ERR_NETWORK') return 'Không kết nối được tới máy chủ. Kiểm tra lại backend hoặc kết nối mạng.';
  return err?.message || 'Đã xảy ra lỗi, vui lòng thử lại.';
};

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
