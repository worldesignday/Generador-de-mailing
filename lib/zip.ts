import JSZip from "jszip";
import { saveAs } from "file-saver";

export async function descargarZip(html: string, txt: string, baseName: string) {
  const zip = new JSZip();
  zip.file(`${baseName}.html`, html);
  zip.file(`${baseName}.txt`, txt);
  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  saveAs(blob, `${baseName}.zip`);
}
