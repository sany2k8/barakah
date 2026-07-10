import { jsPDF } from 'jspdf';
import { Zikr } from '../store/useZikrStore';
import { JournalEntry } from '../store/useJournalStore';

interface UserCategory {
  name: string;
  badge: string;
  label: string;
  color: string;
}

interface StreakStats {
  count: number;
  metToday: boolean;
  level: string;
  label: string;
  icon: string;
  color: string;
  badgeClass: string;
}

interface ChartDay {
  dateKey: string;
  label: string;
  dayName: string;
  count: number;
}

interface ExportPDFParams {
  user: any;
  userCategory: UserCategory;
  dailyGoal: number;
  streakStats: StreakStats;
  chartData: ChartDay[];
  dailyCounts: Record<string, Record<string, number>>;
  zikrs: Zikr[];
  entries: JournalEntry[];
}

const parseFirebaseDate = (createdAt: any): Date => {
  if (!createdAt) return new Date();
  if (createdAt.toDate && typeof createdAt.toDate === 'function') {
    return createdAt.toDate();
  }
  if (createdAt.seconds) {
    return new Date(createdAt.seconds * 1000);
  }
  if (createdAt instanceof Date) {
    return createdAt;
  }
  return new Date(createdAt);
};

export const generateWeeklyPDFReport = ({
  user,
  userCategory,
  dailyGoal,
  streakStats,
  chartData,
  dailyCounts,
  zikrs,
  entries
}: ExportPDFParams) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2); // 180mm

  let currentY = 15;

  // --- Palette Definitions ---
  const cPrimary = [15, 118, 110];    // Teal Dark (#0f766e)
  const cSecondary = [51, 65, 85];    // Slate Dark (#334155)
  const cText = [30, 41, 59];         // Charcoal Slate (#1e293b)
  const cTextMuted = [100, 116, 139]; // Muted Slate (#64748b)
  const cBorder = [226, 232, 240];    // Soft Slate Gray (#e2e8f0)
  const cBgHeader = [248, 250, 252];   // Very Light Slate (#f8fafc)
  const cGold = [180, 83, 9];         // Amber Dark for badges (#b45309)

  // --- Helper to add headers to each page ---
  const addPageHeader = (pageNumber: number) => {
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
    doc.text('BARAKAH — Spiritual Consistency Report', margin, 10);
    doc.text(`Page ${pageNumber}`, pageWidth - margin, 10, { align: 'right' });
    
    doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, 12, pageWidth - margin, 12);
  };

  // --- Start Drawing ---
  // Page 1 Header
  addPageHeader(1);
  currentY = 22;

  // Title block
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.text('BARAKAH', margin, currentY);
  
  doc.setFontSize(10);
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
  doc.text('WEEKLY SPIRITUAL JOURNEY & CONSISTENCY REPORT', margin, currentY + 5.5);

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  doc.setFontSize(8.5);
  doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
  doc.text(`Generated on: ${formattedDate}`, pageWidth - margin, currentY + 5.5, { align: 'right' });

  // Elegant divider line
  doc.setDrawColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.setLineWidth(1);
  doc.line(margin, currentY + 9, pageWidth - margin, currentY + 9);
  
  currentY += 16;

  // --- Section: Seeker Profile & Badges ---
  doc.setFillColor(cBgHeader[0], cBgHeader[1], cBgHeader[2]);
  doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, currentY, contentWidth, 24, 3, 3, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
  doc.text('SPIRITUAL SEEKER', margin + 5, currentY + 6);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(cText[0], cText[1], cText[2]);
  const userLabel = user?.isAnonymous ? 'Anonymous Seeker' : (user?.email || 'Spiritual Companion');
  doc.text(userLabel, margin + 5, currentY + 12);
  
  if (user?.isAnonymous) {
    doc.setFontSize(8);
    doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
    doc.text('(Local Device Session)', margin + 5, currentY + 17);
  }

  // Right column: Spiritual Category & Current Streak
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
  doc.text('CURRENT ACTIVE RANK', margin + 85, currentY + 6);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(cGold[0], cGold[1], cGold[2]);
  doc.text(userCategory.badge, margin + 85, currentY + 12);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
  doc.text(`${userCategory.label}`, margin + 85, currentY + 17);

  // Far right: Streak Counter
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
  doc.text('DEVOTION STREAK', margin + 140, currentY + 6);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.text(`${streakStats.count} ${streakStats.count === 1 ? 'Day' : 'Days'}`, margin + 140, currentY + 13);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
  doc.text(streakStats.label, margin + 140, currentY + 18);

  currentY += 32;

  // --- Section 1: Weekly Statistics Grid ---
  const weeklyTotal = chartData.reduce((acc, curr) => acc + curr.count, 0);
  const avgDaily = Math.round(weeklyTotal / 7);
  const maxDaily = chartData.reduce((max, d) => Math.max(max, d.count), 0);
  const daysMetGoal = chartData.filter(d => d.count >= dailyGoal).length;
  const consistencyRate = Math.round((daysMetGoal / 7) * 100);

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.text('WEEKLY CONSISTENCY OVERVIEW', margin, currentY);
  currentY += 5;

  const colW = contentWidth / 4;
  
  // Draw 4 Metric Cards
  const metrics = [
    { value: weeklyTotal.toLocaleString(), label: 'Total Recitations', sub: 'Past 7 Days' },
    { value: avgDaily.toLocaleString(), label: 'Daily Average', sub: 'Taps Per Day' },
    { value: maxDaily.toLocaleString(), label: 'Single Day Peak', sub: 'Highest Volume' },
    { value: `${consistencyRate}%`, label: 'Goal Met Ratio', sub: `${daysMetGoal} of 7 Days` }
  ];

  metrics.forEach((m, idx) => {
    const x = margin + (idx * colW);
    doc.setFillColor(cBgHeader[0], cBgHeader[1], cBgHeader[2]);
    doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
    doc.roundedRect(x + 1, currentY, colW - 2, 22, 2, 2, 'FD');

    // Number
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
    doc.text(m.value, x + 5, currentY + 8);

    // Label
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
    doc.text(m.label, x + 5, currentY + 13);

    // Subtitle
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
    doc.text(m.sub, x + 5, currentY + 17);
  });

  currentY += 30;

  // --- Section 2: Daily Consistency Logs Table ---
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.text('DAILY DEVOTION TIMELINE', margin, currentY);
  currentY += 5;

  // Draw Table Headers
  doc.setFillColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.rect(margin, currentY, contentWidth, 8, 'F');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('DATE', margin + 6, currentY + 5.5);
  doc.text('DAY', margin + 40, currentY + 5.5);
  doc.text('RECITATIONS', margin + 80, currentY + 5.5);
  doc.text('DAILY GOAL PROGRESS', margin + 125, currentY + 5.5);

  currentY += 8;

  // Draw Table Rows
  chartData.forEach((day, idx) => {
    // Zebra striping
    if (idx % 2 === 0) {
      doc.setFillColor(cBgHeader[0], cBgHeader[1], cBgHeader[2]);
    } else {
      doc.setFillColor(255, 255, 255);
    }
    doc.rect(margin, currentY, contentWidth, 8, 'F');
    
    // Draw row bottom border
    doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
    doc.setLineWidth(0.2);
    doc.line(margin, currentY + 8, margin + contentWidth, currentY + 8);

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(cText[0], cText[1], cText[2]);
    doc.text(day.label, margin + 6, currentY + 5.5);
    doc.text(day.dayName, margin + 40, currentY + 5.5);

    // Color code count based on daily goal
    const isMet = day.count >= dailyGoal;
    doc.setFont('Helvetica', 'bold');
    if (day.count > 0) {
      doc.setTextColor(cText[0], cText[1], cText[2]);
    } else {
      doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
    }
    doc.text(day.count.toLocaleString(), margin + 80, currentY + 5.5);

    // Goal fulfillment
    const percentage = Math.round((day.count / (dailyGoal || 1)) * 100);
    doc.setFont('Helvetica', 'bold');
    if (isMet) {
      doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
      doc.text(`GOAL MET (${percentage}%)`, margin + 125, currentY + 5.5);
    } else if (day.count > 0) {
      doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
      doc.text(`IN PROGRESS (${percentage}%)`, margin + 125, currentY + 5.5);
    } else {
      doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
      doc.text('0% — UNRECORDED', margin + 125, currentY + 5.5);
    }

    currentY += 8;
  });

  currentY += 10;

  // --- Section 3: Recited Zikrs Breakdown ---
  // Sum counts per Zikr over last 7 days
  const zikrCounts: Record<string, number> = {};
  chartData.forEach(day => {
    const dateKey = day.dateKey;
    const dayCounts = dailyCounts[dateKey] || {};
    Object.entries(dayCounts).forEach(([zikrId, count]) => {
      zikrCounts[zikrId] = (zikrCounts[zikrId] || 0) + (count as number);
    });
  });

  const topZikrs = Object.entries(zikrCounts)
    .map(([id, count]) => {
      const z = zikrs.find(item => item.id === id);
      return {
        id,
        count,
        text: z?.text || 'Remembrance',
        transliteration: z?.transliteration || '',
        translation: z?.translation || ''
      };
    })
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count);

  if (topZikrs.length > 0) {
    // Check if we need to spill to page 2 (leaving room for footers and margins)
    if (currentY + 60 > pageHeight - margin) {
      doc.addPage();
      addPageHeader(2);
      currentY = 22;
    }

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
    doc.text('SACRED RECITATIONS BREAKDOWN', margin, currentY);
    currentY += 5.5;

    topZikrs.slice(0, 5).forEach((z) => {
      doc.setFillColor(cBgHeader[0], cBgHeader[1], cBgHeader[2]);
      doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
      doc.roundedRect(margin, currentY, contentWidth, 11, 1.5, 1.5, 'FD');

      // Arabic/Zikr Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
      doc.text(z.text, margin + 5, currentY + 5);

      // Transliteration
      if (z.transliteration) {
        doc.setFont('Helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
        doc.text(z.transliteration, margin + 5, currentY + 8.5);
      }

      // Count Accent Badge
      doc.setFillColor(cPrimary[0], cPrimary[1], cPrimary[2]);
      doc.roundedRect(pageWidth - margin - 32, currentY + 2.5, 27, 6, 1, 1, 'F');
      
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text(`${z.count.toLocaleString()} TAPS`, pageWidth - margin - 18.5, currentY + 6.5, { align: 'center' });

      currentY += 13;
    });
  }

  // --- Section 4: Spiritual Reflections (Journal Entries) ---
  const past7DaysEntries = entries.filter(entry => {
    const entryDate = parseFirebaseDate(entry.createdAt);
    const timeDiff = new Date().getTime() - entryDate.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);
    return daysDiff <= 7;
  });

  const activeEntries = past7DaysEntries.length > 0 ? past7DaysEntries : entries.slice(0, 3);

  if (activeEntries.length > 0) {
    // Add page if too low on space
    if (currentY + 45 > pageHeight - margin) {
      doc.addPage();
      addPageHeader(doc.getNumberOfPages());
      currentY = 22;
    } else {
      currentY += 4;
    }

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
    const journalTitle = past7DaysEntries.length > 0 ? 'SPIRITUAL JOURNAL REFLECTIONS (THIS WEEK)' : 'RECENT SPIRITUAL JOURNAL REFLECTIONS';
    doc.text(journalTitle, margin, currentY);
    currentY += 5.5;

    activeEntries.forEach((entry) => {
      const parsedDate = parseFirebaseDate(entry.createdAt);
      const entryDateStr = parsedDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      // Split the reflection content into lines so it fits the PDF width beautifully
      const cleanContent = entry.content.replace(/\n+/g, ' ');
      const splitContent = doc.splitTextToSize(cleanContent, contentWidth - 10);
      const contentHeight = splitContent.length * 4.2;
      const boxHeight = 12 + contentHeight;

      // Check if this box will overflow the page bottom margin
      if (currentY + boxHeight > pageHeight - margin - 15) {
        doc.addPage();
        addPageHeader(doc.getNumberOfPages());
        currentY = 22;
      }

      doc.setFillColor(cBgHeader[0], cBgHeader[1], cBgHeader[2]);
      doc.setDrawColor(cBorder[0], cBorder[1], cBorder[2]);
      doc.roundedRect(margin, currentY, contentWidth, boxHeight, 2, 2, 'FD');

      // Entry Title
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(cSecondary[0], cSecondary[1], cSecondary[2]);
      doc.text(entry.title || 'Untitled Reflection', margin + 5, currentY + 5);

      // Entry Date
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
      doc.text(entryDateStr, pageWidth - margin - 5, currentY + 5, { align: 'right' });

      // Entry Content lines
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(cText[0], cText[1], cText[2]);
      
      splitContent.forEach((line: string, lineIdx: number) => {
        doc.text(line, margin + 5, currentY + 10.5 + (lineIdx * 4.2));
      });

      currentY += boxHeight + 4;
    });
  }

  // --- Footer Signature ---
  // Ensure we can render footer signature comfortably
  if (currentY + 25 > pageHeight - margin) {
    doc.addPage();
    addPageHeader(doc.getNumberOfPages());
    currentY = 22;
  } else {
    currentY += 5;
  }

  doc.setDrawColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.setLineWidth(0.4);
  doc.line(margin, currentY, pageWidth - margin, currentY);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(cPrimary[0], cPrimary[1], cPrimary[2]);
  doc.text('“Indeed, in the remembrance of Allah do hearts find rest.” — Ar-Ra’d 13:28', pageWidth / 2, currentY + 5, { align: 'center' });

  doc.setFontSize(7.5);
  doc.setTextColor(cTextMuted[0], cTextMuted[1], cTextMuted[2]);
  doc.text('Generated by Barakah — May your days be filled with remembrance, peace, and abundance.', pageWidth / 2, currentY + 9.5, { align: 'center' });

  // Save Document
  const userSlug = user?.email ? user.email.split('@')[0] : 'seeker';
  const cleanFilename = `barakah-progress-${userSlug}-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(cleanFilename);
};
