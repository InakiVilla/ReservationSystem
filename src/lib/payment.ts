/** A GCash receipt shows a long number, often in groups. Staff still check it; this only stops typos and jokes. */
export const checkGcashRef = (value: string) =>
  /^\d{8,20}$/.test(value.replace(/\s/g, "")) ? null : "Use the reference number on your GCash receipt, digits only.";
