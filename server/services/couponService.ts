export interface PriceBreakdown {
  baseAmountInr: number;
  discountPercent: number;
  discountAmountInr: number;
  subtotalInr: number;
  gstPercent: number;
  gstAmountInr: number;
  finalAmountInr: number;
  amountSubunits: number;
}

export function calculateAuthoritativePrice(
  baseAmountInr: number,
  discountPercent = 0,
  gstPercent = 0
): PriceBreakdown {
  const safeBase = Math.max(0, Math.round(baseAmountInr));
  const safeDiscountPct = Math.min(95, Math.max(0, discountPercent));
  const safeGstPct = Math.min(50, Math.max(0, gstPercent));

  const discountAmountInr = Math.round((safeBase * safeDiscountPct) / 100);
  const subtotalInr = Math.max(0, safeBase - discountAmountInr);
  const gstAmountInr = Math.round((subtotalInr * safeGstPct) / 100);
  const finalAmountInr = subtotalInr + gstAmountInr;

  return {
    baseAmountInr: safeBase,
    discountPercent: safeDiscountPct,
    discountAmountInr,
    subtotalInr,
    gstPercent: safeGstPct,
    gstAmountInr,
    finalAmountInr,
    amountSubunits: finalAmountInr * 100,
  };
}
