export const PAYMENT_METHODS = ['cash', 'card', 'upi', 'bank_transfer']

const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  card: 'Card',
  upi: 'UPI',
  bank_transfer: 'Bank Transfer',
}

export function getPaymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[String(method || '').toLowerCase()] || 'Unknown'
}
