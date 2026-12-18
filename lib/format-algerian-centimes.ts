export function formatAlgerianCentimes(amountCentimes: number): string {
  if (!Number.isSafeInteger(amountCentimes) || amountCentimes <= 0) {
    throw new RangeError("Amount must be a positive safe integer in centimes.");
  }
  const format = (value: number) => new Intl.NumberFormat("ar-DZ", {
    maximumFractionDigits: 2,
  }).format(value);
  if (amountCentimes >= 1_000_000_000) {
    return format(amountCentimes / 1_000_000_000) + " مليار سنتيم";
  }
  if (amountCentimes >= 1_000_000) {
    return format(amountCentimes / 1_000_000) + " مليون سنتيم";
  }
  return format(amountCentimes) + " سنتيم";
}
