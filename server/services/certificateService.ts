import PDFDocument from 'pdfkit';

export interface CertificatePdfData {
  certificateCode: string;
  studentName: string;
  studentEmail: string;
  universityId?: string | null;
  eventTitle: string;
  eventDate: Date;
  venue: string;
  organizerName: string;
  issuedAt: Date;
}

export function generateCertificatePdfBuffer(data: CertificatePdfData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 48,
      info: {
        Title: `CampusConnect Certificate - ${data.certificateCode}`,
        Author: 'CampusConnect',
        Subject: `Certificate of Participation for ${data.eventTitle}`,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const width = doc.page.width;
    const height = doc.page.height;

    // Subtle light slate background
    doc.rect(0, 0, width, height).fill('#F8FAFC');

    // Inner white certificate card
    doc.rect(28, 28, width - 56, height - 56).fill('#FFFFFF');

    // Outer deep indigo border + subtle inner hairline
    doc
      .lineWidth(2.5)
      .strokeColor('#3730A3')
      .rect(28, 28, width - 56, height - 56)
      .stroke();

    doc
      .lineWidth(0.75)
      .strokeColor('#CBD5E1')
      .rect(38, 38, width - 76, height - 76)
      .stroke();

    // Top Indigo Header Accent Bar
    doc.rect(28, 28, width - 56, 12).fill('#4338CA');

    // Brand wordmark
    doc
      .fillColor('#3730A3')
      .font('Helvetica-Bold')
      .fontSize(16)
      .text('CAMPUSCONNECT', 0, 74, { align: 'center', characterSpacing: 2.5 });

    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(10)
      .text('OFFICIAL UNIVERSITY EVENT PARTICIPATION RECORD', 0, 96, {
        align: 'center',
        characterSpacing: 1.5,
      });

    // Main title
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(34)
      .text('Certificate of Participation', 0, 134, { align: 'center' });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(13)
      .text('This certifies that', 0, 188, { align: 'center' });

    // Student Name
    doc
      .fillColor('#1E1B4B')
      .font('Helvetica-Bold')
      .fontSize(28)
      .text(data.studentName, 70, 218, { align: 'center', width: width - 140 });

    if (data.universityId) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(11)
        .text(`Student ID: ${data.universityId}  ·  ${data.studentEmail}`, 70, 254, {
          align: 'center',
          width: width - 140,
        });
    }

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(13)
      .text('has actively participated in and completed verified attendance for', 70, 284, {
        align: 'center',
        width: width - 140,
      });

    // Event Title
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(21)
      .text(data.eventTitle, 70, 314, { align: 'center', width: width - 140 });

    const formattedEventDate = data.eventDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(12)
      .text(`Held on ${formattedEventDate}  ·  ${data.venue}`, 70, 352, {
        align: 'center',
        width: width - 140,
      });

    // Divider line
    doc
      .lineWidth(0.75)
      .strokeColor('#E2E8F0')
      .moveTo(96, 405)
      .lineTo(width - 96, 405)
      .stroke();

    // Footer Metadata Columns
    const leftX = 96;
    const centerX = width / 2 - 110;
    const rightX = width - 276;

    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(data.organizerName, leftX, 430, { width: 180 });
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(9.5)
      .text('Event Organizer', leftX, 448, { width: 180 });

    const formattedIssued = data.issuedAt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    doc
      .fillColor('#0F172A')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(formattedIssued, centerX, 430, { width: 220, align: 'center' });
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(9.5)
      .text('Date Issued', centerX, 448, { width: 220, align: 'center' });

    doc
      .fillColor('#3730A3')
      .font('Helvetica-Bold')
      .fontSize(11)
      .text(data.certificateCode, rightX, 430, { width: 180, align: 'right' });
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(9.5)
      .text('Verified Certificate ID', rightX, 448, { width: 180, align: 'right' });

    doc.end();
  });
}
