export function isLoanOverdue(loan) {
  if (!loan) return false;
  const status = String(loan.status || "").toLowerCase();
  if (["completed", "closed", "paid", "released"].includes(status)) return false;
  const dueValue = loan.due_date || loan.maturity_date || loan.dueDate;
  if (!dueValue) return false;
  const dueDate = new Date(dueValue);
  if (Number.isNaN(dueDate.getTime())) return false;
  const balance = Number(loan.balance_due ?? loan.pending_amount ?? loan.loan_balance);
  if (Number.isFinite(balance) && balance <= 0) return false;
  return dueDate.getTime() < Date.now();
}
