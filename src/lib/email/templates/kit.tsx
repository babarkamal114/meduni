import { Body, Button, Column, Container, Head, Heading, Html, Img, Link, Preview, Row, Section, Text } from '@react-email/components';
import { siteConfig } from '@/config/site';

/**
 * The parts every email is made from. Styles are inline and layouts are tables,
 * because Outlook and Gmail ignore most of what a web page can use.
 */
const INK = '#0c2b2c';
const SOFT = '#48605f';
const RULE = '#b9cbc9';
const TEAL = '#0b7a71';
const DEEP = '#0b4f4b';
const PAPER = '#eef4f3';
const FONT = "'Mona Sans', 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";

/** Mail programs cannot load pictures from a developer's own computer. */
const hasPictures = !/localhost|127\.0\.0\.1/.test(siteConfig.url);

const PHONE = `
  @media (max-width: 480px) {
    .pad { padding-left: 24px !important; padding-right: 24px !important; }
    .title { font-size: 27px !important; }
    .stub { display: block !important; width: auto !important; border-left: 0 !important; border-top: 1px dashed ${RULE} !important; text-align: left !important; }
    .main { display: block !important; width: auto !important; }
    .code { font-size: 36px !important; letter-spacing: 8px !important; }
  }`;

interface EmailFrameProps {
  preview: string;
  /** Why they got it, for emails that are not about something they just did. */
  reason?: string;
  unsubscribeUrl?: string;
  children: React.ReactNode;
}

export function EmailFrame({ preview, reason, unsubscribeUrl, children }: EmailFrameProps): React.ReactElement {
  const { company, contactEmail, name, url } = siteConfig;
  const small = { margin: '0 0 6px', fontSize: '13px', lineHeight: '20px', color: SOFT };
  return (
    <Html lang="en-GB">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
        <style>{PHONE}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, padding: 0, backgroundColor: PAPER, color: INK, fontFamily: FONT }}>
        <Container style={{ width: '100%', maxWidth: '600px', margin: '0 auto', padding: '28px 0' }}>
          <Section style={{ backgroundColor: DEEP }}>
            <Row>
              <Column className="pad" style={{ padding: '26px 40px 12px' }}>
                <Link href={url} style={{ color: '#ffffff', fontSize: '26px', fontWeight: 400, textDecoration: 'none' }}>
                  {hasPictures ? <Img src={`${url}/images/logo-light.png`} alt={name} width="138" height="42" style={{ display: 'block', color: '#ffffff', fontSize: '26px' }} /> : name}
                </Link>
              </Column>
            </Row>
            {hasPictures ? <Img src={`${url}/images/email/pulse.png`} alt="" width="600" style={{ display: 'block', width: '100%', height: 'auto' }} /> : <Text style={{ margin: 0, fontSize: '1px', lineHeight: '14px' }}>&nbsp;</Text>}
          </Section>
          <Section style={{ backgroundColor: '#ffffff' }}>
            <Row>
              <Column className="pad" style={{ padding: '36px 40px 40px' }}>{children}</Column>
            </Row>
          </Section>
          <Section>
            <Row>
              <Column className="pad" style={{ padding: '24px 40px' }}>
                {reason ? <Text style={small}>{reason}</Text> : null}
                <Text style={small}>
                  Questions? Email{' '}
                  <Link href={`mailto:${contactEmail}`} style={{ color: TEAL, textDecoration: 'underline' }}>
                    {contactEmail}
                  </Link>
                  .
                  {unsubscribeUrl ? (
                    <>
                      {' '}
                      <Link href={unsubscribeUrl} style={{ color: TEAL, textDecoration: 'underline' }}>
                        Unsubscribe from news emails
                      </Link>
                      .
                    </>
                  ) : null}
                </Text>
                <Text style={{ ...small, margin: 0 }}>
                  {company.name}, company number {company.number}, registered in England and Wales. {company.address}.
                </Text>
              </Column>
            </Row>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const Title = ({ children }: { children: React.ReactNode }): React.ReactElement => (
  <Heading as="h1" className="title" style={{ margin: '0 0 18px', fontSize: '32px', lineHeight: '1.15', fontWeight: 300, letterSpacing: '-0.6px', color: INK }}>
    {children}
  </Heading>
);

export const Words = ({ children, isQuiet = false }: { children: React.ReactNode; isQuiet?: boolean }): React.ReactElement => (
  <Text style={{ margin: '0 0 18px', fontSize: isQuiet ? '14px' : '16px', lineHeight: isQuiet ? '22px' : '26px', color: isQuiet ? SOFT : INK }}>{children}</Text>
);

export const TextLink = ({ href, children }: { href: string; children: React.ReactNode }): React.ReactElement => (
  <Link href={href} style={{ color: TEAL, textDecoration: 'underline' }}>
    {children}
  </Link>
);

