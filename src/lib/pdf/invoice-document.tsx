import path from 'path';
import { Document, Image, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from '@react-pdf/renderer';
import { siteConfig } from '@/config/site';
import { canPrintName, INK } from '@/lib/certificate/design';
import { formatInvoiceNumber, formatPounds } from '@/lib/orders/format';
import type { Invoice } from '@/lib/orders/invoices';
import { ukDate } from '@/lib/utils/uk-time';
import { PDF_FONT } from './fonts';

const s = StyleSheet.create({
  page: { padding: '48 52', fontFamily: PDF_FONT, fontWeight: 300, fontSize: 10.5, lineHeight: 1.5, color: INK.ink },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontSize: 32, lineHeight: 1.1, letterSpacing: -0.8 },
  soft: { color: INK.soft },
  strong: { fontWeight: 500 },
  pair: { flexDirection: 'row', gap: 32, marginTop: 28 },
  half: { flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 0.75, borderTopColor: INK.rule, paddingVertical: 11 },
  total: { borderTopColor: INK.ink, fontSize: 14 },
  item: { maxWidth: 360 },
  foot: { position: 'absolute', left: 52, right: 52, bottom: 40, borderTopWidth: 0.75, borderTopColor: INK.rule, paddingTop: 12, fontSize: 9, color: INK.soft },
});

const VAT_RATE = 20;
const PULSE = 'M0 24 h120 l8 -4 l6 4 h10 l4 4 l7 -24 l8 32 l6 -12 h12 l8 -6 l8 6 h294';

/** The PDF font has no letters outside the Latin alphabet, so fall back to the email address. */
const printable = (text: string, instead: string): string => (canPrintName(text) ? text : instead);

/** An A4 invoice in the site's style. VAT only appears once the company has a VAT number set. */
function InvoiceDocument({ invoice }: { invoice: Invoice }): React.ReactElement {
  const { company, contactEmail, url } = siteConfig;
  const number = formatInvoiceNumber(invoice.number);
  const refunded = invoice.refundedPence;
  const paid = invoice.amountPence;
  const vat = company.vatNumber ? Math.round((paid * VAT_RATE) / (100 + VAT_RATE)) : 0;
  const Line = ({ label, value, isTotal = false }: { label: string; value: string; isTotal?: boolean }): React.ReactElement => (
    <View style={[s.row, ...(isTotal ? [s.total, s.strong] : [])]}>
      <Text>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
  return (
    <Document title={`Invoice ${number}`} author={company.name} language="en-GB">
      <Page size="A4" style={s.page}>
        <View style={s.top}>
          <Text style={s.title}>Invoice</Text>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={path.join(process.cwd(), 'public/images/certificate-logo.png')} style={{ width: 124, height: 38 }} />
        </View>
        <Svg viewBox="0 0 491 40" style={{ width: 491, height: 40, marginTop: 10 }}>
          <Path d={PULSE} fill="none" stroke={INK.teal} strokeWidth={1.1} strokeLinejoin="round" />
        </Svg>
        <View style={s.pair}>
          <View style={s.half}>
            <Text style={s.soft}>Invoice number</Text>
            <Text style={s.strong}>{number}</Text>
          </View>
          <View style={s.half}>
            <Text style={s.soft}>Invoice and payment date</Text>
            <Text style={s.strong}>{ukDate(invoice.issuedAt, { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
          </View>
        </View>
        <View style={s.pair}>
          <View style={s.half}>
            <Text style={s.soft}>From</Text>
            <Text style={s.strong}>{company.name}</Text>
            <Text>{company.address}</Text>
            <Text>Company number {company.number}</Text>
            {company.vatNumber ? <Text>VAT number {company.vatNumber}</Text> : null}
          </View>
          <View style={s.half}>
            <Text style={s.soft}>To</Text>
            <Text style={s.strong}>{printable(invoice.buyerName, invoice.buyerEmail)}</Text>
            <Text>{invoice.buyerEmail}</Text>
          </View>
        </View>
        <View style={{ marginTop: 36, borderBottomWidth: 0.75, borderBottomColor: INK.rule }}>
          <View style={[s.row, { borderTopColor: INK.ink }]}>
            <View style={s.item}>
              <Text style={s.strong}>{printable(invoice.description, invoice.kind === 'course' ? 'Online course' : 'Live webinar')}</Text>
              {invoice.detail ? <Text style={s.soft}>{printable(invoice.detail, '')}</Text> : null}
              <Text style={s.soft}>{invoice.kind === 'course' ? 'Online course, for one person' : 'One ticket, with the live session and the replay'}</Text>
            </View>
            <Text>{formatPounds(paid)}</Text>
          </View>
          {company.vatNumber ? <Line label="Total before VAT" value={formatPounds(paid - vat)} /> : null}
          {company.vatNumber ? <Line label={`VAT at ${VAT_RATE}%`} value={formatPounds(vat)} /> : null}
          <Line label="Total" value={formatPounds(paid)} isTotal />
          <Line label="Paid by card" value={formatPounds(paid)} />
          {refunded ? <Line label={`Refunded${invoice.refundedAt ? ` on ${ukDate(invoice.refundedAt, { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}`} value={`-${formatPounds(refunded)}`} /> : null}
          <Line label="Left to pay" value={formatPounds(0)} />
        </View>
        <View style={{ marginTop: 22 }}>
          <Text style={s.soft}>Payment reference: {invoice.paymentIntentId}</Text>
        </View>
        <Text style={s.foot}>
          Questions about this invoice? Email {contactEmail}. Our refund rules are at {url.replace(/^https?:\/\/(www\.)?/, '')}/terms. {company.name} is registered in England and Wales.
        </Text>
      </Page>
    </Document>
  );
}

export const invoicePdf = (invoice: Invoice): Promise<Buffer> => renderToBuffer(InvoiceDocument({ invoice }) as Parameters<typeof renderToBuffer>[0]);
