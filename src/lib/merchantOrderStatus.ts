const labels: Record<string, [string, string]> = {
  pending: ["Pending", "অপেক্ষায়"], confirmed: ["Confirmed", "নিশ্চিত"], processing: ["Processing", "প্রস্তুত হচ্ছে"],
  packed: ["Packed", "প্যাক করা হয়েছে"], shipped: ["Shipped", "পাঠানো হয়েছে"], delivered: ["Delivered", "ডেলিভারি হয়েছে"],
  cancelled: ["Cancelled", "বাতিল"], returned: ["Returned", "ফেরত"], paid: ["Paid", "পরিশোধিত"], unpaid: ["Unpaid", "অপরিশোধিত"],
  partial: ["Partly paid", "আংশিক পরিশোধ"], partially_paid: ["Partly paid", "আংশিক পরিশোধ"],
};

export function merchantStatus(status: string, t: (english: string, bangla: string) => string) {
  return labels[status] ? t(...labels[status]) : status;
}