export const Action = ({ href, label }: { href: string; label: string }): React.ReactElement => (
  <Section style={{ margin: '8px 0 26px' }}>
    <Button href={href} style={{ backgroundColor: TEAL, borderRadius: '99px', color: '#ffffff', fontSize: '16px', fontWeight: 500, lineHeight: '20px', padding: '14px 28px', textDecoration: 'none' }}>
      {label}
    </Button>
  </Section>
);

export const Code = ({ value }: { value: string }): React.ReactElement => (
  <Section style={{ margin: '4px 0 24px', backgroundColor: PAPER, borderTop: `1px solid ${INK}` }}>
    <Text className="code" style={{ margin: 0, padding: '22px 0 22px 12px', fontSize: '44px', lineHeight: '52px', fontWeight: 300, letterSpacing: '12px', textAlign: 'center', color: INK }}>
      {value}
    </Text>
  </Section>
);

/** Label and value pairs between hairlines. The last can stand out as a total. */
export function Facts({ rows, hasTotal = false }: { rows: [label: string, value: React.ReactNode][]; hasTotal?: boolean }): React.ReactElement {
  return (
    <Section style={{ margin: '4px 0 26px', borderBottom: `1px solid ${RULE}` }}>
      {rows.map(([label, value], index) => {
        const isTotal = hasTotal && index === rows.length - 1;
        const cell = { padding: '11px 0', borderTop: `1px solid ${isTotal ? INK : RULE}`, fontSize: '15px', lineHeight: '22px', verticalAlign: 'top' as const };
        return (
          <Row key={label}>
            <Column style={{ ...cell, width: '36%', paddingRight: '12px', color: isTotal ? INK : SOFT, fontWeight: isTotal ? 600 : 400 }}>{label}</Column>
            <Column style={{ ...cell, color: INK, fontWeight: isTotal ? 600 : 400 }}>{value}</Column>
          </Row>
        );
      })}
    </Section>
  );
}

interface TicketProps {
  title: string;
  speaker: string;
  when: string;
  length: string;
  number: string;
  day: string;
  month: string;
}

/** Drawn like a paper ticket, with a stub to tear off. */
export function Ticket({ title, speaker, when, length, number, day, month }: TicketProps): React.ReactElement {
  const line = { margin: '0 0 4px', fontSize: '15px', lineHeight: '22px', color: SOFT };
  return (
    <Section style={{ margin: '6px 0 26px', border: `1px solid ${INK}` }}>
      <Row>
        <Column className="main" style={{ padding: '24px', verticalAlign: 'top' }}>
          <Text style={{ margin: '0 0 10px', fontSize: '21px', lineHeight: '27px', letterSpacing: '-0.3px', color: INK }}>{title}</Text>
          <Text style={line}>{speaker}</Text>
          <Text style={{ ...line, color: INK }}>{when}</Text>
          <Text style={{ ...line, margin: 0 }}>{length}, live on Zoom</Text>
        </Column>
        <Column className="stub" style={{ width: '132px', padding: '24px', borderLeft: `1px dashed ${RULE}`, backgroundColor: PAPER, textAlign: 'center', verticalAlign: 'top' }}>
          <Text style={{ margin: 0, fontSize: '40px', lineHeight: '42px', fontWeight: 300, color: TEAL }}>{day}</Text>
          <Text style={{ margin: '0 0 12px', fontSize: '15px', lineHeight: '20px', color: INK }}>{month}</Text>
          <Text style={{ margin: 0, fontSize: '13px', lineHeight: '18px', color: SOFT }}>
            Ticket
            <br />
            {number}
          </Text>
        </Column>
      </Row>
    </Section>
  );
}

export function Links({ items }: { items: { href: string; title: string; text: string }[] }): React.ReactElement {
  return (
    <Section style={{ margin: '4px 0 26px', borderBottom: `1px solid ${RULE}` }}>
      {items.map((item) => (
        <Row key={item.href}>
          <Column style={{ padding: '14px 0', borderTop: `1px solid ${RULE}` }}>
            <Text style={{ margin: 0, fontSize: '17px', lineHeight: '24px' }}>
              <TextLink href={item.href}>{item.title}</TextLink>
            </Text>
            <Text style={{ margin: 0, fontSize: '14px', lineHeight: '21px', color: SOFT }}>{item.text}</Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

/** Someone else's words, kept apart from ours. React escapes them, so they cannot add links or pictures. */
export const Quote = ({ text }: { text: string }): React.ReactElement => (
  <Section style={{ margin: '4px 0 26px', borderLeft: `2px solid ${TEAL}` }}>
    <Text style={{ margin: 0, padding: '2px 0 2px 18px', fontSize: '16px', lineHeight: '26px', color: INK, whiteSpace: 'pre-wrap' }}>
      {text.split('\n').map((row, index) => (
        <span key={index}>
          {index ? <br /> : null}
          {row}
        </span>
      ))}
    </Text>
  </Section>
);
