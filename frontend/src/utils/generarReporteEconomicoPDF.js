import { jsPDF } from 'jspdf';

const cargarImagen = (url) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = url;
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
  });
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const COLOR_PRIMARY = [30, 64, 175];
const COLOR_ACCENT = [5, 150, 105];
const COLOR_BORDER = [200, 200, 200];
const COLOR_STRIPE = [248, 250, 252];
const COLOR_INGRESO = [22, 163, 74];
const COLOR_EGRESO = [220, 38, 38];
const MARGEN = 12;

const fmt = (v) => `$${Number(v).toFixed(2)}`;

function addPage(doc) {
  doc.addPage();
  doc.setPage(doc.getCurrentPageInfo().pageNumber);
}

function drawFooter(doc, usuarioNombre) {
  const page = doc.getCurrentPageInfo();
  const pgW = doc.internal.pageSize.getWidth();
  const pgH = doc.internal.pageSize.getHeight();
  const n = page.pageNumber;
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.line(MARGEN, pgH - 14, pgW - MARGEN, pgH - 14);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150, 150, 150);
  const fecha = new Date().toLocaleString();
  doc.text(`${usuarioNombre || 'Sistema'} — ${fecha}`, MARGEN, pgH - 8);
  doc.text(`Pág. ${n}`, pgW - MARGEN, pgH - 8, { align: 'right' });
}

function drawLogo(doc, x, y, w, h, label, color) {
  doc.setFillColor(color[0], color[1], color[2]);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  doc.setFontSize(label.length > 8 ? 8 : 10);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(label, x + w / 2, y + h / 2 + 2, { align: 'center' });
}

function drawSimpleTable(doc, title, headers, rows, startY, opts = {}) {
  const {
    margin = MARGEN,
    fontSize = 7.5,
    headerBg = COLOR_PRIMARY,
    bottomMargin = 18,
  } = opts;

  const pgW = doc.internal.pageSize.getWidth();
  const pgH = doc.internal.pageSize.getHeight();

  let y = startY;

  if (y > pgH - 40) {
    drawFooter(doc, opts.usuarioNombre);
    addPage(doc);
    y = margin + 10;
  }

  // section title
  if (title) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
    doc.text(title, margin, y);
    y += 6;
  }

  const tableW = pgW - 2 * margin;
  const nCols = headers.length;

  let widths;
  if (opts.columnWidths) {
    widths = opts.columnWidths;
  } else {
    const firstColW = tableW * 0.3;
    const restW = (tableW - firstColW) / (nCols - 1);
    widths = [firstColW, ...Array(nCols - 1).fill(restW)];
  }

  const totalW = widths.reduce((s, w) => s + w, 0);
  if (Math.abs(totalW - tableW) > 1) {
    const ratio = tableW / totalW;
    widths = widths.map((w) => w * ratio);
  }

  const colHeaderH = 6;
  const rowH = 5;

  function drawHeader(yPos) {
    let xOff = margin;
    doc.setFillColor(headerBg[0], headerBg[1], headerBg[2]);
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(fontSize);
    doc.rect(margin, yPos, tableW, colHeaderH, 'F');
    for (let i = 0; i < nCols; i++) {
      const align = i === nCols - 1 ? 'right' : 'left';
      doc.text(headers[i], xOff + 1.5, yPos + colHeaderH - 1.5, { align });
      xOff += widths[i];
    }
  }

  function drawRowVals(rowValues, yPos, isEven) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);

    // Dividir cada celda para ajustarse al ancho de la columna
    const cellLines = [];
    let maxLines = 1;
    for (let i = 0; i < nCols; i++) {
      const valStr = String(rowValues[i] || '');
      const lines = doc.splitTextToSize(valStr, widths[i] - 3.5);
      cellLines.push(lines);
      if (lines.length > maxLines) {
        maxLines = lines.length;
      }
    }

    const thisRowH = maxLines * 4.2; // 4.2 puntos de alto por línea

    if (yPos + thisRowH > pgH - bottomMargin) {
      drawFooter(doc, opts.usuarioNombre);
      addPage(doc);
      yPos = margin + 3;
      drawHeader(yPos);
      yPos += colHeaderH + 1;
    }

    if (isEven) {
      doc.setFillColor(COLOR_STRIPE[0], COLOR_STRIPE[1], COLOR_STRIPE[2]);
      doc.rect(margin, yPos, tableW, thisRowH, 'F');
    }

    doc.setTextColor(50, 50, 50);
    let xOff = margin;
    for (let i = 0; i < nCols; i++) {
      const align = i === nCols - 1 ? 'right' : 'left';
      const xPos = align === 'right' ? xOff + widths[i] - 1.5 : xOff + 1.5;
      doc.text(cellLines[i], xPos, yPos + 3.2, { align });
      xOff += widths[i];
    }

    return yPos + thisRowH;
  }

  drawHeader(y);
  y += colHeaderH + 1;

  for (let i = 0; i < rows.length; i++) {
    y = drawRowVals(rows[i], y, i % 2 === 0);
  }

  // lines
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.line(margin, startY, margin + tableW, startY);
  doc.line(margin, startY + colHeaderH, margin + tableW, startY + colHeaderH);
  doc.line(margin, y, margin + tableW, y);

  return y + 2;
}

