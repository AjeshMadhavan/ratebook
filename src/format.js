export const money = (n) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
export const date = (n, locale) =>
  new Date(n).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
