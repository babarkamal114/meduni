/** INV-00042. The gap-free number itself comes from the database. */
export const formatInvoiceNumber = (number: number): string => `INV-${String(number).padStart(5, '0')}`;
export const formatPounds = (pence: number): string => `£${(pence / 100).toFixed(2)}`;
/** The ticket number people see, made from the registration's own ID. */
export const formatTicketNumber = (registrationId: string): string => `MU-${registrationId.slice(0, 8).toUpperCase()}`;
