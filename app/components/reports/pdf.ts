import pdfMake from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import type { TableCell, TDocumentDefinitions } from "pdfmake/interfaces";
import type { Sheet } from "./catalog";

pdfMake.addVirtualFileSystem(fonts);

export function createReportPdf(sheet: Sheet, title: string, subtitle: string, numeric: boolean[], section: "retail" | "distribution") {
  const wide = sheet.headers.length >= 5;
  const cells = (values: string[], kind: "heading" | "total" | "body", index = 0): TableCell[] =>
    values.map((value,i) => ({
      text: value, alignment: numeric[i] ? "right" : "left",
      bold: kind !== "body", color: kind === "heading" ? "#ffffff" : "#142d52",
      fillColor: kind === "heading" ? (section==="retail" ? "#007566" : "#17439a") : kind === "total" ? "#e5efff" : index % 2 ? "#f3f6fb" : "#ffffff",
      margin: [4, 4, 4, 4],
    }));
  const body = [cells(sheet.headers,"heading"), ...sheet.rows.map((row,i)=>cells(row,"body",i))];
  if (!sheet.rows.length) body.push(cells(["No matching records", ...sheet.headers.slice(1).map(()=>"")],"body"));
  if (sheet.totals) body.push(cells(sheet.totals,"total"));
  const doc: TDocumentDefinitions = {
    info: { title: "TradeOS · " + title, author: "TradeOS" },
    pageSize: "A4", pageOrientation: wide ? "landscape" : "portrait", pageMargins: [36,48,36,48],
    defaultStyle: { fontSize: 10, color: "#102649" },
    header: { text: `TradeOS    /    ${section.toUpperCase()}                                      DEMO DATA`, margin:[36,20,36,0],
      bold:true, color:section==="retail" ? "#007566" : "#155bc7", fontSize:9 },
    footer: (page,count)=>({columns:[{text:title},{text:`${page} / ${count}`,alignment:"right"}], margin:[36,16,36,0],
      color:"#526783",fontSize:9}),
    content: [
      { text:title, bold:true, fontSize:22 },
      { text:subtitle, fontSize:11, margin:[0,5,0,14], color:"#415772" },
      ...(sheet.note ? [{ text:sheet.note, color:"#415772", margin:[0,0,0,12] as [number,number,number,number] }] : []),
      { table: { headerRows:1, dontBreakRows:true, widths:sheet.headers.map(()=>"*"), body }, layout:"noBorders" },
    ],
  };
  return pdfMake.createPdf(doc);
}
