export interface PaymentCalculation {
  cartTotal: number;
  minimumAdvancePercentage: number;
  minimumAdvanceAmount: number;
  amountToPay: number;
  remainingBalance: number;
  amountToPayPaise: number;
}

export function roundInr(amount: number): number {
  return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;
}

export function calculatePayment(
  cartTotal: number,
  minimumAdvancePercentage: number,
  paymentChoice: "ADVANCE" | "FULL"
): PaymentCalculation {
  const safeTotal = roundInr(Math.max(0, Number(cartTotal) || 0));
  const safePercentage = Math.max(
    0,
    Math.min(100, Math.floor(Number(minimumAdvancePercentage) || 0))
  );
  const minimumAdvanceAmount =
    safePercentage === 0
      ? 0
      : roundInr(safeTotal * safePercentage / 100);
  const amountToPay =
    paymentChoice === "FULL" ? safeTotal : minimumAdvanceAmount;
  const remainingBalance = roundInr(
    Math.max(0, safeTotal - amountToPay)
  );

  return {
    cartTotal: safeTotal,
    minimumAdvancePercentage: safePercentage,
    minimumAdvanceAmount,
    amountToPay: roundInr(amountToPay),
    remainingBalance,
    amountToPayPaise: Math.round(roundInr(amountToPay) * 100),
  };
}
