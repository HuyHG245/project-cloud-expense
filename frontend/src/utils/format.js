const moneyFmtVi = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const moneyFmtEn = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'VND' });

const MONTH_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const ERROR_EN = {
  'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại': 'Session expired. Please log in again.',
  'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.': 'Session expired. Please log in again.',
  'Họ tên không hợp lệ (1–100 ký tự)': 'Invalid name (1–100 characters).',
  'Email không hợp lệ': 'Invalid email address.',
  'Mật khẩu tối thiểu 6 ký tự': 'Password must be at least 6 characters.',
  'Email đã được sử dụng': 'Email is already in use.',
  'Sai email hoặc mật khẩu': 'Incorrect email or password.',
  'Không tìm thấy tài khoản': 'Account not found.',
  'Không thể đổi mật khẩu của tài khoản demo dùng chung.': 'Cannot change the password of the shared demo account.',
  'Mật khẩu hiện tại không đúng': 'Current password is incorrect.',
  'Mật khẩu mới tối thiểu 6 ký tự': 'New password must be at least 6 characters.',
  'Mật khẩu mới phải khác mật khẩu hiện tại': 'New password must be different from your current password.',
  'Tên danh mục không hợp lệ (1–50 ký tự)': 'Invalid category name (1–50 characters).',
  'Loại danh mục không hợp lệ': 'Invalid category type.',
  'Danh mục này đã tồn tại': 'This category already exists.',
  'ID danh mục không hợp lệ': 'Invalid category ID.',
  'Không tìm thấy danh mục': 'Category not found.',
  'Không thể sửa danh mục mặc định của hệ thống': 'Cannot edit a default system category.',
  'Tên danh mục đã tồn tại': 'Category name already exists.',
  'Không thể xóa danh mục mặc định của hệ thống': 'Cannot delete a default system category.',
  'Không thể xóa danh mục đang có giao dịch liên kết': 'Cannot delete a category that has linked transactions.',
  'Không thể xóa danh mục đang gắn ngân sách tháng': 'Cannot delete a category that is linked to a monthly budget.',
  'ID giao dịch không hợp lệ': 'Invalid transaction ID.',
  'Không tìm thấy giao dịch': 'Transaction not found.',
  'month phải có dạng YYYY-MM': 'Month must use the YYYY-MM format.',
  'Danh mục không hợp lệ': 'Invalid category.',
  'Tháng không hợp lệ (YYYY-MM)': 'Invalid month (YYYY-MM).',
  'Hạn mức phải lớn hơn 0 và nhỏ hơn 100 nghìn tỷ': 'Limit must be greater than 0 and less than 100 trillion.',
  'Chỉ đặt ngân sách cho danh mục khoản chi hợp lệ': 'Budgets can only be set for valid expense categories.',
  'ID ngân sách không hợp lệ': 'Invalid budget ID.',
  'Không tìm thấy ngân sách': 'Budget not found.',
  'Không tìm thấy': 'Not found.',
  'JSON không hợp lệ': 'Invalid JSON payload.',
  'Dữ liệu đầu vào không hợp lệ': 'Invalid input data.',
  'Dữ liệu tham chiếu không hợp lệ hoặc đang được sử dụng': 'Referenced data is invalid or currently in use.',
  'Lỗi máy chủ': 'Server error.',
  'Không kết nối được tới máy chủ. Kiểm tra lại backend hoặc kết nối mạng.': 'Could not connect to the server. Check the backend or your network connection.',
  'Đã xảy ra lỗi, vui lòng thử lại.': 'Something went wrong. Please try again.',
};

export const formatMoney = (value, lang = 'vi') =>
  (lang === 'en' ? moneyFmtEn : moneyFmtVi).format(Number(value) || 0);

export const formatCompactMoney = (value, lang = 'vi') => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (lang === 'en') {
    if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(abs >= 10_000_000_000 ? 0 : 1)}B`;
    if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 || abs % 1_000_000 === 0 ? 0 : 1)}M`;
    if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
    return `${sign}${abs}`;
  }
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(abs >= 10_000_000_000 ? 0 : 1).replace('.', ',')}tỷ`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(abs >= 10_000_000 || abs % 1_000_000 === 0 ? 0 : 1).replace('.', ',')}tr`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}k`;
  return `${sign}${abs}`;
};

export const formatDate = (iso, lang = 'vi') => {
  if (!iso) return '';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  if (!(d && m && y)) return iso;
  if (lang === 'en') {
    const dt = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'UTC' });
  }
  return `${d}/${m}/${y}`;
};

export const formatDateTime = (iso, lang = 'vi') => {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  if (lang === 'en') {
    return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  }
  return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

export const formatMonthLabel = (ym, lang = 'vi') => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  if (lang === 'en') return `${MONTH_SHORT_EN[Number(m) - 1] || m}/${y.slice(2)}`;
  return `T${Number(m)}/${y.slice(2)}`;
};

export const formatMonthFull = (ym, lang = 'vi') => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  if (lang === 'en') return `${MONTH_LONG_EN[Number(m) - 1] || m} ${y}`;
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

export const getErrorMessage = (err, lang = 'vi') => {
  const translate = (msg) => (lang === 'en' ? ERROR_EN[msg] ?? msg : msg);
  if (err?.response?.data?.error) return translate(err.response.data.error);
  if (err?.response?.data?.message) return translate(err.response.data.message);
  if (err?.response?.status === 401) {
    return lang === 'en'
      ? 'Session expired. Please log in again.'
      : 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
  }
  if (err?.code === 'ERR_NETWORK') {
    return lang === 'en'
      ? 'Could not connect to the server. Check the backend or your network connection.'
      : 'Không kết nối được tới máy chủ. Kiểm tra lại backend hoặc kết nối mạng.';
  }
  if (err?.message) return translate(err.message);
  return lang === 'en'
    ? 'Something went wrong. Please try again.'
    : 'Đã xảy ra lỗi, vui lòng thử lại.';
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