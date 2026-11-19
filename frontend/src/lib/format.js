// Rs. 1,500 / Rs. 48,500
export const formatRs = (value) =>
  `Rs. ${Number(value).toLocaleString("en-IN")}`;