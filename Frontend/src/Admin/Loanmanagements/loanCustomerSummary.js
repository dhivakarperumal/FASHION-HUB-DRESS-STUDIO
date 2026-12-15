export function getLoanCustomerSummary(loans = []) {
  return loans.reduce((summary, loan) => {
    const principal = Number(loan.loan_amount ?? loan.principal_amount ?? loan.amount ?? 0);
    const paid = Number(loan.paid_amount ?? loan.amount_paid ?? loan.paid ?? 0);
    const status = String(loan.status || "").toLowerCase();
    summary.amountPaidCents += Math.round(paid * 100);
    summary.pendingAmountCents += Math.round(Math.max(principal - paid, 0) * 100);
    if (["completed", "closed", "paid", "released"].includes(status)) {
      summary.completedLoans += 1;
    }
    return summary;
  }, { amountPaidCents: 0, pendingAmountCents: 0, completedLoans: 0 });
}