export default async function generarReporteEconomicoPDF(data, usuarioNombre) {
  const {
    comunidad,
    periodo_actual,
    resumen_gestion_anterior,
    movimientos_por_mes,
    balance_anual,
    aportes,
    balance_aportes,
    multas,
    balance_multas,
    cuentas_por_cobrar,
    balance_cuentas_por_cobrar,
  } = data;

  // --- PORTRAIT page 1: Cover ---
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'p' });
  const pgW = doc.internal.pageSize.getWidth();
  const pgH = doc.internal.pageSize.getHeight();
  const logoW = 45;
  const logoH = 13;

  const [logoSigirec, logoComunidad] = await Promise.all([
    cargarImagen('/logo_sigirec.png'),
    cargarImagen('/logo_comunidad.png'),
  ]);

  if (logoComunidad) {
    doc.addImage(logoComunidad, 'PNG', pgW - MARGEN - 14, 26, 14, 14);
  } else {
    drawLogo(doc, pgW - MARGEN - logoW, 30, logoW, logoH, 'COMUNIDAD', COLOR_ACCENT);
  }

  if (logoSigirec) {
    doc.addImage(logoSigirec, 'PNG', MARGEN, 26, 14, 14);
  } else {
    drawLogo(doc, MARGEN, 30, logoW, logoH, 'SIGIREC', COLOR_PRIMARY);
  }


  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text(comunidad.nombre, pgW / 2, 65, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100);
  doc.text(`Parroquia ${comunidad.parroquia}, ${comunidad.canton}`, pgW / 2, 73, { align: 'center' });
  doc.text(comunidad.direccion, pgW / 2, 80, { align: 'center' });

  doc.setDrawColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.setLineWidth(0.5);
  doc.line(MARGEN, 90, pgW - MARGEN, 90);

  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0);
  doc.text('INFORME ECONÓMICO', pgW / 2, 110, { align: 'center' });
  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80);
  doc.text(`Gestión ${periodo_actual.anio}`, pgW / 2, 122, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Fecha de generación: ${new Date().toLocaleDateString()}`, pgW / 2, 145, { align: 'center' });
  doc.text(`Generado por: ${usuarioNombre || 'Sistema'}`, pgW / 2, 155, { align: 'center' });

  // footer on cover
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.setFont('helvetica', 'italic');
  doc.text('SIGIREC — Sistema de Gestión Integral de la Comunidad San Antonio', pgW / 2, pgH - 15, { align: 'center' });
  doc.text('Pág. 1', pgW - MARGEN, pgH - 15, { align: 'right' });

  // --- LANDSCAPE pages: Data sections ---
  doc.addPage('l', 'letter');
  doc.setPage(2);

  // Sección 1: Resumen Gestión Anterior
  let y = MARGEN + 8;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('1. Resumen de Gestión Anterior', MARGEN, y);
  y += 8;

  if (resumen_gestion_anterior) {
    const totalCalc = resumen_gestion_anterior.saldo_inicial + resumen_gestion_anterior.total_ingresos - resumen_gestion_anterior.total_egresos;
    y = drawSimpleTable(doc, null,
      ['Concepto', 'Valor'],
      [
        ['Saldo inicial', fmt(resumen_gestion_anterior.saldo_inicial)],
        ['Total ingresos', fmt(resumen_gestion_anterior.total_ingresos)],
        ['Total egresos', fmt(resumen_gestion_anterior.total_egresos)],
        ['Saldo final', fmt(totalCalc)],
      ],
      y, { usuarioNombre, fontSize: 8, columnWidths: [150, 80] }
    );
  } else {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No hay datos de gestión anterior.', MARGEN, y);
    y += 6;
  }

  y += 4;

  // Sección 1.1: Saldo inicial del periodo actual
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('1.1. Saldo Inicial del Periodo Actual', MARGEN, y);
  y += 8;

  y = drawSimpleTable(doc, null,
    ['Concepto', 'Valor'],
    [['Saldo inicial', fmt(periodo_actual.saldo_inicial)]],
    y, { usuarioNombre, fontSize: 8, columnWidths: [150, 80] }
  );

  y += 4;

  // Sección 2: Movimientos por Mes
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('2. Detalle de Movimientos por Mes', MARGEN, y);
  y += 8;

  for (const mesData of movimientos_por_mes) {
    const pgH = doc.internal.pageSize.getHeight();
    if (y > pgH - 35) {
      drawFooter(doc, usuarioNombre);
      addPage(doc);
      y = MARGEN + 8;
    }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(60);
    doc.text(`2.${movimientos_por_mes.indexOf(mesData) + 1}. ${mesData.mes}`, MARGEN, y);
    y += 6;

    // Income table
    if (mesData.ingresos.length > 0) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(COLOR_INGRESO[0], COLOR_INGRESO[1], COLOR_INGRESO[2]);
      doc.text('Ingresos', MARGEN, y);
      y += 5;

      const ingRows = mesData.ingresos.map((i) => [
        i.tipo,
        i.detalle,
        new Date(i.fecha).toLocaleDateString(),
        fmt(i.monto),
      ]);
      y = drawSimpleTable(doc, null,
        ['Tipo', 'Detalle', 'Fecha', 'Monto'],
        ingRows,
        y, { usuarioNombre, fontSize: 7, columnWidths: [60, 120, 50, 50] }
      );
      y += 2;
    }

    // Expense table
    if (mesData.egresos.length > 0) {
      const pgH = doc.internal.pageSize.getHeight();
      if (y > pgH - 30) {
        drawFooter(doc, usuarioNombre);
        addPage(doc);
        y = MARGEN + 8;
      }

      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(COLOR_EGRESO[0], COLOR_EGRESO[1], COLOR_EGRESO[2]);
      doc.text('Egresos', MARGEN, y);
      y += 5;

      const egRows = mesData.egresos.map((e) => [
        e.tipo,
        e.detalle,
        new Date(e.fecha).toLocaleDateString(),
        fmt(e.monto),
      ]);
      y = drawSimpleTable(doc, null,
        ['Tipo', 'Detalle', 'Fecha', 'Monto'],
        egRows,
        y, { usuarioNombre, fontSize: 7, columnWidths: [60, 120, 50, 50] }
      );
      y += 2;
    }

    // Balance line for the month
    y = drawSimpleTable(doc, null,
      ['Concepto', 'Valor'],
      [
        ['Total Ingresos', fmt(mesData.total_ingresos)],
        ['Total Egresos', fmt(mesData.total_egresos)],
        ['Balance del Mes', fmt(mesData.balance)],
      ],
      y, { usuarioNombre, fontSize: 8, columnWidths: [150, 80] }
    );
    y += 3;
  }

  // Sección 3: Balance Anual
  const pgH3 = doc.internal.pageSize.getHeight();
  if (y > pgH3 - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('3. Balance Anual', MARGEN, y);
  y += 8;

  const balRows = balance_anual.meses.map((m) => [
    m.mes,
    fmt(m.ingresos),
    fmt(m.egresos),
    fmt(m.saldo),
  ]);
  y = drawSimpleTable(doc, null,
    ['Mes', 'Ingresos', 'Egresos', 'Saldo'],
    balRows,
    y, { usuarioNombre, fontSize: 8, columnWidths: [80, 70, 70, 70] }
  );
  y += 1;

  y = drawSimpleTable(doc, null,
    ['Total', 'Ingresos', 'Egresos', 'Saldo'],
    [['Total Anual', fmt(balance_anual.total_ingresos), fmt(balance_anual.total_egresos), fmt(balance_anual.saldo_final)]],
    y, { usuarioNombre, fontSize: 8, columnWidths: [80, 70, 70, 70], headerBg: [5, 150, 105] }
  );
  y += 4;

  // Sección 4: Aportes por Sector y Tipo
  const pgH4 = doc.internal.pageSize.getHeight();
  if (y > pgH4 - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('4. Aportes por Sector y Tipo de Aporte', MARGEN, y);
  y += 8;

  if (aportes.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No se registraron aportes en este período.', MARGEN, y);
    y += 6;
  } else {
    for (const grupo of aportes) {
      const pgH = doc.internal.pageSize.getHeight();
      if (y > pgH - 30) {
        drawFooter(doc, usuarioNombre);
        addPage(doc);
        y = MARGEN + 8;
      }

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60);
      doc.text(`Tipo: ${grupo.tipo}`, MARGEN, y);
      y += 5;

      for (const sector of grupo.sectores) {
        const pgH = doc.internal.pageSize.getHeight();
        if (y > pgH - 25) {
          drawFooter(doc, usuarioNombre);
          addPage(doc);
          y = MARGEN + 8;
        }

        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(100);
        doc.text(`Sector: ${sector.nombre}`, MARGEN + 3, y);
        y += 4.5;

        const rows = sector.comuneros.map((c) => [
          c.comunero,
          c.motivo,
          c.tipo_contribucion === 'dinero' ? fmt(c.monto) : c.detalle,
          c.tipo_contribucion === 'dinero' ? 'Económico' : 'Material',
          c.fecha ? new Date(c.fecha).toLocaleDateString() : '-',
        ]);
        y = drawSimpleTable(doc, null,
          ['Comunero', 'Motivo', 'Valor / Detalle', 'Tipo', 'Fecha'],
          rows,
          y, { usuarioNombre, fontSize: 6.5, columnWidths: [65, 70, 50, 40, 40] }
        );
        y += 1;
      }

      y += 2;
    }
  }

  // Sección 4.n: Balance de Aportes
  const pgH4b = doc.internal.pageSize.getHeight();
  if (y > pgH4b - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('4.1. Balance de Aportes por Tipo y Sector', MARGEN, y);
  y += 8;

  if (balance_aportes.length > 0) {
    // collect all sector names
    const allSectors = [...new Set(balance_aportes.flatMap((b) => Object.keys(b.sectores)))].sort();
    const headers = ['Tipo Aporte', ...allSectors, 'Total'];
    const colW = (doc.internal.pageSize.getWidth() - 2 * MARGEN) / headers.length;
    const colWidths = [colW * 1.5, ...Array(allSectors.length + 1).fill(colW * 0.85)];

    const rows = balance_aportes.map((b) => [
      b.tipo,
      ...allSectors.map((s) => fmt(b.sectores[s] || 0)),
      fmt(b.total),
    ]);

    y = drawSimpleTable(doc, null,
      headers,
      rows,
      y, { usuarioNombre, fontSize: 7, columnWidths: colWidths }
    );
    y += 4;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No hay datos de balance de aportes.', MARGEN, y);
    y += 6;
  }

  // Sección 5: Multas por Sector
  const pgH5 = doc.internal.pageSize.getHeight();
  if (y > pgH5 - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('5. Multas por Sector', MARGEN, y);
  y += 8;

  if (multas.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No se registraron multas en este período.', MARGEN, y);
    y += 6;
  } else {
    for (const grupo of multas) {
      const pgH = doc.internal.pageSize.getHeight();
      if (y > pgH - 30) {
        drawFooter(doc, usuarioNombre);
        addPage(doc);
        y = MARGEN + 8;
      }

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60);
      doc.text(`Tipo: ${grupo.tipo}`, MARGEN, y);
      y += 5;

      for (const sector of grupo.sectores) {
        const pgH = doc.internal.pageSize.getHeight();
        if (y > pgH - 25) {
          drawFooter(doc, usuarioNombre);
          addPage(doc);
          y = MARGEN + 8;
        }

        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(100);
        doc.text(`Sector: ${sector.nombre}`, MARGEN + 3, y);
        y += 4.5;

        const rows = sector.comuneros.map((c) => [
          c.comunero,
          c.motivo,
          fmt(c.monto),
          c.fecha ? new Date(c.fecha).toLocaleDateString() : '-',
        ]);
        y = drawSimpleTable(doc, null,
          ['Comunero', 'Motivo', 'Monto', 'Fecha'],
          rows,
          y, { usuarioNombre, fontSize: 7, columnWidths: [80, 120, 50, 50] }
        );
        y += 1;
      }

      y += 2;
    }
  }

  // Sección 5.1: Balance de Multas
  const pgH5b = doc.internal.pageSize.getHeight();
  if (y > pgH5b - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('5.1. Balance de Multas por Tipo y Sector', MARGEN, y);
  y += 8;

  if (balance_multas.length > 0) {
    const allSectors = [...new Set(balance_multas.flatMap((b) => Object.keys(b.sectores)))].sort();
    const headers = ['Tipo Multa', ...allSectors, 'Total'];
    const colW = (doc.internal.pageSize.getWidth() - 2 * MARGEN) / headers.length;
    const colWidths = [colW * 1.5, ...Array(allSectors.length + 1).fill(colW * 0.85)];

    const rows = balance_multas.map((b) => [
      b.tipo,
      ...allSectors.map((s) => fmt(b.sectores[s] || 0)),
      fmt(b.total),
    ]);

    y = drawSimpleTable(doc, null,
      headers,
      rows,
      y, { usuarioNombre, fontSize: 7, columnWidths: colWidths }
    );
    y += 4;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No hay datos de balance de multas.', MARGEN, y);
    y += 6;
  }

  // Sección 6: Cuentas por Cobrar
  const pgH6 = doc.internal.pageSize.getHeight();
  if (y > pgH6 - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('6. Cuentas por Cobrar', MARGEN, y);
  y += 8;

  if (cuentas_por_cobrar.length === 0) {
    doc.setFontSize(9);
    doc.setTextColor(COLOR_INGRESO[0], COLOR_INGRESO[1], COLOR_INGRESO[2]);
    doc.text('No hay cuentas pendientes por cobrar.', MARGEN, y);
    y += 6;
  } else {
    for (const sector of cuentas_por_cobrar) {
      const pgH = doc.internal.pageSize.getHeight();
      if (y > pgH - 25) {
        drawFooter(doc, usuarioNombre);
        addPage(doc);
        y = MARGEN + 8;
      }

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60);
      doc.text(`Sector: ${sector.nombre}`, MARGEN, y);
      y += 5;

      // Generar una fila por comunero con saltos de línea para múltiples aportes/multas
      const rows = [];
      for (const c of sector.comuneros) {
        const detA = c.aportes_pendientes
          .map((a) => `${a.detalle} — ${fmt(a.monto)}`)
          .join('\n');
        const detM = c.multas_pendientes
          .map((m) => `${m.detalle} — ${fmt(m.monto)}`)
          .join('\n');
        rows.push([
          c.comunero,
          detA || '-',
          detM || '-',
          fmt(c.total),
        ]);
      }
      y = drawSimpleTable(doc, null,
        ['Comunero', 'Aportes Pendientes', 'Multas Pendientes', 'Total'],
        rows,
        y, { usuarioNombre, fontSize: 7, columnWidths: [65, 90, 90, 40] }
      );
      y += 1;
    }
  }

  // Sección 6.1: Balance Cuentas por Cobrar
  const pgH6b = doc.internal.pageSize.getHeight();
  if (y > pgH6b - 35) {
    drawFooter(doc, usuarioNombre);
    addPage(doc);
    y = MARGEN + 8;
  }

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(COLOR_PRIMARY[0], COLOR_PRIMARY[1], COLOR_PRIMARY[2]);
  doc.text('6.1. Balance de Cuentas por Cobrar por Sector', MARGEN, y);
  y += 8;

  if (balance_cuentas_por_cobrar.length > 0) {
    y = drawSimpleTable(doc, null,
      ['Sector', 'Total Aportes', 'Total Multas', 'Total'],
      balance_cuentas_por_cobrar.map((b) => [b.sector, fmt(b.total_aportes), fmt(b.total_multas), fmt(b.total)]),
      y, { usuarioNombre, fontSize: 8, columnWidths: [100, 70, 70, 60] }
    );
    y += 1;

    const totalAp = balance_cuentas_por_cobrar.reduce((s, b) => s + b.total_aportes, 0);
    const totalMu = balance_cuentas_por_cobrar.reduce((s, b) => s + b.total_multas, 0);
    y = drawSimpleTable(doc, null,
      ['Total General', '', '', ''],
      [['Total General', fmt(totalAp), fmt(totalMu), fmt(totalAp + totalMu)]],
      y, { usuarioNombre, fontSize: 8, columnWidths: [100, 70, 70, 60], headerBg: COLOR_ACCENT }
    );
  } else {
    doc.setFontSize(9);
    doc.setTextColor(150);
    doc.text('No hay datos de balance de cuentas por cobrar.', MARGEN, y);
    y += 6;
  }

  // Close report: add footer to all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 2; i <= totalPages; i++) {
    doc.setPage(i);
    drawFooter(doc, usuarioNombre);
  }

  doc.save(`informe_economico_${periodo_actual.anio}.pdf`);
}
