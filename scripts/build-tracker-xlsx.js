#!/usr/bin/env node
// Builds skills/drive-init/assets/Tracker.xlsx from tracker.json.
//
// Uploaded to Google Drive with conversion, the file becomes the Tracker
// Sheet: tabs, frozen bold header rows, dropdowns, date formats and column
// widths. It has no dependencies and its output is byte-for-byte stable, so
// the test suite can check that the committed file matches tracker.json.
//
// Run after editing tracker.json:  node scripts/build-tracker-xlsx.js

import { readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(__dirname, '..', 'skills', 'drive-init', 'assets');

const LAST_ROW = 1000;
const HEADER_FILL = 'FFE6EBF2';

// Cell style indexes defined in styles.xml below.
const STYLE = { header: 1, text: 2, date: 3, datetime: 4 };

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG_REL = 'http://schemas.openxmlformats.org/package/2006/relationships';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function colLetter(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function styleFor(col) {
  if (!col.format) return STYLE.text;
  return col.format.includes('hh') ? STYLE.datetime : STYLE.date;
}

function stylesXml(schema) {
  const formats = [...new Set(schema.tabs.flatMap((t) => t.columns.map((c) => c.format).filter(Boolean)))];
  const date = formats.find((f) => !f.includes('hh')) || 'yyyy-mm-dd';
  const datetime = formats.find((f) => f.includes('hh')) || 'yyyy-mm-dd hh:mm';
  const top = '<alignment vertical="top" wrapText="1"/>';
  return (
    XML +
    `<styleSheet xmlns="${NS}">` +
    `<numFmts count="2"><numFmt numFmtId="164" formatCode="${esc(date)}"/><numFmt numFmtId="165" formatCode="${esc(datetime)}"/></numFmts>` +
    '<fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    `<fill><patternFill patternType="solid"><fgColor rgb="${HEADER_FILL}"/><bgColor indexed="64"/></patternFill></fill></fills>` +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="5">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    `<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${top}</xf>` +
    `<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${top}</xf>` +
    `<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1">${top}</xf>` +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>'
  );
}

function sheetXml(tab) {
  const cols = tab.columns
    .map((col, i) => {
      // Excel column widths are in characters. Google's converter turns one
      // character into about 8 pixels. The column style formats every cell
      // in the column, including rows added later.
      const width = (col.width / 8).toFixed(2);
      return `<col min="${i + 1}" max="${i + 1}" width="${width}" style="${styleFor(col)}" customWidth="1"/>`;
    })
    .join('');

  const header = tab.columns
    .map((col, i) => `<c r="${colLetter(i)}1" s="${STYLE.header}" t="inlineStr"><is><t>${esc(col.name)}</t></is></c>`)
    .join('');

  const lists = tab.columns
    .map((col, i) => ({ col, letter: colLetter(i) }))
    .filter(({ col }) => col.values);
  const validations = lists.length
    ? `<dataValidations count="${lists.length}">` +
      lists
        .map(
          ({ col, letter }) =>
            `<dataValidation type="list" allowBlank="1" showErrorMessage="1" errorStyle="stop" sqref="${letter}2:${letter}${LAST_ROW}">` +
            `<formula1>${esc('"' + col.values.join(',') + '"')}</formula1></dataValidation>`
        )
        .join('') +
      '</dataValidations>'
    : '';

  return (
    XML +
    `<worksheet xmlns="${NS}">` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    `<cols>${cols}</cols>` +
    `<sheetData><row r="1">${header}</row></sheetData>` +
    validations +
    '</worksheet>'
  );
}

function parts(schema) {
  const sheets = schema.tabs.map((tab, i) => ({ id: i + 1, tab }));
  const files = [];

  files.push([
    '[Content_Types].xml',
    XML +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets
        .map(
          (s) =>
            `<Override PartName="/xl/worksheets/sheet${s.id}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
        )
        .join('') +
      '</Types>',
  ]);

  files.push([
    '_rels/.rels',
    XML +
      `<Relationships xmlns="${PKG_REL}">` +
      `<Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/>` +
      '</Relationships>',
  ]);

  files.push([
    'xl/workbook.xml',
    XML +
      `<workbook xmlns="${NS}" xmlns:r="${REL}">` +
      '<sheets>' +
      sheets.map((s) => `<sheet name="${esc(s.tab.name)}" sheetId="${s.id}" r:id="rId${s.id}"/>`).join('') +
      '</sheets></workbook>',
  ]);

  files.push([
    'xl/_rels/workbook.xml.rels',
    XML +
      `<Relationships xmlns="${PKG_REL}">` +
      sheets
        .map((s) => `<Relationship Id="rId${s.id}" Type="${REL}/worksheet" Target="worksheets/sheet${s.id}.xml"/>`)
        .join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/>` +
      '</Relationships>',
  ]);

  files.push(['xl/styles.xml', stylesXml(schema)]);
  for (const s of sheets) files.push([`xl/worksheets/sheet${s.id}.xml`, sheetXml(s.tab)]);
  return files;
}

// --- Minimal ZIP writer (stored entries, fixed timestamps) -----------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Entries are stored uncompressed so the output is identical on every Node
// version. The whole file is under 20 KB.
function zip(files) {
  const DOS_TIME = 0;
  const DOS_DATE = 0x21; // 1980-01-01
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const [name, content] of files) {
    const nameBuf = Buffer.from(name, 'utf-8');
    const data = Buffer.from(content, 'utf-8');
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8); // stored
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, data);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4); // version made by
    entry.writeUInt16LE(20, 6); // version needed
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(0, 10);
    entry.writeUInt16LE(DOS_TIME, 12);
    entry.writeUInt16LE(DOS_DATE, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(data.length, 24);
    entry.writeUInt16LE(nameBuf.length, 28);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBuf);

    offset += local.length + nameBuf.length + data.length;
  }

  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...chunks, centralBuf, end]);
}

export function buildXlsx(schema) {
  return zip(parts(schema));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const schema = JSON.parse(readFileSync(join(ASSETS, 'tracker.json'), 'utf-8'));
  const out = join(ASSETS, 'Tracker.xlsx');
  const buf = buildXlsx(schema);
  writeFileSync(out, buf);
  console.log(`Wrote ${out} (${buf.length} bytes, ${schema.tabs.length} tabs)`);
}
