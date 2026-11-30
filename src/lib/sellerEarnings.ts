export interface SellerListingLike { price?: number | string | null; sold_at?: string | null }

/** Earnings = sum of prices of listings the seller marked as sold. Free/blank prices count as ₹0. */
export function computeSellerEarnings(listings: SellerListingLike[]) {
  let earned = 0, sold = 0, active = 0, potential = 0;
  for (const l of listings || []) {
    const price = Number(l.price) > 0 ? Number(l.price) : 0;
    if (l.sold_at) { sold++; earned += price; } else { active++; potential += price; }
  }
  return { earned, sold, active, potential };
}
